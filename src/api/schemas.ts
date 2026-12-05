import { z } from 'zod';

// Contract schemas: API tests validate response shape, not just status codes,
// so a renamed or retyped field fails fast instead of breaking the UI later.

export const ProductSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().min(1),
  price: z.number().int().nonnegative(),
  stock: z.number().int().nonnegative(),
});

export const CartLineSchema = z.object({
  productId: z.number().int(),
  name: z.string(),
  unitPrice: z.number().int(),
  quantity: z.number().int().positive(),
  lineTotal: z.number().int(),
});

export const PricedCartSchema = z.object({
  lines: z.array(CartLineSchema),
  subtotal: z.number().int(),
  discount: z.number().int(),
  shipping: z.number().int(),
  tax: z.number().int(),
  total: z.number().int(),
});

export const OrderSchema = PricedCartSchema.extend({
  id: z.string().regex(/^\d+$/),
  email: z.email(),
  status: z.literal('CONFIRMED'),
  createdAt: z.iso.datetime(),
  shippingAddress: z.object({ fullName: z.string(), address: z.string(), zip: z.string() }),
});

export const ErrorSchema = z.object({
  error: z.string(),
  fields: z.record(z.string(), z.string()).optional(),
});

export type Product = z.infer<typeof ProductSchema>;
export type PricedCart = z.infer<typeof PricedCartSchema>;
export type Order = z.infer<typeof OrderSchema>;
