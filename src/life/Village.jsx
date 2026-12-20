// The village of My Life: a hand-drawn storybook town in one SVG (1600 x 900)
// that grows with what you build. Everything moves in JavaScript from one
// shared clock (src/anim/clock.js): palms sway, smoke rises, water flows,
// villagers walk on planted feet (the Sins/Surprise people, faces only a soft
// light), your pet wanders. Seasons from the real Hijri calendar dress it up.
import { useMemo } from "react";
import { useTime } from "../anim/clock.js";
import { Figure, solve } from "../sins/People.jsx";
import { Defs, Sky, Sun, Moon, Stars, Dunes, rng } from "../surprise/Kit.jsx";
import { Clouds, Tree, Birds } from "../surprise/Stage.jsx";
import { num } from "../anim/motion.js";
import { BUILDINGS, buildOpen } from "./rules.js";
import { PetFigure } from "./Pet.jsx";

export const VW = 1600, VH = 900;

// Time of day from the visitor's own clock.
export function skyNow(d = new Date()) {
  const h = d.getHours() + d.getMinutes() / 60;
  if (h >= 5 && h < 7) return "dawn";
  if (h >= 7 && h < 17.3) return "day";
  if (h >= 17.3 && h < 19) return "dusk";
  return "night";
}

/* ---------- small drawing helpers ---------- */
const BRICK = "#dcb98c", BRICK_D = "#c49a6a", BRICK_L = "#ecd3ae", WOOD = "#7a5232", WOOD_D = "#5a3a20";
const Win = ({ x, y, w = 22, h = 30, night }) => (
  <g>
    <path d={`M${x} ${y + h} V${y + w / 2} A${w / 2} ${w / 2} 0 0 1 ${x + w} ${y + w / 2} V${y + h} Z`} fill={night ? "#ffcf6a" : "#5a3e2a"} />
    {night && <circle cx={x + w / 2} cy={y + h / 2} r={w * 1.4} fill="url(#sv-lamp)" opacity=".5" />}
  </g>
);
const Door = ({ x, y, w = 36, h = 56, color = WOOD }) => (
  <path d={`M${x} ${y} V${y - h + w / 2} A${w / 2} ${w / 2} 0 0 1 ${x + w} ${y - h + w / 2} V${y} Z`} fill={color} stroke="#3a2414" strokeWidth="3" />
);
const Shadow = ({ x, y, w }) => <ellipse cx={x} cy={y + 4} rx={w / 2 + 14} ry="12" fill="#5a3a1a" opacity=".22" />;

