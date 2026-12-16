import { pool } from '../db/pool.js';
import { withTransaction } from '../db/tx.js';
import { MANUAL_METHODS } from './paymentConfig.js';

/**
 * Cancels an order exactly once and returns its items to stock.
 * Safe to call repeatedly (double clicks, the expiry job): only the first call changes anything.
 *
 * `onlyIfUnpaid`: used by the expiry job, so an order the admin confirms (or the customer claims)
 * at the same moment is never cancelled out from under them. The condition is checked inside the UPDATE.
 */
export async function cancelOrder(orderId, { paymentStatus = null, onlyIfUnpaid = false } = {}) {
  return withTransaction(async (client) => {
    // Lock product rows in id order first - the same order checkout uses - so cancel and checkout can't deadlock
    await client.query(
      `SELECT id FROM products
       WHERE id IN (SELECT product_id FROM order_items WHERE order_id = $1)
       ORDER BY id FOR UPDATE`,
      [orderId]
    );
    const { rows } = await client.query(
      `UPDATE orders SET status = 'cancelled', payment_status = COALESCE($2, payment_status), updated_at = now()
       WHERE id = $1 AND status <> 'cancelled'
         ${onlyIfUnpaid ? "AND status = 'pending' AND payment_status = 'unpaid' AND payment_claimed_at IS NULL" : ''}
       RETURNING id`,
      [orderId, paymentStatus]
    );
    if (!rows[0]) return false;
    await client.query(
      `UPDATE products p SET stock = p.stock + oi.total, updated_at = now()
       FROM (SELECT product_id, SUM(qty) AS total FROM order_items WHERE order_id = $1 GROUP BY product_id) oi
       WHERE p.id = oi.product_id`,
      [orderId]
    );
    return true;
  });
}

/**
 * Releases stock held by Easypaisa / bank-transfer orders that passed their payment deadline
 * without the customer submitting a transaction ID. Orders where the customer DID submit one
 * wait for you to check your account and confirm or reject in the admin.
 */
export async function expireUnpaidOrders() {
  const { rows } = await pool.query(
    `SELECT id FROM orders
     WHERE status = 'pending' AND payment_status = 'unpaid'
       AND payment_method = ANY($1::text[])
       AND payment_claimed_at IS NULL
       AND payment_due_at < now()
     ORDER BY payment_due_at
     LIMIT 100`,
    [MANUAL_METHODS]
  );
  let cancelled = 0;
  for (const { id } of rows) {
    if (await cancelOrder(id, { paymentStatus: 'expired', onlyIfUnpaid: true })) cancelled += 1;
  }
  return cancelled;
}

/** Runs the expiry check every 10 minutes (and once shortly after boot). */
export function startOrderExpiry() {
  const run = async () => {
    try {
      const n = await expireUnpaidOrders();
      if (n > 0) console.log(`Released ${n} unpaid order(s) back to stock`);
    } catch (err) {
      console.error('Order expiry job failed', err);
    }
  };
  setTimeout(run, 30_000).unref();
  setInterval(run, 10 * 60 * 1000).unref();
}
