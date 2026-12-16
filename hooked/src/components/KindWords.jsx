import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { SOCIAL } from '../lib/social';
import { ReviewList } from './Reviews';

/** Home page testimonials: reviews of the shop as a whole. Renders nothing until there's at least one. */
export default function KindWords() {
  const [reviews, setReviews] = useState([]);

  useEffect(() => {
    api.getReviews({ shop: 'true', limit: 6 }).then(setReviews).catch(() => setReviews([]));
  }, []);

  if (reviews.length === 0) return null;

  return (
    <section className="section kind-words" aria-labelledby="kind-words-title">
      <div className="wrap">
        <div className="section-head">
          <span className="mono">♡ kind words ♡</span>
          <h2 id="kind-words-title">from our customers</h2>
        </div>
        <ReviewList reviews={reviews} />
        {SOCIAL.instagram.url && (
          <div style={{ textAlign: 'center' }}>
            <a className="insta-link" href={SOCIAL.instagram.url} target="_blank" rel="noopener noreferrer">
              More on Instagram @{SOCIAL.instagram.handle} →
            </a>
          </div>
        )}
      </div>
    </section>
  );
}
