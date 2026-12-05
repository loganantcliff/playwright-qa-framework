import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { test, expect } from '../../src/fixtures';
import { products } from '../../src/data/factories';
import { ShopApi } from '../../src/api/ShopApi';

// Automated WCAG 2.1 A/AA checks. These catch roughly a third of accessibility issues
// (missing labels, contrast, ARIA misuse); keyboard and screen-reader passes stay manual.
const scan = (page: Page) => new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();

test.describe('Accessibility', { tag: '@a11y' }, () => {
  test('login page has no WCAG A/AA violations', async ({ page, loginPage }) => {
    await loginPage.goto();
    expect((await scan(page)).violations).toEqual([]);
  });

  test('catalog has no WCAG A/AA violations', async ({ page, signedInUser: _user, productsPage }) => {
    await productsPage.goto();
    await expect(productsPage.productCards).toHaveCount(6);
    expect((await scan(page)).violations).toEqual([]);
  });

  test('cart with items has no WCAG A/AA violations', async ({ page, signedInUser: _user, cartPage }) => {
    await new ShopApi(page.request).addToCart(products.mouse.id);
    await cartPage.goto();
    await expect(cartPage.lines).toHaveCount(1);
    expect((await scan(page)).violations).toEqual([]);
  });

  test('checkout form with validation errors has no WCAG A/AA violations', async ({
    page,
    signedInUser: _user,
    checkoutPage,
  }) => {
    await checkoutPage.goto();
    await checkoutPage.placeOrderButton.click();
    await expect(checkoutPage.fieldError('zip')).toBeVisible();
    expect((await scan(page)).violations).toEqual([]);
  });
});
