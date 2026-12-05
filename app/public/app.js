// Shared helpers for the Demo Shop pages.
const money = (cents) => `$${(cents / 100).toFixed(2)}`;

async function api(path, options = {}) {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    ...options,
  });
  const body = res.status === 204 ? null : await res.json();
  if (res.status === 401 && !location.pathname.startsWith('/login')) {
    location.href = '/login';
  }
  return { ok: res.ok, status: res.status, body };
}

async function renderHeader() {
  const nav = document.querySelector('[data-testid="nav"]');
  if (!nav) return;
  const me = await api('/api/me');
  if (!me.ok) return;
  nav.innerHTML = `
    <a href="/products">Products</a>
    <a href="/cart" data-testid="nav-cart">Cart</a>
    <span data-testid="user-email">${me.body.email}</span>
    <button type="button" data-testid="logout">Log out</button>`;
  nav.querySelector('[data-testid="logout"]').addEventListener('click', async () => {
    await api('/api/auth/logout', { method: 'POST' });
    location.href = '/login';
  });
}

function renderTotals(container, cart) {
  container.innerHTML = `
    <dl class="totals">
      <dt>Subtotal</dt><dd data-testid="subtotal">${money(cart.subtotal)}</dd>
      ${cart.discount ? `<dt>Discount</dt><dd data-testid="discount">-${money(cart.discount)}</dd>` : ''}
      <dt>Shipping</dt><dd data-testid="shipping">${cart.shipping === 0 ? 'Free' : money(cart.shipping)}</dd>
      <dt>Tax</dt><dd data-testid="tax">${money(cart.tax)}</dd>
      <dt>Total</dt><dd data-testid="total"><strong>${money(cart.total)}</strong></dd>
    </dl>`;
}
