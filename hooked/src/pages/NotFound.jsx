import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <section className="section">
      <div className="wrap" style={{ maxWidth: 760, paddingTop: 40, paddingBottom: 40 }}>
        <h1 style={{ fontSize: 'clamp(48px, 7vw, 96px)' }}>This stitch got dropped.</h1>
        <p style={{ color: 'var(--plum-2)', fontSize: 18, margin: '18px 0 30px', maxWidth: '48ch' }}>
          There's no page at this address. It may have moved, or the link has a typo.
        </p>
        <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
          <Link to="/shop" className="btn btn-solid btn-lg">Go to the shop</Link>
          <Link to="/" className="btn btn-lg">Home page</Link>
        </div>
      </div>
    </section>
  );
}