// A date palm with clusters of dates; sways from the clock.
function DatePalm({ x, y, s = 1, t, ripe = true, seed = 0 }) {
  const sw = Math.sin(t * 0.8 + seed * 1.7) * 3;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cy="4" rx="46" ry="9" fill="#5a3a1a" opacity=".2" />
      <path d="M-10 0 C-6 -80 -16 -170 4 -250 L18 -248 C4 -170 12 -80 12 0 Z" fill="#8a6038" />
      {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${-9 + (i % 2) * 2} ${-20 - i * 26} h20`} stroke="#6a4424" strokeWidth="4" />)}
      <g transform={`rotate(${num(sw)} 10 -250)`}>
        {[-160, -125, -90, -55, -20, 15, 50, 90, 130].map((a, i) => (
          <g key={i} transform={`translate(10 -250) rotate(${a})`}>
            <path d="M0 0 C40 -14 96 -8 140 26 C96 6 40 10 0 7 Z" fill={i % 2 ? "#3f7a3a" : "#4f8f44"} />
            <path d="M0 3 C40 -4 90 0 136 24" stroke="#2f5a2a" strokeWidth="2" fill="none" />
          </g>
        ))}
        {ripe && [[-18, -232], [30, -228], [4, -222]].map(([dx, dy], i) => (
          <g key={i}>{Array.from({ length: 7 }, (_, j) => <circle key={j} cx={dx + (j % 3) * 7 - 7} cy={dy + Math.floor(j / 3) * 8} r="6" fill={j % 2 ? "#b8562a" : "#d8742e"} />)}</g>
        ))}
      </g>
    </g>
  );
}

/* ---------- buildings ---------- */
function House({ x, y, lvl, night, t }) {
  const w = 190;
  return (
    <g transform={`translate(${x} ${y})`}>
      <Shadow x={0} y={0} w={w + (lvl >= 3 ? 90 : 0)} />
      {lvl >= 3 && (
        <g>
          <path d={`M${-w / 2 - 70} 0 V-60 H${-w / 2} V0 Z`} fill={BRICK_D} />
          <path d={`M${w / 2} 0 V-60 H${w / 2 + 70} V0 Z`} fill={BRICK_D} />
          <rect x={w / 2 + 18} y="-46" width="30" height="46" rx="15" fill="#5a3e2a" />
          <ellipse cx={-w / 2 - 36} cy="-64" rx="18" ry="10" fill="#7a4a2a" /><circle cx={-w / 2 - 36} cy="-82" r="16" fill="#4f8f44" />
        </g>
      )}
      <rect x={-w / 2} y="-120" width={w} height="120" fill={BRICK} />
      <rect x={-w / 2} y="-120" width={w} height="120" fill="url(#sv-shade)" opacity=".5" />
      <rect x={-w / 2 - 6} y="-128" width={w + 12} height="12" fill={BRICK_L} />
      {[-70, -40, 40, 70].map((wx) => <rect key={wx} x={wx - 6} y="-112" width="12" height="6" fill="#7a5a3a" opacity=".5" />)}
      <Door x={-18} y={0} />
      <Win x={-78} y={-90} night={night} /><Win x={52} y={-90} night={night} />
      {lvl >= 2 && (
        <g>
          <rect x={-w / 2 + 20} y="-210" width={w * 0.62} height="90" fill={BRICK_L} />
          <rect x={-w / 2 + 20} y="-210" width={w * 0.62} height="90" fill="url(#sv-shade)" opacity=".4" />
          <rect x={-w / 2 + 14} y="-218" width={w * 0.62 + 12} height="10" fill="#f2e0c0" />
          <Win x={-50} y={-190} night={night} /><Win x={0} y={-190} night={night} />
          {/* laundry line */}
          <path d={`M${w * 0.18} -150 Q${w * 0.32} -138 ${w * 0.46} -150`} stroke="#6a4a2a" strokeWidth="2" fill="none" />
          {[0.24, 0.32, 0.4].map((k, i) => <rect key={k} x={w * k - 6} y={-146 + Math.sin(t * 2 + i) * 1.5} width="12" height="16" fill={["#c84a3a", "#3a6ab0", "#e8c060"][i]} />)}
        </g>
      )}
      {lvl >= 3 && (
        <g>
          <path d={`M${w / 2 - 70} -120 A44 44 0 0 1 ${w / 2 - 6} -120 Z`} fill="#e8d2a8" />
          <path d={`M${w / 2 - 38} -164 v-14`} stroke="#c9a24a" strokeWidth="4" />
        </g>
      )}
    </g>
  );
}

function Masjid({ x, y, night, busy, t }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <Shadow x={0} y={0} w={240} />
      <rect x="-110" y="-130" width="220" height="130" fill="#efe2c6" />
      <rect x="-110" y="-130" width="220" height="130" fill="url(#sv-shade)" opacity=".4" />
      <rect x="-116" y="-138" width="232" height="12" fill="#f8efdc" />
      {Array.from({ length: 10 }, (_, i) => <path key={i} d={`M${-112 + i * 23} -138 l11 -12 l11 12`} fill="#f8efdc" />)}
      <path d="M-70 -138 C-70 -230 70 -230 70 -138 Z" fill="#3f8a6a" />
      <path d="M-70 -138 C-70 -230 70 -230 70 -138 Z" fill="url(#sv-shade)" opacity=".5" />
      <path d="M0 -206 v-26" stroke="#e8c071" strokeWidth="5" />
      <path d="M-8 -238 a10 10 0 1 0 14 -6 a8 8 0 1 1 -14 6 Z" fill="#e8c071" />
      <rect x="118" y="-300" width="34" height="300" fill="#efe2c6" />
      <rect x="118" y="-300" width="34" height="300" fill="url(#sv-shade)" opacity=".5" />
      <rect x="110" y="-220" width="50" height="12" fill="#f8efdc" />
      <path d="M118 -300 l17 -42 l17 42 Z" fill="#3f8a6a" />
      <Win x={126} y={-270} w={18} h={24} night={night} />
      <Door x={-26} y={0} w={52} h={84} color="#4a3a2a" />
      <Win x={-92} y={-100} w={26} h={44} night={night} /><Win x={66} y={-100} w={26} h={44} night={night} />
      {night && <circle cx="0" cy="-60" r="150" fill="url(#sv-lamp)" opacity=".25" />}
      {busy && [0, 1, 2].map((i) => {
        const u = ((t * 0.12 + i / 3) % 1);
        return <g key={i} opacity={num(Math.min(1, (1 - u) * 3))} transform={`translate(${num(-160 + u * 150)} 6)`}><rect x="-7" y="-40" width="14" height="36" rx="7" fill={["#efe8da", "#d8ccb4", "#c9d6dc"][i]} /><circle cy="-46" r="7" fill="#fff4d8" /></g>;
      })}
    </g>
  );
}

function School({ x, y, night, t }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <Shadow x={0} y={0} w={200} />
      <rect x="-100" y="-110" width="200" height="110" fill="#e7cfa4" />
      <rect x="-100" y="-110" width="200" height="110" fill="url(#sv-shade)" opacity=".4" />
      <rect x="-108" y="-118" width="216" height="12" fill="#f4e4c4" />
      {[-80, -40, 14, 54].map((wx) => <Win key={wx} x={wx} y={-86} w={24} h={36} night={night} />)}
      <Door x={-14} y={0} w={30} h={50} color="#3a6ab0" />
      <rect x="-60" y="-150" width="120" height="30" rx="6" fill="#2f4a3a" stroke={WOOD} strokeWidth="5" />
      <text x="0" y="-129" textAnchor="middle" fontSize="18" fontWeight="700" fill="#f4efe2" fontFamily="Inter, sans-serif">ا ب ت</text>
      <Tree x={130} y={0} s={0.42} t={t} />
    </g>
  );
}

function Stall({ x, y, night, open = true, t }) {
  const flap = Math.sin(t * 2.2) * 3;
  return (
    <g transform={`translate(${x} ${y})`}>
      <Shadow x={0} y={0} w={170} />
      {[-78, 78].map((px) => <rect key={px} x={px - 5} y="-130" width="10" height="130" fill={WOOD} />)}
      <path d={`M-96 -128 L96 -128 L110 ${-92 + flap} L-110 ${-92 + flap} Z`} fill="#f4ead6" />
      {Array.from({ length: 8 }, (_, i) => <path key={i} d={`M${-96 + i * 24} -128 h12 l${2 + (i - 4) * 0.6} ${36 + flap} h-12 Z`} fill="#c84a3a" />)}
      {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${-110 + i * 24.4} ${-92 + flap} q12 14 24 0`} fill={i % 2 ? "#c84a3a" : "#f4ead6"} />)}
      <rect x="-86" y="-48" width="172" height="48" fill={WOOD_D} />
      <rect x="-90" y="-54" width="180" height="10" fill={WOOD} />
      {open ? (
        <g>
          {[-56, 0, 56].map((bx, i) => (
            <g key={bx} transform={`translate(${bx} -54)`}>
              <path d="M-24 0 L-20 -24 H20 L24 0 Z" fill="#b8884a" />
              {Array.from({ length: 6 }, (_, j) => <circle key={j} cx={-12 + (j % 3) * 12} cy={-26 - Math.floor(j / 3) * 8} r="7" fill={["#8a3a1a", "#e8a03a", "#c8553a"][i]} />)}
            </g>
          ))}
        </g>
      ) : <rect x="-86" y="-90" width="172" height="40" fill="#8a7a6a" opacity=".8" />}
      {night && <circle cx="0" cy="-100" r="80" fill="url(#sv-lamp)" opacity=".35" />}
    </g>
  );
}

