-- Real customer reviews. products.rating / products.reviews used to be typed-in numbers from the seed
-- file with no reviews behind them; they are now calculated from this table (see services/reviews.js).

CREATE TABLE IF NOT EXISTS reviews (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id    UUID REFERENCES products(id) ON DELETE CASCADE,  -- NULL = a review of the shop as a whole
  author_name   TEXT NOT NULL,
  rating        SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  body          TEXT NOT NULL,
  source        TEXT,                                              -- where it came from, e.g. 'instagram', 'whatsapp', 'website'
  reviewed_at   DATE NOT NULL DEFAULT CURRENT_DATE,                -- when the customer wrote it
  is_published  BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_reviews_product ON reviews(product_id) WHERE is_published;

-- New products start with no rating instead of a default 5 stars.
ALTER TABLE products ALTER COLUMN rating SET DEFAULT 0;

-- Replace the made-up numbers with what the reviews table actually holds (nothing, on first run).
UPDATE products p SET
  rating  = COALESCE(r.avg_rating, 0),
  reviews = COALESCE(r.cnt, 0)
FROM (
  SELECT p2.id,
         ROUND(AVG(rv.rating)::numeric, 1) AS avg_rating,
         COUNT(rv.id)::int AS cnt
  FROM products p2
  LEFT JOIN reviews rv ON rv.product_id = p2.id AND rv.is_published
  GROUP BY p2.id
) r
WHERE r.id = p.id;
