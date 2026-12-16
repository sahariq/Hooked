import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import './StoryThread.css';

/*
  "From one hook to a little shop", told along a strand of yarn.

  As you scroll, the strand unspools down the page (a yarn ball rides on its end), swinging
  from chapter to chapter. When it reaches a chapter, that chapter's stitched tile pops in and
  its year tag swings on its string. A faint dashed line shows where the yarn is heading.

  The path is measured from where the tiles actually are, so it follows the layout on any
  screen size (a big S-curve on desktop, a straight run down the side on phones).
*/

// One picture per chapter (Fluent Emoji, MIT - see public/illustrations/LICENSE.txt)
const PICTURES = { yarn: 'yarn', coaster: 'coffee', keychain: 'key', bunny: 'teddy', shop: 'shop' };

export default function StoryThread({ chapters }) {
  const wrapRef = useRef(null);
  const tileRefs = useRef([]);
  const maskPathRef = useRef(null);
  const ballRef = useRef(null);
  const [geo, setGeo] = useState(null);      // { d, w, h, stops: [y...] }
  const [reached, setReached] = useState(0); // how many chapters the yarn has reached

  // Measure the tiles and draw a path that weaves through them
  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return undefined;
    const measure = () => {
      const box = wrap.getBoundingClientRect();
      const pts = tileRefs.current.filter(Boolean).map((el) => {
        const r = el.getBoundingClientRect();
        return { x: r.left - box.left + r.width / 2, y: r.top - box.top + r.height / 2 };
      });
      if (!pts.length) return;
      const start = { x: pts[0].x, y: 0 };
      let d = `M${start.x} ${start.y}`;
      let prev = start;
      for (const p of pts) {
        const dy = p.y - prev.y;
        d += ` C${prev.x} ${prev.y + dy * 0.55}, ${p.x} ${p.y - dy * 0.55}, ${p.x} ${p.y}`;
        prev = p;
      }
      setGeo({ d, w: box.width, h: box.height, stops: pts.map((p) => p.y) });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [chapters.length]);

  // Unspool the yarn with the scroll position
  useEffect(() => {
    if (!geo) return undefined;
    const wrap = wrapRef.current;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const ghost = wrap.querySelector('.thread-ghost');
    const total = ghost?.getTotalLength?.() || 1;
    let frame = 0;

    const update = () => {
      frame = 0;
      const r = wrap.getBoundingClientRect();
      // the end of the yarn sits a little below the middle of the screen
      const p = reduce ? 1 : Math.min(1, Math.max(0, (window.innerHeight * 0.62 - r.top) / r.height));
      const pt = ghost.getPointAtLength(p * total);
      maskPathRef.current?.setAttribute('stroke-dashoffset', String(1 - p));
      ballRef.current?.setAttribute('transform', `translate(${pt.x} ${pt.y}) rotate(${p * 900})`);
      const count = geo.stops.filter((y) => y <= pt.y + 4).length;
      setReached((c) => (c === count ? c : count));
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [geo]);

  return (
    <div className="story-thread" ref={wrapRef} data-no-reveal>
      {geo && (
        <svg className="thread-svg" width={geo.w} height={geo.h} viewBox={`0 0 ${geo.w} ${geo.h}`} aria-hidden="true">
          <defs>
            <mask id="thread-drawn" maskUnits="userSpaceOnUse" x="0" y="0" width={geo.w} height={geo.h}>
              <path ref={maskPathRef} d={geo.d} fill="none" stroke="#fff" strokeWidth="18" strokeLinecap="round" pathLength="1" strokeDasharray="1 1" strokeDashoffset="1" />
            </mask>
          </defs>
          {/* where the yarn is heading: a faint dashed guide, like a line in a pattern */}
          <path className="thread-ghost" d={geo.d} />
          {/* the yarn itself, revealed as you scroll */}
          <g mask="url(#thread-drawn)">
            <path className="thread-yarn" d={geo.d} />
            <path className="thread-twist" d={geo.d} />
          </g>
          {/* the ball it's unwinding from */}
          <g ref={ballRef} className="thread-ball">
            <circle r="13" />
            <path d="M-11 -4 Q0 4 11 -4 M-12 4 Q0 12 12 4 M-5 -12 Q4 0 -3 12" />
          </g>
        </svg>
      )}

      <ol className="story-list">
        {chapters.map((c, i) => (
          <li key={c.title} className={`story-row${i % 2 ? ' is-flipped' : ''}${i < reached ? ' is-reached' : ''}`}>
            <div className="story-tile-spot">
              <div className="story-tile" ref={(el) => { tileRefs.current[i] = el; }} style={{ '--tilt': `${i % 2 ? 4 : -4}deg` }}>
                <span className="story-tag">{c.when}</span>
                <img src={`/illustrations/${PICTURES[c.picture] || 'yarn'}.svg`} alt="" aria-hidden="true" draggable="false" />
              </div>
            </div>
            <div className="story-words">
              <h3>{c.title}</h3>
              <p>{c.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
