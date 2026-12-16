import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { pool } from '../db/pool.js';
import { withTransaction } from '../db/tx.js';
import { asyncHandler, money, generateOrderNumber, isEmail, isStr, parsePaging, HttpError } from '../utils.js';
import { requireAdmin, optionalAdmin } from '../middleware/auth.js';
import { optionalCustomer } from '../middleware/customerAuth.js';
import { ALL_METHODS, MANUAL_METHODS, manualMethod, manualMethodAvailable, paymentWindowHours } from '../services/paymentConfig.js';
import { cancelOrder } from '../services/orderLifecycle.js';
import { emailEnabled } from '../services/mailer.js';
import {
  sendOrderConfirmationEmail, sendPaymentInstructionsEmail, sendPaymentNotFoundEmail, notifyAdminPaymentClaimed,
} from '../services/email.js';

const router = Router();
const ORDER_STATUSES = ['pending', 'paid', 'in_progress', 'shipped', 'completed', 'cancelled'];
const isManual = (method) => MANUAL_METHODS.includes(method);

// ---------- helpers ----------

/** `full` = includes personal data (name, email, address, notes, payment reference). Public lookups get the redacted view. */
function serializeOrder(row, items = null, full = true) {
  const out = {
    id: row.id,
    orderNumber: row.order_number,
    countryCode: row.country_code,
    subtotal: money(row.subtotal_cents),
    shipping: money(row.shipping_cents),
    total: money(row.total_cents),
    displayCurrency: row.display_currency,
    displayTotal: row.display_total != null ? Number(row.display_total) : null,
    paymentMethod: row.payment_method,
    paymentStatus: row.payment_status,
    paymentDueAt: row.payment_due_at || null,
    paymentClaimedAt: row.payment_claimed_at || null,
    paidAt: row.paid_at || null,
    status: row.status,
    // whether order emails actually go out (false until RESEND_API_KEY is set), so the page never claims an email was sent when it wasn't
    emailUpdates: emailEnabled(),
    createdAt: row.created_at,
    items: items ? items.map((i) => ({
      productId: i.product_id,
      name: i.product_name,
      price: money(i.price_cents),
      color: i.color,
      qty: i.qty,
    })) : undefined,
  };
  // Where to send the money - only while it's still owed (these are the shop's public payment details)
  if (isManual(row.payment_method) && row.payment_status === 'unpaid' && row.status === 'pending') {
    const m = manualMethod(row.payment_method);
    if (m) out.paymentInstructions = { label: m.label, referenceLabel: m.referenceLabel, details: m.details };
  }
  if (full) {
    out.customerName = row.customer_name;
    out.customerEmail = row.customer_email;
    out.shippingAddress = row.shipping_address;
    out.notes = row.notes;
    out.paymentReference = row.payment_reference;
    out.paymentSender = row.payment_sender;
  }
  return out;
}

const orderItems = async (orderId) => (await pool.query('SELECT * FROM order_items WHERE order_id = $1', [orderId])).rows;

const signViewToken = (order) =>
  jwt.sign({ sub: String(order.id), type: 'order_view' }, process.env.JWT_SECRET, { expiresIn: '30d', algorithm: 'HS256' });

/**
 * Who may see an order's personal details (and report a payment for it): admin, the owning customer,
 * or someone holding the order's view token (given at checkout and in the order emails).
 * The old `?email=` shortcut is gone - order id + email isn't a secret (it leaks via links, logs and browser history).
 */
function canAccess(req, row) {
  if (req.admin) return true;
  if (req.customer && row.customer_id != null && String(req.customer.sub) === String(row.customer_id)) return true;
  const token = req.query.token ?? req.body?.token;
  if (typeof token === 'string') {
    try {
      const p = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
      if (p.type === 'order_view' && String(p.sub) === String(row.id)) return true;
    } catch { /* fall through */ }
  }
  return false;
}

/**
 * Keeps only known address fields and ties the address to the country used for shipping price + COD.
 * Previously the address was free-form JSON, so a buyer could pick Pakistan (cheap shipping, COD) and enter a US address.
 */
function normalizeAddress(a, countryCode) {
  if (!a || typeof a !== 'object' || Array.isArray(a)) throw new HttpError(400, 'A valid shippingAddress is required');
  const pick = (k) => (typeof a[k] === 'string' ? a[k].trim().slice(0, 200) : '');
  const claimed = (pick('country') || pick('countryCode')).toUpperCase();
  if (claimed && claimed !== countryCode) {
    throw new HttpError(400, 'The shipping address country must match the country you are shipping to');
  }
  const out = {
    line1: pick('line1'),
    line2: pick('line2'),
    city: pick('city'),
    state: pick('state'),
    zip: pick('zip') || pick('postalCode'),
    phone: pick('phone').slice(0, 30),
    country: countryCode,
  };
  if (!out.line1 || !out.city) throw new HttpError(400, 'Shipping address needs at least a street address and city');
  for (const k of Object.keys(out)) if (!out[k]) delete out[k];
  return out;
}

