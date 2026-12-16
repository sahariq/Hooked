import { useState } from 'react';
import { Link } from 'react-router-dom';
import ProductImage from './ProductImage';
import { hasPhoto } from '../lib/products';
import { useCurrency } from '../context/CurrencyContext';
import './ProductCard.css';

/*
  A product shown as a skein of yarn with its paper ball band wrapped around it:
  the yarn (top) shows the piece, the band (bottom) carries what you'd read on a real label -
  name, how many colours it comes in, and the price.
*/

// "Save to favourites" is remembered in this browser (no account needed)
const FAV_KEY = 'hooked:favorites';
function readFavs() {
  try { return JSON.parse(localStorage.getItem(FAV_KEY)) || []; } catch { return []; }
}
function writeFavs(list) {
  try { localStorage.setItem(FAV_KEY, JSON.stringify(list)); } catch { /* storage blocked: heart just won't persist */ }
}

export default function ProductCard({ product }) {
  const { formatPrice } = useCurrency();
  const [saved, setSaved] = useState(() => readFavs().includes(product.id));

  const soldOut = typeof product.stock === 'number' && product.stock <= 0;
  const lowStock = typeof product.stock === 'number' && product.stock > 0 && product.stock <= 5;
  const colorCount = Array.isArray(product.colors) ? product.colors.length : 0;

  const toggleSaved = (e) => {
    e.preventDefault(); // the card is a link; don't navigate
    e.stopPropagation();
    const list = readFavs();
    writeFavs(saved ? list.filter((x) => x !== product.id) : [...list, product.id]);
    setSaved(!saved);
  };

  return (
    <Link to={`/product/${product.slug || product.id}`} className={`band-card${soldOut ? ' is-soldout' : ''}`}>
      <div className={`band-skein yarn-twist${hasPhoto(product) ? ' has-photo' : ''}`} style={{ '--tint': product.bg || 'var(--tint-pink)' }}>
        {product.badge && <span className={`band-marker${product.badge === 'New' ? ' is-new' : ''}`}>{product.badge}</span>}

        <button
          type="button"
          className={`band-fav${saved ? ' is-saved' : ''}`}
          aria-label={saved ? `Remove ${product.name} from favourites` : `Save ${product.name} to favourites`}
          aria-pressed={saved}
          onClick={toggleSaved}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 20.5s-7-4.2-9.3-8.3C1 8.6 2.9 5 6.3 5c2 0 3.3 1.1 4 2.3h3.4c.7-1.2 2-2.3 4-2.3 3.4 0 5.3 3.6 3.6 7.2C19 16.3 12 20.5 12 20.5z" />
          </svg>
        </button>

        <span className="band-art"><ProductImage product={product} artSize="74%" /></span>

        {soldOut && <span className="band-note">Sold out</span>}
        {lowStock && <span className="band-note">Only {product.stock} left</span>}
      </div>

      <div className="band-label">
        <h3>{product.name}</h3>
        <div className="band-row">
          <span className="band-meta">
            {colorCount > 1 ? `${colorCount} colours` : colorCount === 1 ? product.colors[0] : 'Made to order'}
            {product.reviews > 0 && (
              <span className="band-stars" title={`${product.rating} out of 5 from ${product.reviews} review${product.reviews === 1 ? '' : 's'}`}>
                <span aria-hidden="true">★</span> {product.rating.toFixed(1)}
                <span className="sr-only"> out of 5, {product.reviews} reviews</span>
              </span>
            )}
          </span>
          <span className="band-price">{formatPrice(product.price)}</span>
        </div>
      </div>
    </Link>
  );
}
