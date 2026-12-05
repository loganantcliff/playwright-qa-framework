import { test, expect } from '../../src/fixtures';
import { products } from '../../src/data/factories';
import { formatMoney } from '../../src/utils/money';

test.describe('Cart', () => {
  test.beforeEach(async ({ signedInUser: _user, productsPage }) => {
    await productsPage.goto();
  });

  test(
    'adding a product shows it in the cart with correct totals',
    { tag: '@smoke' },
    async ({ productsPage, cartPage }) => {
      await productsPage.addToCart(products.waterBottle.name);
      await expect(productsPage.cartStatus).toHaveText(`Added ${products.waterBottle.name} to cart`);

      await cartPage.goto();
      await expect(cartPage.lines).toHaveCount(1);
      await expect(cartPage.quantityOf(products.waterBottle.name)).toHaveText('1');
      await expect(cartPage.subtotal).toHaveText(formatMoney(products.waterBottle.price));
      await expect(cartPage.shipping).toHaveText('$5.99');
    },
  );

  test(
    'adding the same product twice increases its quantity',
    { tag: '@regression' },
    async ({ productsPage, cartPage }) => {
      await productsPage.addToCart(products.mouse.name, 2);

      await cartPage.goto();
      await expect(cartPage.lines).toHaveCount(1);
      await expect(cartPage.quantityOf(products.mouse.name)).toHaveText('2');
      await expect(cartPage.subtotal).toHaveText(formatMoney(products.mouse.price * 2));
    },
  );

  test('shipping is free once the subtotal reaches $50', { tag: '@regression' }, async ({ productsPage, cartPage }) => {
    await productsPage.addToCart(products.backpack.name); // $49.99: just under the threshold
    await cartPage.goto();
    await expect(cartPage.shipping).toHaveText('$5.99');

    await productsPage.goto();
    await productsPage.addToCart(products.notebookSet.name); // now $58.98
    await cartPage.goto();
    await expect(cartPage.shipping).toHaveText('Free');
  });

  test('removing the last item empties the cart', { tag: '@regression' }, async ({ productsPage, cartPage }) => {
    await productsPage.addToCart(products.deskLamp.name);
    await cartPage.goto();

    await cartPage.remove(products.deskLamp.name);

    await expect(cartPage.emptyMessage).toBeVisible();
    await expect(cartPage.lines).toHaveCount(0);
  });

  test('out-of-stock products cannot be added', { tag: '@regression' }, async ({ productsPage }) => {
    const card = productsPage.card(products.headphones.name);
    await expect(card.getByRole('button', { name: `Out of stock: ${products.headphones.name}` })).toBeDisabled();
  });
});
