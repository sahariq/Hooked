import { Router } from 'express';
import { pool } from '../db/pool.js';
import { withTransaction } from '../db/tx.js';
import { asyncHandler, isUuid, isStr, toInt, parsePaging, HttpError } from '../utils.js';
import { requireAdmin } from '../middleware/auth.js';
import { refreshProductRating } from '../services/reviews.js';

// Reviews are added by the shop owner (from Instagram DMs, WhatsApp, etc.) - there is no public
// "write a review" form, so nothing here accepts reviews from anonymous visitors.

const router = Router();
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function serialize(row, admin = false) {
  const out = {
    id: row.id,
    productId: row.product_id,
    productName: row.product_name ?? undefined,
    productSlug: row.product_slug ?? undefined,
    authorName: row.author_name,
    rating: row.rating,
    body: row.body,
    source: row.source,
    reviewedAt: row.reviewed_at,
  };
  if (admin) out.isPublished = row.is_published;
  return out;
}

const SELECT = `
  SELECT r.*, to_char(r.reviewed_at, 'YYYY-MM-DD') AS reviewed_at, p.name AS product_name, p.slug AS product_slug
  FROM reviews r LEFT JOIN products p ON p.id = r.product_id
`;

/** Accepts a product id or slug; null/'' means a review of the whole shop. */
async function resolveProduct(client, value) {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value !== 'string') throw new HttpError(400, 'product must be a product id or slug');
  const { rows } = await client.query(
    `SELECT id FROM products WHERE ${isUuid(value) ? 'id' : 'slug'} = $1`, [value]
  );
  if (!rows[0]) throw new HttpError(400, `No product "${value}"`);
  return rows[0].id;
}

function parseFields(b, { partial }) {
  const out = {};
  if (!partial || b.authorName !== undefined) {
    if (!isStr(b.authorName, 80)) throw new HttpError(400, 'authorName is required (max 80 chars)');
    out.author_name = b.authorName.trim();
  }
  if (!partial || b.rating !== undefined) {
    const r = toInt(b.rating, { min: 1, max: 5 });
    if (r === null) throw new HttpError(400, 'rating must be a whole number from 1 to 5');
    out.rating = r;
  }
  if (!partial || b.body !== undefined) {
    if (!isStr(b.body, 2000)) throw new HttpError(400, 'body is required (max 2000 chars)');
    out.body = b.body.trim();
  }
  if (b.source !== undefined) {
    if (b.source !== null && !isStr(b.source, 40)) throw new HttpError(400, 'source must be up to 40 chars');
    out.source = b.source ? b.source.trim().toLowerCase() : null;
  }
  if (b.reviewedAt !== undefined) {
    if (typeof b.reviewedAt !== 'string' || !DATE_RE.test(b.reviewedAt)) throw new HttpError(400, 'reviewedAt must be YYYY-MM-DD');
    out.reviewed_at = b.reviewedAt;
  }
  if (b.isPublished !== undefined) {
    if (typeof b.isPublished !== 'boolean') throw new HttpError(400, 'isPublished must be true or false');
    out.is_published = b.isPublished;
  }
  return out;
}

// ---------- public ----------

// GET /api/reviews?product=<id|slug>   - published reviews for one product
// GET /api/reviews?shop=true           - published reviews of the shop as a whole
router.get('/', asyncHandler(async (req, res) => {
  const { product, shop } = req.query;
  const { limit, offset } = parsePaging(req.query, { defaultLimit: 20, maxLimit: 100 });
  let where;
  const params = [];
  if (typeof product === 'string' && product) {
    params.push(await resolveProduct(pool, product));
    where = `r.product_id = $1`;
  } else if (shop === 'true') {
    where = 'r.product_id IS NULL';
  } else {
    return res.status(400).json({ error: 'Pass ?product=<id or slug> or ?shop=true' });
  }
  params.push(limit, offset);
  const { rows } = await pool.query(
    `${SELECT} WHERE r.is_published AND ${where}
     ORDER BY r.reviewed_at DESC, r.created_at DESC LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );
  res.json(rows.map((r) => serialize(r)));
}));

// ===== ADMIN =====

// GET /api/reviews/all - every review, including unpublished
router.get('/all', requireAdmin, asyncHandler(async (req, res) => {
  const { limit, offset } = parsePaging(req.query, { defaultLimit: 200, maxLimit: 500 });
  const { rows } = await pool.query(
    `${SELECT} ORDER BY r.reviewed_at DESC, r.created_at DESC LIMIT $1 OFFSET $2`, [limit, offset]
  );
  res.json(rows.map((r) => serialize(r, true)));
}));

// POST /api/reviews  { product?, authorName, rating, body, source?, reviewedAt?, isPublished? }
router.post('/', requireAdmin, asyncHandler(async (req, res) => {
  const b = req.body || {};
  const fields = parseFields(b, { partial: false });
  const row = await withTransaction(async (client) => {
    const productId = await resolveProduct(client, b.product);
    const cols = ['product_id', ...Object.keys(fields)];
    const vals = [productId, ...Object.values(fields)];
    const { rows } = await client.query(
      `INSERT INTO reviews (${cols.join(', ')}) VALUES (${cols.map((_, i) => `$${i + 1}`).join(', ')}) RETURNING id`,
      vals
    );
    await refreshProductRating(client, productId);
    return (await client.query(`${SELECT} WHERE r.id = $1`, [rows[0].id])).rows[0];
  });
  res.status(201).json(serialize(row, true));
}));

// PUT /api/reviews/:id  (any subset of the POST fields)
router.put('/:id', requireAdmin, asyncHandler(async (req, res) => {
  if (!isUuid(req.params.id)) return res.status(404).json({ error: 'Review not found' });
  const b = req.body || {};
  const fields = parseFields(b, { partial: true });
  const row = await withTransaction(async (client) => {
    const before = (await client.query('SELECT product_id FROM reviews WHERE id = $1 FOR UPDATE', [req.params.id])).rows[0];
    if (!before) throw new HttpError(404, 'Review not found');
    if (b.product !== undefined) fields.product_id = await resolveProduct(client, b.product);
    const keys = Object.keys(fields);
    if (keys.length) {
      await client.query(
        `UPDATE reviews SET ${keys.map((k, i) => `${k} = $${i + 2}`).join(', ')} WHERE id = $1`,
        [req.params.id, ...Object.values(fields)]
      );
    }
    const after = (await client.query(`${SELECT} WHERE r.id = $1`, [req.params.id])).rows[0];
    await refreshProductRating(client, before.product_id);
    if (after.product_id !== before.product_id) await refreshProductRating(client, after.product_id);
    return after;
  });
  res.json(serialize(row, true));
}));

// DELETE /api/reviews/:id
router.delete('/:id', requireAdmin, asyncHandler(async (req, res) => {
  if (!isUuid(req.params.id)) return res.status(404).json({ error: 'Review not found' });
  await withTransaction(async (client) => {
    const { rows } = await client.query('DELETE FROM reviews WHERE id = $1 RETURNING product_id', [req.params.id]);
    if (!rows[0]) throw new HttpError(404, 'Review not found');
    await refreshProductRating(client, rows[0].product_id);
  });
  res.status(204).end();
}));

export default router;
