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

const PLUM = '#3B1F33';
const PINK = '#F48FB1';
const PINK_D = '#C2537C';
const BLUE = '#9CC6EE';
const BLUE_D = '#4F86C6';
const LIGHT_PINK = '#FBD3E1';

// Small pictures for each chapter, in the shop's pink and blue
const PICTURES = {
  rain: (
    <>
      {[[30, 22], [58, 12], [86, 24], [44, 44], [76, 40]].map(([x, y]) => (
        <path key={`${x}${y}`} d={`M${x} ${y} q-4 7 0 10 q4 -3 0 -10z`} fill={BLUE} stroke={BLUE_D} strokeWidth="1.5" />
      ))}
      {/* the hook */}
      <path d="M60 104 V62 q0 -12 -9 -12 q-8 0 -8 8" fill="none" stroke={PLUM} strokeWidth="6" strokeLinecap="round" />
      <rect x="52" y="78" width="16" height="24" rx="5" fill={PINK} stroke={PLUM} strokeWidth="3" />
    </>
  ),
  coaster: (
    <g transform="rotate(-8 60 64)">
      <rect x="22" y="26" width="76" height="76" rx="9" fill={PINK} stroke={PLUM} strokeWidth="3.5" />
      <rect x="33" y="37" width="54" height="54" rx="6" fill={BLUE} />
      <rect x="44" y="48" width="32" height="32" rx="4" fill={LIGHT_PINK} />
      <rect x="54" y="58" width="12" height="12" rx="2" fill={BLUE_D} />
      {[[60, 31], [60, 97], [27, 64], [93, 64], [60, 42], [60, 86], [38, 64], [82, 64]].map(([x, y]) => (
        <circle key={`${x}${y}`} cx={x} cy={y} r="2" fill={PLUM} opacity=".5" />
      ))}
    </g>
  ),
  keychain: (
    <>
      <circle cx="60" cy="22" r="11" fill="none" stroke="#D9A62E" strokeWidth="4.5" />
      <path d="M60 33 V46" stroke="#D9A62E" strokeWidth="3" strokeDasharray="4 3" strokeLinecap="round" />
      <path d="M60 104 C30 86 22 70 26 58 C30 46 48 44 60 56 C72 44 90 46 94 58 C98 70 90 86 60 104Z" fill={PINK} stroke={PLUM} strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M40 62 q6 -8 14 -4" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".7" />
    </>
  ),
  bunny: (
    <>
      <ellipse cx="46" cy="34" rx="9" ry="24" fill={LIGHT_PINK} stroke={PLUM} strokeWidth="3" transform="rotate(-10 46 34)" />
      <ellipse cx="74" cy="34" rx="9" ry="24" fill={LIGHT_PINK} stroke={PLUM} strokeWidth="3" transform="rotate(10 74 34)" />
      <ellipse cx="46" cy="36" rx="3.5" ry="15" fill={PINK} transform="rotate(-10 46 36)" />
      <ellipse cx="74" cy="36" rx="3.5" ry="15" fill={PINK} transform="rotate(10 74 36)" />
      <circle cx="60" cy="76" r="30" fill={BLUE} stroke={PLUM} strokeWidth="3.5" />
      <circle cx="50" cy="72" r="4" fill={PLUM} /><circle cx="70" cy="72" r="4" fill={PLUM} />
      <circle cx="51.5" cy="70.5" r="1.3" fill="#fff" /><circle cx="71.5" cy="70.5" r="1.3" fill="#fff" />
      <ellipse cx="44" cy="82" rx="5" ry="3" fill={PINK} /><ellipse cx="76" cy="82" rx="5" ry="3" fill={PINK} />
      <path d="M56 81 h8 l-4 4z" fill={PLUM} />
    </>
  ),
  shop: (
    <>
      <rect x="22" y="48" width="76" height="56" rx="4" fill={LIGHT_PINK} stroke={PLUM} strokeWidth="3.5" />
      {/* striped awning */}
      <path d="M16 48 L24 26 H96 L104 48 Z" fill="#fff" stroke={PLUM} strokeWidth="3.5" strokeLinejoin="round" />
      {[0, 1, 2, 3].map((i) => <path key={i} d={`M${30 + i * 18} 26 L${26 + i * 22} 48 H${37 + i * 22} L${39 + i * 18} 26Z`} fill={PINK} />)}
      <path d="M16 48 q8 8 15 0 q7.5 8 15 0 q7.5 8 15 0 q7.5 8 15 0 q7.5 8 14 0 q7 8 14 0" fill="none" stroke={PLUM} strokeWidth="3" />
      <rect x="66" y="66" width="20" height="38" rx="3" fill={BLUE} stroke={PLUM} strokeWidth="3" />
      <circle cx="81" cy="86" r="2" fill={PLUM} />
      <rect x="32" y="66" width="24" height="20" rx="3" fill="#fff" stroke={PLUM} strokeWidth="3" />
      <path d="M44 66 V86 M32 76 H56" stroke={PLUM} strokeWidth="2" />
      <path d="M58 16 q2 -6 6 0 q4 -6 6 0 q0 5 -6 9 q-6 -4 -6 -9z" fill={PINK_D} />
    </>
  ),
};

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
                <svg viewBox="0 0 120 120" aria-hidden="true">{PICTURES[c.picture]}</svg>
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
