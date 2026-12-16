import { useEffect, useState } from 'react';
import { Link, useParams, Navigate } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import ProductImage from '../components/ProductImage';
import { hasPhoto } from '../lib/products';
import { Stars, ReviewList } from '../components/Reviews';
import { api } from '../api/client';
import { useCart } from '../context/CartContext';
import { useCurrency } from '../context/CurrencyContext';
import useSeo from '../hooks/useSeo';
import Lift from '../components/Lift';
import CustomCta from '../components/CustomCta';
import './ProductDetail.css';

export default function ProductDetail() {
  const { id } = useParams();
  const { addItem } = useCart();
  const { formatPrice } = useCurrency();
  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [notFound, setNotFound] = useState(false);
  const [color, setColor] = useState(null);
  const [qty, setQty] = useState(1);
  const [photo, setPhoto] = useState(0);

  useEffect(() => {
    let cancelled = false;
    api.getProduct(id)
      .then((p) => {
        if (cancelled) return;
        setProduct(p);
        setColor(p.colors?.[0] || null);
        setQty(1);
        setPhoto(0);
      })
      .catch(() => { if (!cancelled) setNotFound(true); });
    api.getRelated(id).then((r) => { if (!cancelled) setRelated(r); }).catch(() => {});
    api.getReviews({ product: id }).then((r) => { if (!cancelled) setReviews(r); }).catch(() => {});
    return () => { cancelled = true; };
  }, [id]);

  useSeo({
    title: product ? `${product.name} · Hooked` : 'Hooked',
    description: product?.description?.slice(0, 155) || 'Handmade crochet, made to order in Islamabad.',
    path: `/product/${product?.slug || id}`,
  });

  if (notFound) return <Navigate to="/shop" replace />;
  if (!product || (product.slug !== id && product.id !== id)) {
    return (
      <section className="section product-page">
        <div className="wrap"><p className="product-loading">Loading…</p></div>
      </section>
    );
  }

  const photos = hasPhoto(product) ? product.images : [];
  const soldOut = typeof product.stock === 'number' && product.stock <= 0;

  return (
    <>
    <section className="section product-page">
      <div className="wrap">
        <nav className="breadcrumb" aria-label="Breadcrumb">
          <Link to="/shop">Shop</Link> <span aria-hidden="true">/</span>{' '}
          <Link to={`/shop/${product.category}`} className="crumb-cat">{product.category}</Link>
        </nav>

        <div className="product-layout">
          {/* ---------- the piece ---------- */}
          <div className="product-visual">
            <div className={`product-skein yarn-twist${photos.length ? ' has-photo' : ''}`} style={{ '--tint': product.bg }}>
              {product.badge && <span className={`band-marker${product.badge === 'New' ? ' is-new' : ''}`}>{product.badge}</span>}
              <ProductImage product={product} index={photo} artSize="50%" eager />
            </div>
            {photos.length > 1 && (
              <div className="product-thumbs" role="group" aria-label="Photos">
                {photos.map((src, i) => (
                  <button key={src} type="button" className={i === photo ? 'is-current' : ''} aria-label={`Show photo ${i + 1}`} aria-pressed={i === photo} onClick={() => setPhoto(i)}>
                    <img src={src} alt="" loading="lazy" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* ---------- buying it ---------- */}
          <div className="product-info">
            <Lift as="h1" key={product.id} lines={[product.name]} />
            {product.reviews > 0 && (
              <a className="rating-row" href="#reviews">
                <Stars value={product.rating} />
                <span>{product.rating.toFixed(1)} from {product.reviews} review{product.reviews === 1 ? '' : 's'}</span>
              </a>
            )}
            <p className="product-price">{formatPrice(product.price)}</p>
            <p className="product-desc">{product.description}</p>

            {product.colors?.length > 0 && (
              <fieldset className="option-block">
                <legend>Colour{product.colors.length > 1 ? `: ${color}` : ''}</legend>
                <div className="color-row">
                  {product.colors.map((c) => (
                    <label key={c} className={`color-chip${color === c ? ' is-on' : ''}`}>
                      <input type="radio" name="color" value={c} checked={color === c} onChange={() => setColor(c)} />
                      {c}
                    </label>
                  ))}
                </div>
              </fieldset>
            )}

            <div className="buy-row">
              <div className="qty" role="group" aria-label="Quantity">
                <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="One fewer" disabled={qty <= 1}>−</button>
                <output aria-live="polite">{qty}</output>
                <button type="button" onClick={() => setQty((q) => Math.min(20, q + 1))} aria-label="One more">+</button>
              </div>
              <button type="button" className="btn btn-solid btn-lg buy-btn" disabled={soldOut} onClick={() => addItem(product, color, qty)}>
                {soldOut ? 'Sold out' : `Add to basket, ${formatPrice(product.price * qty)}`}
              </button>
            </div>

            {/* a ball band: the facts you'd read on a yarn label */}
            <div className="product-band">
              <div className="product-band-row">
                <span>Made</span>
                <span>By hand, to order. Ready in about 2 weeks. <Link to="/about#shipping">Need it sooner?</Link></span>
              </div>
              {product.details?.some((d) => !/made to order/i.test(d)) && (
                <div className="product-band-row">
                  <span>Details</span>
                  <ul className="product-band-list">
                    {product.details.filter((d) => !/made to order/i.test(d)).map((d) => <li key={d}>{d}</li>)}
                  </ul>
                </div>
              )}
              <div className="product-band-row">
                <span>Custom</span>
                <span>Want other colours or a different size? <Link to="/custom">Ask for a custom version</Link>.</span>
              </div>
            </div>
          </div>
        </div>

        {reviews.length > 0 && (
          <section className="reviews-block" id="reviews" aria-labelledby="reviews-title">
            <div className="section-head">
              <h2 id="reviews-title">What people say</h2>
            </div>
            <div className="reviews-summary">
              <strong>{product.rating.toFixed(1)}</strong>
              <Stars value={product.rating} />
              <span>from {product.reviews} review{product.reviews === 1 ? '' : 's'}</span>
            </div>
            <ReviewList reviews={reviews} />
          </section>
        )}

        {related.length > 0 && (
          <section className="related-block" aria-labelledby="related-title">
            <div className="section-head">
              <h2 id="related-title">More {product.category}</h2>
            </div>
            <div className="prod-grid">
              {related.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          </section>
        )}
      </div>
    </section>
    <CustomCta title={['Want it in', 'your colours?']} text={`Any piece can be made in different colours or sizes. Tell us what you'd like and we'll quote you.`} />
    </>
  );
}
