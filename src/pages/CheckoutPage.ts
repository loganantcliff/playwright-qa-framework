import type { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';
import type { ShippingAddress } from '../data/factories';

type Field = 'fullName' | 'address' | 'zip' | 'promoCode';

export class CheckoutPage extends BasePage {
  readonly path = '/checkout';
  readonly fullName: Locator;
  readonly address: Locator;
  readonly zip: Locator;
  readonly promoCode: Locator;
  readonly placeOrderButton: Locator;
  readonly formError: Locator;

  constructor(page: Page) {
    super(page);
    this.fullName = page.getByLabel('Full name');
    this.address = page.getByLabel('Street address');
    this.zip = page.getByLabel('ZIP code');
    this.promoCode = page.getByLabel('Promo code (optional)');
    this.placeOrderButton = page.getByRole('button', { name: 'Place order' });
    this.formError = page.getByTestId('form-error');
  }

  fieldError(field: Field): Locator {
    return this.page.getByTestId(`error-${field}`);
  }

  async fill(address: Partial<ShippingAddress>, promoCode?: string): Promise<void> {
    if (address.fullName !== undefined) await this.fullName.fill(address.fullName);
    if (address.address !== undefined) await this.address.fill(address.address);
    if (address.zip !== undefined) await this.zip.fill(address.zip);
    if (promoCode !== undefined) await this.promoCode.fill(promoCode);
  }

  async placeOrder(address: Partial<ShippingAddress>, promoCode?: string): Promise<void> {
    await this.fill(address, promoCode);
    await this.placeOrderButton.click();
  }
}
