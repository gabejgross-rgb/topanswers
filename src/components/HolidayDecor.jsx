// Holiday decorations, drawn as original SVG. They sit in a fixed layer behind the game
// (pointer-events: none), so they never block a tap.
//
//   Full:  string of lights (or icicles), falling snow, corner pictures, fireworks on the final scores
//   Light: lights (or icicles) and corner pictures, nothing moves
//   Off:   nothing here (styles.css still applies the holiday colors)
import { memo, useMemo } from 'react';
import { useHoliday } from '../lib/holiday.js';

const BULB_COLORS = ['#ff4040', '#ffd34d', '#3ddc84', '#4db8ff', '#ff7ad9'];
const SEGMENTS = 22; // 22 × 160px covers a 4K TV

/* ---------------- top border ---------------- */

function LightsSegment({ offset }) {
  // Two sagging loops of wire, two bulbs hanging from each loop.
  const bulbs = [[24, 16], [56, 17], [104, 16], [136, 17]];
  return (
    <svg className="garland-seg" viewBox="0 0 160 44" width="160" height="44" aria-hidden="true">
      <path d="M0 6 Q40 30 80 8 Q120 30 160 6" fill="none" stroke="#14532d" strokeWidth="2.5" />
      {bulbs.map(([x, y], i) => {
        const color = BULB_COLORS[(offset * 4 + i) % BULB_COLORS.length];
        return (
          <g key={i} className="bulb" style={{ '--bulb': color, animationDelay: `${((offset * 4 + i) * 0.37) % 2.2}s` }}>
            <rect x={x - 3} y={y - 2} width="6" height="5" rx="1" fill="#2f4f3a" />
            <ellipse cx={x} cy={y + 10} rx="5" ry="8" fill={color} />
            <ellipse cx={x - 1.6} cy={y + 7} rx="1.4" ry="3" fill="#fff" opacity="0.55" />
          </g>
        );
      })}
    </svg>
  );
}

function IcicleSegment({ offset }) {
  const lengths = [22, 12, 30, 14, 26, 10, 34, 18];
  return (
    <svg className="garland-seg" viewBox="0 0 160 52" width="160" height="52" aria-hidden="true">
      <defs>
        <linearGradient id={`ice-${offset}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e8f6ff" />
          <stop offset="1" stopColor="#8fd0ff" stopOpacity="0.15" />
        </linearGradient>
      </defs>
      {lengths.map((len, i) => {
        const x = 10 + i * 20 + ((offset * 7 + i * 3) % 5) - 2;
        const l = lengths[(i + offset) % lengths.length];
        return <polygon key={i} className="icicle" style={{ animationDelay: `${((offset + i) * 0.53) % 3}s` }}
          points={`${x - 4},6 ${x + 4},6 ${x},${8 + l}`} fill={`url(#ice-${offset})`} />;
      })}
      <path d="M0 0 H160 V7 Q150 12 140 8 Q130 13 118 8 Q106 12 96 8 Q84 13 72 8 Q60 12 50 8 Q38 13 26 8 Q14 12 0 7 Z" fill="#f4faff" />
    </svg>
  );
}

const TopBorder = memo(function TopBorder({ kind }) {
  const Seg = kind === 'icicles' ? IcicleSegment : LightsSegment;
  return (
    <div className={`holiday-top ${kind}`}>
      {Array.from({ length: SEGMENTS }, (_, i) => <Seg key={i} offset={i} />)}
    </div>
  );
});

/* ---------------- snow ---------------- */

export function Snowflake({ className = '', size = 16 }) {
  return (
    <svg className={className} viewBox="-12 -12 24 24" width={size} height={size} aria-hidden="true">
      <g stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" fill="none">
        {[0, 60, 120].map((a) => (
          <g key={a} transform={`rotate(${a})`}>
            <line x1="0" y1="-11" x2="0" y2="11" />
            <polyline points="-3,-8 0,-5 3,-8" />
            <polyline points="-3,8 0,5 3,8" />
          </g>
        ))}
      </g>
    </svg>
  );
}

// A fixed, repeatable pattern (so snow doesn't jump around when React re-renders).
function seeded(n) {
  let s = n * 9301 + 49297;
  return () => ((s = (s * 9301 + 49297) % 233280) / 233280);
}

