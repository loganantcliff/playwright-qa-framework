import { test, expect } from '../../src/fixtures';
import { products } from '../../src/data/factories';

/**
 * Pricing rules, as a decision table:
 *   - Shipping is $5.99, free when the discounted subtotal is $50.00 or more
 *   - Tax is 8% of the discounted subtotal
 *   - SAVE10 takes 10% off the subtotal
 * Expected values are worked out by hand (in cents) rather than re-computed with the
 * app's own formula, so a bug in the formula cannot also hide in the test.
 */
const { backpack, waterBottle, mouse, notebookSet } = products;

const cases = [
  {
    name: 'just under the free-shipping threshold pays shipping',
    items: [[backpack.id, 1]],
    expected: { subtotal: 4999, discount: 0, shipping: 599, tax: 400, total: 5998 },
  },
  {
    name: 'over the threshold ships free',
    items: [
      [backpack.id, 1],
      [notebookSet.id, 1],
    ],
    expected: { subtotal: 5898, discount: 0, shipping: 0, tax: 472, total: 6370 },
  },
  {
    name: 'promo code applies 10% before tax',
    items: [[waterBottle.id, 3]],
    promo: 'SAVE10',
    expected: { subtotal: 5997, discount: 600, shipping: 0, tax: 432, total: 5829 },
  },
  {
    name: 'promo that drops the order under the threshold adds shipping back',
    items: [
      [mouse.id, 1],
      [waterBottle.id, 1],
      [notebookSet.id, 1],
    ],
    promo: 'SAVE10',
    expected: { subtotal: 5397, discount: 540, shipping: 599, tax: 389, total: 5845 },
  },
] as const;

test.describe('Pricing rules', () => {
  for (const { name, items, expected, ...rest } of cases) {
    const promo = 'promo' in rest ? rest.promo : undefined;

    test(name, { tag: '@regression' }, async ({ customer }) => {
      for (const [id, qty] of items) await customer.api.addToCart(id, qty);

      const cart = await (await customer.api.cart(promo)).json();

      expect(cart).toMatchObject(expected);
    });
  }

  test(
    'applying a promo code never increases the order total',
    {
      tag: ['@regression', '@known-defect'],
      annotation: {
        type: 'issue',
        description:
          'DEFECT-001: SAVE10 on a $53.97 cart costs $58.45, vs $58.29 without the code. The discount drops the ' +
          'order under the $50 free-shipping threshold and the $5.99 fee outweighs the $5.40 saved. ' +
          'Fix options: base the threshold on the pre-discount subtotal, or cap the discount. See docs/DEFECTS.md.',
      },
    },
    async ({ customer }) => {
      // Marked as an expected failure: the suite stays green, the defect stays visible in the report,
      // and Playwright flags this test the moment the bug is fixed so the marker can be removed.
      test.fail();

      for (const id of [mouse.id, waterBottle.id, notebookSet.id]) await customer.api.addToCart(id);
      const withoutPromo = await (await customer.api.cart()).json();
      const withPromo = await (await customer.api.cart('SAVE10')).json();

      expect(withPromo.total).toBeLessThanOrEqual(withoutPromo.total);
    },
  );
});