// ---------- create order ----------
// body: { cartId, customerName, customerEmail, shippingAddress, countryCode, currencyCode, paymentMethod, notes }
router.post('/', optionalCustomer, asyncHandler(async (req, res) => {
  const b = req.body || {};
  const { cartId } = b;
  const customerName = typeof b.customerName === 'string' ? b.customerName.trim() : '';
  const customerEmail = typeof b.customerEmail === 'string' ? b.customerEmail.trim().toLowerCase() : '';
  const countryCode = typeof b.countryCode === 'string' ? b.countryCode.trim().toUpperCase() : '';
  const notes = typeof b.notes === 'string' && b.notes.trim() ? b.notes.trim().slice(0, 1000) : null;

  if ((typeof cartId !== 'string' && typeof cartId !== 'number') || !cartId) return res.status(400).json({ error: 'cartId is required' });
  if (!isStr(customerName, 100)) return res.status(400).json({ error: 'customerName is required (max 100 chars)' });
  if (!isEmail(customerEmail)) return res.status(400).json({ error: 'A valid customerEmail is required' });
  if (!isStr(countryCode, 3)) return res.status(400).json({ error: 'countryCode is required' });
  const shippingAddress = normalizeAddress(b.shippingAddress, countryCode);

  const method = b.paymentMethod;
  if (!ALL_METHODS.includes(method)) {
    return res.status(400).json({ error: `paymentMethod must be one of: ${ALL_METHODS.join(', ')}` });
  }
  if (isManual(method) && !manualMethodAvailable(method, countryCode)) {
    return res.status(400).json({ error: 'That payment method is not available for this country' });
  }

  const { order, items } = await withTransaction(async (client) => {
    // Lock the cart row so a double-click / two tabs can't turn the same cart into two orders
    const cart = await client.query('SELECT id FROM carts WHERE id = $1 FOR UPDATE', [cartId]);
    if (!cart.rows[0]) throw new HttpError(404, 'Cart not found');

    const country = (await client.query('SELECT * FROM countries WHERE code = $1', [countryCode])).rows[0];
    if (!country) throw new HttpError(400, "We don't currently ship to that country");
    if (method === 'cod' && !country.cod_available) throw new HttpError(400, 'Cash on Delivery is not available for this country');

    // Lock the product rows too (ordered by id -> no deadlocks) so stock can't be oversold by concurrent checkouts
    const itemsRes = await client.query(
      `SELECT ci.product_id, ci.color, ci.qty, p.name, p.price_cents, p.is_active, p.stock
       FROM cart_items ci JOIN products p ON p.id = ci.product_id
       WHERE ci.cart_id = $1
       ORDER BY ci.product_id, ci.color
       FOR UPDATE OF p`,
      [cartId]
    );
    const lines = itemsRes.rows;
    if (lines.length === 0) throw new HttpError(400, 'Cart is empty');

    const needed = new Map(); // product_id -> total qty across colours
    for (const l of lines) {
      if (!l.is_active) throw new HttpError(409, `"${l.name}" is no longer available`);
      needed.set(l.product_id, (needed.get(l.product_id) || 0) + l.qty);
    }
    for (const [productId, qty] of needed) {
      const l = lines.find((x) => x.product_id === productId);
      if (l.stock < qty) throw new HttpError(409, `Only ${l.stock} of "${l.name}" left in stock`);
    }

    // Prices always come from the database, never from the client
    const subtotalCents = lines.reduce((sum, l) => sum + l.price_cents * l.qty, 0);
    const shippingCents = country.shipping_flat_cents;
    const totalCents = subtotalCents + shippingCents;

    // snapshot the display-currency total for the receipt (fixed rate table)
    let displayCurrency = (typeof b.currencyCode === 'string' && b.currencyCode.trim().toUpperCase().slice(0, 5)) || country.default_currency;
    let displayTotal = null;
    const rate = (await client.query('SELECT rate_to_pkr FROM currency_rates WHERE code = $1', [displayCurrency])).rows[0];
    if (rate) displayTotal = Number((totalCents / 100 / Number(rate.rate_to_pkr)).toFixed(2));
    else displayCurrency = 'PKR';

    const order = (await client.query(
      `INSERT INTO orders (
         order_number, customer_id, customer_name, customer_email, shipping_address, country_code,
         subtotal_cents, shipping_cents, total_cents, display_currency, display_total,
         payment_method, payment_status, status, notes, payment_due_at
       )
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,'unpaid','pending',$13,
               CASE WHEN $14::boolean THEN now() + make_interval(secs => $15::double precision) END)
       RETURNING *`,
      [
        generateOrderNumber(), req.customer?.sub || null, customerName, customerEmail, JSON.stringify(shippingAddress), countryCode,
        subtotalCents, shippingCents, totalCents, displayCurrency, displayTotal,
        method, notes, isManual(method), paymentWindowHours() * 3600,
      ]
    )).rows[0];

    for (const l of lines) {
      await client.query(
        `INSERT INTO order_items (order_id, product_id, product_name, price_cents, color, qty) VALUES ($1,$2,$3,$4,$5,$6)`,
        [order.id, l.product_id, l.name, l.price_cents, l.color, l.qty]
      );
    }
    for (const [productId, qty] of needed) {
      await client.query('UPDATE products SET stock = stock - $1, updated_at = now() WHERE id = $2', [qty, productId]);
    }
    await client.query('DELETE FROM cart_items WHERE cart_id = $1', [cartId]);

    return { order, items: lines.map((l) => ({ product_id: l.product_id, product_name: l.name, price_cents: l.price_cents, color: l.color, qty: l.qty })) };
  });

  const viewToken = signViewToken(order);
  const send = method === 'cod' ? sendOrderConfirmationEmail : sendPaymentInstructionsEmail;
  send(order, items, viewToken).catch((err) => console.error('Failed to send order email', err));

  // viewToken: pass as ?token= to GET /api/orders/:id to see full details and report the payment
  res.status(201).json({ ...serializeOrder(order, items), viewToken });
}));