function Oven({ x, y, t, night }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <Shadow x={0} y={0} w={120} />
      <path d="M-60 0 C-60 -110 60 -110 60 0 Z" fill="#c9824a" />
      <path d="M-60 0 C-60 -110 60 -110 60 0 Z" fill="url(#sv-shade)" opacity=".5" />
      <path d="M-22 0 V-26 A22 22 0 0 1 22 -26 V0 Z" fill="#3a1a0a" />
      <path d="M-14 0 V-20 A14 14 0 0 1 14 -20 V0 Z" fill="#ff9a3a" opacity={num(0.7 + Math.sin(t * 6) * 0.2)} />
      <rect x="20" y="-118" width="16" height="34" fill="#8a5a3a" />
      {[0, 1, 2, 3].map((i) => {
        const u = (t * 0.35 + i / 4) % 1;
        return <circle key={i} cx={num(28 + Math.sin(u * 6 + i) * 10 + u * 30)} cy={num(-124 - u * 160)} r={num(10 + u * 26)} fill="#e8e4dc" opacity={num((1 - u) * 0.5)} />;
      })}
      {night && <circle cx="0" cy="-10" r="70" fill="url(#sv-lamp)" opacity=".5" />}
    </g>
  );
}

function Stable({ x, y }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <Shadow x={0} y={0} w={150} />
      {[-66, 66].map((px) => <rect key={px} x={px - 5} y="-100" width="10" height="100" fill={WOOD} />)}
      <path d="M-90 -96 L0 -140 L90 -96 Z" fill="#d8b860" />
      {Array.from({ length: 10 }, (_, i) => <path key={i} d={`M${-86 + i * 18} -96 l9 -${20 + (i % 3) * 4}`} stroke="#b8983a" strokeWidth="3" />)}
      <rect x="30" y="-34" width="44" height="34" rx="6" fill="#e8c860" /><path d="M34 -20 h36 M34 -10 h36" stroke="#c8a83a" strokeWidth="3" />
    </g>
  );
}

