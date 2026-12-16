import { Link } from 'react-router-dom';
import MakerSection from '../components/MakerSection';
import StoryThread from '../components/StoryThread';
import ShippingInfo from '../components/ShippingInfo';
import { SOCIAL } from '../lib/social';
import useSeo from '../hooks/useSeo';
import useFlood from '../hooks/useFlood';
import Lift from '../components/Lift';
import './About.css';

/* ✏️ EDIT ME ───────────────────────────────────────────────
   BEHIND: photos for the "workspace" strip. While this list is empty the section is hidden.
   Add WebP photos (~800px square, under 150 KB each) to public/images/behind/ and list them:
     { src: '/images/behind/yarn-stash.webp', caption: 'My yarn stash' }
   The caption doubles as the image's alt text.
   ─────────────────────────────────────────────────────────── */
const CONTACT_EMAIL = 'sahariqbalmalik05@gmail.com';
const BEHIND = [];

const SEO = {
  title: 'About Hooked · Handmade Crochet from Islamabad',
  description:
    'Meet the maker behind Hooked: small-batch handmade crochet coasters, keychains and amigurumi, made to order in Islamabad and delivered across Pakistan.',
};

// The story is taken straight from the maker bio: nothing here is invented.
const STORY = [
  { when: '2021', picture: 'yarn', title: 'Covid, and a hook', text: 'I picked up a hook during Covid and never really put it down.' },
  { when: 'First', picture: 'coaster', title: 'Coasters', text: 'The first things I made were coasters for my own kitchen.' },
  { when: 'Then', picture: 'keychain', title: 'Keychains', text: 'Then came keychains for friends.' },
  { when: 'Then', picture: 'bunny', title: 'Amigurumi', text: 'Then amigurumi for their kids.' },
  { when: 'Now', picture: 'shop', title: 'This little shop', text: 'And now, Hooked: handmade to order in Islamabad, delivered across Pakistan.' },
];

const VALUES = [
  { icon: 'sparkles', title: 'Small batch, always', text: 'I only make a handful of each piece at a time, so quality never gets rushed.' },
  { icon: 'thread', title: 'Every stitch by hand', text: 'No machines, no factories. Just a hook, good yarn, and a lot of patience.' },
  { icon: 'gift', title: 'Packaged with care', text: 'Every order is wrapped like a gift, because handmade things deserve that.' },
  { icon: 'letter', title: 'Custom-friendly', text: "Got an idea that's not in the shop? That's my favourite kind of order." },
];

// `plain` is the text-only answer used for search engines' FAQ results.
const FAQ = [
  { q: 'Where do you deliver?', a: 'Everything is made in Islamabad and delivered anywhere in Pakistan. I don’t ship internationally.', plain: 'Everything is made in Islamabad and delivered anywhere in Pakistan. There is no international shipping.' },
  {
    q: 'How long does an order take?',
    a: <>Everything is made by hand to order, so it takes about 2 weeks to make, then it's carefully packaged and sent out. See <Link to="/about#shipping">shipping & delivery</Link> for costs.</>,
    plain: 'Everything is made by hand to order, so it takes about 2 weeks to make, then it is carefully packaged and sent out.',
  },
  {
    q: 'Can I get it faster?',
    a: <>Usually, yes. Faster delivery is available for an extra charge. Mention it in your order notes or message me on Instagram before ordering, and I'll confirm the price before I start.</>,
    plain: 'Usually, yes. Faster delivery is available for an extra charge; mention it in the order notes or message on Instagram, and the price is confirmed before work starts.',
  },
  {
    q: 'Can I ask for something custom?',
    a: <>Yes, please do! Send me your idea on the <Link to="/custom">custom order page</Link>. I reply within 2 business days with a quote, and I always confirm pricing before I start your piece.</>,
    plain: 'Yes. Send your idea through the custom order page. You get a quote within 2 business days, and pricing is confirmed before work starts.',
  },
];

export default function About() {
  const contactRef = useFlood();
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  useSeo({
    title: SEO.title,
    description: SEO.description,
    path: '/about',
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        { '@type': 'AboutPage', '@id': `${origin}/about#page`, url: `${origin}/about`, name: SEO.title, description: SEO.description, about: { '@id': `${origin}/#organization` } },
        {
          '@type': 'Organization', '@id': `${origin}/#organization`, name: 'Hooked', url: origin, email: CONTACT_EMAIL,
          description: 'Handmade-to-order crochet: coasters, keychains and amigurumi.',
          address: { '@type': 'PostalAddress', addressLocality: 'Islamabad', addressCountry: 'PK' },
          areaServed: 'PK', sameAs: SOCIAL.instagram.url ? [SOCIAL.instagram.url] : undefined,
        },
        { '@type': 'FAQPage', '@id': `${origin}/about#faq`, mainEntity: FAQ.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.plain } })) },
      ],
    },
  });

  return (
    <>
      <MakerSection variant="about" />

      {/* ---------- the story, told along a strand of yarn that unspools as you scroll ---------- */}
      <section className="section ab-story" aria-labelledby="ab-story-title">
        <div className="wrap">
          <div className="section-head">
            <h2 id="ab-story-title">From one hook to a little shop</h2>
          </div>
          <StoryThread chapters={STORY} />
        </div>
      </section>

      {/* ---------- values ---------- */}
      <section className="section ab-values" aria-labelledby="ab-values-title">
        <div className="wrap">
          <div className="section-head">
            <h2 id="ab-values-title">A few things I stand by</h2>
          </div>
          <ul className="ab-values-grid">
            {VALUES.map((v) => (
              <li key={v.title}>
                <span className="ab-value-icon" aria-hidden="true"><img src={`/illustrations/${v.icon}.svg`} alt="" /></span>
                <div>
                  <h3>{v.title}</h3>
                  <p>{v.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ---------- workspace photos (hidden until there are some) ---------- */}
      {BEHIND.length > 0 && (
        <section className="section ab-behind" aria-labelledby="ab-behind-title">
          <div className="wrap">
            <div className="section-head"><h2 id="ab-behind-title">A peek at my workspace</h2></div>
            <ul className="ab-photos">
              {BEHIND.map((b) => (
                <li key={b.src}>
                  <img src={b.src} alt={b.caption} width="400" height="400" loading="lazy" decoding="async" />
                  <p>{b.caption}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* ---------- questions ---------- */}
      <ShippingInfo />

      <section className="section ab-faq" aria-labelledby="ab-faq-title">
        <div className="wrap ab-faq-grid">
          <div className="section-head">
            <h2 id="ab-faq-title">Things people often ask</h2>
          </div>
          <div className="ab-faq-list">
            {FAQ.map((f) => (
              <details key={f.q} className="ab-faq-item">
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- say hi ---------- */}
      <section className="ab-contact" ref={contactRef} data-no-reveal aria-labelledby="ab-contact-title">
        <div className="wrap ab-contact-inner">
          <div>
            <Lift as="h2" id="ab-contact-title" lines={['Questions before', 'you order?']} trigger="inview" />
            <p>Message any time. I read and answer every message myself.</p>
          </div>
          <div className="ab-contact-actions">
            {SOCIAL.instagram.url && (
              <a href={SOCIAL.instagram.url} target="_blank" rel="noopener noreferrer" className="btn btn-cherry">Message @{SOCIAL.instagram.handle}</a>
            )}
            <a href={`mailto:${CONTACT_EMAIL}`} className="btn">Send an email</a>
          </div>
        </div>
      </section>
    </>
  );
}