// ---------- customer reports their Easypaisa / bank payment ----------
// POST /api/orders/:id/payment-claim  { reference, sender?, token? }
router.post('/:id/payment-claim', optionalAdmin, optionalCustomer, asyncHandler(async (req, res) => {
  const reference = typeof req.body?.reference === 'string' ? req.body.reference.trim() : '';
  const sender = typeof req.body?.sender === 'string' && req.body.sender.trim() ? req.body.sender.trim().slice(0, 100) : null;
  if (!/^[A-Za-z0-9][A-Za-z0-9 \-_/#.]{3,63}$/.test(reference)) {
    return res.status(400).json({ error: 'Please enter the transaction ID exactly as shown in your receipt (4-64 letters/numbers)' });
  }

  const current = (await pool.query('SELECT * FROM orders WHERE id = $1', [req.params.id])).rows[0];
  if (!current || !canAccess(req, current)) return res.status(404).json({ error: 'Order not found' });

  let rows;
  try {
    ({ rows } = await pool.query(
      `UPDATE orders SET payment_reference = $2, payment_sender = $3, payment_claimed_at = now(), updated_at = now()
       WHERE id = $1 AND payment_method = ANY($4::text[]) AND payment_status = 'unpaid' AND status = 'pending'
       RETURNING *`,
      [req.params.id, reference, sender, MANUAL_METHODS]
    ));
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'This transaction ID has already been used for another order' });
    throw err;
  }
  if (!rows[0]) return res.status(409).json({ error: 'This order is not waiting for a payment' });

  notifyAdminPaymentClaimed(rows[0]).catch((err) => console.error('Failed to notify admin of payment claim', err));
  res.json(serializeOrder(rows[0], await orderItems(rows[0].id)));
}));

// ---------- public / customer lookup ----------
// GET /api/orders/:id  (?token=<viewToken> to see personal details)
router.get('/:id', optionalAdmin, optionalCustomer, asyncHandler(async (req, res) => {
  const order = (await pool.query('SELECT * FROM orders WHERE id = $1', [req.params.id])).rows[0];
  if (!order) return res.status(404).json({ error: 'Order not found' });
  res.json(serializeOrder(order, await orderItems(order.id), canAccess(req, order)));
}));

// ===== ADMIN =====