function Channel({ t }) {
  const off = (t * 40) % 80;
  return (
    <g>
      <path d="M-20 868 C300 852 600 880 900 862 C1200 846 1400 870 1620 856 L1620 900 L-20 900 Z" fill="#3a8ab0" />
      <path d="M-20 868 C300 852 600 880 900 862 C1200 846 1400 870 1620 856" stroke="#a87a4a" strokeWidth="8" fill="none" />
      {Array.from({ length: 22 }, (_, i) => <path key={i} d={`M${num(-60 + i * 80 + off)} ${878 + (i % 3) * 6} q14 -5 28 0`} stroke="#bfe6f4" strokeWidth="3" fill="none" opacity=".7" />)}
    </g>
  );
}

function Mill({ x, y, t }) {
  const a = t * 40;
  return (
    <g transform={`translate(${x} ${y})`}>
      <Shadow x={0} y={0} w={90} />
      <path d="M-40 0 L-28 -170 H28 L40 0 Z" fill="#d6bc94" />
      <path d="M-40 0 L-28 -170 H28 L40 0 Z" fill="url(#sv-shade)" opacity=".5" />
      <Door x={-14} y={0} w={28} h={44} />
      <g transform={`translate(0 -170) rotate(${num(a)})`}>
        {[0, 90, 180, 270].map((r) => <g key={r} transform={`rotate(${r})`}><rect x="-4" y="-110" width="8" height="110" fill={WOOD} /><rect x="4" y="-104" width="26" height="80" fill="#f4ead6" stroke={WOOD} strokeWidth="2" /></g>)}
        <circle r="10" fill={WOOD_D} />
      </g>
    </g>
  );
}

function Library({ x, y, night }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <Shadow x={0} y={0} w={200} />
      <rect x="-100" y="-140" width="200" height="140" fill="#e4d4b8" />
      <rect x="-100" y="-140" width="200" height="140" fill="url(#sv-shade)" opacity=".4" />
      <path d="M-60 -140 C-60 -220 60 -220 60 -140 Z" fill="#3a6ab0" />
      <path d="M-60 -140 C-60 -220 60 -220 60 -140 Z" fill="url(#sv-shade)" opacity=".5" />
      <rect x="-100" y="-120" width="200" height="12" fill="#3a6ab0" opacity=".7" />
      {[-76, -30, 30, 76].map((wx) => <Win key={wx} x={wx - 11} y={-96} w={22} h={40} night={night} />)}
      <Door x={-20} y={0} w={40} h={60} color="#3a2a1a" />
      <g transform="translate(70 -24)"><rect x="-14" y="-10" width="28" height="10" fill="#8a2a2a" /><rect x="-12" y="-20" width="24" height="10" fill="#2a5a8a" /></g>
    </g>
  );
}

