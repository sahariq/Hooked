-- Product photos. A list of image URLs/paths, first one is the main photo.
-- Paths like /images/products/strawberry-keychain-1.webp are served from the storefront's public/ folder.
-- Products with no photos fall back to their illustration (products.icon).
ALTER TABLE products ADD COLUMN IF NOT EXISTS images JSONB NOT NULL DEFAULT '[]'::jsonb;
