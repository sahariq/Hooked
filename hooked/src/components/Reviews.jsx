import './Reviews.css';

/** ★★★★☆ with an accessible label. `value` may be fractional (4.5 rounds to 5 for display). */
export function Stars({ value, className = '' }) {
  const n = Math.max(0, Math.min(5, Math.round(Number(value) || 0)));
  return (
    <span className={`stars ${className}`} role="img" aria-label={`${Number(value).toFixed(1).replace(/\.0$/, '')} out of 5 stars`}>
      {'★'.repeat(n)}{'☆'.repeat(5 - n)}
    </span>
  );
}

const SOURCE_LABELS = { instagram: 'via Instagram', whatsapp: 'via WhatsApp', website: 'verified order' };

function formatDate(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

export function ReviewCard({ review, showProduct = false }) {
  return (
    <figure className="review-card">
      <Stars value={review.rating} />
      <blockquote>{review.body}</blockquote>
      <figcaption>
        <strong>{review.authorName}</strong>
        <span>
          {[showProduct && review.productName, SOURCE_LABELS[review.source], formatDate(review.reviewedAt)].filter(Boolean).join(' · ')}
        </span>
      </figcaption>
    </figure>
  );
}

export function ReviewList({ reviews, showProduct = false }) {
  return (
    <div className="review-list">
      {reviews.map((r) => <ReviewCard key={r.id} review={r} showProduct={showProduct} />)}
    </div>
  );
}