function Madrasa({ x, y, night }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <Shadow x={0} y={0} w={240} />
      {[-110, 110].map((mx) => <g key={mx}><rect x={mx - 12} y="-230" width="24" height="230" fill="#e8dcc4" /><path d={`M${mx - 12} -230 l12 -30 l12 30 Z`} fill="#2f8a8a" /><rect x={mx - 16} y="-170" width="32" height="8" fill="#2f8a8a" /></g>)}
      <rect x="-96" y="-160" width="192" height="160" fill="#efe4cc" />
      <rect x="-96" y="-160" width="192" height="160" fill="url(#sv-shade)" opacity=".4" />
      <path d="M-50 0 V-90 C-50 -150 50 -150 50 -90 V0 Z" fill="#2f8a8a" />
      <path d="M-36 0 V-84 C-36 -128 36 -128 36 -84 V0 Z" fill="#1a3a3a" />
      {night && <path d="M-36 0 V-84 C-36 -128 36 -128 36 -84 V0 Z" fill="#ffcf6a" opacity=".55" />}
      <rect x="-96" y="-160" width="192" height="14" fill="#2f8a8a" />
      {Array.from({ length: 8 }, (_, i) => <rect key={i} x={-90 + i * 24} y="-157" width="10" height="8" fill="#e8c071" />)}
    </g>
  );
}

function Inn({ x, y, t, night }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <Shadow x={0} y={0} w={240} />
      <rect x="-120" y="-120" width="240" height="120" fill="#d8b888" />
      <rect x="-120" y="-120" width="240" height="120" fill="url(#sv-shade)" opacity=".4" />
      {Array.from({ length: 11 }, (_, i) => <rect key={i} x={-120 + i * 22} y="-132" width="12" height="14" fill="#d8b888" />)}
      <path d="M-40 0 V-60 C-40 -104 40 -104 40 -60 V0 Z" fill="#4a3424" />
      <path d="M-30 0 V-58 C-30 -90 30 -90 30 -58 V0 Z" fill="#2a1a10" />
      <Win x={-100} y={-90} night={night} /><Win x={78} y={-90} night={night} />
      <g transform="translate(-150 0) scale(0.45)">
        <ellipse cx="0" cy="0" rx="90" ry="10" fill="#000" opacity=".2" />
        <path d="M-90 0 C-96 -40 -70 -70 -40 -64 C-24 -100 10 -100 20 -64 C34 -70 60 -64 70 -40 L104 -70 C112 -84 128 -80 128 -64 L96 -20 C90 -6 80 0 60 0 Z" fill="#a8743e" />
      </g>
    </g>
  );
}

function FamilyWell({ x, y, name, night }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <Shadow x={0} y={0} w={110} />
      <ellipse cy="-44" rx="54" ry="14" fill="#2a1a10" />
      <path d="M-54 -44 V0 H54 V-44" fill="#9a8a72" />
      {[0, 1, 2].map((r) => Array.from({ length: 5 }, (_, i) => <rect key={`${r}${i}`} x={-52 + i * 21 + (r % 2) * 10} y={-40 + r * 13} width="18" height="10" rx="2" fill="#b0a088" />))}
      <path d="M-54 -44 Q0 -32 54 -44" fill="none" stroke="#6a5a48" strokeWidth="5" />
      <rect x="-50" y="-120" width="8" height="76" fill={WOOD} /><rect x="42" y="-120" width="8" height="76" fill={WOOD} />
      <path d="M-60 -122 L0 -150 L60 -122 Z" fill="#8a5a3a" />
      <path d="M0 -118 V-70" stroke="#5a4a3a" strokeWidth="2" /><rect x="-9" y="-72" width="18" height="16" rx="3" fill={WOOD_D} />
      <g transform="translate(0 22)">
        <rect x="-70" y="-14" width="140" height="26" rx="13" fill={night ? "#2a2030" : "#fff7e6"} opacity=".9" />
        <text y="4" textAnchor="middle" fontSize="15" fontWeight="700" fill={night ? "#f3d58e" : "#5a3a1a"} fontFamily="Inter, sans-serif">Well of {name}</text>
      </g>
    </g>
  );
}

