import { test, expect } from '../../src/fixtures';
import { buildAddress, products } from '../../src/data/factories';
import { ShopApi } from '../../src/api/ShopApi';
import { OrderSchema } from '../../src/api/schemas';

test.describe('Checkout', () => {
  test(
    'a shopper can buy items end to end',
    { tag: '@smoke' },
    async ({ page, signedInUser, productsPage, cartPage, checkoutPage, confirmationPage }) => {
      await productsPage.goto();
      await productsPage.addToCart(products.backpack.name);
      await productsPage.addToCart(products.notebookSet.name);

      await cartPage.goto();
      const cartTotal = await cartPage.total.textContent();
      await cartPage.proceedToCheckout();

      await checkoutPage.placeOrder(buildAddress());

      await expect(page).toHaveURL(/\/order\?id=\d+$/);
      await expect(confirmationPage.status).toHaveText('CONFIRMED');
      await expect(confirmationPage.total).toHaveText(cartTotal!);

      // Cross-check the UI against the system of record: the order really exists for this user.
      const orderId = (await confirmationPage.orderId.textContent())!;
      const res = await new ShopApi(page.request).order(orderId);
      expect(res.status()).toBe(200);
      await expect(res).toMatchSchema(OrderSchema);
      const order = await res.json();
      expect(order.email).toBe(signedInUser.email);
      expect(order.lines.map((l: { name: string }) => l.name)).toEqual([
        products.backpack.name,
        products.notebookSet.name,
      ]);
    },
  );

  test.describe('with items already in the cart', () => {
    // Arrange through the API, act through the UI: these tests only care about the
    // checkout form, so they skip clicking through the catalog. Faster and less brittle.
    test.beforeEach(async ({ page, signedInUser: _user, checkoutPage }) => {
      const res = await new ShopApi(page.request).addToCart(products.waterBottle.id, 3);
      expect(res.status()).toBe(201);
      await checkoutPage.goto();
    });

    test('required fields are validated', { tag: '@regression' }, async ({ checkoutPage }) => {
      await checkoutPage.placeOrderButton.click();

      await expect(checkoutPage.fieldError('fullName')).toHaveText('Full name is required');
      await expect(checkoutPage.fieldError('address')).toHaveText('Address is required');
      await expect(checkoutPage.fieldError('zip')).toHaveText('ZIP code must be 5 digits');
      // Errors must be exposed to assistive technology, not just shown in red.
      await expect(checkoutPage.zip).toHaveAttribute('aria-invalid', 'true');
    });

    for (const zip of ['1234', '123456', 'ABCDE', '30 97']) {
      test(`ZIP code "${zip}" is rejected`, { tag: '@regression' }, async ({ page, checkoutPage }) => {
        await checkoutPage.placeOrder(buildAddress({ zip }));

        await expect(checkoutPage.fieldError('zip')).toHaveText('ZIP code must be 5 digits');
        await expect(page).toHaveURL(/\/checkout$/);
      });
    }

    test('a valid promo code is applied to the order', { tag: '@regression' }, async ({ page, checkoutPage }) => {
      await checkoutPage.placeOrder(buildAddress(), 'save10');

      await expect(page).toHaveURL(/\/order\?id=\d+$/);
      // 3 x $19.99 = $59.97, minus 10% = $6.00 off
      await expect(page.getByTestId('discount')).toHaveText('-$6.00');
    });

    test('an unknown promo code is rejected', { tag: '@regression' }, async ({ checkoutPage }) => {
      await checkoutPage.placeOrder(buildAddress(), 'FREESTUFF');

      await expect(checkoutPage.fieldError('promoCode')).toHaveText('Invalid promo code');
    });
  });
});
