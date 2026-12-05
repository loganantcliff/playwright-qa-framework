import { test, expect } from '../../src/fixtures';
import { ErrorSchema } from '../../src/api/schemas';
import { buildUser } from '../../src/data/factories';
import { seededUsers } from '../../src/data/users';

test.describe('Auth API', () => {
  test('login returns a token and an HttpOnly session cookie', { tag: '@smoke' }, async ({ api }) => {
    const res = await api.login(seededUsers.standard);

    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.token).toMatch(/^[0-9a-f-]{36}$/);
    expect(body.email).toBe(seededUsers.standard.email);
    expect(res.headers()['set-cookie']).toContain('HttpOnly');
  });

  test('a new user can register and log in', { tag: '@smoke' }, async ({ api }) => {
    const user = buildUser();

    expect((await api.register(user)).status()).toBe(201);
    const authed = await api.signIn(user);
    const me = await authed.me();

    expect(me.status()).toBe(200);
    expect(await me.json()).toEqual({ email: user.email });
  });

  test('emails are case-insensitive', { tag: '@regression' }, async ({ api }) => {
    const res = await api.login({ ...seededUsers.standard, email: 'DEMO@Example.com' });
    expect(res.status()).toBe(200);
  });

  const badLogins = [
    { name: 'wrong password', creds: { ...seededUsers.standard, password: 'nope-nope' }, status: 401 },
    { name: 'unknown user', creds: { email: 'ghost@example.com', password: 'Password123!' }, status: 401 },
    { name: 'locked account', creds: seededUsers.locked, status: 403 },
  ];
  for (const { name, creds, status } of badLogins) {
    test(`login fails with ${status}: ${name}`, { tag: '@regression' }, async ({ api }) => {
      const res = await api.login(creds);
      expect(res.status()).toBe(status);
      await expect(res).toMatchSchema(ErrorSchema);
    });
  }

  const badRegistrations = [
    {
      name: 'invalid email',
      data: { email: 'not-an-email', password: 'Str0ngPass!' },
      error: 'A valid email is required',
    },
    { name: 'missing email', data: { password: 'Str0ngPass!' }, error: 'A valid email is required' },
    {
      name: 'short password',
      data: { email: 'short@example.com', password: 'abc' },
      error: 'Password must be at least 8 characters',
    },
  ];
  for (const { name, data, error } of badRegistrations) {
    test(`registration is rejected: ${name}`, { tag: '@regression' }, async ({ request }) => {
      const res = await request.post('/api/users', { data });
      expect(res.status()).toBe(400);
      expect((await res.json()).error).toBe(error);
    });
  }

  test('registering an existing email returns 409', { tag: '@regression' }, async ({ api }) => {
    const res = await api.register(seededUsers.standard);
    expect(res.status()).toBe(409);
  });

  test('protected endpoints require authentication', { tag: '@regression' }, async ({ api }) => {
    for (const res of [await api.me(), await api.cart(), await api.order('1001')]) {
      expect(res.status(), `${res.url()} should require auth`).toBe(401);
    }
  });

  test('a token stops working after logout', { tag: '@regression' }, async ({ request, customer }) => {
    expect((await customer.api.me()).status()).toBe(200);
    const token = (await (await customer.api.login(customer.credentials)).json()).token as string;
    const session = customer.api.withToken(token);

    await request.post('/api/auth/logout', { headers: { Authorization: `Bearer ${token}` } });

    expect((await session.me()).status()).toBe(401);
  });
});
