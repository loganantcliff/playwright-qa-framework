import { test as base, expect as baseExpect, type APIResponse } from '@playwright/test';
import type { ZodType } from 'zod';
import { ShopApi } from '../api/ShopApi';
import { buildUser } from '../data/factories';
import type { Credentials } from '../data/users';
import { CartPage, CheckoutPage, LoginPage, OrderConfirmationPage, ProductsPage } from '../pages';

type Customer = { credentials: Credentials; api: ShopApi };

type Fixtures = {
  loginPage: LoginPage;
  productsPage: ProductsPage;
  cartPage: CartPage;
  checkoutPage: CheckoutPage;
  confirmationPage: OrderConfirmationPage;
  /** Anonymous API client. */
  api: ShopApi;
  /** A brand-new registered user with an authenticated API client. */
  customer: Customer;
  /** A brand-new user who is already signed in in the browser (login done via API, not the UI). */
  signedInUser: Credentials;
};

export const test = base.extend<Fixtures>({
  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  productsPage: async ({ page }, use) => use(new ProductsPage(page)),
  cartPage: async ({ page }, use) => use(new CartPage(page)),
  checkoutPage: async ({ page }, use) => use(new CheckoutPage(page)),
  confirmationPage: async ({ page }, use) => use(new OrderConfirmationPage(page)),

  api: async ({ request }, use) => use(new ShopApi(request)),

  customer: async ({ api }, use) => {
    const credentials = buildUser();
    baseExpect((await api.register(credentials)).status()).toBe(201);
    await use({ credentials, api: await api.signIn(credentials) });
  },

  signedInUser: async ({ page, api }, use) => {
    const credentials = buildUser();
    baseExpect((await api.register(credentials)).status()).toBe(201);
    // page.request shares cookies with the browser context, so this logs the browser in
    // without spending time on the login screen in every test.
    const login = await page.request.post('/api/auth/login', { data: credentials });
    baseExpect(login.ok()).toBe(true);
    await use(credentials);
  },
});

export const expect = baseExpect.extend({
  /**
   * Validates an API response body against a zod contract schema and lists every mismatch.
   * Usage: await expect(response).toMatchSchema(OrderSchema);
   */
  async toMatchSchema(response: APIResponse, schema: ZodType) {
    const body: unknown = await response.json();
    const result = schema.safeParse(body);
    const pass = result.success;
    const issues = result.success
      ? ''
      : result.error.issues.map((i) => `  - ${i.path.join('.') || '(root)'}: ${i.message}`).join('\n');
    return {
      pass,
      name: 'toMatchSchema',
      message: () =>
        pass
          ? `Expected ${response.url()} not to match the schema, but it did`
          : `${response.url()} does not match the contract:\n${issues}\n\nReceived: ${JSON.stringify(body, null, 2)}`,
    };
  },
});
