import { Link } from 'react-router-dom';
import { useCurrency } from '../context/CurrencyContext';
import { SOCIAL } from '../lib/social';
import useSeo from '../hooks/useSeo';
import PageHero from '../components/PageHero';
import CustomCta from '../components/CustomCta';
import './Shipping.css';

/* ✏️ EDIT ME: delivery wording lives here. The delivery price comes from the countries table
   (Pakistan's shipping_flat_cents), so it always matches what checkout charges. */
const MAKING_TIME = 'about 2 weeks';

export default function Shipping() {
  const { country, formatPrice } = useCurrency();
  const deliveryPrice = country ? formatPrice(country.shippingFlat) : null;

  useSeo({
    title: 'Shipping & Delivery · Hooked',
    description: `Every Hooked piece is crocheted by hand to order, which takes ${MAKING_TIME}, then delivered anywhere in Pakistan.`,
    path: '/shipping',
  });

  const insta = SOCIAL.instagram.url
    ? <a href={SOCIAL.instagram.url} target="_blank" rel="noopener noreferrer">on Instagram @{SOCIAL.instagram.handle}</a>
    : 'on Instagram';

  return (
    <>
    <section className="section shipping-page">
      <div className="wrap">
        <PageHero
          title={['Shipping &', 'delivery']}
          lede="Everything is crocheted by hand once you order it, then delivered to your door anywhere in Pakistan."
          icons={['package', 'truck', 'gift']}
        />

        <div className="shipping-grid">
          <article className="shipping-card">
            <h2>How long will it take?</h2>
            <p>
              Every piece is made one at a time, and only once you order it. That takes <strong>{MAKING_TIME}</strong>.
              As soon as it's ready, it's carefully packaged and handed to the courier.
            </p>
            <p>
              Bigger or custom pieces can take a little longer. For <Link to="/custom">custom orders</Link>, you'll get a
              timeline along with your quote before anything starts.
            </p>
          </article>

          <article className="shipping-card highlight">
            <h2>Need it sooner?</h2>
            <p>Faster delivery is usually possible for an <strong>extra charge</strong>, since your piece jumps the queue.</p>
            <ul>
              <li>Write the date you need it by in the <strong>order notes</strong> at checkout, or</li>
              <li>message us {insta} before you order.</li>
            </ul>
            <p>We'll confirm whether we can make it in time, and the extra cost, before starting.</p>
          </article>

          <article className="shipping-card">
            <h2>Where do you deliver?</h2>
            <p>Anywhere in <strong>Pakistan</strong>, by courier from Islamabad. We don't ship internationally.</p>
            {deliveryPrice && (
              <p className="shipping-price">
                <span>Delivery</span>
                <strong>{deliveryPrice}</strong>
                <span>Flat, per order, wherever you are in Pakistan.</span>
              </p>
            )}
            <p className="small">Courier time comes on top of the {MAKING_TIME} it takes to make your order.</p>
          </article>

          <article className="shipping-card">
            <h2>Paying</h2>
            <p>
              Pay by <strong>cash on delivery</strong>, <strong>Easypaisa</strong> or <strong>bank transfer</strong>.
              For Easypaisa and bank transfers, we start making your order once the payment is confirmed.
            </p>
          </article>
        </div>
      </div>
    </section>
    <CustomCta title={['Need something', 'made just for you?']} text="Custom pieces follow the same timeline: about 2 weeks once you approve the quote." />
    </>
  );
}
