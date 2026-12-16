import { useId } from 'react';

/*
  Amigurumi-style illustrations for each product type, drawn in SVG so they stay crisp and tiny.
  Every shape gets a crochet "V-stitch" texture laid over its fill, safety eyes get a glint,
  and keychains hang from a little gold ring. These stand in until real product photos exist.

  To add one: give it a key here and add the same key to ICONS in pages/admin/AdminProducts.jsx.
*/

const PLUM = '#3B1F33';
const GOLD = '#D9A62E';
const CHEEK = '#F7A3C0';

function Shape({ el: El = 'path', tex, fill, outline = true, ...props }) {
  return (
    <>
      <El {...props} fill={fill} stroke={outline ? PLUM : 'none'} strokeWidth={outline ? 3 : 0} strokeLinejoin="round" />
      <El {...props} fill={`url(#${tex})`} stroke="none" />
    </>
  );
}

const Eye = ({ x, y, r = 5.5 }) => (
  <g>
    <circle cx={x} cy={y} r={r} fill={PLUM} />
    <circle cx={x + r * 0.35} cy={y - r * 0.38} r={r * 0.32} fill="#fff" />
  </g>
);
const Cheek = ({ x, y }) => <ellipse cx={x} cy={y} rx="7" ry="4" fill={CHEEK} opacity=".85" />;
const Smile = ({ x, y, w = 7 }) => (
  <path d={`M${x - w} ${y} q${w} ${w * 0.85} ${w * 2} 0`} fill="none" stroke={PLUM} strokeWidth="2.6" strokeLinecap="round" />
);
const Ring = ({ x = 100, y = 26, to = 52 }) => (
  <g fill="none" stroke={GOLD} strokeLinecap="round">
    <circle cx={x} cy={y} r="13" strokeWidth="5" />
    <path d={`M${x} ${y + 13} V${to}`} strokeWidth="3.4" strokeDasharray="5 3.5" />
  </g>
);

