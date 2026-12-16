import { Link } from 'react-router-dom';
import PageHero from '../components/PageHero';

export default function NotFound() {
  return (
    <section className="section">
      <div className="wrap" style={{ paddingTop: 24 }}>
        <PageHero
          title={['This stitch', 'got dropped.']}
          lede="There's no page at this address. It may have moved, or the link has a typo."
          icons={['scissors', 'thread', 'needle']}
        >
          <Link to="/shop" className="btn btn-solid btn-lg">Go to the shop</Link>
          <Link to="/" className="btn btn-lg">Home page</Link>
        </PageHero>
      </div>
    </section>
  );
}
