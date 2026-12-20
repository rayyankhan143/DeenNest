// Shots described as data (a place, a cast, props and effects) and drawn in
// JavaScript from the time into the shot, with the engine of the Sins videos
// (people step on planted feet, things travel with a smooth start and stop).
// Used by the newer Surprise videos and by every Gift video, so a new video
// needs only words and staging, not new drawings.
//
//   at     desert | oasis | town | market | city | sea | port | mountain |
//          cave | hall | library | courtyard | garden | field | river |
//          snow | night | map | sky | glow      (sky: night | dawn | day | dusk | ...)
//   cam    in | out | left | right | up | down | still | { from: [x, y, z], to } |
//          { follow: castIndex, z, lead, y }
//   cast   people of long ago: { k: look, x, go: [[t, x]], do, pose, arms, flip, s, y }
//          a light (prophets, companions, the Prophet's ﷺ family): { soul: true, x, go, warm, lie }
//          the Prophet ﷺ: { presence: true, x }   angels: { angel: true, x, y, s }
//   props  { p: kind, x, y, s, flip, go: [[t, x]], speed, track: [[t, x, y, rot?]], from, until, ... }
//   fx     { label: "Fez · 859 CE" } · "rain" · "snow" · "wind" · "sparkle" · "stars" ·
//          "glow" · "warm" · "gloom" · "dark" · { shake: t } · "birds"
//   route  (at: "map") [[x, y, "Name"], ...] drawn over the shot
//
// Rules kept here: faces are only a soft light; prophets, angels, companions
// and the Prophet's ﷺ wives are never drawn as people (soul / presence /
// angel); the Prophet ﷺ is only ever Presence.
import { Figure, solve } from "../sins/People.jsx";
import { camera } from "../sins/Scenes.jsx";
import { AngelLight, Dog, Dunes, Glow, Ground, Kaaba, Lamp, Moon, Palm, Particles, Presence, Rays, Ridge, Sea, Sky, Stars, Sun, Town, W, H, rng } from "./Kit.jsx";
import { Soul, legAngles } from "./Live.jsx";
import { backOut, clamp, ease, easeOut, keys, lerp, num, smooth, span, travel } from "../anim/motion.js";

const FLOOR = 820;
const words = (t = "") => t.trim().split(/\s+/).filter(Boolean);
export const estStaged = (s) => Math.max(s.min || 4, (s.say ? words(s.say).length / 2.3 + 0.8 : 0) + (s.ar ? (s.ar.ayat ? s.ar.ayat.length * 7 : words(s.ar.text).length * 0.75 + 1.5) : 0)) + 0.3;

/* ---------- small scenery ---------- */
function Clouds({ t, o = 0.9, dark = false, y = 0 }) {
  const c = dark ? "#59606a" : "#fff";
  return (
    <g opacity={o}>
      {[[160, 120, 1], [720, 80, 0.8], [1220, 160, 1.1], [1680, 100, 0.9]].map(([x, yy, s], i) => (
        <g key={i} transform={`translate(${num(((x + t * (8 + i * 3)) % 2000) - 200)} ${yy + y}) scale(${s})`}>
          <ellipse rx="96" ry="30" fill={c} /><ellipse cx="-42" cy="-18" rx="52" ry="32" fill={c} /><ellipse cx="44" cy="-24" rx="62" ry="38" fill={c} />
          <ellipse cy="12" rx="94" ry="14" fill="#000" opacity=".08" />
        </g>
      ))}
    </g>
  );
}
function Tree({ x, y, s = 1, t = 0, fruit, color = "#3f7a3a" }) {
  const sw = Math.sin(t * 0.9 + x) * 1.6;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-18 0 C-14 -90 -22 -150 -8 -210 L14 -210 C8 -150 16 -90 20 0 Z" fill="#5a3e24" />
      <g transform={`rotate(${num(sw)} 0 -200)`}>
        <circle cx="0" cy="-260" r="90" fill={color} /><circle cx="-70" cy="-220" r="60" fill={color} /><circle cx="70" cy="-226" r="64" fill={color} />
        <circle cx="0" cy="-260" r="90" fill="url(#sv-shade)" opacity=".6" />
        {fruit && [[-50, -250], [30, -290], [60, -220], [-20, -210], [-80, -200], [10, -240]].map(([fx, fy], i) => <circle key={i} cx={fx} cy={fy} r="9" fill={fruit} />)}
      </g>
    </g>
  );
}
function Pine({ x, y, s = 1, snow = false }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-8" y="-40" width="16" height="40" fill="#3a2a1a" />
      {[0, 1, 2].map((i) => <path key={i} d={`M${-70 + i * 14} ${-30 - i * 60} L0 ${-130 - i * 60} L${70 - i * 14} ${-30 - i * 60} Z`} fill="#1f3a2e" />)}
      {snow && [0, 1, 2].map((i) => <path key={i} d={`M${-30 + i * 6} ${-100 - i * 60} L0 ${-130 - i * 60} L${30 - i * 6} ${-100 - i * 60} Z`} fill="#eef4f8" />)}
    </g>
  );
}
// Domes and minarets for a great city (Baghdad, Cairo, Istanbul, Córdoba).
function Skyline({ y = 700, color = "#1d1620", seed = 7, lit = true }) {
  const r = rng(seed);
  const items = Array.from({ length: 9 }, (_, i) => ({ x: 80 + i * 180 + r() * 60, w: 80 + r() * 90, h: 80 + r() * 120, dome: r() < 0.7, min: r() < 0.5 }));
  return (
    <g fill={color}>
      {items.map((b, i) => (
        <g key={i}>
          <rect x={b.x - b.w / 2} y={y - b.h} width={b.w} height={b.h + 300} />
          {b.dome && <path d={`M${b.x - b.w * 0.42} ${y - b.h} Q${b.x} ${y - b.h - b.w * 0.95} ${b.x + b.w * 0.42} ${y - b.h} Z`} />}
          {b.dome && <path d={`M${b.x} ${y - b.h - b.w * 0.5} v-26`} stroke={color} strokeWidth="4" />}
          {b.min && <><rect x={b.x + b.w / 2 + 6} y={y - b.h - 150} width="18" height={b.h + 450} /><path d={`M${b.x + b.w / 2 + 2} ${y - b.h - 148} l13 -40 l13 40 Z`} /><rect x={b.x + b.w / 2 + 1} y={y - b.h - 90} width="28" height="6" /></>}
          {lit && [0, 1].map((j) => <rect key={j} x={b.x - b.w * 0.3 + j * b.w * 0.4} y={y - b.h * 0.55} width="8" height="13" rx="4" fill="#ffcf7a" opacity={r() < 0.6 ? 0.8 : 0} className="a-flick" />)}
        </g>
      ))}
    </g>
  );
}
// A row of pointed arches, for halls, libraries and courtyards.
function Arches({ y = 640, n = 6, color = "#d8c3a0", inner = "#3a2a1e", h = 420, x0 = -120, x1 = W + 120 }) {
  const w = (x1 - x0) / n;
  return (
    <g>
      <rect x={x0} y={y - h - 60} width={x1 - x0} height={h + 60} fill={color} />
      {Array.from({ length: n }, (_, i) => {
        const cx = x0 + w * (i + 0.5), aw = w * 0.62;
        return <path key={i} d={`M${cx - aw / 2} ${y} V${y - h * 0.62} Q${cx - aw / 2} ${y - h * 0.92} ${cx} ${y - h} Q${cx + aw / 2} ${y - h * 0.92} ${cx + aw / 2} ${y - h * 0.62} V${y} Z`} fill={inner} />;
      })}
      <rect x={x0} y={y - h - 60} width={x1 - x0} height="16" fill="#000" opacity=".15" />
    </g>
  );
}
function Floor({ y = FLOOR - 180, c1 = "#a77b52", c2 = "#8c6440", rug }) {
  return (
    <g>
      <rect x="-300" y={y} width={W + 600} height={H + 400} fill={c1} />
      {Array.from({ length: 12 }, (_, i) => <path key={i} d={`M${-300 + i * 200} ${y} L${-700 + i * 260} ${H + 300}`} stroke={c2} strokeWidth="3" opacity=".6" />)}
      {rug && <><ellipse cx="800" cy={FLOOR - 20} rx="560" ry="70" fill={rug} opacity=".75" /><ellipse cx="800" cy={FLOOR - 20} rx="500" ry="56" fill="none" stroke="#e8c071" strokeWidth="5" opacity=".5" /></>}
    </g>
  );
}
function Shelves({ x, y, w = 360, h = 420, seed = 3 }) {
  const r = rng(seed);
  const cols = ["#8a3a2a", "#2f4a6a", "#5a6a2a", "#7a5a2a", "#4a2a4a", "#c9a24a"];
  return (
    <g>
      <rect x={x} y={y - h} width={w} height={h} fill="#4a2e1a" />
      {[0, 1, 2, 3].map((row) => {
        const yy = y - h + 20 + row * (h / 4);
        let xx = x + 12;
        const books = [];
        while (xx < x + w - 24) { const bw = 12 + r() * 14, bh = h / 4 - 30 - r() * 20; books.push(<rect key={xx} x={xx} y={yy + (h / 4 - 24) - bh} width={bw} height={bh} fill={cols[Math.floor(r() * cols.length)]} />); xx += bw + 2; }
        return <g key={row}>{books}<rect x={x} y={yy + h / 4 - 24} width={w} height="8" fill="#6a4428" /></g>;
      })}
    </g>
  );
}

