import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import ProductArt from '../components/ProductArt';
import GrannySquare from '../components/GrannySquare';
import { ROUNDS } from '../lib/granny';
import MakerSection from '../components/MakerSection';
import KindWords from '../components/KindWords';
import useSeo from '../hooks/useSeo';
import { api } from '../api/client';
import './Home.css';

/* ✏️ SEO: title under ~60 characters, description under ~155. */
const SEO = {
  title: 'Hooked · Handmade Crochet Keychains, Coasters & Amigurumi',
  description:
    'Shop handmade crochet keychains, coasters, amigurumi and softies, made to order in small batches in Islamabad and delivered across Pakistan. Custom orders welcome.',
  siteName: 'Hooked',
};

// A custom order really is a sequence, so its steps are numbered - as rounds, the way a pattern counts.
const CUSTOM_ROUNDS = [
  { title: 'Tell us your idea', text: 'Colours, size, a photo of your pet, a Pinterest board. The more detail the better.' },
  { title: 'Get a quote', text: 'You hear back within 2 days with a price and a timeline. Nothing starts until you say yes.' },
  { title: 'We crochet it', text: 'Made by hand from start to finish, usually in about 2 weeks.' },
  { title: 'It comes to you', text: 'Wrapped up carefully and delivered to your door, anywhere in Pakistan.' },
];

export default function Home() {
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [round, setRound] = useState(0);
  const onRoundChange = useCallback((r) => setRound(r), []);

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  useSeo({
    title: SEO.title,
    description: SEO.description,
    path: '/',
    siteName: SEO.siteName,
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        { '@type': 'WebSite', '@id': `${origin}/#website`, url: `${origin}/`, name: SEO.siteName, description: SEO.description, publisher: { '@id': `${origin}/#organization` } },
        {
          '@type': 'Organization', '@id': `${origin}/#organization`, name: SEO.siteName, url: `${origin}/`,
          description: 'Handmade-to-order crochet: coasters, keychains and amigurumi.',
          address: { '@type': 'PostalAddress', addressLocality: 'Islamabad', addressCountry: 'PK' },
          areaServed: 'PK',
          sameAs: ['https://www.instagram.com/hooked0pk/'],
        },
      ],
    },
  });

  useEffect(() => {
    let cancelled = false;
    Promise.allSettled([api.getCategories(), api.getProducts()]).then(([cats, prods]) => {
      if (cancelled) return;
      if (cats.status === 'fulfilled') setCategories(cats.value);
      if (prods.status === 'fulfilled') setProducts(prods.value);
      if (cats.status === 'rejected' && prods.status === 'rejected') setLoadError(true);
      setLoading(false);
    });
    return () => { cancelled = true; };
  }, []);

  const counts = useMemo(() => products.reduce((m, p) => ({ ...m, [p.category]: (m[p.category] || 0) + 1 }), {}), [products]);
  // Best sellers and new pieces first, then the rest
  const favorites = useMemo(() => [...products].sort((a, b) => (b.badge ? 1 : 0) - (a.badge ? 1 : 0)).slice(0, 8), [products]);

  return (
    <>
      {/* ===== HERO: the square crochets itself while its pattern reads along ===== */}
      <section className="hero">
        <div className="wrap hero-grid">
          <div className="hero-copy">
            <h1>Squishy little things, crocheted by&nbsp;hand.</h1>
            <p className="hero-lede">
              Keychains, coasters, amigurumi and softies. Every piece is made to order in Islamabad and delivered anywhere in Pakistan.
            </p>
            <div className="hero-ctas">
              <Link to="/shop" className="btn btn-solid btn-lg">Shop the collection</Link>
              <Link to="/custom" className="btn btn-lg">Plan a custom piece</Link>
            </div>
          </div>

          <div className="hero-work">
            <div className="hero-square">
              <GrannySquare onRoundChange={onRoundChange} />
            </div>
            <div className="hero-pattern" aria-label="Granny square pattern">
              <h2 className="hero-pattern-title">Granny square</h2>
              <p className="hero-pattern-note">US terms. Tap the square to watch it again.</p>
              <ol>
                {ROUNDS.map((r, i) => (
                  <li key={r.name} className={round === i ? 'is-working' : round === -1 || i < round ? 'is-done' : ''}>
                    <span className="hero-pattern-yarn" style={{ background: r.color }} aria-hidden="true" />
                    <span><strong>Round {i + 1}.</strong> {r.text}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* ===== CATEGORIES as yarn balls ===== */}
      <section className="section cats-section" aria-labelledby="cats-title">
        <div className="wrap">
          <div className="section-head">
            <h2 id="cats-title">What's on the hook</h2>
          </div>
          {loadError ? (
            <p className="home-error">The shop couldn't load just now. Refresh the page to try again.</p>
          ) : (
            <ul className="cats">
              {(loading ? Array.from({ length: 4 }, (_, i) => ({ slug: `s${i}` })) : categories).map((c) => (
                <li key={c.slug}>
                  {c.name ? (
                    <Link to={`/shop/${c.slug}`} className="cat">
                      <span className="cat-ball yarn-twist" style={{ '--tint': c.bg }}>
                        <ProductArt icon={c.icon} size="68%" />
                      </span>
                      <span className="cat-name">{c.name}</span>
                      <span className="cat-blurb">{c.blurb}</span>
                      {counts[c.slug] > 0 && <span className="cat-count">{counts[c.slug]} {counts[c.slug] === 1 ? 'piece' : 'pieces'}</span>}
                    </Link>
                  ) : (
                    <span className="cat is-loading" aria-hidden="true"><span className="cat-ball" /></span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* ===== FAVOURITES ===== */}
      {favorites.length > 0 && (
        <section className="section favs-section" aria-labelledby="favs-title">
          <div className="wrap">
            <div className="favs-head">
              <div className="section-head">
                <h2 id="favs-title">Fresh off the hook</h2>
                <p>Made in small batches, so popular pieces come and go. Anything here can also be made in your colours.</p>
              </div>
              <Link to="/shop" className="btn">See all {products.length} pieces</Link>
            </div>
            <div className="prod-grid">
              {favorites.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          </div>
        </section>
      )}

      {/* ===== CUSTOM ORDERS, counted in rounds ===== */}
      <section className="custom-band" aria-labelledby="custom-title">
        <div className="wrap custom-grid">
          <div className="custom-copy">
            <h2 id="custom-title">Have something in mind? We'll make it with you.</h2>
            <p>
              Matching keychains for a wedding party, a softie that looks like your cat, coasters in your kitchen's colours.
              If it can be crocheted, we'll figure it out together.
            </p>
            <Link to="/custom" className="btn btn-cherry btn-lg">Start a custom order</Link>
          </div>
          <ol className="custom-rounds">
            {CUSTOM_ROUNDS.map((s, i) => (
              <li key={s.title} style={{ '--yarn': ROUNDS[i].color }}>
                <span className="custom-rnd" aria-hidden="true">{i + 1}</span>
                <div>
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <KindWords />
      <MakerSection />
    </>
  );
}
