import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ProductImage from '../components/ProductImage';
import { useCart } from '../context/CartContext';
import { useCurrency } from '../context/CurrencyContext';
import { useCustomerAuth } from '../context/CustomerAuthContext';
import { api } from '../api/client';
import { methodsForCountry } from '../lib/payments';
import './Cart.css';

export default function Cart() {
  const { cartId, items, loading, removeItem, updateQty, subtotal, clearLocalCart } = useCart();
  const { countries, countryCode: defaultCountry, currencyCode: defaultCurrency, convert, currency } = useCurrency();
  const { isAuthed } = useCustomerAuth();
  const navigate = useNavigate();

  const [checkingOut, setCheckingOut] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [selectedCountry, setSelectedCountry] = useState(defaultCountry || 'PK');
  const [paymentMethod, setPaymentMethod] = useState(null);
  const [manualMethods, setManualMethods] = useState([]);

  useEffect(() => {
    api.getPaymentMethods().then(setManualMethods).catch(() => setManualMethods([]));
  }, []);

  const country = countries.find((c) => c.code === selectedCountry);
  const availableMethods = methodsForCountry(country, manualMethods);
  // keep the shopper's choice if it's still offered for this country, otherwise fall back to the first option
  const method = availableMethods.some((m) => m.id === paymentMethod) ? paymentMethod : availableMethods[0]?.id;
  const shippingPkr = country?.shippingFlat ?? 0;
  const totalPkr = subtotal + shippingPkr;

  async function handleCheckout(e) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    const form = new FormData(e.target);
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
          country: selectedCountry,
        },
        countryCode: selectedCountry,
        currencyCode: defaultCurrency || country?.defaultCurrency || 'PKR',
        paymentMethod: method,
        notes: form.get('notes') || undefined,
      });
      clearLocalCart();
      // the view token lets a guest see their order and report their payment
      navigate(`/order/${order.id}?token=${encodeURIComponent(order.viewToken)}`);
    } catch (err) {
      setError(err.message || 'Something went wrong placing your order.');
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
            <h1>Your basket is empty</h1>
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
        <h1 className="cart-title">Your basket</h1>

        <div className="cart-layout">
          <ul className="cart-items">
            {items.map((item) => (
              <li className="cart-row" key={item.itemId}>
                <Link to={`/product/${item.slug}`} className={`cart-thumb yarn-twist${item.images?.length ? ' has-photo' : ''}`} style={{ '--tint': item.bg }} tabIndex={-1} aria-hidden="true">
                  <ProductImage product={item} artSize="70%" />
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
                  <span className="cart-price">{currency?.symbol || 'Rs'} {convert(item.price * item.qty).toFixed(2)}</span>
                  <button type="button" className="remove-btn" onClick={() => removeItem(item.itemId)}>Remove</button>
                </div>
              </li>
            ))}
          </ul>

          <div className="cart-summary">
            <h2>Order summary</h2>

            {!checkingOut && (
              <label className="ship-to-label">
                Shipping to
                <select value={selectedCountry} onChange={(e) => setSelectedCountry(e.target.value)}>
                  {countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
                </select>
              </label>
            )}

            <div className="summary-row"><span>Subtotal</span><span>{currency?.symbol || 'Rs'} {convert(subtotal).toFixed(2)}</span></div>
            <div className="summary-row"><span>Shipping</span><span>{currency?.symbol || 'Rs'} {convert(shippingPkr).toFixed(2)}</span></div>
            <div className="summary-row total"><span>Total</span><span>{currency?.symbol || 'Rs'} {convert(totalPkr).toFixed(2)}</span></div>

            {!checkingOut ? (
              <button className="btn btn-solid btn-lg" onClick={() => setCheckingOut(true)}>Check out</button>
            ) : (
              <form className="checkout-form" onSubmit={handleCheckout}>
                <label className="field">Full name<input name="name" required autoComplete="name" /></label>
                <label className="field">Email<input name="email" type="email" required autoComplete="email" /></label>
                <label className="field">Phone, for the courier<input name="phone" type="tel" required maxLength={30} autoComplete="tel" /></label>
                <label className="field">Street address<input name="line1" required autoComplete="street-address" /></label>
                <div className="checkout-row">
                  <label className="field">City<input name="city" required autoComplete="address-level2" /></label>
                  <label className="field">Province<input name="state" autoComplete="address-level1" /></label>
                  <label className="field">Postcode<input name="zip" autoComplete="postal-code" /></label>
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

                <label className="field">Order notes <em>(optional)</em><textarea name="notes" rows="2" placeholder="Need it by a certain date? Tell us here" /></label>
                <p className="guest-note">
                  Everything is made by hand, so orders take about 2 weeks to make. Faster delivery is possible for an extra
                  charge - <Link to="/shipping">see shipping & delivery</Link>.
                </p>
                {!isAuthed && <p className="guest-note">Checking out as guest - <Link to="/login">sign in</Link> to save this order to your account.</p>}
                {error && <p className="checkout-error">{error}</p>}
                <button type="submit" className="btn btn-solid btn-lg" disabled={submitting || !method}>
                  {submitting ? 'Placing order…' : `Place order, ${currency?.symbol || 'Rs'} ${convert(totalPkr).toFixed(2)}`}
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
