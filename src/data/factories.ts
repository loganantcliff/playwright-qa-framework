import { randomUUID } from 'node:crypto';
import type { Credentials } from './users';

export type ShippingAddress = { fullName: string; address: string; zip: string };

/** A unique, valid account. Unique emails keep parallel workers isolated. */
export function buildUser(overrides: Partial<Credentials> = {}): Credentials {
  return {
    email: `qa+${randomUUID().slice(0, 8)}@example.com`,
    password: 'Str0ngPass!',
    ...overrides,
  };
}

/** A valid shipping address; override single fields to build negative cases. */
export function buildAddress(overrides: Partial<ShippingAddress> = {}): ShippingAddress {
  return {
    fullName: 'Jordan Tester',
    address: '100 Quality Way',
    zip: '30097',
    ...overrides,
  };
}

/** Catalog IDs, named so tests read as business scenarios rather than magic numbers. */
export const products = {
  backpack: { id: 1, name: 'Canvas Backpack', price: 4999 },
  waterBottle: { id: 2, name: 'Steel Water Bottle', price: 1999 },
  mouse: { id: 3, name: 'Wireless Mouse', price: 2499 },
  deskLamp: { id: 4, name: 'Desk Lamp', price: 3499 },
  notebookSet: { id: 5, name: 'Notebook Set', price: 899 },
  headphones: { id: 6, name: 'Noise-Cancelling Headphones', price: 12999 }, // out of stock
} as const;
