// Bulk-loads reviews from a JSON file:  npm run import:reviews -- path/to/reviews.json
//
// The file is an array of:
//   { "product": "strawberry-keychain",   // product slug, or omit / null for a review of the whole shop
//     "authorName": "Ayesha K.",
//     "rating": 5,
//     "body": "So cute, my daughter loves it!",
//     "source": "instagram",               // optional
//     "reviewedAt": "2026-11-02" }         // optional, defaults to today
//
// Re-running the same file is safe: a review with the same product, author and text is skipped.
import 'dotenv/config';
import { readFileSync } from 'node:fs';
import { pool } from './pool.js';
import { withTransaction } from './tx.js';
import { refreshProductRating } from '../services/reviews.js';

const file = process.argv[2];
if (!file) {
  console.error('Usage: npm run import:reviews -- path/to/reviews.json');
  process.exit(1);
}

const reviews = JSON.parse(readFileSync(file, 'utf8'));
if (!Array.isArray(reviews)) throw new Error('The file must contain a JSON array of reviews');

const problems = [];
reviews.forEach((r, i) => {
  const where = `#${i + 1}${r.authorName ? ` (${r.authorName})` : ''}`;
  if (typeof r.authorName !== 'string' || !r.authorName.trim()) problems.push(`${where}: authorName is required`);
  if (!Number.isInteger(r.rating) || r.rating < 1 || r.rating > 5) problems.push(`${where}: rating must be 1-5`);
  if (typeof r.body !== 'string' || !r.body.trim()) problems.push(`${where}: body is required`);
  if (r.reviewedAt && !/^\d{4}-\d{2}-\d{2}$/.test(r.reviewedAt)) problems.push(`${where}: reviewedAt must be YYYY-MM-DD`);
});
if (problems.length) {
  console.error('Nothing imported - fix these first:\n - ' + problems.join('\n - '));
  process.exit(1);
}

const result = await withTransaction(async (client) => {
  const touched = new Set();
  let added = 0;
  let skipped = 0;
  for (const r of reviews) {
    let productId = null;
    if (r.product) {
      const p = (await client.query('SELECT id FROM products WHERE slug = $1', [r.product])).rows[0];
      if (!p) throw new Error(`No product with slug "${r.product}" (review by ${r.authorName})`);
      productId = p.id;
    }
    const dup = await client.query(
      `SELECT 1 FROM reviews WHERE product_id IS NOT DISTINCT FROM $1 AND author_name = $2 AND body = $3`,
      [productId, r.authorName.trim(), r.body.trim()]
    );
    if (dup.rows[0]) { skipped += 1; continue; }
    await client.query(
      `INSERT INTO reviews (product_id, author_name, rating, body, source, reviewed_at)
       VALUES ($1, $2, $3, $4, $5, COALESCE($6::date, CURRENT_DATE))`,
      [productId, r.authorName.trim(), r.rating, r.body.trim(), r.source?.trim().toLowerCase() || null, r.reviewedAt || null]
    );
    touched.add(productId);
    added += 1;
  }
  for (const id of touched) await refreshProductRating(client, id);
  return { added, skipped };
});

console.log(`Imported ${result.added} review(s), skipped ${result.skipped} already there.`);
await pool.end();
