import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ProductImage from '../components/ProductImage';
import Lift from '../components/Lift';
import { useCart } from '../context/CartContext';
import { useCurrency } from '../context/CurrencyContext';
import { useCustomerAuth } from '../context/CustomerAuthContext';
import { api } from '../api/client';
import { methodsForCountry } from '../lib/payments';
import './Cart.css';

// ---------- checkout validation ----------
// Messages say what to do, in plain words. They show under the field, which also turns red.
const EMAIL_RE = /^[^\s@<>()"',;:]+@[^\s@<>()"',;:]+\.[^\s@<>()"',;:]+$/;
const RULES = {
  name: (v) => (!v.trim() ? 'Enter your full name' : v.trim().length > 100 ? 'Keep your name under 100 characters' : null),
  email: (v) => (!v.trim() ? 'Enter your email, so we can send your order details'
    : !EMAIL_RE.test(v.trim()) ? 'Enter an email like name@example.com' : null),
  phone: (v) => {
    const digits = v.replace(/\D/g, '');
    if (!v.trim()) return 'Enter a phone number, so the courier can reach you';
    if (digits.length < 10 || digits.length > 13) return 'Enter a phone number like 0300 1234567';
    return null;
  },
  line1: (v) => (!v.trim() ? 'Enter your street address' : null),
  city: (v) => (!v.trim() ? 'Enter your city' : null),
};
const FIELD_ORDER = ['name', 'email', 'phone', 'line1', 'city'];

// Server messages that belong to a specific field
function fieldForServerError(message = '') {
  if (/email/i.test(message)) return 'email';
  if (/customerName|name is required/i.test(message)) return 'name';
  if (/street address|city/i.test(message)) return 'line1';
  return null;
}

function Field({ name, label, optional = false, as: Tag = 'input', error, onValidate, className = '', ...props }) {
  const id = `co-${name}`;
  const errorId = `${id}-error`;
  return (
    <div className={`field${error ? ' has-error' : ''} ${className}`}>
      <label htmlFor={id}>{label}{optional && <em> (optional)</em>}</label>
      <Tag
        id={id}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        onBlur={(e) => onValidate?.(name, e.target.value, 'blur')}
        onChange={(e) => onValidate?.(name, e.target.value, 'change')}
        {...props}
      />
      {error && <span className="field-error" id={errorId}>{error}</span>}
    </div>
  );
}