/* ---------- places ---------- */
const PLACES = {
  desert: ({ t, sky = "day" }) => <g><Sky kind={sky} stars={/night|deep/.test(sky) ? 140 : 0} seed={11} />{/night|deep/.test(sky) ? <Moon x={1250} y={150} /> : <Sun x={1240} y={sky === "dusk" ? 600 : 170} r={sky === "dusk" ? 70 : 46} />}<Dunes y={700} color={/night|deep/.test(sky) ? "#3a2a2a" : "#c98a4a"} seed={4} /></g>,
  oasis: ({ t, sky = "day" }) => <g>{PLACES.desert({ t, sky })}<ellipse cx="820" cy="800" rx="300" ry="36" fill="#3a8aa8" opacity=".85" /><Palm x={520} y={790} s={1.1} color="#1f3a22" /><Palm x={1120} y={800} s={1.25} color="#1f3a22" /><Palm x={1260} y={790} s={0.9} color="#1f3a22" /></g>,
  town: ({ t, sky = "day" }) => <g><Sky kind={sky} stars={/night/.test(sky) ? 120 : 0} seed={12} />{sky === "day" && <Clouds t={t} o={0.6} />}<Ridge y={560} amp={80} seed={13} color="#5a4a42" o={0.5} /><Town y={720} seed={14} n={16} color={/night|dusk/.test(sky) ? "#22160f" : "#b08a62"} lit={/night|dusk/.test(sky) ? 0.5 : 0} /><Ground y={FLOOR - 40} color={/night/.test(sky) ? "#2a1c12" : "#a8865c"} /></g>,
  market: ({ t, sky = "day" }) => (
    <g>
      {PLACES.town({ t, sky })}
      {[80, 420, 760, 1100, 1440].map((x, i) => (
        <g key={x}>
          <rect x={x - 120} y="600" width="240" height="160" fill="#6a4426" />
          <path d={`M${x - 150} 600 L${x - 120} 540 H${x + 120} L${x + 150} 600 Z`} fill={["#b8483a", "#2f6a8a", "#c9963a", "#5a7a3a", "#8a3a6a"][i]} />
          {[0, 1, 2, 3].map((j) => <path key={j} d={`M${x - 150 + j * 75} 600 q37 22 75 0`} fill={["#b8483a", "#2f6a8a", "#c9963a", "#5a7a3a", "#8a3a6a"][i]} />)}
          {[-70, -20, 30, 80].map((dx, j) => <circle key={dx} cx={x + dx} cy="690" r="20" fill={["#e8a03a", "#c8553a", "#8ad07a", "#f3d58e"][(i + j) % 4]} />)}
        </g>
      ))}
    </g>
  ),
  city: ({ t, sky = "dusk", domes = 7 }) => <g><Sky kind={sky} stars={/night|dusk/.test(sky) ? 80 : 0} seed={15} />{sky === "dusk" && <Sun x={300} y={640} r={70} />}{sky === "day" && <Clouds t={t} o={0.7} />}<Skyline y={720} seed={domes} color={sky === "day" ? "#9a7a5a" : "#1d1620"} lit={sky !== "day"} /><Ground y={FLOOR - 60} color={sky === "day" ? "#8a6a48" : "#16101a"} /></g>,
  sea: ({ t, sky = "day", rough = false }) => <g><Sky kind={rough ? "storm" : sky} stars={/night/.test(sky) ? 120 : 0} seed={16} />{!rough && sky === "day" && <><Sun x={1250} y={160} r={44} /><Clouds t={t} o={0.7} /></>}{!rough && /night/.test(sky) && <Moon x={300} y={140} />}<Sea y={600} rough={rough} dark={/night|storm/.test(sky) || rough} /></g>,
  port: ({ t, sky = "day" }) => <g><Sky kind={sky} seed={17} />{sky === "day" && <><Sun x={300} y={150} r={44} /><Clouds t={t} o={0.6} /></>}<Town y={560} seed={18} n={12} color={sky === "day" ? "#b8946a" : "#22160f"} lit={0.3} x0={900} x1={1700} scale={0.8} /><Sea y={600} dark={sky !== "day"} /><rect x="1000" y="700" width="700" height="300" fill="#6a5040" /><rect x="1000" y="700" width="700" height="14" fill="#8a6a50" /></g>,
  mountain: ({ t, sky = "day" }) => <g><Sky kind={sky} stars={/night/.test(sky) ? 120 : 0} seed={19} />{sky === "day" && <Clouds t={t} o={0.7} />}<Ridge y={420} amp={200} seed={20} color="#6a6a7a" o={0.55} jag={7} /><Ridge y={560} amp={140} seed={21} color="#4a4038" jag={9} /><Ground y={FLOOR - 40} color="#6a5a44" /></g>,
  cave: ({ t }) => <g><rect x="-300" y="-300" width={W + 600} height={H + 600} fill="#2a2018" /><path d="M420 900 C420 470 600 320 800 320 C1000 320 1180 470 1180 900 Z" fill="#5a6a8a" opacity=".7" /><circle cx="800" cy="520" r="420" fill="url(#sv-glow)" opacity=".18" /><path d="M-300 -300 H1900 V1200 H-300 Z M440 900 C440 490 610 340 800 340 C990 340 1160 490 1160 900 Z" fill="#3a2c20" fillRule="evenodd" /><path d="M-300 -300 H1900 V1200 H-300 Z M440 900 C440 490 610 340 800 340 C990 340 1160 490 1160 900 Z" fill="url(#sv-shade)" fillRule="evenodd" opacity=".5" /><Ground y={FLOOR - 20} color="#4a3a2a" /></g>,
  hall: ({ t, sky }) => <g><rect x="-300" y="-300" width={W + 600} height={H + 600} fill="#2a1e16" /><Arches y={FLOOR - 180} n={6} color="#c9b08a" inner="#3a2a1e" /><Lamp x={330} y={240} s={0.9} /><Lamp x={1270} y={240} s={0.9} /><Floor rug="#8a2a2a" c1="#6a4a32" c2="#4a3220" /></g>,
  library: ({ t }) => <g><rect x="-300" y="-300" width={W + 600} height={H + 600} fill="#2a1c12" /><Arches y={FLOOR - 180} n={4} color="#b89a72" inner="#2a1c12" /><Shelves x={-60} y={FLOOR - 180} w={420} h={460} seed={3} /><Shelves x={1240} y={FLOOR - 180} w={420} h={460} seed={5} /><Lamp x={800} y={260} /><Floor c1="#5a3e28" c2="#3a2818" rug="#2f4a5a" /></g>,
  courtyard: ({ t, sky = "day" }) => <g><Sky kind={sky} stars={/night/.test(sky) ? 90 : 0} seed={22} /><Arches y={FLOOR - 160} n={7} color="#e0cfae" inner="#5a4a3a" h={360} /><rect x="1340" y="80" width="70" height="560" fill="#d8c3a0" /><path d="M1330 84 l45 -90 l45 90 Z" fill="#c9b08a" /><Floor y={FLOOR - 160} c1="#d8c8a8" c2="#b8a888" /><ellipse cx="800" cy={FLOOR + 20} rx="150" ry="30" fill="#7ab8c8" /><ellipse cx="800" cy={FLOOR + 12} rx="150" ry="30" fill="none" stroke="#c9b08a" strokeWidth="14" /></g>,
  garden: ({ t, sky = "day", fruit = "#e8a03a" }) => <g><Sky kind={sky} seed={23} />{sky === "day" && <><Sun x={1300} y={140} r={40} /><Clouds t={t} o={0.8} /></>}<Ridge y={600} amp={60} seed={24} color="#4a7a3a" o={0.5} /><rect x="-300" y="640" width={W + 600} height="400" fill="#5f9a44" /><Tree x={180} y={700} s={1.1} t={t} fruit={fruit} /><Tree x={1420} y={710} s={1.2} t={t} fruit={fruit} /><Tree x={1100} y={660} s={0.7} t={t} fruit={fruit} /><Tree x={420} y={660} s={0.65} t={t} fruit={fruit} /><path d={`M-300 ${FLOOR + 40} C300 ${FLOOR} 900 ${FLOOR + 70} 1900 ${FLOOR + 20}`} stroke="#6ab0d0" strokeWidth="26" fill="none" opacity=".8" /></g>,
  field: ({ t, sky = "day" }) => <g><Sky kind={sky} stars={/night/.test(sky) ? 90 : 0} seed={25} />{sky === "day" && <><Sun x={300} y={150} r={42} /><Clouds t={t} o={0.8} /></>}<Ridge y={620} amp={70} seed={26} color="#5a7a4a" o={0.6} /><rect x="-300" y="660" width={W + 600} height="400" fill="#7a9a4a" /><Tree x={1360} y={700} s={0.9} t={t} /><Ground y={FLOOR - 10} color="#8a7a44" /></g>,
  river: ({ t, sky = "day" }) => <g><Sky kind={sky} seed={27} />{sky === "day" && <Sun x={1200} y={160} r={44} />}{sky === "dusk" && <Sun x={1200} y={560} r={70} />}<Ridge y={600} amp={40} seed={28} color="#6a5a3a" o={0.6} /><Palm x={160} y={660} s={1} color="#1f3a22" /><Palm x={1460} y={650} s={0.9} color="#1f3a22" /><rect x="-300" y="640" width={W + 600} height="80" fill="#2f6a8a" /><g className="a-wave"><path d={`M-400 660 ${Array.from({ length: 14 }, () => "q100 -10 200 0").join(" ")}`} stroke="#8ac8e0" strokeWidth="4" fill="none" opacity=".5" /></g><Ground y={FLOOR - 60} color="#8a6a44" /></g>,
  snow: ({ t, sky = "day" }) => <g><Sky kind={sky === "day" ? "dawn" : sky} seed={29} /><Ridge y={560} amp={120} seed={30} color="#c8d4e0" o={0.8} /><Pine x={160} y={760} s={1.2} snow /><Pine x={1400} y={770} s={1.4} snow /><Pine x={1250} y={720} s={0.8} snow /><rect x="-300" y={FLOOR - 70} width={W + 600} height="400" fill="#eef3f7" /><path d={`M-300 ${FLOOR - 70} C300 ${FLOOR - 100} 900 ${FLOOR - 40} 1900 ${FLOOR - 80} V${FLOOR} H-300 Z`} fill="#dfe8ee" /></g>,
  night: ({ t }) => <g><Sky kind="night" stars={220} seed={31} /><Moon x={1260} y={150} /><Dunes y={720} color="#2a2030" seed={6} /></g>,
  sky: ({ t, sky = "night" }) => <g><Sky kind={sky} stars={/night|deep/.test(sky) ? 260 : 0} seed={32} /><Particles n={30} seed={33} color="#fff1cc" r1={2} /></g>,
  glow: ({ t }) => <g><Sky kind="deep" stars={90} seed={51} /><circle cx="800" cy="430" r={num(430 + Math.sin(t * 0.8) * 20)} fill="url(#sv-glow)" opacity=".42" /><g transform={`rotate(${num(t * 2)} 800 -60)`}><Rays x={800} y={-60} n={11} o={0.06} /></g><Particles n={46} seed={52} color="#fff1cc" cls="a-rise" r1={3} /></g>,
  makkah: ({ t, sky = "night" }) => <g><Sky kind={sky} stars={/night/.test(sky) ? 200 : 0} seed={34} />{/night/.test(sky) && <Moon x={300} y={140} />}<Ridge y={460} amp={150} seed={4} color="#0b0d14" jag={7} /><Town y={790} seed={3} n={14} color="#17110c" lit={0.35} gap={[640, 900]} /><Kaaba x={770} y={800} s={1.1} /><Ground y={FLOOR - 10} color="#1a120c" /></g>,
  map: ({ t, T, route = [] }) => <MapPlace t={t} T={T} route={route} />,
};