const Snowfall = memo(function Snowfall() {
  const flakes = useMemo(() => {
    const r = seeded(7);
    return Array.from({ length: 46 }, (_, i) => ({
      left: r() * 100,
      size: i % 6 === 0 ? 12 + r() * 10 : 3 + r() * 6,
      dur: 9 + r() * 12,
      delay: -r() * 20,
      drift: (r() - 0.5) * 80,
      opacity: 0.45 + r() * 0.5,
      shape: i % 6 === 0,
    }));
  }, []);
  return (
    <div className="snowfall">
      {flakes.map((f, i) => (
        <span key={i} className={`flake ${f.shape ? 'shape' : 'dot'}`} style={{
          left: `${f.left}%`, width: f.size, height: f.size, opacity: f.opacity,
          animationDuration: `${f.dur}s`, animationDelay: `${f.delay}s`, '--drift': `${f.drift}px`,
        }}>
          {f.shape && <Snowflake size={f.size} />}
        </span>
      ))}
    </div>
  );
});

/* ---------------- corner pictures ---------------- */

function Tree() {
  const ornaments = [[100, 70, '#ff4040'], [78, 100, '#4db8ff'], [124, 96, '#ffd34d'], [62, 146, '#ffd34d'], [100, 136, '#ff7ad9'],
    [140, 150, '#ff4040'], [46, 200, '#4db8ff'], [86, 190, '#ff4040'], [126, 200, '#3ddc84'], [160, 206, '#ffd34d']];
  return (
    <svg className="scene tree" viewBox="0 0 200 270" aria-hidden="true">
      <rect x="88" y="222" width="24" height="26" fill="#6b3f1d" />
      <polygon points="100,120 8,232 192,232" fill="#17602f" />
      <polygon points="100,72 24,176 176,176" fill="#1d7a3c" />
      <polygon points="100,34 40,116 160,116" fill="#22904a" />
      <path d="M46 108 Q100 128 150 104 M34 168 Q100 196 168 164 M22 222 Q100 250 182 218" fill="none" stroke="#ffd34d" strokeWidth="2.5" strokeDasharray="1 6" strokeLinecap="round" />
      {ornaments.map(([x, y, c], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r="7" fill={c} />
          <circle cx={x - 2.2} cy={y - 2.2} r="2" fill="#fff" opacity="0.6" />
        </g>
      ))}
      <g className="tree-star">
        <polygon points="100,6 106,22 123,22 109,32 114,48 100,38 86,48 91,32 77,22 94,22" fill="#ffd34d" />
      </g>
      {/* presents */}
      <rect x="14" y="226" width="48" height="38" rx="3" fill="#d42a3a" />
      <rect x="34" y="226" width="8" height="38" fill="#ffd34d" />
      <rect x="14" y="240" width="48" height="8" fill="#ffd34d" />
      <rect x="132" y="216" width="56" height="48" rx="3" fill="#2c6fd1" />
      <rect x="156" y="216" width="8" height="48" fill="#e9f1ff" />
      <rect x="132" y="234" width="56" height="8" fill="#e9f1ff" />
      <path d="M160 216 q-14 -14 -2 -14 q6 0 2 14 q4 -14 12 -12 q8 4 -12 12" fill="#e9f1ff" />
      <rect x="72" y="240" width="40" height="24" rx="3" fill="#ffd34d" />
      <rect x="88" y="240" width="7" height="24" fill="#d42a3a" />
    </svg>
  );
}

