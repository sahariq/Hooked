/**
 * Recalculates a product's star rating and review count from its published reviews.
 * Call inside the same transaction as any change to that product's reviews.
 */
export async function refreshProductRating(client, productId) {
  if (!productId) return;
  await client.query(
    `UPDATE products SET
       rating  = COALESCE((SELECT ROUND(AVG(rating)::numeric, 1) FROM reviews WHERE product_id = $1 AND is_published), 0),
       reviews = (SELECT COUNT(*) FROM reviews WHERE product_id = $1 AND is_published),
       updated_at = now()
     WHERE id = $1`,
    [productId]
  );
}
