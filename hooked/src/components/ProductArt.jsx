/*
  Placeholder pictures for products (and categories) that don't have a photo yet.
  They're Fluent Emoji by Microsoft (MIT licence), saved as small SVG files in
  public/illustrations/ - see LICENSE.txt there.

  The keys match the "Illustration" dropdown in Admin -> Products. To add one, copy another
  Fluent Emoji SVG into public/illustrations/ and add its key to ICONS in AdminProducts.jsx.
*/

const KNOWN = new Set([
  'strawberry', 'cherry', 'flower', 'coaster', 'daisy', 'target', 'fox', 'cat', 'mushroom', 'bunny', 'elephant', 'star',
  'yarn', 'rain', 'coffee', 'key', 'teddy', 'shop',
]);

export default function ProductArt({ icon, size = '60%', className = '', title }) {
  const name = KNOWN.has(icon) ? icon : 'yarn';
  return (
    <img
      src={`/illustrations/${name}.svg`}
      alt={title || ''}
      aria-hidden={title ? undefined : true}
      className={`product-art ${className}`}
      style={{ width: size, height: size, objectFit: 'contain' }}
      loading="lazy"
      decoding="async"
      draggable="false"
    />
  );
}
