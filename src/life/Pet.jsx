// Your pet in My Life: a camel, a cat or a falcon, drawn in SVG and moved
// from the clock. It wanders a little near the house, and wears what you
// bought it (a scarf, a bell, a gold collar). A hungry pet droops.
import { legAngles } from "../surprise/Live.jsx";
import { clamp, num, travel } from "../anim/motion.js";
import { PET_WEAR } from "./rules.js";

// A small wander: there and back again, on a loop.
function wander(x, t, range, speed, seed) {
  const L = 26;
  const u = t % L;
  const go = [[2 + (seed % 3), x + range], [12, x - range * 0.4], [20, x]];
  return travel(x, go, u, speed);
}

function Scarf({ x, y, r = 14, wear, t }) {
  const w = PET_WEAR[wear];
  if (!w?.color) return null;
  if (wear === "bell") return <g transform={`translate(${x} ${y})`}><path d={`M${-r} -4 Q0 6 ${r} -4`} stroke="#8a3a2a" strokeWidth="5" fill="none" /><circle cy={num(10 + Math.sin(t * 6) * 1.5)} r="8" fill={w.color} stroke="#8a6a1a" strokeWidth="2" /></g>;
  if (wear === "gold") return <path transform={`translate(${x} ${y})`} d={`M${-r} -4 Q0 8 ${r} -4`} stroke={w.color} strokeWidth="8" fill="none" strokeLinecap="round" />;
  const flap = Math.sin(t * 3) * 4;
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={`M${-r} -6 Q0 8 ${r} -6 L${r} 2 Q0 16 ${-r} 2 Z`} fill={w.color} />
      <path d={`M${-r * 0.4} 6 l${-6 + flap} 24 l12 -2 Z`} fill={w.color} />
    </g>
  );
}

function Camel({ t, mv, wear, sad, color = "#b07a44" }) {
  const sp = clamp(Math.abs(mv.v) / 40);
  const a = legAngles(mv.dist, 150, [0, 0.5, 0.25, 0.75], sp, 18);
  const bob = Math.sin((mv.dist / 150) * Math.PI * 4) * 3 * sp;
  const head = sad ? 18 : Math.sin(t * 0.7) * 4;
  const leg = (lx, ang, back) => <path key={lx} transform={`rotate(${num(ang)} ${lx} -60)`} d={`M${lx - 6} -62 L${lx + 6} -62 L${lx + 4} 0 L${lx - 6} 0 Z`} fill={back ? "#8a5a30" : color} />;
  return (
    <g>
      <ellipse cy="3" rx="96" ry="9" fill="#000" opacity=".2" />
      {leg(-50, a[1], true)}{leg(30, a[3], true)}
      <g transform={`translate(0 ${num(bob)})`}>
        <path d="M-96 -76 C-100 -106 -76 -126 -50 -118 C-34 -160 8 -160 20 -118 C30 -124 50 -120 60 -104 L64 -96 L-82 -62 C-90 -64 -96 -70 -96 -76 Z" fill={color} />
        <path d="M-96 -76 C-100 -106 -76 -126 -50 -118 C-34 -160 8 -160 20 -118 C30 -124 50 -120 60 -104 L64 -96 L-82 -62 Z" fill="url(#sv-shade-v)" />
        <rect x="-84" y="-82" width="150" height="26" rx="13" fill={color} />
        <path d="M-60 -150 C-50 -164 -20 -164 -6 -150 L-10 -130 H-58 Z" fill="#c84a3a" opacity=".9" />
        <path d="M-58 -132 H-8" stroke="#e8c060" strokeWidth="4" />
        <g transform={`rotate(${num(head)} 60 -100)`}>
          <path d="M56 -104 L74 -150 C78 -166 100 -172 112 -158 L124 -146 C126 -136 114 -134 106 -138 L88 -96 Z" fill={color} />
          <circle cx="104" cy="-154" r="3" fill="#2a1a10" />
          <path d="M96 -170 l4 -10 l6 8 Z" fill="#8a5a30" />
          <Scarf x={78} y={-120} r={16} wear={wear} t={t} />
        </g>
      </g>
      {leg(-30, a[0])}{leg(46, a[2])}
      <path transform={`rotate(${num(Math.sin(t * 2) * 10)} -94 -80)`} d="M-94 -80 q-16 10 -12 36" stroke={color} strokeWidth="6" fill="none" strokeLinecap="round" />
    </g>
  );
}

