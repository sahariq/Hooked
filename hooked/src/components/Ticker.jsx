import './Ticker.css';

/*
  An endless strip of short facts about the shop, scrolling sideways under the hero.
  The list is rendered twice so the loop is seamless; screen readers get it once.
  Each phrase is separated by a single-crochet "x" from the stitch key. Hovering pauses it,
  and it stays still for people who've asked their device for reduced motion.
*/
export default function Ticker({ items }) {
  const row = (hidden) => (
    <ul className="ticker-row" aria-hidden={hidden || undefined}>
      {items.map((t) => (
        <li key={t}>
          <span>{t}</span>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </li>
      ))}
    </ul>
  );
  return (
    <div className="ticker" data-no-reveal>
      <div className="ticker-track">
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}
