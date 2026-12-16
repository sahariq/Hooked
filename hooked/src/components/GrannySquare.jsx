import { useEffect, useMemo, useState } from 'react';
import { ROUNDS } from '../lib/granny';
import './GrannySquare.css';

/*
  A classic granny square, drawn the way it's actually crocheted: from a magic ring outwards,
  one round at a time, each double crochet (dc) drawn as its chart symbol - a stem, a top bar,
  and the little yarn-over slash - in chunky yarn. Clusters of 3 dc sit in the gaps of the
  round below, just like the real thing.

  The written pattern beside it is real too; the round being worked is highlighted.
*/


const U = 17;            // depth of one round, in SVG units (viewBox is -100..100)
const STEM = 5.8;        // yarn thickness
const PER_STITCH = 17;   // ms between stitches
const ROUND_PAUSE = 260; // ms between rounds

function buildStitches() {
  const stitches = [];
  const roundStarts = [];
  let t = 250;
  ROUNDS.forEach((round, r) => {
    const k = r + 1;                 // clusters per side
    const inner = r === 0 ? 4 : (k - 1) * U + 2.5;
    const outer = k * U - 2.2;
    const span = 2 * (k * U) * 0.86; // usable length of one side
    const spacing = span / k;
    const w = Math.min(spacing * 0.26, 6.6); // gap between the 3 dc of a cluster
    roundStarts.push(t);
    for (let side = 0; side < 4; side += 1) {
      for (let c = 0; c < k; c += 1) {
        const cx = -span / 2 + spacing * (c + 0.5);
        for (let s = -1; s <= 1; s += 1) {
          const x0 = cx + s * w;
          const x1 = cx + s * w * 1.35; // clusters fan out slightly, like real dc
          stitches.push({ round: r, side, x0, x1, y0: -inner, y1: -outer, delay: t });
          t += PER_STITCH;
        }
      }
    }
    t += ROUND_PAUSE;
  });
  return { stitches, roundStarts, total: t };
}

export default function GrannySquare({ onRoundChange, className = '' }) {
  const { stitches, roundStarts, total } = useMemo(() => buildStitches(), []);
  const [run, setRun] = useState(0);

  // Tell the parent which round is being worked, so the written pattern can follow along.
  useEffect(() => {
    if (!onRoundChange) return undefined;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { onRoundChange(-1); return undefined; }
    const timers = roundStarts.map((start, i) => setTimeout(() => onRoundChange(i), start));
    timers.push(setTimeout(() => onRoundChange(-1), total + 200));
    return () => timers.forEach(clearTimeout);
  }, [run, roundStarts, total, onRoundChange]);

  return (
    <button
      type="button"
      className={`granny ${className}`}
      onClick={() => setRun((n) => n + 1)}
      aria-label="A granny square crocheted round by round. Press to crochet it again."
      title="Crochet it again"
    >
      <svg key={run} viewBox="-104 -104 208 208" aria-hidden="true">
        {/* chart paper */}
        <g className="granny-grid">
          {Array.from({ length: 13 }, (_, i) => -96 + i * 16).map((v) => (
            <g key={v}>
              <line x1={v} y1="-100" x2={v} y2="100" />
              <line x1="-100" y1={v} x2="100" y2={v} />
            </g>
          ))}
        </g>

        {/* the magic ring */}
        <circle className="granny-ring" r="3.2" style={{ animationDelay: '0ms' }} />

        {stitches.map((st, i) => {
          const round = ROUNDS[st.round];
          const mx = (st.x0 + st.x1) / 2;
          const my = (st.y0 + st.y1) / 2;
          return (
            <g key={i} transform={`rotate(${st.side * 90})`} className="granny-st" style={{ '--d': `${st.delay}ms` }}>
              {/* stem */}
              <line x1={st.x0} y1={st.y0} x2={st.x1} y2={st.y1 + 1.6} stroke={round.color} strokeWidth={STEM} pathLength="1" className="st-stem" />
              {/* top bar */}
              <line x1={st.x1 - 1.5} y1={st.y1 + 1.4} x2={st.x1 + 1.5} y2={st.y1 + 1.4} stroke={round.shade} strokeWidth={STEM * 0.55} className="st-top" />
              {/* yarn-over slash */}
              <line x1={mx - 1.9} y1={my + 1.6} x2={mx + 1.9} y2={my - 1.6} stroke={round.shade} strokeWidth="1.3" className="st-top" />
            </g>
          );
        })}

      </svg>
    </button>
  );
}