function CatPet({ t, mv, wear, sad, color = "#d08a4a" }) {
  const sp = clamp(Math.abs(mv.v) / 40);
  const a = legAngles(mv.dist, 60, [0, 0.5, 0.5, 0], sp, 22);
  const tail = Math.sin(t * 2) * 16;
  const leg = (lx, ang, c) => <path key={lx} transform={`rotate(${num(ang)} ${lx} -24)`} d={`M${lx - 4} -26 h8 v26 h-9 Z`} fill={c} />;
  return (
    <g>
      <ellipse cy="2" rx="40" ry="6" fill="#000" opacity=".2" />
      {leg(-22, a[1], "#b07038")}{leg(16, a[3], "#b07038")}
      <ellipse cx="0" cy="-36" rx="40" ry="20" fill={color} />
      <path d="M-20 -50 q10 6 20 0 M-26 -38 q12 6 24 0" stroke="#8a4a1a" strokeWidth="4" fill="none" opacity=".5" />
      <path transform={`rotate(${num(tail)} -38 -40)`} d="M-38 -40 C-64 -44 -70 -70 -58 -86" stroke={color} strokeWidth="9" fill="none" strokeLinecap="round" />
      <g transform={`translate(38 ${sad ? -40 : -56})`}>
        <circle r="20" fill={color} />
        <path d="M-14 -12 l4 -18 l10 12 Z M6 -16 l10 -12 l2 18 Z" fill={color} />
        <path d="M-12 -12 l3 -10 l6 7 Z M8 -15 l6 -7 l1 10 Z" fill="#f0b0a0" />
        <circle cx="4" cy="-2" r="2.6" fill="#2a1a10" /><circle cx="14" cy="-2" r="2.6" fill="#2a1a10" />
        <path d="M18 6 l14 -2 M18 9 l14 3" stroke="#6a4a2a" strokeWidth="1.5" />
        <Scarf x={-6} y={16} r={14} wear={wear} t={t} />
      </g>
      {leg(-10, a[0], color)}{leg(26, a[2], color)}
    </g>
  );
}

function Falcon({ t, wear, sad, mv }) {
  // perched on a wooden stand; every few seconds it stretches its wings.
  // In a race (mv.fly) it flies, flapping with its speed.
  if (mv?.fly) return <FalconFly t={t} wear={wear} v={mv.v} />;
  const u = t % 7;
  const open = u > 5.6 && u < 6.6 ? Math.sin(((u - 5.6) / 1) * Math.PI) : 0;
  const flap = open * (1 + Math.sin(t * 22) * 0.3);
  return (
    <g>
      <ellipse cy="2" rx="40" ry="6" fill="#000" opacity=".2" />
      <rect x="-5" y="-90" width="10" height="90" fill="#6a4424" /><rect x="-30" y="-94" width="60" height="9" rx="4" fill="#7a5232" />
      <g transform={`translate(0 -94)${sad ? " rotate(8)" : ""}`}>
        {[-1, 1].map((d) => <path key={d} transform={`rotate(${num(d * (10 + flap * 70))} 0 -40)`} d={`M0 -40 C${d * 30} -50 ${d * 60} -34 ${d * 70} ${-10 + flap * -20} C${d * 40} -20 ${d * 16} -16 0 -20 Z`} fill="#7a5a3a" />)}
        <ellipse cx="0" cy="-34" rx="20" ry="30" fill="#8a6a4a" />
        <path d="M-12 -30 q12 8 24 0 M-12 -20 q12 8 24 0 M-10 -10 q10 6 20 0" stroke="#f4ead6" strokeWidth="3" fill="none" />
        <path d="M-10 -2 l-4 10 M10 -2 l4 10" stroke="#e8b24a" strokeWidth="4" strokeLinecap="round" />
        <path d="M-14 0 L0 26 L14 0 Z" fill="#6a4a2a" />
        <circle cx="0" cy="-70" r="16" fill="#6a4a2a" />
        <circle cx="6" cy="-72" r="4" fill="#ffd84a" /><circle cx="7" cy="-72" r="2" fill="#1a1008" />
        <path d="M12 -70 q12 2 6 12 l-6 -6 Z" fill="#e8b24a" />
        <Scarf x={0} y={-54} r={13} wear={wear} t={t} />
      </g>
    </g>
  );
}

