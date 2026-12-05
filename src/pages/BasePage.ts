import type { Locator, Page } from '@playwright/test';

/** Shared header navigation available on every signed-in page. */
export abstract class BasePage {
  readonly heading: Locator;
  readonly userEmail: Locator;
  readonly cartLink: Locator;
  readonly logoutButton: Locator;

  constructor(protected readonly page: Page) {
    this.heading = page.getByRole('heading', { level: 1 });
    this.userEmail = page.getByTestId('user-email');
    this.cartLink = page.getByTestId('nav-cart');
    this.logoutButton = page.getByRole('button', { name: 'Log out' });
  }

  abstract readonly path: string;

  async goto(): Promise<void> {
    await this.page.goto(this.path);
  }

  async logout(): Promise<void> {
    await this.logoutButton.click();
  }
}
