import { Link, NavLink } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useCurrency } from '../context/CurrencyContext';
import { useCustomerAuth } from '../context/CustomerAuthContext';
import Logo from '../assets/logo.png';
import './Navbar.css';

const LINKS = [
  { to: '/shop', label: 'Shop' },
  { to: '/custom', label: 'Custom orders' },
  { to: '/about', label: 'About' },
  { to: '/shipping', label: 'Shipping' },
];

export default function Navbar() {
  const { count } = useCart();
  const { currency, country, reopenPopup } = useCurrency();
  const { isAuthed, customer } = useCustomerAuth();

  return (
    <header className="site-header">
      <p className="topbar">Made to order in Islamabad, posted worldwide. Each piece takes about 2 weeks.</p>
      <nav className="nav" aria-label="Main">
        <div className="wrap navwrap">
          <Link to="/" className="logo" aria-label="Hooked home">
            <img src={Logo} alt="" width="160" height="40" />
          </Link>

          <div className="navlinks">
            {LINKS.map((l) => (
              <NavLink key={l.to} to={l.to} className={({ isActive }) => (isActive ? 'active' : undefined)}>{l.label}</NavLink>
            ))}
          </div>

          <div className="navicons">
            {currency && (
              <button type="button" className="currency-pill" onClick={reopenPopup} aria-label={`Shipping to ${country?.name || 'Pakistan'}, prices in ${currency.code}. Change`}>
                <span>{country?.code || 'PK'}</span>
                <span className="currency-sep" aria-hidden="true" />
                <span>{currency.code}</span>
              </button>
            )}
            <Link to={isAuthed ? '/account' : '/login'} className="nav-icon" aria-label={isAuthed ? `Your account (${customer.fullName})` : 'Sign in'}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" /></svg>
            </Link>
            <Link to="/cart" className="nav-basket" aria-label={`Basket, ${count} ${count === 1 ? 'item' : 'items'}`}>
              {/* a little yarn basket */}
              <svg viewBox="0 0 32 32" aria-hidden="true">
                <circle cx="11" cy="11" r="5.5" className="nav-yarn" />
                <circle cx="20" cy="10" r="5" className="nav-yarn nav-yarn-2" />
                <path d="M4 15h24l-2.6 11.2a2 2 0 0 1-2 1.6H8.6a2 2 0 0 1-2-1.6z" />
                <path d="M9 19.5h14M10 23.5h12" className="nav-weave" />
              </svg>
              {count > 0 && <span className="nav-count">{count}</span>}
            </Link>
          </div>
        </div>
      </nav>
    </header>
  );
}
