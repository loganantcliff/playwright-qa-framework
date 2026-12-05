/**
 * Seeded accounts that exist on every fresh start of the demo app.
 * Tests that change state (cart, orders) should use a fresh user from the
 * `customer` fixture instead, so parallel tests never share data.
 */
export const seededUsers = {
  standard: { email: 'demo@example.com', password: 'Password123!' },
  locked: { email: 'locked@example.com', password: 'Password123!' },
} as const;

export type Credentials = { email: string; password: string };