const ART = {
  strawberry: (t) => (
    <>
      <Ring to={60} />
      <Shape tex={t} fill="#E8455B" d="M100 182 C60 162 36 124 42 94 C48 66 76 60 100 70 C124 60 152 66 158 94 C164 124 140 162 100 182Z" />
      {[[70, 98], [128, 96], [82, 146], [118, 148], [100, 166], [60, 126], [140, 124]].map(([x, y]) => (
        <ellipse key={`${x}${y}`} cx={x} cy={y} rx="3" ry="4.6" fill="#FFC94D" />
      ))}
      <Shape tex={t} fill="#3DBE8B" d="M100 74 L84 58 L96 62 L100 48 L104 62 L116 58 Z M100 74 L70 70 L86 64 Z M100 74 L130 70 L114 64 Z" />
      <Eye x={86} y={116} /><Eye x={114} y={116} />
      <Cheek x={74} y={128} /><Cheek x={126} y={128} />
      <Smile x={100} y={128} w={6} />
    </>
  ),
  cherry: (t) => (
    <>
      <Ring y={22} to={40} />
      <path d="M100 42 C92 70 80 96 72 118 M100 42 C110 68 120 88 130 108" fill="none" stroke="#2E8F67" strokeWidth="5" strokeLinecap="round" />
      <Shape tex={t} fill="#3DBE8B" d="M100 44 C112 30 136 30 146 42 C132 54 112 54 100 44Z" />
      <Shape tex={t} el="circle" fill="#D93A55" cx="70" cy="142" r="34" />
      <Shape tex={t} el="circle" fill="#E8455B" cx="132" cy="130" r="30" />
      <Eye x={60} y={140} r={4.6} /><Eye x={82} y={140} r={4.6} /><Smile x={71} y={152} w={5} />
      <Eye x={123} y={128} r={4.2} /><Eye x={142} y={128} r={4.2} /><Smile x={132} y={139} w={4.5} />
    </>
  ),
  flower: (t) => (
    <>
      <Ring y={22} to={44} />
      {Array.from({ length: 6 }, (_, i) => (
        <Shape key={i} tex={t} el="ellipse" fill="#C9A8F2" cx="100" cy="74" rx="22" ry="32" transform={`rotate(${i * 60} 100 116)`} />
      ))}
      <Shape tex={t} el="circle" fill="#FFC94D" cx="100" cy="116" r="30" />
      <Eye x={90} y={112} r={4.6} /><Eye x={110} y={112} r={4.6} />
      <Cheek x={82} y={124} /><Cheek x={118} y={124} />
      <Smile x={100} y={124} w={5} />
    </>
  ),
  coaster: (t) => (
    <g transform="rotate(-7 100 100)">
      <Shape tex={t} el="rect" fill="#3DBE8B" x="28" y="28" width="144" height="144" rx="14" />
      <Shape tex={t} el="rect" fill="#5F86E6" x="46" y="46" width="108" height="108" rx="10" outline={false} />
      <Shape tex={t} el="rect" fill="#FFC94D" x="64" y="64" width="72" height="72" rx="8" outline={false} />
      <Shape tex={t} el="rect" fill="#EC5F95" x="82" y="82" width="36" height="36" rx="6" outline={false} />
      {/* the little ch-space holes a real granny square has */}
      {[[100, 37], [100, 163], [37, 100], [163, 100], [100, 55], [100, 145], [55, 100], [145, 100], [100, 73], [100, 127], [73, 100], [127, 100]].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="2.6" fill={PLUM} opacity=".55" />
      ))}
      <circle cx="100" cy="100" r="3" fill={PLUM} opacity=".55" />
    </g>
  ),
  daisy: (t) => (
    <>
      <Shape tex={t} el="circle" fill="#FFF7E8" cx="100" cy="100" r="80" />
      {Array.from({ length: 12 }, (_, i) => (
        <Shape key={i} tex={t} el="ellipse" fill="#FFFFFF" cx="100" cy="48" rx="12" ry="26" transform={`rotate(${i * 30} 100 100)`} />
      ))}
      <Shape tex={t} el="circle" fill="#FFC94D" cx="100" cy="100" r="28" />
      <Eye x={91} y={97} r={4.4} /><Eye x={109} y={97} r={4.4} /><Smile x={100} y={108} w={5} />
    </>
  ),
  target: (t) => (
    <>
      <Shape tex={t} el="circle" fill="#EC5F95" cx="100" cy="100" r="80" />
      <Shape tex={t} el="circle" fill="#FFC94D" cx="100" cy="100" r="64" />
      <Shape tex={t} el="circle" fill="#3DBE8B" cx="100" cy="100" r="48" />
      <Shape tex={t} el="circle" fill="#5F86E6" cx="100" cy="100" r="32" />
      <Shape tex={t} el="circle" fill="#FFFFFF" cx="100" cy="100" r="16" />
    </>
  ),
  fox: (t) => (
    <>
      <Shape tex={t} fill="#F08A3E" d="M150 150 C182 140 184 104 166 92 C176 118 160 136 140 138Z" />
      <path d="M166 92 C176 104 178 118 172 128 C168 112 164 100 166 92Z" fill="#FFF3E6" stroke={PLUM} strokeWidth="3" strokeLinejoin="round" />
      <Shape tex={t} el="ellipse" fill="#F08A3E" cx="100" cy="152" rx="44" ry="34" />
      <Shape tex={t} el="ellipse" fill="#FFF3E6" cx="100" cy="160" rx="22" ry="22" outline={false} />
      <Shape tex={t} fill="#F08A3E" d="M62 76 L58 30 L92 56Z M138 76 L142 30 L108 56Z" />
      <path d="M66 62 L64 40 L82 54Z M134 62 L136 40 L118 54Z" fill={PLUM} opacity=".8" />
      <Shape tex={t} el="circle" fill="#F08A3E" cx="100" cy="92" r="46" />
      <Shape tex={t} fill="#FFF3E6" d="M58 100 C70 132 130 132 142 100 C128 112 112 106 100 118 C88 106 72 112 58 100Z" outline={false} />
      <Eye x={82} y={88} /><Eye x={118} y={88} />
      <ellipse cx="100" cy="110" rx="6" ry="4.5" fill={PLUM} />
      <Cheek x={70} y={104} /><Cheek x={130} y={104} />
    </>
  ),
  cat: (t) => (
    <>
      <Shape tex={t} el="ellipse" fill="#B9B1C9" cx="112" cy="140" rx="64" ry="38" />
      {[96, 116, 136].map((x) => (
        <path key={x} d={`M${x} 104 q-6 14 0 26`} fill="none" stroke="#8B82A0" strokeWidth="5" strokeLinecap="round" />
      ))}
      <Shape tex={t} fill="#B9B1C9" d="M176 150 C188 170 160 182 120 178 C100 176 96 168 110 166 C140 170 168 168 170 150Z" />
      <Shape tex={t} fill="#B9B1C9" d="M40 86 L38 54 L62 72Z M90 80 L96 50 L70 70Z" />
      <Shape tex={t} el="circle" fill="#B9B1C9" cx="66" cy="112" r="38" />
      <path d="M48 110 q8 6 16 0 M70 110 q8 6 16 0" fill="none" stroke={PLUM} strokeWidth="3" strokeLinecap="round" />
      <path d="M62 122 l4 3 l4 -3" fill="none" stroke={PLUM} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <Cheek x={46} y={124} /><Cheek x={86} y={124} />
      <text x="150" y="70" fontFamily="Fraunces, Georgia, serif" fontWeight="800" fontSize="22" fill={PLUM} opacity=".55">z</text>
      <text x="166" y="50" fontFamily="Fraunces, Georgia, serif" fontWeight="800" fontSize="16" fill={PLUM} opacity=".4">z</text>
    </>
  ),
  mushroom: (t) => (
    <>
      <Shape tex={t} fill="#FFF1DE" d="M138 176 C130 176 128 160 130 144 L162 144 C164 160 162 176 154 176Z" />
      <Shape tex={t} fill="#E8455B" d="M118 146 C118 112 176 112 176 146Z" />
      <circle cx="138" cy="130" r="5" fill="#fff" /><circle cx="156" cy="126" r="4" fill="#fff" />
      <Shape tex={t} fill="#FFF1DE" d="M66 180 C54 180 50 156 54 128 L106 128 C110 156 106 180 94 180Z" />
      <Shape tex={t} fill="#EC5F95" d="M28 132 C28 68 132 68 132 132 C100 140 60 140 28 132Z" />
      {[[56, 102], [82, 88], [104, 108], [70, 122]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="7" fill="#fff" />)}
      <Eye x={70} y={152} r={4.6} /><Eye x={90} y={152} r={4.6} /><Smile x={80} y={162} w={5} />
      <Eye x={140} y={158} r={3.4} /><Eye x={152} y={158} r={3.4} />
    </>
  ),
  bunny: (t) => (
    <>
      <Shape tex={t} el="ellipse" fill="#F7C6D8" cx="80" cy="50" rx="14" ry="38" transform="rotate(-12 80 50)" />
      <Shape tex={t} el="ellipse" fill="#F7C6D8" cx="120" cy="50" rx="14" ry="38" transform="rotate(12 120 50)" />
      <ellipse cx="80" cy="54" rx="6" ry="26" fill="#EC5F95" opacity=".55" transform="rotate(-12 80 54)" />
      <ellipse cx="120" cy="54" rx="6" ry="26" fill="#EC5F95" opacity=".55" transform="rotate(12 120 54)" />
      <Shape tex={t} el="ellipse" fill="#F7C6D8" cx="100" cy="156" rx="42" ry="32" />
      <Shape tex={t} el="circle" fill="#F7C6D8" cx="100" cy="104" r="42" />
      <Eye x={84} y={102} /><Eye x={116} y={102} />
      <path d="M95 114 h10 l-5 5z" fill={PLUM} stroke={PLUM} strokeWidth="2" strokeLinejoin="round" />
      <Cheek x={72} y={118} /><Cheek x={128} y={118} />
    </>
  ),
  elephant: (t) => (
    <>
      <Shape tex={t} el="ellipse" fill="#9DB4EE" cx="100" cy="156" rx="46" ry="32" />
      <Shape tex={t} el="ellipse" fill="#9DB4EE" cx="50" cy="96" rx="30" ry="36" />
      <Shape tex={t} el="ellipse" fill="#9DB4EE" cx="150" cy="96" rx="30" ry="36" />
      <ellipse cx="52" cy="98" rx="17" ry="22" fill="#F7C6D8" />
      <ellipse cx="148" cy="98" rx="17" ry="22" fill="#F7C6D8" />
      <Shape tex={t} el="circle" fill="#9DB4EE" cx="100" cy="98" r="44" />
      <Shape tex={t} fill="#9DB4EE" d="M90 118 C88 150 104 164 120 156 C128 152 126 144 118 146 C108 150 104 140 110 118Z" />
      <Eye x={84} y={92} /><Eye x={116} y={92} />
      <Cheek x={72} y={110} /><Cheek x={128} y={110} />
    </>
  ),
  star: (t) => (
    <>
      <Shape tex={t} fill="#FFC94D" d="M100 22 C108 22 118 60 124 66 C130 72 174 70 178 80 C182 90 146 112 144 122 C142 132 160 170 152 176 C144 182 110 156 100 156 C90 156 56 182 48 176 C40 170 58 132 56 122 C54 112 18 90 22 80 C26 70 70 72 76 66 C82 60 92 22 100 22Z" />
      <Eye x={86} y={100} /><Eye x={114} y={100} />
      <Cheek x={74} y={114} /><Cheek x={126} y={114} />
      <Smile x={100} y={114} w={6} />
    </>
  ),
};

