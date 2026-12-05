import { test, expect } from '../../src/fixtures';
import { ErrorSchema, OrderSchema, PricedCartSchema } from '../../src/api/schemas';
import { buildAddress, buildUser, products } from '../../src/data/factories';

test.describe('Cart API', () => {
  test('adds and removes items', { tag: '@smoke' }, async ({ customer }) => {
    const added = await customer.api.addToCart(products.mouse.id, 2);
    expect(added.status()).toBe(201);
    await expect(added).toMatchSchema(PricedCartSchema);
    const cart = await added.json();
    expect(cart.lines).toEqual([expect.objectContaining({ productId: products.mouse.id, quantity: 2 })]);

    const removed = await customer.api.removeFromCart(products.mouse.id);
    expect((await removed.json()).lines).toEqual([]);
  });

  for (const quantity of [0, -1, 1.5, '2', null]) {
    test(`rejects invalid quantity ${JSON.stringify(quantity)}`, { tag: '@regression' }, async ({ customer }) => {
      const res = await customer.api.addToCart(products.mouse.id, quantity);
      expect(res.status()).toBe(400);
    });
  }

  test('rejects an unknown product', { tag: '@regression' }, async ({ customer }) => {
    expect((await customer.api.addToCart(999)).status()).toBe(404);
  });

  test('rejects an out-of-stock product with 409', { tag: '@regression' }, async ({ customer }) => {
    const res = await customer.api.addToCart(products.headphones.id);
    expect(res.status()).toBe(409);
    expect((await res.json()).error).toBe('Not enough stock');
  });

  test('carts are isolated between users', { tag: '@regression' }, async ({ api, customer }) => {
    await customer.api.addToCart(products.deskLamp.id);

    const other = buildUser();
    await api.register(other);
    const otherCart = await (await (await api.signIn(other)).cart()).json();

    expect(otherCart.lines).toEqual([]);
  });
});

test.describe('Orders API', () => {
  test('places an order that matches the contract and clears the cart', { tag: '@smoke' }, async ({ customer }) => {
    await customer.api.addToCart(products.backpack.id);
    const address = buildAddress();

    const res = await customer.api.placeOrder(address);

    expect(res.status()).toBe(201);
    await expect(res).toMatchSchema(OrderSchema);
    const order = await res.json();
    expect(order.shippingAddress).toEqual(address);
    expect(order.email).toBe(customer.credentials.email);

    const fetched = await customer.api.order(order.id);
    expect(await fetched.json()).toEqual(order);
    expect((await (await customer.api.cart()).json()).lines).toEqual([]);
  });

  test('cannot place an order with an empty cart', { tag: '@regression' }, async ({ customer }) => {
    const res = await customer.api.placeOrder(buildAddress());
    expect(res.status()).toBe(400);
    expect((await res.json()).error).toBe('Cart is empty');
  });

  test('returns field-level validation errors', { tag: '@regression' }, async ({ customer }) => {
    await customer.api.addToCart(products.notebookSet.id);

    const res = await customer.api.placeOrder({ fullName: '  ', zip: '123' });

    expect(res.status()).toBe(400);
    await expect(res).toMatchSchema(ErrorSchema);
    const body = await res.json();
    expect(body.fields).toEqual({
      fullName: 'Full name is required',
      address: 'Address is required',
      zip: 'ZIP code must be 5 digits',
    });
  });

  test("a user cannot read another user's order", { tag: ['@regression', '@security'] }, async ({ api, customer }) => {
    await customer.api.addToCart(products.notebookSet.id);
    const order = await (await customer.api.placeOrder(buildAddress())).json();

    const intruder = buildUser();
    await api.register(intruder);
    const res = await (await api.signIn(intruder)).order(order.id);

    // 404 rather than 403, so order IDs can't be probed to learn which ones exist.
    expect(res.status()).toBe(404);
  });
});