function Snowman() {
  return (
    <svg className="scene snowman" viewBox="0 0 170 250" aria-hidden="true">
      <line x1="52" y1="120" x2="8" y2="88" stroke="#6b3f1d" strokeWidth="5" strokeLinecap="round" />
      <line x1="20" y1="97" x2="10" y2="110" stroke="#6b3f1d" strokeWidth="4" strokeLinecap="round" />
      <line x1="118" y1="120" x2="160" y2="84" stroke="#6b3f1d" strokeWidth="5" strokeLinecap="round" />
      <line x1="148" y1="94" x2="156" y2="72" stroke="#6b3f1d" strokeWidth="4" strokeLinecap="round" />
      <circle cx="85" cy="196" r="50" fill="#f4f8ff" stroke="#c9dcf2" strokeWidth="3" />
      <circle cx="85" cy="122" r="37" fill="#f4f8ff" stroke="#c9dcf2" strokeWidth="3" />
      <circle cx="85" cy="64" r="27" fill="#f4f8ff" stroke="#c9dcf2" strokeWidth="3" />
      {[108, 126, 144].map((y) => <circle key={y} cx="85" cy={y} r="4" fill="#1c1c28" />)}
      <circle cx="76" cy="58" r="3.4" fill="#1c1c28" />
      <circle cx="94" cy="58" r="3.4" fill="#1c1c28" />
      <polygon points="85,64 85,71 112,70" fill="#ff8a1e" />
      {[70, 76, 82, 88, 94, 100].map((x, i) => <circle key={x} cx={x} cy={78 + Math.abs(i - 2.5) * -1.2 + 2} r="1.8" fill="#1c1c28" />)}
      <rect x="56" y="86" width="58" height="12" rx="6" fill="#d42a3a" />
      <rect x="96" y="92" width="12" height="34" rx="5" fill="#d42a3a" />
      <rect x="96" y="114" width="12" height="4" fill="#ffd34d" />
      <rect x="54" y="36" width="62" height="7" rx="3" fill="#1c1c28" />
      <rect x="64" y="6" width="42" height="32" rx="3" fill="#1c1c28" />
      <rect x="64" y="28" width="42" height="6" fill="#2c6fd1" />
    </svg>
  );
}

/** Christian nativity: the Star of Bethlehem over a stable, with simple, quiet silhouettes. */
function Nativity() {
  return (
    <svg className="scene nativity" viewBox="0 0 260 250" aria-hidden="true">
      <defs>
        <radialGradient id="manger-glow" cx="0.5" cy="0.75" r="0.6">
          <stop offset="0" stopColor="#fff3c4" stopOpacity="0.95" />
          <stop offset="0.45" stopColor="#ffd77a" stopOpacity="0.45" />
          <stop offset="1" stopColor="#ffd77a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="star-ray" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff6d6" stopOpacity="0.9" />
          <stop offset="1" stopColor="#fff6d6" stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* Star of Bethlehem and its beam */}
      <polygon points="128,40 132,40 150,150 110,150" fill="url(#star-ray)" opacity="0.35" />
      <g className="bethlehem-star">
        <circle cx="130" cy="30" r="16" fill="#fff6d6" opacity="0.25" />
        <polygon points="130,4 135,25 156,30 135,35 130,56 125,35 104,30 125,25" fill="#fff6d6" />
        <polygon points="130,18 133,27 142,30 133,33 130,42 127,33 118,30 127,27" fill="#ffffff" transform="rotate(45 130 30)" />
      </g>
      {/* stable */}
      <rect x="54" y="118" width="152" height="100" fill="#3a2418" />
      <polygon points="40,124 130,74 220,124 206,128 130,88 54,128" fill="#5a3a24" />
      <rect x="56" y="124" width="9" height="96" fill="#5a3a24" />
      <rect x="195" y="124" width="9" height="96" fill="#5a3a24" />
      <ellipse cx="130" cy="196" rx="70" ry="52" fill="url(#manger-glow)" />
      {/* Mary (kneeling, left) */}
      <g fill="#1a1530">
        <circle cx="100" cy="168" r="8" />
        <path d="M86 214 Q86 186 98 172 Q112 176 114 196 L116 214 Z" />
        <path d="M90 176 Q98 158 108 168 Q100 168 94 182 Z" />
      </g>
      {/* manger with the baby */}
      <ellipse cx="132" cy="192" rx="9" ry="5" fill="#fffbe8" />
      <polygon points="116,198 148,198 144,210 120,210" fill="#6b4a2a" />
      <path d="M116 197 Q132 186 148 197" fill="#d9b25a" />
      <line x1="120" y1="210" x2="116" y2="218" stroke="#6b4a2a" strokeWidth="3" />
      <line x1="144" y1="210" x2="148" y2="218" stroke="#6b4a2a" strokeWidth="3" />
      {/* Joseph (standing, right, with staff) */}
      <g fill="#1a1530">
        <circle cx="166" cy="150" r="8.5" />
        <path d="M152 216 Q150 172 166 160 Q182 172 180 216 Z" />
      </g>
      <line x1="186" y1="140" x2="184" y2="216" stroke="#1a1530" strokeWidth="3" strokeLinecap="round" />
      {/* lamb */}
      <g fill="#efe9dc">
        <circle cx="214" cy="226" r="7" /><circle cx="222" cy="222" r="7" /><circle cx="230" cy="226" r="7" /><circle cx="222" cy="230" r="7" />
      </g>
      <ellipse cx="238" cy="221" rx="5" ry="4" fill="#3a3330" />
      <rect x="0" y="218" width="260" height="32" fill="#e8f1fb" opacity="0.9" />
    </svg>
  );
}

