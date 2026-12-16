import Lift from './Lift';
import './PageHero.css';

/*
  The opening of an inner page: a lifting headline, a line of text, optional actions,
  and a small cluster of icons on stitched tiles. The tiles fly in from scattered
  positions, snap into place, then float gently over a soft pink-and-blue glow -
  the same idea as the floating logo on careers.ccript.com, in yarn colours.

    <PageHero title={['Shipping &', 'delivery']} lede="..." icons={['package', 'truck', 'gift']} />

  Icons are file names in public/illustrations/ (Fluent Emoji, MIT).
*/
export default function PageHero({ title, lede, icons = [], children, className = '' }) {
  return (
    <header className={`page-hero ${className}`} data-no-reveal>
      <div className="page-hero-copy">
        <Lift as="h1" lines={title} />
        {lede && <p className="page-hero-lede">{lede}</p>}
        {children && <div className="page-hero-actions">{children}</div>}
      </div>
      {icons.length > 0 && (
        <div className="page-hero-art" aria-hidden="true">
          {icons.slice(0, 3).map((name, i) => (
            <span key={name} className={`ph-tile ph-tile-${i + 1}`}>
              <img src={`/illustrations/${name}.svg`} alt="" draggable="false" />
            </span>
          ))}
        </div>
      )}
    </header>
  );
}