// An empty plot you can build on (your own town only).
function Plot({ x, y, w, label, onClick }) {
  return (
    <g transform={`translate(${x} ${y})`} className="lf-plot" onClick={onClick} role="button" tabIndex={0} aria-label={`Build ${label}`}
      onKeyDown={(e) => { if (e.key === "Enter") onClick?.(); }}>
      <rect x={-Math.max(w, label.length * 15 + 40) / 2} y="-24" width={Math.max(w, label.length * 15 + 40)} height="46" rx="16" fill="#fff6e0" opacity=".78" stroke="#8a6a3a" strokeWidth="3" strokeDasharray="10 8" />
      <text y="9" textAnchor="middle" fontSize="26" fontWeight="800" fill="#5a3a1a" fontFamily="Inter, sans-serif">＋ {label}</text>
    </g>
  );
}

/* ---------- seasons ---------- */
function Lanterns({ t, eid }) {
  const pts = Array.from({ length: 13 }, (_, i) => { const x = 40 + i * 127; const y = 110 + Math.sin((i / 12) * Math.PI) * 60; return [x, y]; });
  return (
    <g>
      <path d={`M0 90 Q800 260 1600 90`} stroke="#5a3a1a" strokeWidth="3" fill="none" />
      {eid && Array.from({ length: 30 }, (_, i) => { const x = i * 55 + 10; const y = 90 + Math.sin((x / 1600) * Math.PI) * 85; return <path key={`b${i}`} d={`M${x} ${y} l14 34 l14 -34 Z`} fill={["#c84a3a", "#e8c060", "#3a8a5a", "#3a6ab0"][i % 4]} />; })}
      {pts.map(([x], i) => {
        const y = 90 + Math.sin((x / 1600) * Math.PI) * 85;
        const sw = Math.sin(t * 1.4 + i) * 6;
        return (
          <g key={i} transform={`translate(${x} ${y}) rotate(${num(sw)})`}>
            <path d="M0 0 v18" stroke="#5a3a1a" strokeWidth="2" />
            <circle cy="44" r="40" fill="url(#sv-lamp)" opacity=".55" />
            <path d="M-12 20 h24 l6 14 l-6 26 h-24 l-6 -26 Z" fill="#c9a24a" />
            <path d="M-8 26 h16 l4 10 l-4 18 h-16 l-4 -18 Z" fill="#ffd87a" opacity={num(0.8 + Math.sin(t * 5 + i) * 0.15)} />
          </g>
        );
      })}
    </g>
  );
}
function HajjCaravan({ t }) {
  const x = 1700 - ((t * 18) % 2000);
  return (
    <g transform={`translate(${num(x)} 600)`} opacity=".75">
      {[0, 70, 140, 210].map((dx, i) => (
        <g key={i} transform={`translate(${dx} ${Math.sin(t * 3 + i) * 1.5}) scale(-0.32 0.32)`}>
          <path d="M-90 0 C-96 -40 -70 -70 -40 -64 C-24 -100 10 -100 20 -64 C34 -70 60 -64 70 -40 L104 -70 C112 -84 128 -80 128 -64 L96 -20 C90 -6 80 0 60 0 Z" fill="#6a4a2a" />
          {[-60, -30, 30, 60].map((lx) => <rect key={lx} x={lx} y="-6" width="8" height="60" fill="#6a4a2a" />)}
          {i === 1 && <rect x="-40" y="-130" width="70" height="50" rx="10" fill="#f4efe2" />}
        </g>
      ))}
    </g>
  );
}