function FalconFly({ t, wear, v }) {
  const f = Math.sin(t * (10 + clamp(v / 100) * 12));
  return (
    <g transform="translate(0 -120)">
      <ellipse cy="120" rx="30" ry="5" fill="#000" opacity=".15" />
      {[-1, 1].map((d) => <path key={d} d={`M-6 -4 C-20 ${num(-50 * f * d - 10)} -60 ${num(-60 * f * d)} -70 ${num(-50 * f * d)} C-40 -6 -20 0 -6 4 Z`} fill="#7a5a3a" transform={d > 0 ? "scale(1 1)" : "scale(1 -1)"} opacity={d > 0 ? 1 : 0.7} />)}
      <ellipse rx="34" ry="16" fill="#8a6a4a" />
      <circle cx="34" cy="-6" r="13" fill="#6a4a2a" /><circle cx="38" cy="-8" r="3" fill="#ffd84a" />
      <path d="M46 -6 l12 4 l-12 4 Z" fill="#e8b24a" /><path d="M-34 0 l-24 -8 l4 18 Z" fill="#6a4a2a" />
      <Scarf x={24} y={6} r={10} wear={wear} t={t} />
    </g>
  );
}

export function PetFigure({ pet, x, y, t, s = 1, still = false, mv: given }) {
  if (!pet) return null;
  const sad = (pet.joy ?? 70) < 30;
  const speed = pet.kind === "cat" ? 50 : 34;
  const mv = given || (still || pet.kind === "falcon" ? { x, dist: 0, v: 0, dir: 1 } : wander(x, t, pet.kind === "cat" ? 90 : 70, speed, pet.name.length));
  const dir = mv.dir || 1;
  const size = (pet.kind === "camel" ? 0.62 : pet.kind === "cat" ? 0.9 : 0.85) * s;
  const Body = pet.kind === "camel" ? Camel : pet.kind === "cat" ? CatPet : Falcon;
  return (
    <g transform={`translate(${num(mv.x)} ${y}) scale(${num(dir * size)} ${num(size)})`}>
      <Body t={t} mv={mv} wear={pet.wear} sad={sad && !given} />
      {sad && !given && <text x="0" y={pet.kind === "camel" ? -200 : -130} textAnchor="middle" fontSize="34" transform={dir < 0 ? "scale(-1 1)" : undefined}>💭🍽️</text>}
    </g>
  );
}

// A bigger, still portrait for the pet card.
export function PetPortrait({ pet, t }) {
  return (
    <svg viewBox="-150 -230 300 260" className="lf-pet-art" aria-hidden="true">
      <defs><linearGradient id="sv-shade-v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".1" /><stop offset=".55" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".38" /></linearGradient></defs>
      <ellipse cx="0" cy="10" rx="140" ry="22" fill="#e8d2a8" />
      <PetFigure pet={pet} x={pet.kind === "camel" ? -20 : 0} y={0} t={t} s={pet.kind === "camel" ? 1.25 : 1.5} still />
    </svg>
  );
}