// Fallback: a yarn ball, for any product whose icon key isn't known yet
const yarnBall = (t) => (
  <>
    <Shape tex={t} el="circle" fill="#EC5F95" cx="100" cy="100" r="66" />
    <g fill="none" stroke="#B8326A" strokeWidth="4" strokeLinecap="round">
      <path d="M48 70 C80 92 120 92 152 70" /><path d="M40 100 C80 124 120 124 160 100" />
      <path d="M52 140 C84 150 116 150 148 140" /><path d="M82 38 C110 70 112 130 88 164" />
    </g>
    <path d="M150 140 C170 160 178 176 160 182" fill="none" stroke="#EC5F95" strokeWidth="5" strokeLinecap="round" />
  </>
);

export default function ProductArt({ icon, size = '60%', className = '', title }) {
  const tex = `st${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const draw = ART[icon] || yarnBall;
  return (
    <svg
      viewBox="0 0 200 200"
      width={size}
      height={size}
      className={`product-art ${className}`}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      style={{ overflow: 'visible' }}
    >
      <defs>
        {/* rows of little V's - the look of single crochet fabric */}
        <pattern id={tex} width="9" height="8" patternUnits="userSpaceOnUse">
          <path d="M1.5 1.5 L4.5 6 L7.5 1.5" fill="none" stroke="rgba(59,31,51,.16)" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
        </pattern>
      </defs>
      {draw(tex)}
    </svg>
  );
}
