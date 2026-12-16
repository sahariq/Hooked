import { Link } from 'react-router-dom';
import LogoLight from '../assets/logo-light.png';
import { SOCIAL } from '../lib/social';
import './Footer.css';

const YEAR = new Date().getFullYear();

/* The chart symbols used as ornaments around the site, explained the way a pattern book does. */
function StitchKey() {
  const stroke = { fill: 'none', stroke: 'currentColor', strokeWidth: 2.2, strokeLinecap: 'round' };
  return (
    <div className="stitch-key">
      <h4>Stitch key</h4>
      <dl>
        <div><dt><svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="12" rx="7" ry="4.5" {...stroke} /></svg></dt><dd>chain (ch)</dd></div>
        <div><dt><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" {...stroke} /></svg></dt><dd>single crochet (sc)</dd></div>
        <div><dt><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v17M7 4h10M9.5 14l5-3" {...stroke} /></svg></dt><dd>double crochet (dc)</dd></div>
        <div><dt><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="6" {...stroke} /><path d="M12 6v-3" {...stroke} /></svg></dt><dd>magic ring</dd></div>
      </dl>
    </div>
  );
}

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="footer-grid">
          <div className="footer-brand">
            <img src={LogoLight} alt="Hooked" className="footer-logo" width="220" height="55" />
            <p>Crochet keychains, coasters, amigurumi and softies, made by hand to order in Islamabad.</p>
            {SOCIAL.instagram.url && (
              <a className="footer-insta" href={SOCIAL.instagram.url} target="_blank" rel="noopener noreferrer">
                <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.2" cy="6.8" r="1" /></svg>
                @{SOCIAL.instagram.handle}
              </a>
            )}
            <div className="foot-social">
              {SOCIAL.tiktok.url && <a href={SOCIAL.tiktok.url} target="_blank" rel="noopener noreferrer">TikTok</a>}
              {SOCIAL.pinterest.url && <a href={SOCIAL.pinterest.url} target="_blank" rel="noopener noreferrer">Pinterest</a>}
            </div>
          </div>

          <nav className="foot-col" aria-label="Shop">
            <h4>Shop</h4>
            <Link to="/shop/keychains">Keychains</Link>
            <Link to="/shop/coasters">Coasters</Link>
            <Link to="/shop/amigurumi">Amigurumi</Link>
            <Link to="/shop/toys">Toys & softies</Link>
            <Link to="/shop">Everything</Link>
          </nav>

          <nav className="foot-col" aria-label="Help">
            <h4>Help</h4>
            <Link to="/about#shipping">Shipping & delivery</Link>
            <Link to="/custom">Custom orders</Link>
            <Link to="/about">About Hooked</Link>
            {SOCIAL.instagram.url && <a href={SOCIAL.instagram.url} target="_blank" rel="noopener noreferrer">Message us on Instagram</a>}
          </nav>

          <StitchKey />
        </div>

        <div className="foot-bottom">
          <span>© {YEAR} Hooked</span>
          <span>Made with cotton yarn and a 4 mm hook</span>
        </div>
      </div>
    </footer>
  );
}
