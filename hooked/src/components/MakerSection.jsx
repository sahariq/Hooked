import { Link } from 'react-router-dom';
import ProductArt from './ProductArt';
import Lift from './Lift';
import './MakerSection.css';

/* ✏️ EDIT ME ─────────────────────────────────────────────
   1. Your photo: a square WebP or JPG, about 1000×1000px, ideally under 200 KB.
      Save it as  hooked/public/images/maker.webp  and set:  MAKER_PHOTO = '/images/maker.webp'
   2. MAKER_NAME is used for the signature under your bio.
   ──────────────────────────────────────────────────────── */
const MAKER_PHOTO = null;
const MAKER_NAME = 'Sahar';

/** variant="home": links on to the About page. variant="about": used as the About page hero, links on to the shop. */
export default function MakerSection({ variant = 'home' }) {
  const isAbout = variant === 'about';
  const Heading = isAbout ? 'h1' : 'h2';
  return (
    <section className={`section maker${isAbout ? ' is-about' : ''}`} aria-labelledby="maker-title">
      <div className="wrap maker-grid">
        {/* the photo sits in the middle of a granny square, framed by rounds of yarn */}
        <div className="maker-square">
          {MAKER_PHOTO ? (
            <img src={MAKER_PHOTO} alt={`${MAKER_NAME}, the maker behind Hooked`} width="600" height="600" loading="lazy" decoding="async" />
          ) : (
            <div className="maker-placeholder"><ProductArt icon="yarn" size="44%" /></div>
          )}
        </div>

        <div className="maker-copy">
          <Lift as={Heading} id="maker-title" lines={["Hi, I'm the hands", 'behind Hooked.']} trigger={isAbout ? 'load' : 'inview'} />
          <p>
            I picked up a hook during Covid and never really put it down. What started as coasters for my
            own kitchen turned into keychains for friends, then amigurumi for their kids, and now this little shop.
          </p>
          <p>
            Every order is made by hand, one loop at a time, in small batches so I can keep the quality where it should be.
            Thank you for supporting something handmade.
          </p>
          <p className="maker-sign">{MAKER_NAME}</p>
          <div className="maker-cta">
            {isAbout
              ? <Link to="/shop" className="btn btn-solid">Shop the collection</Link>
              : <Link to="/about" className="btn btn-solid">Read the story</Link>}
            <Link to="/custom" className="btn">Plan a custom piece</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