// A parchment map with a route drawn over the shot. Not a real map: the
// places are put roughly in order, and the card says so.
function MapPlace({ t, T, route }) {
  const k = ease(span(t, 0.4, Math.max(2, (T || 8) - 1.8)));
  const pts = route.map(([x, y]) => [x, y]);
  let len = 0;
  const seg = pts.slice(1).map((p, i) => { const d = Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]); len += d; return d; });
  const upTo = len * k;
  let acc = 0, d = pts.length ? `M${pts[0][0]} ${pts[0][1]}` : "", head = pts[0];
  for (let i = 0; i < seg.length; i++) {
    if (acc + seg[i] <= upTo) { d += ` L${pts[i + 1][0]} ${pts[i + 1][1]}`; acc += seg[i]; head = pts[i + 1]; continue; }
    const f = (upTo - acc) / seg[i];
    head = [lerp(pts[i][0], pts[i + 1][0], f), lerp(pts[i][1], pts[i + 1][1], f)];
    d += ` L${num(head[0])} ${num(head[1])}`;
    break;
  }
  let reached = 0, a2 = 0;
  for (let i = 0; i < seg.length; i++) { a2 += seg[i]; if (a2 <= upTo + 1) reached = i + 1; }
  return (
    <g>
      <rect x="-300" y="-300" width={W + 600} height={H + 600} fill="#e9d6ac" />
      <rect x="-300" y="-300" width={W + 600} height={H + 600} fill="url(#sv-vig)" opacity=".5" />
      {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M-100 ${100 + i * 90} Q800 ${80 + i * 90 + (i % 2 ? 30 : -30)} 1700 ${100 + i * 90}`} stroke="#b89a6a" strokeWidth="1.5" fill="none" opacity=".35" />)}
      <g transform="translate(1440 760)" opacity=".6"><circle r="60" fill="none" stroke="#7a5a3a" strokeWidth="3" /><path d="M0 -70 L10 0 L0 70 L-10 0 Z M-70 0 L0 -10 L70 0 L0 10 Z" fill="#7a5a3a" /><text y="-78" textAnchor="middle" fontSize="22" fill="#7a5a3a" fontFamily="Georgia, serif">N</text></g>
      <path d={pts.length ? `M${pts.map((p) => p.join(" ")).join(" L")}` : ""} stroke="#a88a5a" strokeWidth="4" strokeDasharray="4 14" fill="none" opacity=".5" />
      <path d={d} stroke="#8a2a1a" strokeWidth="7" strokeDasharray="22 12" fill="none" strokeLinecap="round" />
      {route.map(([x, y, name], i) => (
        <g key={i} opacity={i <= reached ? 1 : 0.35}>
          <circle cx={x} cy={y} r={i <= reached ? 13 : 9} fill={i <= reached ? "#8a2a1a" : "#a88a5a"} />
          {name && <text x={x} y={y - 24} textAnchor="middle" fontSize="30" fontWeight="700" fill="#3a2412" fontFamily="Georgia, serif">{name}</text>}
        </g>
      ))}
      {head && <g transform={`translate(${num(head[0])} ${num(head[1])})`}><circle r="26" fill="#f3d58e" opacity=".6" className="a-pulse" /><circle r="10" fill="#fff6dc" /></g>}
      <text x="60" y="860" fontSize="22" fill="#7a5a3a" fontFamily="Inter, sans-serif" opacity=".8">Places shown roughly, not to scale</text>
    </g>
  );
}

/* ---------- animals ---------- */
const mover = (o, t, speed) => (o.go ? travel(o.x, o.go, t, speed) : { x: o.x, dist: 0, v: 0, dir: o.flip ? -1 : 1 });
// A rider seated on an animal: robe, head-cloth and the light in place of a face.
function Rider({ x = 0, y = 0, robe = "#c8b48e", cloth = "#efe3c8", s = 1, cloak }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-30 0 C-34 -40 -28 -80 -18 -96 L18 -96 C28 -80 34 -40 30 0 Z" fill={robe} />
      {cloak && <path d="M-34 0 C-36 -50 -30 -84 -20 -98 L-6 -96 L-12 0 Z" fill={cloak} />}
      <path d="M-30 0 C-34 -40 -28 -80 -18 -96 L18 -96 C28 -80 34 -40 30 0 Z" fill="url(#sv-shade)" />
      <path d="M-12 -150 C-34 -150 -40 -126 -40 -112 C-40 -100 -46 -92 -54 -84 L-20 -96 L20 -96 L50 -84 C42 -92 36 -100 36 -112 C36 -126 30 -150 -12 -150 Z" fill={cloth} />
      <ellipse cx="4" cy="-120" rx="30" ry="32" fill="url(#sv-halo)" />
      <ellipse cx="4" cy="-120" rx="13" ry="16" fill="url(#sv-face)" />
      <path d="M-28 -136 C-12 -142 14 -142 30 -136" stroke="#1a1410" strokeWidth="5" fill="none" />
    </g>
  );
}
function CamelA({ o, t }) {
  const mv = mover(o, t, o.speed || 120);
  const sp = clamp(Math.abs(mv.v) / (o.speed || 120));
  const dir = mv.dir || (o.flip ? -1 : 1);
  const a = legAngles(mv.dist / (o.s || 1), 150, [0, 0.5, 0, 0.5], sp, 20);
  const bob = Math.sin((mv.dist / (o.s || 1) / 150) * Math.PI * 4) * 3 * sp;
  const color = o.color || "#8a6034";
  const leg = (lx, ang, back) => <path key={lx} transform={`rotate(${num(ang)} ${lx} -56)`} d={`M${lx - 5} -58 L${lx + 5} -58 L${lx + 4} 0 L${lx - 6} 0 Z`} fill={color} opacity={back ? 0.72 : 1} />;
  const lie = o.sit;
  return (
    <g transform={`translate(${num(mv.x)} ${(o.y || FLOOR)}) scale(${dir * (o.s || 1)} ${o.s || 1})`}>
      <ellipse cx="0" cy="2" rx="90" ry="8" fill="#000" opacity=".25" />
      {!lie && <>{leg(-46, a[1], true)}{leg(28, a[3], true)}</>}
      <g transform={`translate(0 ${num(bob + (lie ? 52 : 0))})`}>
        <path d="M-90 -70 C-94 -100 -70 -120 -46 -112 C-30 -150 10 -150 20 -112 C30 -120 50 -116 58 -100 L70 -130 C74 -150 96 -156 104 -140 L112 -128 C114 -120 104 -118 98 -122 L84 -80 C80 -66 70 -60 60 -60 L56 -56 L-76 -56 C-84 -60 -90 -64 -90 -70 Z" fill={color} />
        <path d="M-90 -70 C-94 -100 -70 -120 -46 -112 C-30 -150 10 -150 20 -112 C30 -120 50 -116 58 -100 L70 -130 C74 -150 96 -156 104 -140 L112 -128 C114 -120 104 -118 98 -122 L84 -80 C80 -66 70 -60 60 -60 L56 -56 L-76 -56 C-84 -60 -90 -64 -90 -70 Z" fill="url(#sv-shade-v)" />
        {o.load && <g><rect x="-62" y="-128" width="50" height="40" rx="8" fill={o.load} /><rect x="0" y="-128" width="44" height="36" rx="8" fill={o.load} opacity=".85" /></g>}
        {o.gold && <g>{[-50, -30, -10, 10].map((gx, i) => <rect key={gx} x={gx} y={-124 - (i % 2) * 6} width="18" height="12" rx="2" fill="url(#sv-gold)" />)}</g>}
        {o.rider && <Rider x={-14} y={-128} s={0.9} robe={o.rider.robe} cloth={o.rider.cloth} cloak={o.rider.cloak} />}
      </g>
      {!lie && <>{leg(-64, a[0])}{leg(48, a[2])}</>}
    </g>
  );
}
function HorseA({ o, t }) {
  const speed = o.speed || 220;
  const mv = mover(o, t, speed);
  const sp = clamp(Math.abs(mv.v) / speed);
  const dir = mv.dir || (o.flip ? -1 : 1);
  const d = mv.dist / (o.s || 1);
  const a = legAngles(d, 120, [0, 0.1, 0.5, 0.6], sp, 28);
  const bob = Math.abs(Math.sin((d / 120) * Math.PI)) * -5 * sp;
  const c = o.color || "#5a3a24";
  const leg = (lx, ang, back) => <path key={lx} transform={`rotate(${num(ang)} ${lx} -60)`} d={`M${lx - 5} -62 L${lx + 5} -62 L${lx + 3} 0 L${lx - 5} 0 Z`} fill={c} opacity={back ? 0.75 : 1} />;
  return (
    <g transform={`translate(${num(mv.x)} ${(o.y || FLOOR)}) scale(${dir * (o.s || 1)} ${o.s || 1})`}>
      <ellipse cx="10" cy="2" rx="80" ry="7" fill="#000" opacity=".25" />
      {leg(-44, a[1], true)}{leg(48, a[3], true)}
      <g transform={`translate(0 ${num(bob)})`}>
        <path d="M-64 -100 C-60 -126 40 -128 56 -110 L82 -150 C88 -162 104 -162 110 -150 L118 -128 C120 -120 112 -116 104 -118 L90 -96 C82 -80 70 -70 56 -66 L-56 -66 C-66 -72 -68 -88 -64 -100 Z" fill={c} />
        <path d="M-64 -100 C-60 -126 40 -128 56 -110 L82 -150 C88 -162 104 -162 110 -150 L118 -128 C120 -120 112 -116 104 -118 L90 -96 C82 -80 70 -70 56 -66 L-56 -66 C-66 -72 -68 -88 -64 -100 Z" fill="url(#sv-shade-v)" />
        <path d="M80 -150 C70 -140 66 -122 60 -110" stroke="#1a100a" strokeWidth="9" fill="none" />
        <path d={`M-64 -98 C-84 -90 -92 ${num(-70 + Math.sin(t * 3) * 6)} -96 -50`} stroke="#1a100a" strokeWidth="9" fill="none" strokeLinecap="round" />
        {o.rider && <Rider x={-6} y={-118} s={0.85} robe={o.rider.robe} cloth={o.rider.cloth} cloak={o.rider.cloak} />}
      </g>
      {leg(-56, a[0])}{leg(38, a[2])}
    </g>
  );
}
function ElephantA({ o, t }) {
  const speed = o.speed || 80;
  const mv = mover(o, t, speed);
  const sp = clamp(Math.abs(mv.v) / speed);
  const dir = mv.dir || (o.flip ? -1 : 1);
  const a = legAngles(mv.dist / (o.s || 1), 160, [0, 0.5, 0.25, 0.75], sp, 14);
  const c = o.color || "#7a7a82";
  const trunk = Math.sin(t * 1.4) * 8;
  const leg = (lx, ang, back) => <path key={lx} transform={`rotate(${num(ang)} ${lx} -80)`} d={`M${lx - 16} -84 L${lx + 16} -84 L${lx + 15} 0 L${lx - 15} 0 Z`} fill={c} opacity={back ? 0.72 : 1} />;
  return (
    <g transform={`translate(${num(mv.x)} ${(o.y || FLOOR)}) scale(${dir * (o.s || 1)} ${o.s || 1})`}>
      <ellipse cy="4" rx="140" ry="10" fill="#000" opacity=".25" />
      {leg(-60, a[1], true)}{leg(52, a[3], true)}
      <path d="M-120 -120 C-130 -200 -40 -230 40 -214 C90 -206 120 -180 126 -140 C130 -110 120 -90 100 -80 L-100 -80 C-116 -90 -122 -104 -120 -120 Z" fill={c} />
      <path d="M-120 -120 C-130 -200 -40 -230 40 -214 C90 -206 120 -180 126 -140 C130 -110 120 -90 100 -80 L-100 -80 C-116 -90 -122 -104 -120 -120 Z" fill="url(#sv-shade-v)" />
      <path d="M80 -200 C110 -230 160 -210 160 -170 C160 -150 150 -140 140 -136" fill={c} />
      <path d={`M150 -150 C170 -110 ${num(170 + trunk)} -60 ${num(156 + trunk)} -20`} stroke={c} strokeWidth="22" fill="none" strokeLinecap="round" />
      <path d="M70 -190 C40 -200 30 -150 50 -120 C70 -110 90 -130 92 -150 Z" fill="#000" opacity=".15" />
      <path d="M140 -128 C150 -122 160 -120 170 -124" stroke="#f4efe2" strokeWidth="7" strokeLinecap="round" fill="none" />
      {o.howdah && <g><rect x="-70" y="-270" width="120" height="58" rx="8" fill="#b8483a" /><path d="M-80 -270 Q-10 -330 60 -270 Z" fill="#c9a24a" /></g>}
      {leg(-80, a[0])}{leg(72, a[2])}
    </g>
  );
}
function GiraffeA({ o, t }) {
  const speed = o.speed || 90;
  const mv = mover(o, t, speed);
  const sp = clamp(Math.abs(mv.v) / speed);
  const dir = mv.dir || (o.flip ? -1 : 1);
  const a = legAngles(mv.dist / (o.s || 1), 170, [0, 0.5, 0, 0.5], sp, 16);
  const nod = Math.sin(t * 1.2) * 3;
  const leg = (lx, ang, back) => <path key={lx} transform={`rotate(${num(ang)} ${lx} -150)`} d={`M${lx - 5} -152 L${lx + 5} -152 L${lx + 4} 0 L${lx - 5} 0 Z`} fill="#c9963a" opacity={back ? 0.72 : 1} />;
  return (
    <g transform={`translate(${num(mv.x)} ${(o.y || FLOOR)}) scale(${dir * (o.s || 1)} ${o.s || 1})`}>
      <ellipse cy="3" rx="70" ry="7" fill="#000" opacity=".25" />
      {leg(-40, a[1], true)}{leg(36, a[3], true)}
      <path d="M-60 -180 C-60 -210 40 -230 60 -200 L60 -150 L-50 -146 C-62 -156 -62 -168 -60 -180 Z" fill="#e8b24a" />
      <g transform={`rotate(${num(nod)} 50 -200)`}>
        <path d="M40 -200 L90 -400 L112 -396 L72 -190 Z" fill="#e8b24a" />
        <path d="M84 -410 C100 -430 140 -420 146 -404 C148 -396 136 -390 120 -392 L96 -392 Z" fill="#e8b24a" />
        <path d="M94 -420 v-20 M104 -422 v-20" stroke="#8a5a2a" strokeWidth="5" strokeLinecap="round" />
      </g>
      {[[-30, -190], [0, -200], [30, -186], [-10, -170], [20, -168], [70, -260], [80, -320]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="9" fill="#8a5a2a" opacity=".75" />)}
      {leg(-50, a[0])}{leg(46, a[2])}
    </g>
  );
}
function Cat({ o, t }) {
  const mv = mover(o, t, o.speed || 160);
  const dir = mv.dir || (o.flip ? -1 : 1);
  const tail = Math.sin(t * 2 + o.x) * 14;
  return (
    <g transform={`translate(${num(mv.x)} ${(o.y || FLOOR)}) scale(${dir * (o.s || 1)} ${o.s || 1})`}>
      <ellipse cy="2" rx="34" ry="5" fill="#000" opacity=".22" />
      <path d="M-26 0 C-30 -30 -16 -52 4 -52 C22 -52 28 -30 24 0 Z" fill={o.color || "#a8784a"} />
      <circle cx="10" cy="-62" r="17" fill={o.color || "#a8784a"} />
      <path d="M0 -74 l4 -16 l8 12 Z M16 -76 l8 -14 l4 16 Z" fill={o.color || "#a8784a"} />
      <path transform={`rotate(${num(tail)} -24 -6)`} d="M-24 -6 C-50 -6 -56 -30 -44 -46" stroke={o.color || "#a8784a"} strokeWidth="8" fill="none" strokeLinecap="round" />
      {o.stripes !== false && <path d="M-14 -40 q10 4 20 0 M-18 -26 q14 4 26 0" stroke="#000" strokeOpacity=".2" strokeWidth="4" fill="none" />}
    </g>
  );
}
function Birds({ o, t }) {
  const n = o.n || 7;
  return (
    <g>{Array.from({ length: n }, (_, i) => {
      const u = ((t * (o.speed || 0.12) + i * 0.13 + (o.phase || 0)) % 1.3) - 0.15;
      const x = (o.dir === -1 ? 1 - u : u) * (W + 200) - 100;
      const y = (o.y || 220) + Math.sin(u * 7 + i) * 30 + (i % 3) * 36;
      const f = Math.sin(t * 9 + i);
      const sz = (o.s || 1) * (0.8 + (i % 3) * 0.2);
      return <path key={i} transform={`translate(${num(x)} ${num(y)}) scale(${num(sz)})`} d={`M-22 ${num(-10 * f)} Q-10 ${num(-4 - 8 * f)} 0 0 Q10 ${num(-4 - 8 * f)} 22 ${num(-10 * f)}`} stroke={o.color || "#1a1a22"} strokeWidth="4" fill="none" strokeLinecap="round" />;
    })}</g>
  );
}
// One bird on its own path (a pigeon, the hoopoe).
function Bird({ o, t }) {
  const [x, y, r = 0] = o.track ? keys(o.track, t) : [o.x, o.y];
  const flying = o.track ? t < o.track[o.track.length - 1][0] : !!o.fly;
  const f = flying ? Math.sin(t * 16) : 0;
  const crest = o.hoopoe;
  const body = o.color || (crest ? "#d88a4a" : "#8a8f9a");
  return (
    <g transform={`translate(${num(x)} ${num(y)}) rotate(${num(r)}) scale(${(o.flip ? -1 : 1) * (o.s || 1)} ${o.s || 1})`}>
      <ellipse rx="30" ry="16" fill={body} />
      <circle cx="26" cy="-12" r="12" fill={body} />
      <path d={crest ? "M40 -12 l26 6 l-26 2 Z" : "M36 -12 l12 4 l-12 4 Z"} fill={crest ? "#3a2a1a" : "#e8b24a"} />
      {crest && <path d="M20 -22 l-6 -26 l8 4 l2 -22 l8 6 l6 -20 l6 22 l4 16 Z" fill="#e8964a" stroke="#2a1a10" strokeWidth="2" />}
      <path d="M-30 -2 l-22 -6 l4 16 Z" fill={crest ? "#2a1a10" : "#6a707a"} />
      {crest && <path d="M-20 -6 h36 M-16 4 h30" stroke="#f4efe2" strokeWidth="4" />}
      <path d={`M-6 -6 Q-24 ${num(-40 * (flying ? f : 0.1))} -54 ${num(-30 * (flying ? f : 0.1))} Q-30 ${num(-8 * f)} 8 -2 Z`} fill={crest ? "#2a1a10" : "#6a707a"} />
      {o.letter && <rect x="40" y="-6" width="20" height="14" rx="2" fill="#f4efe2" stroke="#8a6a3a" strokeWidth="2" />}
    </g>
  );
}
function Ants({ o, t }) {
  const n = o.n || 9;
  return (
    <g>{Array.from({ length: n }, (_, i) => {
      const u = o.home != null ? clamp((t - i * 0.2) / 3.5) : ((t * 0.08 + i / n) % 1);
      const x = o.home != null ? lerp(o.x + i * 28, o.home, ease(u)) : o.x + (o.dir === -1 ? -1 : 1) * u * (o.w || 700);
      const y = (o.y || FLOOR) + Math.sin(i * 2.1) * 6;
      const k = Math.sin(t * 22 + i);
      return <g key={i} transform={`translate(${num(x)} ${num(y)}) scale(${(o.s || 1) * (o.dir === -1 || o.home < o.x ? -1 : 1)} ${o.s || 1})`}><ellipse cx="-10" cy="-6" rx="7" ry="5" fill="#2a1a12" /><ellipse cx="0" cy="-6" rx="5" ry="4" fill="#2a1a12" /><circle cx="9" cy="-7" r="4.5" fill="#2a1a12" /><path d={`M-6 -4 l${num(-5 + k * 3)} 8 M0 -4 l${num(k * 3)} 8 M4 -4 l${num(5 - k * 3)} 8`} stroke="#2a1a12" strokeWidth="1.6" /></g>;
    })}</g>
  );
}
function Fish({ o, t }) {
  const n = o.n || 5;
  return <g>{Array.from({ length: n }, (_, i) => { const u = ((t * 0.07 + i / n) % 1); const x = o.x + u * (o.w || 900) * (o.dir || 1); const y = (o.y || 760) + Math.sin(t * 2 + i * 1.7) * 14 + i * 18; return <g key={i} transform={`translate(${num(x)} ${num(y)}) scale(${(o.dir || 1) * (o.s || 1)} ${o.s || 1})`}><path d={`M0 0 C10 -12 34 -12 44 0 C34 12 10 12 0 0 Z M0 0 l-14 ${num(-10 + Math.sin(t * 10 + i) * 4)} v20 Z`} fill={o.color || "#e8a04a"} opacity=".9" /></g>; })}</g>;
}
function Whale({ o, t }) {
  const [x, y] = o.track ? keys(o.track, t) : [o.x, o.y];
  const sw = Math.sin(t * 1.2) * 6;
  return (
    <g transform={`translate(${num(x)} ${num(y)}) scale(${(o.flip ? -1 : 1) * (o.s || 1)} ${o.s || 1})`}>
      <path d={`M-300 0 C-260 -110 160 -130 280 -20 C300 0 290 40 250 50 C120 90 -160 90 -260 40 L-360 ${num(-40 + sw)} L-340 10 L-380 ${num(60 + sw)} Z`} fill={o.color || "#2a3a4a"} />
      <path d="M-200 40 C-60 80 120 78 250 50" stroke="#8aa0b0" strokeWidth="10" fill="none" opacity=".5" />
    </g>
  );
}

/* ---------- things ---------- */
// A dhow (lateen sail) or a treasure ship (several square sails), riding the waves.
function Ship({ o, t }) {
  const mv = mover(o, t, o.speed || 90);
  const dir = o.go ? (mv.dir || 1) : (o.flip ? -1 : 1);
  const rock = Math.sin(t * 1.3 + o.x) * (o.rough ? 6 : 2), bob = Math.sin(t * 1.7 + o.x) * (o.rough ? 12 : 5);
  const big = o.p === "junk";
  return (
    <g transform={`translate(${num(mv.x)} ${num((o.y ?? 640) + bob)}) rotate(${num(rock)}) scale(${dir * (o.s || 1)} ${o.s || 1})`}>
      <path d={big ? "M-300 -60 L300 -60 L250 30 L-240 30 Z" : "M-170 -40 L190 -40 L130 30 L-130 30 Z"} fill="#5a3a22" />
      <path d={big ? "M-300 -60 L300 -60 L290 -44 L-292 -44 Z" : "M-170 -40 L190 -40 L182 -28 L-164 -28 Z"} fill="#8a5a32" />
      {big ? [-200, -70, 60, 190].map((mx, i) => (
        <g key={mx}>
          <path d={`M${mx} -60 V${-360 + (i % 2) * 40}`} stroke="#3a2614" strokeWidth="8" />
          <path d={`M${mx - 70} ${-340 + (i % 2) * 40} H${mx + 70} L${mx + 62} -100 H${mx - 62} Z`} fill="#b8483a" opacity=".95" />
          {[0, 1, 2, 3].map((j) => <path key={j} d={`M${mx - 68} ${-300 + (i % 2) * 40 + j * 52} H${mx + 68}`} stroke="#6a2a1a" strokeWidth="4" />)}
        </g>
      )) : (
        <g>
          <path d="M10 -40 V-300" stroke="#3a2614" strokeWidth="7" />
          <path d={`M10 -300 Q${num(150 + Math.sin(t * 2) * 10)} -200 120 -60 L-90 -60 Q-40 -200 10 -300 Z`} fill={o.sail || "#efe3c8"} />
          <path d="M-120 -280 L140 -330" stroke="#3a2614" strokeWidth="5" />
        </g>
      )}
      {o.crew && <g>{[-80, 40, 120].slice(0, big ? 3 : 2).map((cx) => <Rider key={cx} x={cx} y={-40} s={0.6} robe="#4a5a6a" cloth="#c8c0b0" />)}</g>}
    </g>
  );
}
function Book({ o, t }) {
  const open = o.open ?? true;
  return open
    ? <g transform={`scale(${o.s || 1})`}><path d="M0 -10 C-40 -24 -80 -20 -110 -8 L-110 30 C-80 18 -40 14 0 28 C40 14 80 18 110 30 L110 -8 C80 -20 40 -24 0 -10 Z" fill="#f4ecd8" stroke="#8a6a3a" strokeWidth="3" />{[-90, -60, 30, 60].map((x) => <path key={x} d={`M${x} 0 h${x < 0 ? 60 : 30}`} stroke="#7a6a5a" strokeWidth="3" opacity=".6" />)}<path d="M0 -10 V28" stroke="#8a6a3a" strokeWidth="3" />{o.glow && <circle r="140" fill="url(#sv-glow)" opacity={num(0.4 + 0.1 * Math.sin(t * 2))} />}</g>
    : <g transform={`scale(${o.s || 1})`}><rect x="-50" y="-34" width="100" height="34" rx="4" fill={o.color || "#7a2a2a"} /><rect x="-50" y="-34" width="12" height="34" fill="#000" opacity=".2" /><rect x="-30" y="-24" width="60" height="5" fill="#e8c071" /></g>;
}
function Scroll({ o }) {
  return <g transform={`scale(${o.s || 1})`}><rect x="-80" y="-50" width="160" height="100" fill="#efe0bc" /><rect x="-92" y="-58" width="16" height="116" rx="8" fill="#a8784a" /><rect x="76" y="-58" width="16" height="116" rx="8" fill="#a8784a" />{[-26, -6, 14, 34].map((y) => <path key={y} d={`M-60 ${y} h120`} stroke="#7a5a3a" strokeWidth="3" opacity=".6" />)}{o.seal && <circle cx="50" cy="30" r="14" fill="#a82a2a" />}</g>;
}
function Coins({ o, t }) {
  return <g transform={`scale(${o.s || 1})`}>{[[-24, 0], [0, -8], [24, 0], [-8, -18], [12, -22], [-30, -12], [30, -14]].slice(0, o.n || 7).map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx="16" ry="7" fill="url(#sv-gold)" stroke="#9a6c1c" strokeWidth="2" />)}{o.shine && <circle r="80" fill="url(#sv-glow)" opacity={num(0.3 + 0.2 * Math.sin(t * 3))} />}</g>;
}
function Jar({ o, t }) {
  return <g transform={`scale(${o.s || 1})`}><path d="M-40 0 C-60 -40 -50 -90 -24 -104 L-24 -120 L24 -120 L24 -104 C50 -90 60 -40 40 0 Z" fill="#a8603a" /><path d="M-40 0 C-60 -40 -50 -90 -24 -104 L-24 -120 L24 -120 L24 -104 C50 -90 60 -40 40 0 Z" fill="url(#sv-shade)" />{o.gold && <><ellipse cx="0" cy="-120" rx="28" ry="8" fill="url(#sv-gold)" /><circle cx="0" cy="-124" r="90" fill="url(#sv-glow)" opacity={num(0.35 + 0.2 * Math.sin(t * 3))} /></>}</g>;
}
function Chest({ o, t }) {
  const k = o.openAt != null ? ease(span(t, o.openAt, 0.8)) : o.open ? 1 : 0;
  return <g transform={`scale(${o.s || 1})`}><rect x="-70" y="-70" width="140" height="70" rx="6" fill="#7a4a24" /><rect x="-70" y="-46" width="140" height="10" fill="#c9a24a" /><g transform={`rotate(${num(-k * 70)} -70 -70)`}><path d="M-70 -70 Q0 -120 70 -70 Z" fill="#8a5a2a" /></g>{k > 0.3 && <circle cy="-70" r="110" fill="url(#sv-glow)" opacity={num(k * 0.6)} />}</g>;
}
function Log({ o, t }) {
  const [x, y, r = 0] = o.track ? keys(o.track, t) : [0, 0, 0];
  return <g transform={`translate(${num(x)} ${num(y + Math.sin(t * 1.8) * 6)}) rotate(${num(r + Math.sin(t * 1.2) * 4)}) scale(${o.s || 1})`}><rect x="-80" y="-16" width="160" height="32" rx="16" fill="#7a5030" /><ellipse cx="80" cy="0" rx="10" ry="16" fill="#b8885a" /><path d="M-60 -6 h90 M-50 6 h70" stroke="#5a3a20" strokeWidth="3" />{o.sealed && <rect x="-12" y="-18" width="24" height="36" fill="#3a2414" />}</g>;
}
function Well({ o }) {
  return <g transform={`scale(${o.s || 1})`}><ellipse cy="-60" rx="90" ry="22" fill="#2a1a10" /><path d="M-90 -60 V0 H90 V-60" fill="#8a7a64" /><path d="M-90 -60 Q0 -40 90 -60" fill="none" stroke="#6a5a48" strokeWidth="6" />{[-60, -20, 20, 60].map((x) => <path key={x} d={`M${x} -50 V0`} stroke="#6a5a48" strokeWidth="3" />)}<path d="M-80 -60 V-170 M80 -60 V-170 M-90 -170 H90" stroke="#5a3a22" strokeWidth="9" /></g>;
}
function Tent({ o }) {
  return <g transform={`scale(${o.s || 1})`}><path d="M-160 0 L-120 -130 L0 -160 L120 -130 L160 0 Z" fill={o.color || "#4a3a30"} /><path d="M-30 0 L0 -110 L30 0 Z" fill="#1a120c" /><path d="M-160 0 L-120 -130 L0 -160" fill="none" stroke="#000" strokeOpacity=".2" strokeWidth="6" /></g>;
}
function Cloud({ o, t }) {
  const [x, y] = o.track ? keys(o.track, t) : [0, 0];
  return (
    <g transform={`translate(${num(x)} ${num(y)}) scale(${o.s || 1})`}>
      <ellipse rx="170" ry="54" fill={o.dark ? "#6a7280" : "#f4f6f8"} /><ellipse cx="-70" cy="-30" rx="90" ry="56" fill={o.dark ? "#6a7280" : "#f4f6f8"} /><ellipse cx="74" cy="-40" rx="104" ry="64" fill={o.dark ? "#6a7280" : "#f4f6f8"} />
      <ellipse cy="26" rx="160" ry="22" fill="#000" opacity=".12" />
      {o.rain && t > (o.rainAt || 0) && Array.from({ length: 22 }, (_, i) => { const u = ((t * 1.4 + i * 0.37) % 1); return <path key={i} d={`M${-140 + i * 13} ${40 + u * (o.fall || 500)} l-4 22`} stroke="#9ad0f0" strokeWidth="3" opacity={num(0.8 * (1 - u))} />; })}
    </g>
  );
}
function MoonSplit({ o, t }) {
  const k = o.splitAt != null ? ease(span(t, o.splitAt, 2)) : 0;
  const back = o.joinAt != null ? ease(span(t, o.joinAt, 2)) : 0;
  const gap = (k - back) * (o.gap || 260);
  const r = o.r || 90;
  return (
    <g>
      <circle r={r * 4} fill="url(#sv-glow)" opacity=".25" />
      <g transform={`translate(${num(-gap / 2)} 0)`}><path d={`M0 ${-r} A${r} ${r} 0 0 0 0 ${r} Z`} fill="#fff6dc" /><path d={`M0 ${-r} A${r} ${r} 0 0 0 0 ${r} Z`} fill="url(#sv-shade)" opacity=".4" /></g>
      <g transform={`translate(${num(gap / 2)} 0)`}><path d={`M0 ${-r} A${r} ${r} 0 0 1 0 ${r} Z`} fill="#fff6dc" /><path d={`M0 ${-r} A${r} ${r} 0 0 1 0 ${r} Z`} fill="url(#sv-shade)" opacity=".4" /></g>
    </g>
  );
}
// Al-Jazari's elephant clock: the scribe turns and the dragon dips every half hour.
function ElephantClock({ o, t }) {
  const turn = Math.sin(t * 0.8) * 20;
  const drop = (t % 4) < 1 ? Math.sin(((t % 4) / 1) * Math.PI) : 0;
  return (
    <g transform={`scale(${o.s || 1})`}>
      <ElephantA o={{ x: 0, y: 0, s: 0.9, color: "#8a8a94", howdah: false }} t={0} />
      <rect x="-60" y="-260" width="140" height="70" rx="6" fill="#c9a24a" />
      <rect x="-40" y="-420" width="100" height="160" rx="6" fill="#2f5a7a" />
      <path d="M-56 -420 Q10 -520 76 -420 Z" fill="#c9a24a" />
      <circle cx="10" cy="-340" r="34" fill="#f4ecd8" stroke="#8a6a3a" strokeWidth="5" />
      <path d={`M10 -340 L${num(10 + Math.sin(t) * 24)} ${num(-340 - Math.cos(t) * 24)}`} stroke="#3a2414" strokeWidth="5" />
      <g transform={`rotate(${num(turn)} 10 -540)`}><circle cx="10" cy="-552" r="14" fill="#c9a24a" /><path d="M-6 -540 h32 v20 h-32 Z" fill="#7a2a2a" /></g>
      <circle cx={num(-50 + drop * 20)} cy={num(-200 + drop * 30)} r="8" fill="url(#sv-gold)" />
    </g>
  );
}
function Wheel({ o, t }) {
  const a = t * (o.rpm || 40);
  return <g transform={`scale(${o.s || 1})`}><rect x="-20" y="-200" width="40" height="200" fill="#5a3a22" /><g transform={`translate(0 -140) rotate(${num(a)})`}><circle r="110" fill="none" stroke="#7a5030" strokeWidth="14" />{Array.from({ length: 8 }, (_, i) => <path key={i} transform={`rotate(${i * 45})`} d="M0 0 V-110 M-14 -110 h28 v24 h-28 Z" stroke="#7a5030" strokeWidth="8" fill="#6a4a2a" />)}</g></g>;
}
function Astrolabe({ o, t }) {
  return <g transform={`scale(${o.s || 1}) rotate(${num(Math.sin(t * 0.7) * 6)})`}><circle r="70" fill="url(#sv-gold)" /><circle r="56" fill="none" stroke="#7a5a1a" strokeWidth="3" />{Array.from({ length: 12 }, (_, i) => <path key={i} transform={`rotate(${i * 30})`} d="M0 -56 v10" stroke="#7a5a1a" strokeWidth="3" />)}<g transform={`rotate(${num(t * 20)})`}><path d="M0 0 L0 -50 M-30 20 L30 -20" stroke="#5a3a10" strokeWidth="5" /></g><circle cy="-80" r="10" fill="none" stroke="#c9a24a" strokeWidth="5" /></g>;
}
function Wings({ o, t }) {
  const f = Math.sin(t * 3) * 6;
  return <g transform={`scale(${o.s || 1})`}><path d={`M0 0 C-80 ${num(-40 - f)} -200 ${num(-30 - f)} -260 ${num(10 - f)} C-180 0 -80 10 0 10 Z`} fill="#efe3c8" stroke="#a88a5a" strokeWidth="3" /><path d={`M0 0 C80 ${num(-40 - f)} 200 ${num(-30 - f)} 260 ${num(10 - f)} C180 0 80 10 0 10 Z`} fill="#efe3c8" stroke="#a88a5a" strokeWidth="3" />{[-200, -140, -80, 80, 140, 200].map((x) => <path key={x} d={`M${x} ${num(-10 - f * 0.5)} l${x < 0 ? -10 : 10} 22`} stroke="#a88a5a" strokeWidth="3" />)}</g>;
}
function Fire({ o, t }) {
  return <g transform={`scale(${o.s || 1})`}><circle cy="-40" r="120" fill="url(#sv-lamp)" opacity=".9" />{[-24, 0, 24].map((x, i) => <path key={x} d={`M${x - 18} 0 C${x - 22} -40 ${x + num(Math.sin(t * 7 + i) * 6)} -60 ${x} ${num(-90 - Math.sin(t * 9 + i) * 12)} C${x + 14} -60 ${x + 22} -36 ${x + 18} 0 Z`} fill={i === 1 ? "#ffd27a" : "#ff9a3a"} />)}<path d="M-40 4 L40 -4 M-36 -4 L36 6" stroke="#4a2a14" strokeWidth="10" strokeLinecap="round" /></g>;
}
function Trunk({ o, t }) {
  const sob = o.cry ? Math.sin(t * 6) * 1.4 : 0;
  return <g transform={`scale(${o.s || 1}) rotate(${num(sob)} 0 0)`}><path d="M-26 0 C-22 -120 -30 -240 -16 -330 L18 -330 C10 -240 22 -120 26 0 Z" fill="#7a5a3a" />{[-280, -220, -160, -100, -40].map((y) => <path key={y} d={`M-22 ${y} q22 10 44 0`} stroke="#5a3e24" strokeWidth="4" fill="none" />)}{o.cry && <circle cy="-160" r="120" fill="url(#sv-glow)" opacity={num(0.25 + 0.15 * Math.sin(t * 2))} />}</g>;
}
function Wall({ o, t }) {
  const k = o.buildAt != null ? ease(span(t, o.buildAt, o.d || 4)) : 1;
  const h = (o.h || 420) * k;
  return <g><rect x={-(o.w || 600) / 2} y={-h} width={o.w || 600} height={h} fill={o.color || "#6a6a72"} />{Array.from({ length: Math.floor(h / 40) }, (_, i) => <path key={i} d={`M${-(o.w || 600) / 2} ${-i * 40} H${(o.w || 600) / 2}`} stroke="#3a3a42" strokeWidth="3" />)}<rect x={-(o.w || 600) / 2} y={-h} width={o.w || 600} height={h} fill="url(#sv-shade)" opacity=".5" />{o.molten && k < 1 && <rect x={-(o.w || 600) / 2} y={-h - 10} width={o.w || 600} height="16" fill="#ff8a3a" opacity=".8" />}</g>;
}
function Mihrab({ o }) {
  return <g transform={`scale(${o.s || 1})`}><path d="M-90 0 V-200 Q-90 -300 0 -330 Q90 -300 90 -200 V0 Z" fill="#c9b08a" /><path d="M-64 0 V-190 Q-64 -270 0 -296 Q64 -270 64 -190 V0 Z" fill="#2f5a4a" /><circle cy="-250" r="80" fill="url(#sv-lamp)" opacity=".5" /></g>;
}
function Sacks({ o }) {
  return <g transform={`scale(${o.s || 1})`}>{[[-60, 0], [0, 0], [60, 0], [-30, -70], [30, -70]].slice(0, o.n || 5).map(([x, y], i) => <path key={i} d={`M${x - 34} ${y} C${x - 40} ${y - 40} ${x - 30} ${y - 70} ${x - 10} ${y - 76} L${x + 10} ${y - 76} C${x + 30} ${y - 70} ${x + 40} ${y - 40} ${x + 34} ${y} Z`} fill="#c8b48a" stroke="#8a7a5a" strokeWidth="3" />)}</g>;
}
function Plates({ o, t }) {
  const k = o.breakAt != null ? clamp((t - o.breakAt) / 0.8) : 0;
  return <g transform={`scale(${o.s || 1})`}>{k === 0 ? <><ellipse rx="44" ry="12" fill="#f4f0e8" stroke="#3a6a9a" strokeWidth="4" /><ellipse cy="-14" rx="44" ry="12" fill="#f4f0e8" stroke="#3a6a9a" strokeWidth="4" /></> : [[-30, 1], [-8, -1], [16, 1], [34, -1]].map(([x, d], i) => <path key={i} transform={`translate(${num(x * (1 + k))} ${num(-30 * Math.sin(k * Math.PI) + k * 10)}) rotate(${num(d * k * 70)})`} d="M-14 0 L14 -4 L10 8 Z" fill="#f4f0e8" stroke="#3a6a9a" strokeWidth="3" />)}</g>;
}
function Cup({ o, t }) {
  return <g transform={`scale(${o.s || 1})`}><path d="M-22 -34 h44 l-6 34 h-32 Z" fill="#f4efe2" /><rect x="-18" y="-30" width="36" height="6" fill="#5a2e14" />{[-6, 8].map((x, i) => <path key={x} d={`M${x} -42 q${num(6 * Math.sin(t * 2 + i))} -12 0 -24`} stroke="#fff" strokeWidth="3" opacity={num(0.35 + 0.25 * Math.sin(t * 3 + i))} fill="none" />)}</g>;
}
function Pot({ o, t }) {
  return <g transform={`scale(${o.s || 1})`}><path d="M-30 0 C-46 -30 -40 -70 -14 -84 L-20 -110 L20 -110 L14 -84 C40 -70 46 -30 30 0 Z" fill="url(#sv-gold)" /><path d="M14 -84 C50 -90 70 -120 80 -140" stroke="#c9a24a" strokeWidth="8" fill="none" /><path d="M-36 -40 C-70 -40 -70 -90 -30 -86" stroke="#c9a24a" strokeWidth="7" fill="none" /></g>;
}
function Lights({ o, t }) {
  // little lights (angels writing, a gathering of companions...)
  const n = o.n || 6;
  return <g>{Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 + t * (o.spin || 0.4); const rr = o.r || 160; const x = (o.ring ? Math.cos(a) * rr : (i - (n - 1) / 2) * (o.gap || 90)); const y = (o.ring ? Math.sin(a) * rr * 0.5 : Math.sin(t * 2 + i) * 10) - (o.rise ? span(t, i * 0.25, 2) * 300 : 0); return <g key={i} transform={`translate(${num(x)} ${num(y)})`}><circle r="40" fill="url(#sv-white)" opacity=".6" /><circle r="7" fill="#fff" /></g>; })}</g>;
}
function Rock({ o }) {
  return <g transform={`scale(${o.s || 1})`}><path d="M-120 0 C-130 -60 -80 -130 0 -130 C90 -130 130 -60 120 0 Z" fill={o.color || "#6a6058"} /><path d="M-120 0 C-130 -60 -80 -130 0 -130 C90 -130 130 -60 120 0 Z" fill="url(#sv-shade)" /></g>;
}
function Gate({ o }) {
  return <g transform={`scale(${o.s || 1})`}><rect x="-200" y="-380" width="400" height="380" fill="#8a7a62" /><path d="M-110 0 V-200 Q-110 -300 0 -310 Q110 -300 110 -200 V0 Z" fill="#2a1e14" />{[-200, -140, -80, -20, 40, 100, 160].map((x) => <rect key={x} x={x} y="-410" width="40" height="34" fill="#8a7a62" />)}</g>;
}
function Tower({ o, t }) {
  return <g transform={`scale(${o.s || 1})`}><rect x="-50" y="-500" width="100" height="500" fill="#c9b08a" /><rect x="-70" y="-420" width="140" height="16" fill="#a8906a" /><path d="M-56 -500 l56 -110 l56 110 Z" fill="#a8906a" />{o.light && <circle cy="-540" r={num(90 + Math.sin(t * 3) * 10)} fill="url(#sv-lamp)" />}</g>;
}
function Banner({ o, t }) {
  // a big date or number, written on screen
  const k = backOut(span(t, o.at ?? 0.4, 0.7));
  return <g transform={`scale(${num(k * (o.s || 1))})`} opacity={num(clamp(k))}><text textAnchor="middle" fontSize={o.size || 120} fontWeight="900" fill={o.color || "#f3d58e"} fontFamily="Georgia, serif" stroke="#3a2412" strokeWidth="3" paintOrder="stroke">{o.text}</text></g>;
}
function Spice({ o }) {
  return <g transform={`scale(${o.s || 1})`}>{[["#c8553a", -60], ["#e8a03a", 0], ["#7a9a3a", 60]].map(([c, x]) => <g key={x}><path d={`M${x - 26} 0 L${x - 22} -40 H${x + 22} L${x + 26} 0 Z`} fill="#6a4426" /><path d={`M${x - 24} -40 Q${x} -78 ${x + 24} -40 Z`} fill={c} /></g>)}</g>;
}
function Board({ o, t }) {
  // a slate with sums (al-Khwarizmi)
  const n = Math.floor(span(t, o.at ?? 0.6, 3) * 4);
  return <g transform={`scale(${o.s || 1})`}><rect x="-160" y="-110" width="320" height="220" rx="10" fill="#2a3a32" stroke="#7a5a3a" strokeWidth="12" />{(o.lines || ["x + 10", "= 25", "x = 15", "✓"]).slice(0, n).map((l, i) => <text key={i} x="-120" y={-56 + i * 48} fontSize="38" fill="#f4efe2" fontFamily="Georgia, serif">{l}</text>)}</g>;
}

const PROPS = {
  camel: CamelA, horse: HorseA, elephant: ElephantA, giraffe: GiraffeA, cat: Cat, birds: Birds, bird: Bird, ants: Ants, fish: Fish, whale: Whale,
  ship: Ship, dhow: Ship, junk: Ship, book: Book, scroll: Scroll, coins: Coins, jar: Jar, chest: Chest, log: Log, well: Well, tent: Tent, cloud: Cloud,
  moon: MoonSplit, eclock: ElephantClock, wheel: Wheel, astrolabe: Astrolabe, wings: Wings, fire: Fire, trunk: Trunk, wall: Wall, mihrab: Mihrab,
  sacks: Sacks, plates: Plates, cup: Cup, pot: Pot, lights: Lights, rock: Rock, gate: Gate, tower: Tower, banner: Banner, spice: Spice, board: Board,
  lamp: ({ o }) => <Lamp x={0} y={0} s={o.s || 1} />,
  dog: ({ o }) => <Dog x={0} y={0} s={o.s || 1} pant={!o.sleep} />,
  palm: ({ o }) => <Palm x={0} y={0} s={o.s || 1} color={o.color || "#1f3a22"} />,
  tree: ({ o, t }) => <Tree x={0} y={0} s={o.s || 1} t={t} fruit={o.fruit} color={o.color} />,
  kaaba: ({ o }) => <Kaaba x={0} y={0} s={o.s || 1} />,
  sun: ({ o }) => <Sun x={0} y={0} r={o.r || 60} />,
  glowball: ({ o, t }) => <circle r={num((o.r || 120) * (1 + Math.sin(t * 2) * 0.06))} fill="url(#sv-glow)" opacity={o.o || 0.8} />,
};
// Props that place themselves (their own x and y over time).
const SELF = new Set(["camel", "horse", "elephant", "giraffe", "cat", "birds", "bird", "ants", "fish", "whale", "ship", "dhow", "junk", "log", "cloud"]);

/* ---------- effects ---------- */
function Label({ text, t, t0 = 0.3 }) {
  const k = ease(span(t, t0, 0.7));
  const w = Math.max(220, text.length * 19 + 60);
  return (
    <g transform={`translate(${num(70 - (1 - k) * 40)} 70)`} opacity={num(k)}>
      <rect width={w} height="64" rx="32" fill="#1a1030" opacity=".72" />
      <rect x="8" y="8" width="48" height="48" rx="24" fill="#f3d58e" />
      <text x="32" y="43" textAnchor="middle" fontSize="28">📍</text>
      <text x="72" y="42" fontSize="30" fontWeight="700" fill="#fff6dc" fontFamily="Inter, sans-serif">{text}</text>
    </g>
  );
}
function Weather({ kind, t }) {
  if (kind === "rain") return <g>{Array.from({ length: 70 }, (_, i) => { const u = ((t * 1.1 + i * 0.137) % 1); return <path key={i} d={`M${(i * 97) % 1800 - 100 - u * 60} ${-40 + u * 1000} l-12 34`} stroke="#9ac0e0" strokeWidth="3" opacity=".55" />; })}</g>;
  if (kind === "snow") return <g>{Array.from({ length: 60 }, (_, i) => { const u = ((t * 0.12 + i * 0.137) % 1); return <circle key={i} cx={num(((i * 131) % 1800) - 100 + Math.sin(t + i) * 30)} cy={num(-40 + u * 1000)} r={3 + (i % 3)} fill="#fff" opacity=".85" />; })}</g>;
  if (kind === "wind") return <Particles n={50} seed={61} color="#d8b88a" cls="a-wind" r1={3} y0={300} y1={850} />;
  if (kind === "sparkle") return <g>{Array.from({ length: 24 }, (_, i) => { const r = rng(i + 3); const x = r() * W, y = 100 + r() * 640; const k = Math.max(0, Math.sin(t * 2.2 + i * 1.3)); return <path key={i} transform={`translate(${num(x)} ${num(y)}) scale(${num(k * 0.7)})`} d="M0 -12 L3 -3 L12 0 L3 3 L0 12 L-3 3 L-12 0 L-3 -3 Z" fill="#fff4cf" />; })}</g>;
  return null;
}

/* ---------- the shot ---------- */
export function renderStage(shot, t = 0) {
  const T = shot.est || estStaged(shot);
  const place = PLACES[shot.at] || PLACES.glow;
  const fx = shot.fx || [];
  const cast = shot.cast || [];
  const people = cast.map((c) => (c.soul || c.presence || c.angel ? null : solve({ s: 0.62, ...c }, t, { floor: c.y ?? FLOOR })));
  const lightX = (c) => (c.go ? travel(c.x, c.go, t, c.speed || 110).x : c.x);
  const actors = cast.map((c, i) => people[i] || { x: lightX(c) });
  const props = shot.props || [];
  const draw = (o, i) => {
    const Def = PROPS[o.p];
    if (!Def) return null;
    if (o.from != null && t < o.from) return null;
    if (o.until != null && t > o.until) return null;
    const fade = o.from != null ? ease(span(t, o.from, 0.5)) : 1;
    if (SELF.has(o.p)) return <g key={i} opacity={fade}><Def o={o} t={t} /></g>;
    const [x, y, r = 0] = o.track ? keys(o.track, t) : o.go ? [travel(o.x, o.go, t, o.speed || 120).x, o.y ?? FLOOR] : [o.x, o.y ?? FLOOR];
    const bob = o.float ? Math.sin(t * 1.6 + i) * 8 : 0;
    return <g key={i} opacity={fade} transform={`translate(${num(x)} ${num(y + bob)})${r ? ` rotate(${num(r)})` : ""}${o.flip ? " scale(-1 1)" : ""}`}><Def o={o} t={t} /></g>;
  };
  const shakes = fx.filter((f) => f && f.shake != null);
  let sx = 0, sy = 0;
  for (const s of shakes) { const u = t - s.shake; if (u > 0 && u < 0.6) { const a = (1 - u / 0.6) * (s.k || 14); sx += Math.sin(u * 70) * a; sy += Math.cos(u * 53) * a * 0.6; } }
  const has = (k) => fx.includes(k);
  const label = fx.find((f) => f && f.label);
  const spec = shot.cam || "still";
  const lights = cast.map((c, i) => {
    if (c.presence) return <Presence key={`l${i}`} x={lightX(c)} y={c.y ?? FLOOR} s={c.s || 0.85} o={c.o ?? 0.85} />;
    if (c.angel) return <AngelLight key={`l${i}`} x={c.x} y={c.y ?? 360} s={c.s || 0.8} />;
    if (c.soul) return <Soul key={`l${i}`} x={lightX(c)} y={c.y ?? FLOOR} s={c.s || 0.85} t={t + i} warm={c.warm} lie={c.lie} o={c.o ?? 1} />;
    return null;
  });
  const scene = (
    <g transform={camera(spec, t, T, actors)}>
      <g transform={sx || sy ? `translate(${num(sx)} ${num(sy)})` : undefined}>
        {place({ t, T, route: shot.route, ...(shot.place || {}), sky: shot.sky || shot.place?.sky })}
        {has("stars") && <Stars n={40} seed={71} h={300} />}
        {has("glow") && <><Glow x={800} y={420} r={420} o={0.3} /><Rays x={800} y={-60} n={9} o={0.06} /></>}
        {has("birds") && <Birds o={{ n: 6, y: 180 }} t={t} />}
        {props.filter((o) => o.back).map(draw)}
        {props.filter((o) => !o.back && !o.top).map(draw)}
        {lights}
        {[...people.map((p, i) => [p, i])].filter(([p]) => p).sort((a, b) => a[0].ctxFloor - b[0].ctxFloor).map(([p, i]) => <Figure key={`p${i}`} s={p} />)}
        {props.filter((o) => o.top).map(draw)}
        {fx.filter((f) => typeof f === "string").map((k) => <Weather key={k} kind={k} t={t} />)}
      </g>
    </g>
  );
  return ["none", (
    <g>
      {scene}
      {has("gloom") && <rect x="0" y="0" width={W} height={H} fill="#1d3352" opacity={num(0.26 * smooth(t / 1.2))} />}
      {has("dark") && <rect x="0" y="0" width={W} height={H} fill="#000" opacity=".45" />}
      {has("warm") && <rect x="0" y="0" width={W} height={H} fill="#ffb54d" opacity=".09" />}
      <rect x="0" y="0" width={W} height={H} fill="url(#sv-vig)" opacity=".7" />
      {label && <Label text={label.label} t={t} t0={label.t0} />}
    </g>
  )];
}

// Pieces reused by the My Life village (src/life/).
export { Tree, Clouds, Birds, CamelA, Cat, Bird, Well, Sacks, Coins, Jar, Tent, Spice, PLACES, PROPS };
