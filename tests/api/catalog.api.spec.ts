import { test, expect } from '../../src/fixtures';
import { ProductSchema } from '../../src/api/schemas';
import { products } from '../../src/data/factories';

test.describe('Catalog API', () => {
  test('lists products that match the contract', { tag: '@smoke' }, async ({ api }) => {
    const res = await api.products();

    expect(res.status()).toBe(200);
    await expect(res).toMatchSchema(ProductSchema.array().min(1));
    const list = await res.json();
    expect(new Set(list.map((p: { id: number }) => p.id)).size).toBe(list.length); // IDs are unique
  });

  test('returns a single product by ID', { tag: '@regression' }, async ({ api }) => {
    const res = await api.product(products.backpack.id);

    expect(res.status()).toBe(200);
    expect(await res.json()).toMatchObject({ name: products.backpack.name, price: products.backpack.price });
  });

  for (const id of ['999', '0', 'abc']) {
    test(`unknown product ID "${id}" returns 404`, { tag: '@regression' }, async ({ api }) => {
      expect((await api.product(id)).status()).toBe(404);
    });
  }
});
