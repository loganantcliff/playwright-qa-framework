import type { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class ProductsPage extends BasePage {
  readonly path = '/products';
  readonly productCards: Locator;
  readonly cartStatus: Locator;

  constructor(page: Page) {
    super(page);
    this.productCards = page.getByTestId('product-card');
    this.cartStatus = page.getByTestId('cart-status');
  }

  card(productName: string): Locator {
    return this.productCards.filter({ has: this.page.getByRole('heading', { name: productName, exact: true }) });
  }

  addToCartButton(productName: string): Locator {
    return this.card(productName).getByRole('button', { name: `Add to cart: ${productName}` });
  }

  /** Adds a product and waits for the app to confirm it, so the next step never races the API. */
  async addToCart(productName: string, times = 1): Promise<void> {
    for (let i = 0; i < times; i++) {
      const saved = this.page.waitForResponse((r) => r.url().endsWith('/api/cart/items') && r.status() === 201);
      await this.addToCartButton(productName).click();
      await saved;
    }
  }
}
