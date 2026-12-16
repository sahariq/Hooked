import { useEffect, useState } from 'react';
import { Link, NavLink, useParams } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import PageHero from '../components/PageHero';
import Ticker from '../components/Ticker';
import CustomCta from '../components/CustomCta';
import { api } from '../api/client';
import useSeo from '../hooks/useSeo';
import './Shop.css';

const SORTS = [
  { value: 'featured', label: 'Featured' },
  { value: 'price-asc', label: 'Price, low to high' },
  { value: 'price-desc', label: 'Price, high to low' },
  { value: 'rating', label: 'Best reviewed' },
];

// each category gets a yarn colour, used for its dot in the filter row
// icons beside the heading, per category
const HERO_ICONS = {
  keychains: ['key', 'strawberry', 'ribbon'],
  coasters: ['coffee', 'sparkles', 'pink-heart'],
  amigurumi: ['teddy', 'fox', 'yarn'],
  toys: ['bunny', 'star', 'blue-heart'],
};
// facts that scroll past under the heading
const TICKER = [
  'Made to order',
  'Delivered across Pakistan',
  'Ready in about 2 weeks',
  'Every stitch by hand',
  'Custom orders welcome',
  'Cash on delivery, Easypaisa or bank transfer',
];

const YARN = ['var(--bubblegum)', 'var(--spearmint)', 'var(--butter)', 'var(--cornflower)'];

export default function Shop() {
  const { category } = useParams();
  const [sort, setSort] = useState('featured');
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0); // bump to retry a failed load

  const activeCat = categories.find((c) => c.slug === category);

  useSeo({
    title: `${activeCat ? activeCat.name : 'Shop'} · Hooked`,
    description: activeCat?.blurb || 'Handmade crochet keychains, coasters, amigurumi and softies, made to order in Islamabad.',
    path: category ? `/shop/${category}` : '/shop',
  });

  useEffect(() => {
    let cancelled = false;
    api.getCategories().then((cats) => { if (!cancelled) setCategories(cats); }).catch(() => {});
    return () => { cancelled = true; };
  }, []);

  // `cancelled` stops a slow, older request from overwriting a newer one (e.g. clicking through categories quickly)
  useEffect(() => {
    let cancelled = false;
    const params = {};
    if (category) params.category = category;
    if (sort !== 'featured') params.sort = sort;
    api.getProducts(params)
      .then((data) => { if (!cancelled) { setProducts(data); setError(false); } })
      .catch(() => { if (!cancelled) setError(true); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [category, sort, attempt]);

  const count = products.length;

  return (
    <>
    <section className="section shop-page">
      <div className="wrap">
        <PageHero
          key={category || 'all'}
          title={activeCat ? [activeCat.name] : ['Everything', 'we make']}
          lede={activeCat ? activeCat.blurb : 'Keychains, coasters, amigurumi and softies, all crocheted by hand to order.'}
          icons={HERO_ICONS[category] || ['yarn', 'strawberry', 'teddy']}
        />
      </div>
      <Ticker items={TICKER} />
      <div className="wrap shop-body">

        <div className="shop-bar">
          <nav className="shop-filters" aria-label="Categories">
            <NavLink to="/shop" end className={({ isActive }) => `shop-chip${isActive ? ' is-on' : ''}`}>All</NavLink>
            {categories.map((c, i) => (
              <NavLink key={c.slug} to={`/shop/${c.slug}`} className={({ isActive }) => `shop-chip${isActive ? ' is-on' : ''}`}>
                <span className="shop-chip-yarn" style={{ background: YARN[i % YARN.length] }} aria-hidden="true" />
                {c.name}
              </NavLink>
            ))}
          </nav>
          <div className="shop-sort">
            {!loading && !error && <span className="shop-count" aria-live="polite">{count} {count === 1 ? 'piece' : 'pieces'}</span>}
            <label>
              <span className="sr-only">Sort by</span>
              <select value={sort} onChange={(e) => { setLoading(true); setSort(e.target.value); }}>
                {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </label>
          </div>
        </div>

        {error ? (
          <div className="shop-empty">
            <h2>The shop couldn't load</h2>
            <p>Check your connection, then try again.</p>
            <button type="button" className="btn" onClick={() => { setLoading(true); setAttempt((a) => a + 1); }}>Try again</button>
          </div>
        ) : loading ? (
          <div className="prod-grid" aria-busy="true" aria-label="Loading products">
            {Array.from({ length: 8 }, (_, i) => <div key={i} className="shop-skeleton" />)}
          </div>
        ) : count === 0 ? (
          <div className="shop-empty">
            <h2>Nothing here yet</h2>
            <p>New pieces are on the hook. Want something made for you in the meantime?</p>
            <Link to="/custom" className="btn btn-solid">Ask for a custom piece</Link>
          </div>
        ) : (
          <div className="prod-grid">
            {products.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        )}
      </div>
    </section>
    <CustomCta />
    </>
  );
}
