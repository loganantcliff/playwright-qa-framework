// Demo Shop: a small, self-contained app under test.
// It exists so the test suite never depends on a third-party site being up.
// State is in memory and resets on restart. Not production code.

const express = require('express');
const crypto = require('node:crypto');
const path = require('node:path');

const PORT = Number(process.env.PORT) || 3000;

const PRODUCTS = [
  { id: 1, name: 'Canvas Backpack', price: 4999, stock: 12 },
  { id: 2, name: 'Steel Water Bottle', price: 1999, stock: 40 },
  { id: 3, name: 'Wireless Mouse', price: 2499, stock: 25 },
  { id: 4, name: 'Desk Lamp', price: 3499, stock: 8 },
  { id: 5, name: 'Notebook Set', price: 899, stock: 100 },
  { id: 6, name: 'Noise-Cancelling Headphones', price: 12999, stock: 0 },
];

const RULES = {
  freeShippingThreshold: 5000, // cents
  shippingFee: 599,
  taxRate: 0.08,
  promoCodes: { SAVE10: 0.1 },
};

const users = new Map(); // email -> { email, passwordHash, locked }
const sessions = new Map(); // token -> email
const carts = new Map(); // email -> Map(productId -> qty)
const orders = new Map(); // id -> order
let orderSeq = 1000;

const hash = (s) => crypto.createHash('sha256').update(s).digest('hex');

function addUser(email, password, locked = false) {
  users.set(email.toLowerCase(), { email: email.toLowerCase(), passwordHash: hash(password), locked });
}
addUser('demo@example.com', 'Password123!');
addUser('locked@example.com', 'Password123!', true);

function priceCart(items, promoCode) {
  const lines = items.map(({ productId, quantity }) => {
    const p = PRODUCTS.find((x) => x.id === productId);
    return { productId, name: p.name, unitPrice: p.price, quantity, lineTotal: p.price * quantity };
  });
  const subtotal = lines.reduce((sum, l) => sum + l.lineTotal, 0);
  const discountRate = promoCode ? RULES.promoCodes[promoCode.toUpperCase()] || 0 : 0;
  const discount = Math.round(subtotal * discountRate);
  const discounted = subtotal - discount;
  const shipping = subtotal === 0 || discounted >= RULES.freeShippingThreshold ? 0 : RULES.shippingFee;
  const tax = Math.round(discounted * RULES.taxRate);
  return { lines, subtotal, discount, shipping, tax, total: discounted + shipping + tax };
}

const app = express();
app.use(express.json());

// ---- auth helpers ----
function readToken(req) {
  const header = req.get('authorization') || '';
  if (header.startsWith('Bearer ')) return header.slice(7);
  const cookie = (req.get('cookie') || '')
    .split(';')
    .map((c) => c.trim())
    .find((c) => c.startsWith('sid='));
  return cookie ? cookie.slice(4) : null;
}
function requireAuth(req, res, next) {
  const email = sessions.get(readToken(req));
  if (!email) return res.status(401).json({ error: 'Authentication required' });
  req.user = email;
  next();
}
function cartItems(email) {
  const cart = carts.get(email) || new Map();
  return [...cart.entries()].map(([productId, quantity]) => ({ productId, quantity }));
}

// ---- API ----
app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

app.post('/api/users', (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== 'string' || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return res.status(400).json({ error: 'A valid email is required' });
  }
  if (typeof password !== 'string' || password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters' });
  }
  if (users.has(email.toLowerCase())) return res.status(409).json({ error: 'Email already registered' });
  addUser(email, password);
  res.status(201).json({ email: email.toLowerCase() });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  const user = users.get(String(email || '').toLowerCase());
  if (!user || user.passwordHash !== hash(String(password || ''))) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }
  if (user.locked) return res.status(403).json({ error: 'This account is locked' });
  const token = crypto.randomUUID();
  sessions.set(token, user.email);
  res.set('Set-Cookie', `sid=${token}; Path=/; HttpOnly; SameSite=Lax`);
  res.json({ token, email: user.email });
});

