import type { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class CartPage extends BasePage {
  readonly path = '/cart';
  readonly lines: Locator;
  readonly emptyMessage: Locator;
  readonly subtotal: Locator;
  readonly shipping: Locator;
  readonly tax: Locator;
  readonly total: Locator;
  readonly checkoutLink: Locator;

  constructor(page: Page) {
    super(page);
    this.lines = page.getByTestId('cart-line');
    this.emptyMessage = page.getByTestId('empty-cart');
    this.subtotal = page.getByTestId('subtotal');
    this.shipping = page.getByTestId('shipping');
    this.tax = page.getByTestId('tax');
    this.total = page.getByTestId('total');
    this.checkoutLink = page.getByRole('link', { name: 'Proceed to checkout' });
  }

  line(productName: string): Locator {
    return this.lines.filter({ hasText: productName });
  }

  quantityOf(productName: string): Locator {
    return this.line(productName).getByTestId('line-qty');
  }

  async remove(productName: string): Promise<void> {
    await this.page.getByRole('button', { name: `Remove ${productName}` }).click();
  }

  async proceedToCheckout(): Promise<void> {
    await this.checkoutLink.click();
  }
}