/* ---------- villagers ---------- */
const FOLK = ["folk", "woman", "t1", "oldkid", "lady", "t2", "oldgirl", "worker", "woman2", "t3", "oldkid2", "folk2"];
// A long walk back and forth along the path, ending where it started, so it loops.
function walkPlan(seed, x0, span) {
  const r = rng(seed);
  const go = [];
  let tt = r() * 4, x = x0;
  while (tt < 230) {
    const nx = Math.max(60, Math.min(1540, x + (r() < 0.5 ? -1 : 1) * (120 + r() * span)));
    go.push([tt, nx]);
    tt += Math.abs(nx - x) / 70 + 3 + r() * 9;
    x = nx;
  }
  go.push([tt, x0]);
  return { go, loop: tt + Math.abs(x - x0) / 70 + 4 };
}
function useVillagers(pop, look) {
  return useMemo(() => {
    const n = Math.min(9, 2 + Math.floor(pop / 3));
    const list = Array.from({ length: n }, (_, i) => {
      const r = rng(i * 17 + 5);
      const x0 = 120 + r() * 1360;
      const { go, loop } = walkPlan(i * 31 + 7, x0, 500);
      return { k: FOLK[i % FOLK.length], x: x0, go, loop, y: 790 + (i % 4) * 22, s: 0.27 + (i % 3) * 0.015 };
    });
    // you: walking between your house and the market
    const me = walkPlan(999, 560, 260);
    list.push({ k: look === "woman" ? "lady2" : "man", x: 560, go: me.go, loop: me.loop, y: 812, s: 0.3, me: true });
    return list;
  }, [pop, look]);
}

/* ---------- the village ---------- */
// Lots: where each building stands (x, ground y, plot width for empty lots).
const LOTS = {
  house: [540, 700, 0], stable: [370, 760, 130], masjid: [800, 690, 200], school: [1060, 690, 180],
  stall: [770, 772, 170], oven: [1010, 772, 120], library: [1275, 690, 170], madrasa: [1010, 640, 0],
  inn: [1480, 700, 200], mill: [1480, 772, 100], orchard: [1250, 772, 200], channel: [300, 872, 220],
};