function Pines() {
  const tree = (x, s, key) => (
    <g key={key} transform={`translate(${x} ${240 - 200 * s}) scale(${s})`}>
      <rect x="44" y="176" width="12" height="24" fill="#4a3022" />
      <polygon points="50,0 6,80 94,80" fill="#1b5e4a" />
      <polygon points="50,40 0,130 100,130" fill="#174f3f" />
      <polygon points="50,90 -6,180 106,180" fill="#13443a" />
      <path d="M50 0 L36 26 Q50 22 64 26 Z M50 40 L30 76 Q50 68 70 76 Z M50 90 L24 132 Q50 122 76 132 Z" fill="#f1f8ff" />
    </g>
  );
  return (
    <svg className="scene pines" viewBox="0 0 230 250" aria-hidden="true">
      <circle cx="190" cy="40" r="22" fill="#fdf6d8" opacity="0.9" />
      <circle cx="199" cy="34" r="20" fill="var(--bg-1, #0a1430)" />
      {tree(10, 0.8, 'a')}
      {tree(110, 1, 'b')}
      {tree(70, 0.62, 'c')}
      <path d="M0 232 Q60 220 120 230 T230 228 V250 H0 Z" fill="#eef6ff" />
    </svg>
  );
}

/* ---------------- fireworks ---------------- */

const Fireworks = memo(function Fireworks() {
  const bursts = [
    [18, 24, '#ffd34d', 0], [78, 18, '#ff7ad9', 0.7], [50, 12, '#4db8ff', 1.4],
    [30, 40, '#3ddc84', 2.1], [70, 36, '#ff4040', 2.8], [88, 46, '#ffd34d', 3.5],
  ];
  return (
    <div className="fireworks">
      {bursts.map(([x, y, color, delay], i) => (
        <div key={i} className="burst" style={{ left: `${x}%`, top: `${y}%`, '--fw': color }}>
          {Array.from({ length: 16 }, (_, k) => (
            <span key={k} className="spark" style={{ '--a': `${k * 22.5}deg`, animationDelay: `${delay}s` }} />
          ))}
        </div>
      ))}
    </div>
  );
});

/* ---------------- the layer ---------------- */

/**
 * screen: which game screen is showing. During rounds only the top border and snow are shown,
 * so nothing sits behind the answer board.
 */
export default function HolidayDecor({ screen }) {
  const h = useHoliday();
  if (!h.active || h.decor === 'off') return null;
  const full = h.decor === 'full';
  const playing = screen === 'round' || screen === 'lightning';
  const corners = !playing && screen !== 'editor';

  let left = null;
  let right = null;
  if (h.focus === 'christmas') { left = <Tree />; right = <Nativity />; }
  else if (h.focus === 'winter') { left = <Snowman />; right = <Pines />; }
  else { left = <><Snowman /><Tree /></>; right = <Nativity />; }

  return (
    <div className={`holiday-decor ${full ? 'is-full' : 'is-light'}`} aria-hidden="true">
      <TopBorder kind={h.focus === 'winter' ? 'icicles' : 'lights'} />
      {full && <Snowfall />}
      {corners && <div className="holiday-corner left">{left}</div>}
      {corners && <div className="holiday-corner right">{right}</div>}
      {full && screen === 'over' && h.focus !== 'christmas' && <Fireworks />}
    </div>
  );
}
