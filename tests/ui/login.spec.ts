import { test, expect } from '../../src/fixtures';
import { seededUsers } from '../../src/data/users';

test.describe('Login', () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.goto();
  });

  test(
    'a registered user can log in and see the catalog',
    { tag: '@smoke' },
    async ({ page, loginPage, productsPage }) => {
      await loginPage.login(seededUsers.standard);

      await expect(page).toHaveURL(/\/products$/);
      await expect(productsPage.heading).toHaveText('Products');
      await expect(productsPage.userEmail).toHaveText(seededUsers.standard.email);
    },
  );

  // Data-driven negative cases: one test body, many rows. Adding a case is one line.
  const invalidLogins = [
    {
      name: 'wrong password',
      email: seededUsers.standard.email,
      password: 'WrongPass1!',
      message: 'Invalid email or password',
    },
    {
      name: 'unknown email',
      email: 'nobody@example.com',
      password: 'Password123!',
      message: 'Invalid email or password',
    },
    { name: 'locked account', ...seededUsers.locked, message: 'This account is locked' },
    { name: 'empty fields', email: '', password: '', message: 'Email and password are required' },
  ];

  for (const { name, email, password, message } of invalidLogins) {
    test(`login is rejected: ${name}`, { tag: '@regression' }, async ({ page, loginPage }) => {
      await loginPage.login({ email, password });

      await expect(loginPage.error).toHaveText(message);
      await expect(page).toHaveURL(/\/login$/);
    });
  }

  test('logging out ends the session', { tag: '@regression' }, async ({ page, loginPage, productsPage }) => {
    await loginPage.login(seededUsers.standard);
    await expect(productsPage.userEmail).toBeVisible();

    await productsPage.logout();
    await expect(page).toHaveURL(/\/login$/);

    // The protected page must not be reachable with the old session.
    await page.goto('/cart');
    await expect(page).toHaveURL(/\/login$/);
  });
});