app.post('/api/auth/logout', (req, res) => {
  sessions.delete(readToken(req));
  res.set('Set-Cookie', 'sid=; Path=/; Max-Age=0');
  res.status(204).end();
});

app.get('/api/me', requireAuth, (req, res) => res.json({ email: req.user }));

app.get('/api/products', (_req, res) => res.json(PRODUCTS));
app.get('/api/products/:id', (req, res) => {
  const p = PRODUCTS.find((x) => x.id === Number(req.params.id));
  if (!p) return res.status(404).json({ error: 'Product not found' });
  res.json(p);
});

app.get('/api/cart', requireAuth, (req, res) => {
  res.json(priceCart(cartItems(req.user), req.query.promo));
});

app.post('/api/cart/items', requireAuth, (req, res) => {
  const { productId, quantity = 1 } = req.body || {};
  const product = PRODUCTS.find((x) => x.id === productId);
  if (!product) return res.status(404).json({ error: 'Product not found' });
  if (!Number.isInteger(quantity) || quantity < 1) {
    return res.status(400).json({ error: 'Quantity must be a positive whole number' });
  }
  const cart = carts.get(req.user) || new Map();
  const next = (cart.get(productId) || 0) + quantity;
  if (next > product.stock) return res.status(409).json({ error: 'Not enough stock' });
  cart.set(productId, next);
  carts.set(req.user, cart);
  res.status(201).json(priceCart(cartItems(req.user)));
});

app.delete('/api/cart/items/:productId', requireAuth, (req, res) => {
  const cart = carts.get(req.user);
  if (cart) cart.delete(Number(req.params.productId));
  res.json(priceCart(cartItems(req.user)));
});

app.post('/api/orders', requireAuth, (req, res) => {
  const { shipping = {}, promoCode } = req.body || {};
  const errors = {};
  if (!shipping.fullName || !String(shipping.fullName).trim()) errors.fullName = 'Full name is required';
  if (!shipping.address || !String(shipping.address).trim()) errors.address = 'Address is required';
  if (!/^\d{5}$/.test(String(shipping.zip || ''))) errors.zip = 'ZIP code must be 5 digits';
  if (Object.keys(errors).length) return res.status(400).json({ error: 'Validation failed', fields: errors });

  const items = cartItems(req.user);
  if (!items.length) return res.status(400).json({ error: 'Cart is empty' });
  if (promoCode && !RULES.promoCodes[String(promoCode).toUpperCase()]) {
    return res.status(400).json({ error: 'Invalid promo code', fields: { promoCode: 'Invalid promo code' } });
  }

  for (const { productId, quantity } of items) {
    const product = PRODUCTS.find((x) => x.id === productId);
    if (quantity > product.stock) return res.status(409).json({ error: `${product.name} is out of stock` });
  }
  // Stock is intentionally not decremented, so parallel test runs never starve each other.

  const order = {
    id: String(++orderSeq),
    email: req.user,
    status: 'CONFIRMED',
    createdAt: new Date().toISOString(),
    ...priceCart(items, promoCode),
    shippingAddress: { fullName: shipping.fullName.trim(), address: shipping.address.trim(), zip: shipping.zip },
  };
  orders.set(order.id, order);
  carts.delete(req.user);
  res.status(201).json(order);
});

app.get('/api/orders/:id', requireAuth, (req, res) => {
  const order = orders.get(req.params.id);
  // Return 404 (not 403) for other users' orders so IDs can't be probed.
  if (!order || order.email !== req.user) return res.status(404).json({ error: 'Order not found' });
  res.json(order);
});

app.use(express.static(path.join(__dirname, 'public'), { extensions: ['html'] }));

app.listen(PORT, () => console.log(`Demo Shop running at http://localhost:${PORT}`));
