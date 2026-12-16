import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { SOCIAL } from '../lib/social';
import Lift from '../components/Lift';
import useSeo from '../hooks/useSeo';
import './CustomOrders.css';

const MAX_MESSAGE = 4000; // backend accepts up to 5000 incl. the reference link we append

// A real sequence, so it's numbered, counted in rounds like a pattern.
const ROUNDS = [
  { title: 'Tell me your idea', text: 'Colours, roughly what size, who it’s for, and a link to any reference photos.' },
  { title: 'Get a quote', text: 'I reply within 2 business days with a price and an estimated ship date.' },
  { title: 'Approve, and I start', text: 'Nothing is made, and nothing is paid, until you say yes.' },
  { title: 'It comes to you', text: 'Made by hand in about 2 weeks from approval, then packaged and posted.' },
];
const YARN = ['var(--bubblegum)', 'var(--butter)', 'var(--cornflower)', 'var(--spearmint)', 'var(--plum)'];

// shown if the categories API is unreachable, so the form still works
const FALLBACK_CATEGORIES = [
  { slug: 'keychains', name: 'Keychain' },
  { slug: 'coasters', name: 'Coaster set' },
  { slug: 'amigurumi', name: 'Amigurumi character' },
  { slug: 'toys', name: 'Toy or softie' },
];
const OTHER = { slug: 'other', name: 'Something else' };

export default function CustomOrders() {
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState('');
  const [categories, setCategories] = useState(FALLBACK_CATEGORIES);

  useSeo({
    title: 'Custom Orders · Hooked',
    description: 'Get a crochet piece made just for you: pets, matching sets, your colours. Quote within 2 business days, nothing to pay until you approve.',
    path: '/custom',
  });

  useEffect(() => {
    let cancelled = false;
    api.getCategories()
      .then((cats) => { if (!cancelled && cats.length) setCategories(cats); })
      .catch(() => { /* keep the fallback list */ });
    return () => { cancelled = true; };
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    const form = new FormData(e.target);

    // There's no file upload yet, so reference photos are shared as a link (Pinterest, Drive, Instagram…)
    // and added to the message the maker receives.
    const reference = String(form.get('reference') || '').trim();
    let body = String(form.get('message') || '').trim();
    if (reference) body += `\n\nReference link: ${reference}`;

    try {
      await api.submitCustomOrder({
        name: String(form.get('name') || '').trim(),
        email: String(form.get('email') || '').trim(),
        category: form.get('category'),
        message: body,
        website: form.get('website'), // honeypot: real visitors never see or fill this
      });
      setSent(true);
    } catch (err) {
      setError(err.message || "Your request didn't send. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  function startOver() {
    setSent(false);
    setMessage('');
    setError(null);
  }

  return (
    <>
      <section className="section co-head" data-no-reveal>
        <div className="wrap co-head-grid">
          <div>
            <Lift as="h1" lines={['Something made', 'just for you.']} />
            <p className="co-lede">
              A keychain of your pet, a whole matching set for a wedding party, coasters in your kitchen's colours.
              If you can describe it, it can probably be crocheted.
            </p>
            <a href="#request" className="btn btn-solid btn-lg">Describe your idea</a>
          </div>
          <ol className="co-rounds">
            {ROUNDS.map((r, i) => (
              <li key={r.title} style={{ '--yarn': YARN[i] }}>
                <span className="co-rnd" aria-hidden="true">{i + 1}</span>
                <div>
                  <h2>{r.title}</h2>
                  <p>{r.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section co-form-section" id="request" aria-labelledby="co-form-title">
        <div className="wrap co-layout">
          <div className="co-side">
            <h2 id="co-form-title">Your request</h2>
            <p>Fill this in and you'll get a quote by email. There's nothing to pay yet.</p>
            <ul className="co-facts">
              <li>Reply within 2 business days</li>
              <li>Price confirmed before anything is made</li>
              <li>Need it by a date? Say so in your message; faster delivery costs extra</li>
            </ul>
            {SOCIAL.instagram.url && (
              <p className="co-insta">
                Prefer to chat? <a href={SOCIAL.instagram.url} target="_blank" rel="noopener noreferrer">Message @{SOCIAL.instagram.handle} on Instagram</a>.
              </p>
            )}
          </div>

          <div className="co-card">
            {sent ? (
              <div className="co-success" role="status">
                <h3>Request sent</h3>
                <p>Thank you! You'll get a quote by email within 2 business days. If it doesn't arrive, check your spam folder.</p>
                <div className="co-actions">
                  <Link to="/shop" className="btn btn-solid">Browse the shop</Link>
                  <button type="button" className="btn" onClick={startOver}>Send another request</button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit}>
                <div className="co-row">
                  <label>
                    <span>Your name</span>
                    <input type="text" name="name" required maxLength={100} autoComplete="name" />
                  </label>
                  <label>
                    <span>Email</span>
                    <input type="email" name="email" required maxLength={254} autoComplete="email" />
                  </label>
                </div>

                <fieldset className="co-field">
                  <legend>What are you picturing?</legend>
                  <div className="co-tags">
                    {[...categories, OTHER].map((c, i) => (
                      <label key={c.slug} className="co-tag">
                        <input type="radio" name="category" value={c.slug} required />
                        <span><i style={{ background: YARN[i % YARN.length] }} aria-hidden="true" />{c.name}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>

                <label>
                  <span>Tell me about it</span>
                  <textarea
                    name="message"
                    rows="6"
                    required
                    maxLength={MAX_MESSAGE}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Colours, size, who it’s for, and when you need it"
                  />
                  <small className="co-count">{message.length} / {MAX_MESSAGE}</small>
                </label>

                <label>
                  <span>Reference link <em>(optional)</em></span>
                  <input type="url" name="reference" maxLength={300} placeholder="https://" />
                  <small className="co-hint">A Pinterest board, Instagram post or Google Drive folder. You can also send photos when you reply to the quote.</small>
                </label>

                {/* honeypot: hidden from people, irresistible to spam bots */}
                <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="co-hp" />

                {error && <p className="co-error" role="alert">{error}</p>}

                <button type="submit" className="btn btn-solid btn-lg co-submit" disabled={submitting}>
                  {submitting ? 'Sending…' : 'Send request'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
