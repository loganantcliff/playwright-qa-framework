import type { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class OrderConfirmationPage extends BasePage {
  readonly path = '/order';
  readonly orderId: Locator;
  readonly status: Locator;
  readonly total: Locator;

  constructor(page: Page) {
    super(page);
    this.orderId = page.getByTestId('order-id');
    this.status = page.getByTestId('order-status');
    this.total = page.getByTestId('total');
  }
}