// GET /api/orders?status=paid&awaiting=payment&limit=100&offset=0
router.get('/', requireAdmin, asyncHandler(async (req, res) => {
  const { status, awaiting } = req.query;
  if (status !== undefined && !ORDER_STATUSES.includes(status)) {
    return res.status(400).json({ error: `status must be one of: ${ORDER_STATUSES.join(', ')}` });
  }
  const { limit, offset } = parsePaging(req.query);

  const params = [];
  const where = [];
  if (status) {
    params.push(status);
    where.push(`status = $${params.length}`);
  }
  // customers who say they've paid and are waiting for you to check
  if (awaiting === 'payment') where.push(`payment_claimed_at IS NOT NULL AND payment_status = 'unpaid' AND status = 'pending'`);
  params.push(limit, offset);
  const sql = `SELECT o.*, (SELECT COALESCE(SUM(qty), 0) FROM order_items WHERE order_id = o.id)::int AS item_count
               FROM orders o ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
               ORDER BY created_at DESC LIMIT $${params.length - 1} OFFSET $${params.length}`;

  const { rows } = await pool.query(sql, params);
  res.json(rows.map((r) => ({ ...serializeOrder(r), itemCount: r.item_count })));
}));

// POST /api/orders/:id/confirm-payment  (admin: the money is in your account)
router.post('/:id/confirm-payment', requireAdmin, asyncHandler(async (req, res) => {
  const { rows } = await pool.query(
    `UPDATE orders SET payment_status = 'paid', paid_at = now(), status = 'paid', updated_at = now()
     WHERE id = $1 AND payment_method = ANY($2::text[]) AND payment_status = 'unpaid' AND status = 'pending'
     RETURNING *`,
    [req.params.id, MANUAL_METHODS]
  );
  if (!rows[0]) return res.status(409).json({ error: 'This order is not waiting for an Easypaisa / bank payment' });
  const items = await orderItems(rows[0].id);
  sendOrderConfirmationEmail(rows[0], items, signViewToken(rows[0])).catch((err) => console.error('Failed to send order confirmation email', err));
  res.json(serializeOrder(rows[0], items));
}));

// POST /api/orders/:id/reject-payment  (admin: you couldn't find the money)
// Clears the customer's claim so they can correct it, and gives them at least 24h more before the order is released.
router.post('/:id/reject-payment', requireAdmin, asyncHandler(async (req, res) => {
  const { rows } = await pool.query(
    `UPDATE orders SET payment_reference = NULL, payment_sender = NULL, payment_claimed_at = NULL,
            payment_due_at = GREATEST(payment_due_at, now() + interval '24 hours'), updated_at = now()
     WHERE id = $1 AND payment_method = ANY($2::text[]) AND payment_status = 'unpaid' AND status = 'pending'
       AND payment_claimed_at IS NOT NULL
     RETURNING *`,
    [req.params.id, MANUAL_METHODS]
  );
  if (!rows[0]) return res.status(409).json({ error: 'This order has no payment waiting to be checked' });
  sendPaymentNotFoundEmail(rows[0], signViewToken(rows[0])).catch((err) => console.error('Failed to send payment-not-found email', err));
  res.json(serializeOrder(rows[0]));
}));

// PATCH /api/orders/:id/status  (admin)
router.patch('/:id/status', requireAdmin, asyncHandler(async (req, res) => {
  const { status } = req.body || {};
  if (!ORDER_STATUSES.includes(status)) return res.status(400).json({ error: `status must be one of: ${ORDER_STATUSES.join(', ')}` });

  if (status === 'cancelled') {
    await cancelOrder(req.params.id); // restocks items
  } else {
    // The "not cancelled" check lives in the UPDATE itself, so a cancel landing at the same moment
    // can't be overwritten (which would ship items that were already put back in stock).
    const upd = await pool.query(
      `UPDATE orders SET status = $1::text,
              -- cash-on-delivery is paid when delivered
              payment_status = CASE WHEN $1::text = 'completed' AND payment_method = 'cod' THEN 'paid' ELSE payment_status END,
              paid_at = CASE WHEN $1::text = 'completed' AND payment_method = 'cod' AND paid_at IS NULL THEN now() ELSE paid_at END,
              updated_at = now()
       WHERE id = $2 AND status <> 'cancelled'`,
      [status, req.params.id]
    );
    if (upd.rowCount === 0) {
      const exists = await pool.query('SELECT 1 FROM orders WHERE id = $1', [req.params.id]);
      if (!exists.rows[0]) return res.status(404).json({ error: 'Order not found' });
      // Un-cancelling would need stock re-reserved; create a new order instead.
      return res.status(409).json({ error: 'A cancelled order cannot be reopened' });
    }
  }
  const { rows } = await pool.query('SELECT * FROM orders WHERE id = $1', [req.params.id]);
  if (!rows[0]) return res.status(404).json({ error: 'Order not found' });
  res.json(serializeOrder(rows[0]));
}));

export default router;