export default function Village({ town, mine = false, sky, onLot, chapter = 1 }) {
  const t = useTime(30);
  const k = sky || (typeof location !== "undefined" && new URLSearchParams(location.search).get("sky")) || skyNow();
  const night = k === "night";
  const b = town.b || {};
  const gen = town.gen || 1;
  const villagers = useVillagers(town.pop || 6, town.look);
  const people = villagers.map((v) => solve({ ...v, go: v.go }, t % v.loop, { floor: v.y }));
  const palms = Math.min(10, b.palms || 0);
  const season = town.season;
  const worried = town.mood?.level === "worried";
  const happy = town.mood?.level === "happy";
  const lot = (key) => {
    const def = BUILDINGS[key];
    if (!mine || (b[key] || 0) > 0 || !buildOpen(def, chapter, gen)) return null;
    const [x, y, w] = LOTS[key];
    if (!w) return null;
    return <Plot key={key} x={x} y={y - 20} w={w} label={def.label} onClick={() => onLot?.(key)} />;
  };
  const wells = town.legacy || [];
  return (
    <svg viewBox={`0 0 ${VW} ${VH}`} className="lf-village" role="img" aria-label={`The village of ${town.town}`} preserveAspectRatio="xMidYMid slice">
      <Defs />
      <Sky kind={k} stars={night ? 160 : 0} seed={4} />
      {k === "day" && <Sun x={1320} y={150} r={50} />}
      {k === "dawn" && <Sun x={250} y={560} r={70} />}
      {k === "dusk" && <Sun x={1350} y={560} r={70} />}
      {(night || season === "ramadan") && <Moon x={1250} y={140} r={night ? 44 : 30} />}
      {!night && <Clouds t={t} o={0.7} />}
      {night && <Stars n={60} seed={9} h={400} />}
      {season === "hajj" && <HajjCaravan t={t} />}
      <Dunes y={650} color={night ? "#4a3a3a" : "#d9a865"} seed={5} />
      <rect x="0" y="660" width={VW} height="240" fill={night ? "#6a5442" : "#e4c38c"} />
      <path d={`M0 700 C400 680 1200 720 1600 690 L1600 900 L0 900 Z`} fill={night ? "#705a46" : "#e8c995"} />
      <path d="M-20 830 C300 800 600 850 900 815 C1200 785 1400 830 1620 805 L1620 850 C1400 870 1200 830 900 860 C600 890 300 845 -20 875 Z" fill={night ? "#6a5644" : "#f0d8a8"} opacity=".8" />
      {/* far palms of the oasis */}
      {[60, 1560].map((x, i) => <DatePalm key={x} x={x} y={690} s={0.55} t={t} seed={i + 20} ripe={false} />)}
      {/* far back: the homes of the families who moved in */}
      {Array.from({ length: Math.min(28, b.homes || 0) }, (_, i) => {
        const r = rng(i * 13 + 3);
        const x = 120 + ((i * 197) % 1360) + r() * 30, y = 640 + (i % 3) * 12, w = 46 + r() * 26, h = 34 + r() * 22;
        return <g key={`h${i}`}><rect x={x} y={y - h} width={w} height={h} fill={night ? "#6a5240" : ["#c9a274", "#d6b184", "#bf9668"][i % 3]} stroke="#8a6a44" strokeWidth="2" /><rect x={x - 3} y={y - h - 5} width={w + 6} height="6" fill={night ? "#7a6250" : "#ecd3ae"} /><rect x={x + w * 0.4} y={y - 18} width="10" height="18" fill="#6a4a2a" />{night && r() < 0.7 && <rect x={x + 6} y={y - h + 8} width="8" height="10" fill="#ffcf6a" />}</g>;
      })}
      {/* far back: the madrasa on the rise */}
      {b.madrasa > 0 && <g transform="translate(1010 640) scale(0.72)"><Madrasa x={0} y={0} night={night} /></g>}
      {/* back row */}
      {Array.from({ length: palms }, (_, i) => <DatePalm key={i} x={60 + (i % 5) * 70 + (i >= 5 ? 35 : 0)} y={i >= 5 ? 740 : 700} s={i >= 5 ? 0.62 : 0.55} t={t} seed={i} />)}
      {b.masjid ? <Masjid x={LOTS.masjid[0]} y={LOTS.masjid[1]} night={night} busy={!worried} t={t} /> : lot("masjid")}
      {b.school ? <School x={LOTS.school[0]} y={LOTS.school[1]} night={night} t={t} /> : lot("school")}
      {b.library ? <Library x={LOTS.library[0]} y={LOTS.library[1]} night={night} /> : lot("library")}
      {b.inn ? <Inn x={LOTS.inn[0]} y={LOTS.inn[1]} t={t} night={night} /> : lot("inn")}
      <House x={LOTS.house[0]} y={LOTS.house[1]} lvl={b.house || 1} night={night} t={t} />
      {/* front row */}
      {b.stable ? <Stable x={LOTS.stable[0]} y={LOTS.stable[1]} /> : lot("stable")}
      {b.stall ? <Stall x={LOTS.stall[0]} y={LOTS.stall[1]} night={night} open={!town.closed} t={t} /> : lot("stall")}
      {b.oven ? <Oven x={LOTS.oven[0]} y={LOTS.oven[1]} t={t} night={night} /> : lot("oven")}
      {b.orchard ? Array.from({ length: b.orchard * 2 }, (_, i) => <Tree key={i} x={1110 + i * 36} y={772 + (i % 2) * 10} s={0.34} t={t} fruit="#f0902a" />) : lot("orchard")}
      {b.mill ? <Mill x={LOTS.mill[0]} y={LOTS.mill[1]} t={t} /> : lot("mill")}
      {wells.map((w, i) => <FamilyWell key={i} x={[660, 1080, 260, 1380, 860][i % 5]} y={862 - (i % 2) * 8} name={w.name} night={night} />)}
      {/* people and the pet, back to front */}
      {[...people].sort((a, c) => a.ctxFloor - c.ctxFloor).map((p, i) => <Figure key={i} s={p} />)}
      {town.pet && <PetFigure pet={town.pet} x={440} y={830} t={t} />}
      {b.channel ? <Channel t={t} /> : lot("channel")}
      {happy && !night && <Birds o={{ n: 5, y: 200 }} t={t} />}
      {(season === "ramadan" || season === "eid") && <Lanterns t={t} eid={season === "eid"} />}
      {worried && <rect width={VW} height={VH} fill="#3a4a5a" opacity=".18" />}
      {night && <rect width={VW} height={VH} fill="#0a1030" opacity=".12" />}
      <rect width={VW} height={VH} fill="url(#sv-vig)" opacity=".35" pointerEvents="none" />
    </svg>
  );
}