export default function Cart() {
  const { cartId, items, loading, removeItem, updateQty, subtotal, clearLocalCart } = useCart();
  const { country, formatPrice } = useCurrency();
  const { isAuthed } = useCustomerAuth();
  const navigate = useNavigate();

  const [checkingOut, setCheckingOut] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [paymentMethod, setPaymentMethod] = useState(null);
  const [manualMethods, setManualMethods] = useState([]);

  useEffect(() => {
    api.getPaymentMethods().then(setManualMethods).catch(() => setManualMethods([]));
  }, []);

  const availableMethods = methodsForCountry(country, manualMethods);
  // keep the shopper's choice if it's still offered for this country, otherwise fall back to the first option
  const method = availableMethods.some((m) => m.id === paymentMethod) ? paymentMethod : availableMethods[0]?.id;
  const shippingPkr = country?.shippingFlat ?? 0;
  const totalPkr = subtotal + shippingPkr;

  // Check a field when the shopper leaves it, and re-check while they fix it so the red clears straight away
  function validateField(name, value, why) {
    const rule = RULES[name];
    if (!rule) return;
    if (why === 'change' && !touched[name] && !fieldErrors[name]) return;
    if (why === 'blur') setTouched((t) => ({ ...t, [name]: true }));
    const message = rule(value);
    setFieldErrors((prev) => {
      if ((prev[name] || null) === message) return prev;
      const next = { ...prev };
      if (message) next[name] = message; else delete next[name];
      return next;
    });
  }

  async function handleCheckout(e) {
    e.preventDefault();
    setError(null);
    const formEl = e.currentTarget;
    const form = new FormData(formEl);

    const found = {};
    for (const name of FIELD_ORDER) {
      const message = RULES[name](String(form.get(name) || ''));
      if (message) found[name] = message;
    }
    setFieldErrors(found);
    setTouched(Object.fromEntries(FIELD_ORDER.map((n) => [n, true])));
    const problems = FIELD_ORDER.filter((n) => found[n]);
    if (problems.length) {
      setError(problems.length === 1 ? 'One field needs fixing before you can place your order.' : `${problems.length} fields need fixing before you can place your order.`);
      formEl.elements.namedItem(problems[0])?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const order = await api.createOrder({
        cartId,
        customerName: form.get('name'),
        customerEmail: form.get('email'),
        shippingAddress: {
          line1: form.get('line1'),
          city: form.get('city'),
          state: form.get('state'),
          zip: form.get('zip'),
          phone: form.get('phone'),
          country: country?.code || 'PK',
        },
        countryCode: country?.code || 'PK',
        currencyCode: 'PKR',
        paymentMethod: method,
        notes: form.get('notes') || undefined,
      });
      clearLocalCart();
      // the view token lets a guest see their order and report their payment
      navigate(`/order/${order.id}?token=${encodeURIComponent(order.viewToken)}`);
    } catch (err) {
      const field = fieldForServerError(err.message);
      if (field) {
        setFieldErrors((prev) => ({ ...prev, [field]: RULES[field](String(form.get(field) || '')) || err.message }));
        formEl.elements.namedItem(field)?.focus();
        setError('One field needs fixing before you can place your order.');
      } else {
        setError(err.message || "Your order didn't go through. Check your connection and try again.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <section className="section cart-page">
        <div className="wrap"><p style={{ textAlign: 'center', color: 'var(--plum-2)', padding: '60px 0' }}>Loading your cart…</p></div>
      </section>
    );
  }

  if (items.length === 0) {
    return (
      <section className="section cart-page">
        <div className="wrap">
          <div className="empty-cart">
            <Lift as="h1" lines={['Your basket', 'is empty']} />
            <p>Nothing on the hook yet. Have a look around the shop.</p>
            <Link to="/shop" className="btn btn-solid btn-lg">Browse the shop</Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="section cart-page">
      <div className="wrap">
        <Lift as="h1" className="cart-title" lines={['Your basket']} />

        <div className="cart-layout">
          <ul className="cart-items">
            {items.map((item) => (
              <li className="cart-row" key={item.itemId}>
                <Link to={`/product/${item.slug}`} className={`cart-thumb yarn-twist${item.images?.length ? ' has-photo' : ''}`} style={{ '--tint': item.bg }} tabIndex={-1} aria-hidden="true">
                  <ProductImage product={item} artSize="58%" />
                </Link>
                <div className="cart-row-info">
                  <h2><Link to={`/product/${item.slug}`}>{item.name}</Link></h2>
                  {item.color && <p className="cart-color">{item.color}</p>}
                  <div className="qty" role="group" aria-label={`Quantity of ${item.name}`}>
                    <button type="button" onClick={() => updateQty(item.itemId, item.qty - 1)} aria-label="One fewer">−</button>
                    <output>{item.qty}</output>
                    <button type="button" onClick={() => updateQty(item.itemId, item.qty + 1)} aria-label="One more">+</button>
                  </div>
                </div>
                <div className="cart-row-right">
                  <span className="cart-price">{formatPrice(item.price * item.qty)}</span>
                  <button type="button" className="remove-btn" onClick={() => removeItem(item.itemId)}>Remove</button>
                </div>
              </li>
            ))}
          </ul>

          <div className="cart-summary">
            <h2>Order summary</h2>

            <div className="summary-row"><span>Subtotal</span><span>{formatPrice(subtotal)}</span></div>
            <div className="summary-row"><span>Delivery in Pakistan</span><span>{formatPrice(shippingPkr)}</span></div>
            <div className="summary-row total"><span>Total</span><span>{formatPrice(totalPkr)}</span></div>

            {!checkingOut ? (
              <button className="btn btn-solid btn-lg" onClick={() => setCheckingOut(true)}>Check out</button>
            ) : (
              <form className="checkout-form" onSubmit={handleCheckout} noValidate>
                <Field name="name" label="Full name" autoComplete="name" maxLength={100} error={fieldErrors.name} onValidate={validateField} />
                <Field name="email" label="Email" type="email" autoComplete="email" maxLength={254} error={fieldErrors.email} onValidate={validateField} />
                <Field name="phone" label="Phone, for the courier" type="tel" autoComplete="tel" maxLength={30} placeholder="0300 1234567" error={fieldErrors.phone} onValidate={validateField} />
                <Field name="line1" label="Street address" autoComplete="street-address" maxLength={200} error={fieldErrors.line1} onValidate={validateField} />
                <div className="checkout-row">
                  <Field name="city" label="City" autoComplete="address-level2" maxLength={100} error={fieldErrors.city} onValidate={validateField} />
                  <Field name="state" label="Province" optional autoComplete="address-level1" maxLength={100} />
                  <Field name="zip" label="Postcode" optional autoComplete="postal-code" maxLength={20} />
                </div>

                <div className="payment-options" role="radiogroup" aria-label="Payment method">
                  {availableMethods.length === 0 && (
                    <p className="checkout-error">Sorry, we can't take payments for {country?.name || 'this country'} yet - please contact us.</p>
                  )}
                  {availableMethods.map((m) => (
                    <label key={m.id} className={`payment-option ${method === m.id ? 'active' : ''}`}>
                      <input type="radio" name="pm" checked={method === m.id} onChange={() => setPaymentMethod(m.id)} />
                      <span>
                        {m.label}
                        <span className="payment-hint">{m.hint}</span>
                      </span>
                    </label>
                  ))}
                </div>

                <Field as="textarea" name="notes" label="Order notes" optional rows={2} maxLength={1000} placeholder="Need it by a certain date? Tell us here" />
                <p className="guest-note">
                  Everything is made by hand, so orders take about 2 weeks to make. Faster delivery is possible for an extra
                  charge - <Link to="/about#shipping">see shipping & delivery</Link>.
                </p>
                {!isAuthed && <p className="guest-note">Checking out as guest - <Link to="/login">sign in</Link> to save this order to your account.</p>}
                {error && <p className="checkout-error" role="alert">{error}</p>}
                <button type="submit" className="btn btn-solid btn-lg" disabled={submitting || !method}>
                  {submitting ? 'Placing order…' : `Place order, ${formatPrice(totalPkr)}`}
                </button>
              </form>
            )}
            <Link to="/shop" className="continue-link">Keep shopping</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
