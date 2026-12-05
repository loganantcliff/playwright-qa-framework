import type { APIRequestContext, APIResponse } from '@playwright/test';
import type { Credentials } from '../data/users';
import type { ShippingAddress } from '../data/factories';

/**
 * Thin client over the Demo Shop REST API.
 * Methods return the raw APIResponse so tests decide what to assert
 * (status, headers, body). Pass a token for authenticated calls; when the
 * context is a page's request context, the session cookie works too.
 */
export class ShopApi {
  constructor(
    private readonly request: APIRequestContext,
    private token?: string,
  ) {}

  private get headers(): Record<string, string> {
    return this.token ? { Authorization: `Bearer ${this.token}` } : {};
  }

  withToken(token: string): ShopApi {
    return new ShopApi(this.request, token);
  }

  register(user: Credentials): Promise<APIResponse> {
    return this.request.post('/api/users', { data: user });
  }

  login(user: Credentials): Promise<APIResponse> {
    return this.request.post('/api/auth/login', { data: user });
  }

  /** Logs in and returns a client bound to the new session token. */
  async signIn(user: Credentials): Promise<ShopApi> {
    const res = await this.login(user);
    if (!res.ok()) throw new Error(`Login failed for ${user.email}: ${res.status()} ${await res.text()}`);
    const { token } = (await res.json()) as { token: string };
    return this.withToken(token);
  }

  me(): Promise<APIResponse> {
    return this.request.get('/api/me', { headers: this.headers });
  }

  products(): Promise<APIResponse> {
    return this.request.get('/api/products');
  }

  product(id: number | string): Promise<APIResponse> {
    return this.request.get(`/api/products/${id}`);
  }

  cart(promoCode?: string): Promise<APIResponse> {
    return this.request.get('/api/cart', {
      headers: this.headers,
      params: promoCode ? { promo: promoCode } : undefined,
    });
  }

  addToCart(productId: number, quantity: unknown = 1): Promise<APIResponse> {
    return this.request.post('/api/cart/items', { headers: this.headers, data: { productId, quantity } });
  }

  removeFromCart(productId: number): Promise<APIResponse> {
    return this.request.delete(`/api/cart/items/${productId}`, { headers: this.headers });
  }

  placeOrder(shipping: Partial<ShippingAddress>, promoCode?: string): Promise<APIResponse> {
    return this.request.post('/api/orders', { headers: this.headers, data: { shipping, promoCode } });
  }

  order(id: string): Promise<APIResponse> {
    return this.request.get(`/api/orders/${id}`, { headers: this.headers });
  }
}
