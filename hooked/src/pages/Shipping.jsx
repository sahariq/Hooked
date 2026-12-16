import { Link } from 'react-router-dom';
import { StitchRow } from '../components/CrochetMotifs';
import { useCurrency } from '../context/CurrencyContext';
import { formatRs } from '../lib/payments';
import { SOCIAL } from '../lib/social';
import useSeo from '../hooks/useSeo';
import './Shipping.css';

/* ✏️ EDIT ME: delivery wording lives here. Shipping prices come from the countries table
   (change them with PUT /api/currency/countries/:code), so they never go out of date on this page. */
const MAKING_TIME = 'about 2 weeks';

export default function Shipping() {
  const { countries, formatPrice, currency } = useCurrency();
  useSeo({
    title: 'Shipping & Delivery · Hooked',
    description: `Every Hooked piece is crocheted by hand to order, which takes ${MAKING_TIME}. Shipping costs, delivery times and faster delivery options.`,
    path: '/shipping',
  });

  const showConverted = currency && currency.code !== 'PKR';

  return (
    <section className="section shipping-page">
      <div className="wrap">
        <div className="section-head" style={{ textAlign: 'left', marginBottom: 30 }}>
          <span className="mono">♡ good things take time ♡</span>
          <h2>Shipping & Delivery</h2>
        </div>
        <StitchRow count={20} />

        <div className="shipping-grid">
          <article className="shipping-card">
            <h3>How long will it take?</h3>
            <p>
              Everything at Hooked is crocheted by hand, one piece at a time, and only once you order it. That takes{' '}
              <strong>{MAKING_TIME}</strong>. As soon as your piece is ready, it's carefully packaged and handed to the courier.
            </p>
            <p>
              Bigger or custom pieces can take a little longer. For <Link to="/custom">custom orders</Link>, you'll get a
              timeline along with your quote before anything starts.
            </p>
          </article>

          <article className="shipping-card highlight">
            <h3>Need it sooner?</h3>
            <p>
              Faster delivery is usually possible for an <strong>extra charge</strong>, since your piece jumps the queue.
            </p>
            <ul>
              <li>Write the date you need it by in the <strong>order notes</strong> at checkout, or</li>
              <li>
                message us{' '}
                {SOCIAL.instagram.url
                  ? <a href={SOCIAL.instagram.url} target="_blank" rel="noopener noreferrer">on Instagram @{SOCIAL.instagram.handle}</a>
                  : 'on Instagram'}{' '}
                before you order.
              </li>
            </ul>
            <p>We'll confirm whether we can make it in time, and the extra cost, before starting.</p>
          </article>

          <article className="shipping-card">
            <h3>Where do you ship?</h3>
            <p>
              Everything ships from Islamabad, Pakistan. Shipping is a flat price per order, added at checkout.
              Courier time comes on top of the {MAKING_TIME} it takes to make your order.
            </p>
            {countries.length > 0 && (
              <table className="shipping-table">
                <thead>
                  <tr><th>Shipping to</th><th>Shipping</th></tr>
                </thead>
                <tbody>
                  {countries.map((c) => (
                    <tr key={c.code}>
                      <td>{c.name}{c.codAvailable && <span className="cod-tag">cash on delivery</span>}</td>
                      <td>
                        {formatRs(c.shippingFlat)}
                        {showConverted && <span className="approx"> ≈ {formatPrice(c.shippingFlat)}</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <p className="small">
              Not on the list? Message us{SOCIAL.instagram.url ? <> on <a href={SOCIAL.instagram.url} target="_blank" rel="noopener noreferrer">Instagram</a></> : ''} and we'll see what we can do.
            </p>
          </article>

          <article className="shipping-card">
            <h3>Paying</h3>
            <p>
              In Pakistan you can pay by cash on delivery, Easypaisa or bank transfer. From abroad, you can pay by bank
              transfer. For Easypaisa and bank transfers, we start making your order once the payment is confirmed.
            </p>
          </article>
        </div>
      </div>
    </section>
  );
}
