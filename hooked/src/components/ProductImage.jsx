import { useState } from 'react';
import ProductArt from './ProductArt';
import { hasPhoto } from '../lib/products';

/**
 * A product's main photo, or its illustration until a photo has been added (or if the photo fails to load).
 * Photos go in hooked/public/images/products/ and are listed on the product in Admin -> Products.
 */
export default function ProductImage({ product, index = 0, artSize = '72%', className = '', eager = false }) {
  const src = hasPhoto(product) ? product.images[index] : undefined;
  const [failed, setFailed] = useState(false);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={index === 0 ? product.name : `${product.name}, photo ${index + 1}`}
        className={`product-photo ${className}`}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        onError={() => setFailed(true)}
      />
    );
  }
  return <ProductArt icon={product?.icon} size={artSize} className={className} />;
}
