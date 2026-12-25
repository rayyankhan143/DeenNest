// Merchant:
// - Ottoman Anatolia (Bazaar): Dates, Bread, Cloth, Spice under stone bazaar arches.
// - Punjab / Old Lahore (Anarkali Bazaar): Aam (mangoes), Gur (jaggery cones),
//   Phulkari Shawl, and frothy Lassi in brass tumblers under red-brick Mughal arches
//   festooned with marigold toran garlands and Lahori kites in the sky!
import { useRef, useState } from "react";
import { Figure, solve } from "../../sins/People.jsx";
import { Sky } from "../../surprise/Kit.jsx";
import { clamp, num } from "../../anim/motion.js";
import { SHIFT_SECONDS } from "../rules.js";
import { Countdown, GameFrame, Hud, useGameClock } from "./Shell.jsx";

const GOODS_BY_SETTING = {
  ottoman: [
    { key: "dates", label: "Dates" },
    { key: "bread", label: "Bread" },
    { key: "cloth", label: "Cloth" },
    { key: "spice", label: "Spice" },
  ],
  punjab: [
    { key: "aam", label: "Aam (Mango)" },
    { key: "gur", label: "Gur (Jaggery)" },
    { key: "shawl", label: "Phulkari" },
    { key: "lassi", label: "Lassi" },
  ],
};

const LOOKS = ["merchant", "lady", "t1", "oldman", "woman", "traveller", "t2", "lady2", "folk", "scholar"];
const COUNTER = 1080;
const FLOOR = 640;
const PATIENCE = 12;

function Good({ kind, s = 1 }) {
  // Punjabi Anarkali Bazaar goods
  if (kind === "aam") {
    return (
      <g transform={`scale(${s})`}>
        <path d="M-30 8 H30 L22 24 H-22 Z" fill="#b88444" stroke="#7a5224" strokeWidth="2.5" />
        {[[-14, -2, -18], [2, -6, 8], [16, 0, 22]].map(([cx, cy, rot], i) => (
          <g key={i} transform={`translate(${cx} ${cy}) rotate(${rot})`}>
            <ellipse rx="13" ry="17" fill={i === 1 ? "#ffb824" : "#f49e1c"} stroke="#c86e10" strokeWidth="2" />
            <path d="M0 -17 Q5 -23 10 -19" stroke="#3c8234" strokeWidth="3" fill="none" />
          </g>
        ))}
      </g>
    );
  }
  if (kind === "gur") {
    return (
      <g transform={`scale(${s})`}>
        <ellipse cy="14" rx="30" ry="8" fill="#8a5828" />
        {[[-13, 6], [13, 6], [0, -8]].map(([gx, gy], i) => (
          <rect key={i} x={gx - 12} y={gy - 11} width="24" height="20" rx="5" fill={i === 2 ? "#d48c32" : "#b87324"} stroke="#7a4614" strokeWidth="2" />
        ))}
      </g>
    );
  }
  if (kind === "shawl") {
    return (
      <g transform={`scale(${s})`}>
        <rect x="-30" y="-15" width="60" height="28" rx="5" fill="#b8293d" stroke="#7a1826" strokeWidth="2" />
        {/* Embroidered golden & emerald Punjabi phulkari diamond motifs */}
        {[-16, 0, 16].map((dx) => (
          <polygon key={dx} points={`${dx},-9 ${dx + 7},-1 ${dx},7 ${dx - 7},-1`} fill="#f6c438" stroke="#2d8a56" strokeWidth="1.5" />
        ))}
      </g>
    );
  }
  if (kind === "lassi") {
    return (
      <g transform={`scale(${s})`}>
        {/* Tall engraved Punjabi brass tumbler (paital da glass) topped with white malai froth */}
        <path d="M-16 -16 H16 L12 22 H-12 Z" fill="#dda83e" stroke="#8f6418" strokeWidth="2.5" />
        <line x1="-14" y1="-2" x2="14" y2="-2" stroke="#b07c20" strokeWidth="2" />
        <line x1="-13" y1="8" x2="13" y2="8" stroke="#b07c20" strokeWidth="2" />
        <ellipse cy="-17" rx="17" ry="7" fill="#fffdf6" stroke="#d8cfb8" strokeWidth="2" />
      </g>
    );
  }

  // Ottoman Anatolia goods
  if (kind === "dates") return <g transform={`scale(${s})`}>{Array.from({ length: 7 }, (_, j) => <ellipse key={j} cx={-18 + (j % 4) * 12} cy={-Math.floor(j / 4) * 12} rx="9" ry="7" fill={j % 2 ? "#8a3a1a" : "#a8441e"} />)}</g>;
  if (kind === "bread") return <g transform={`scale(${s})`}><ellipse rx="30" ry="16" fill="#d89a4a" stroke="#a86a2a" strokeWidth="3" /><path d="M-14 -4 l6 -6 M0 -4 l6 -6 M14 -4 l6 -6" stroke="#a86a2a" strokeWidth="3" /></g>;
  if (kind === "cloth") return <g transform={`scale(${s})`}><rect x="-30" y="-14" width="60" height="26" rx="4" fill="#3a6ab0" /><rect x="-30" y="-14" width="60" height="8" fill="#e8c060" /><rect x="-30" y="2" width="60" height="4" fill="#c84a3a" /></g>;
  return <g transform={`scale(${s})`}><path d="M-30 12 Q0 -30 30 12 Z" fill="#c8553a" /><path d="M-30 12 H30" stroke="#6a4426" strokeWidth="6" /></g>;
}

function newCustomer(n, at, goods) {
  const r = (k) => { const x = Math.sin(n * 91.7 + k * 13.3) * 43758.5; return x - Math.floor(x); };
  const kinds = 1 + Math.floor(r(1) * (n < 2 ? 1.5 : 3));
  const keys = goods.map((g) => g.key);
  const pick = [...keys].sort((a, b) => r(a.length + 3) - r(b.length + 7) + (a < b ? 0.01 : -0.01)).slice(0, kinds);
  const order = {};
  for (const k of pick) order[k] = 1 + (r(k.length) < 0.35 ? 1 : 0);
  return { n, k: LOOKS[n % LOOKS.length], order, arrive: at, x: 1720, leave: null, happy: null };
}

function fresh(goods) {
  return { cust: newCustomer(0, 0, goods), basket: {}, served: 0, items: 0, n: 0, pops: [] };
}

export default function MarketGame({ setting = "ottoman", onDone }) {
  const punjab = setting === "punjab";
  const goods = GOODS_BY_SETTING[punjab ? "punjab" : "ottoman"];
  const [running, setRunning] = useState(false);
  const t = useGameClock(running);
  const svgRef = useRef(null);
  const g = useRef(fresh(goods));
  const s = g.current;
  const play = Math.max(0, t - 3);
  const left = SHIFT_SECONDS - play;
  const done = running && left <= 0;
  const c = s.cust;
  const walkIn = [[c.arrive, COUNTER]];
  const go = c.leave != null ? [...walkIn, [c.leave, c.happy ? -200 : 1800]] : walkIn;
  const who = solve({ k: c.k, x: 1720, go, s: 0.62, flip: true, speed: 2, arms: c.happy ? "cheer" : c.happy === false ? "shrug" : "talk" }, play, { floor: FLOOR });
  const waiting = c.leave == null && !who.moving && Math.abs(who.x - COUNTER) < 6;
  if (!c.since && waiting) c.since = play;
  const patience = c.since ? 1 - (play - c.since) / PATIENCE : 1;
  if (running && t >= 3 && !done) {
    if (c.leave == null && c.since && patience <= 0) { c.leave = play; c.happy = false; s.pops.push({ t0: play, text: "Too slow…", bad: true }); s.basket = {}; }
    if (c.leave != null && play - c.leave > 3.2) { s.n += 1; s.cust = newCustomer(s.n, play, goods); }
  }
  if (done && !s.ended) { s.ended = true; setTimeout(() => onDone(s.items), 900); }

  const same = (a, b) => goods.every(({ key }) => (a[key] || 0) === (b[key] || 0));

  const give = () => {
    if (!waiting) return;
    const ok = same(s.basket, c.order);
    c.leave = play; c.happy = ok;
    if (ok) {
      s.served += 1;
      s.items += Object.values(c.order).reduce((a, b) => a + b, 0);
      s.pops.push({ t0: play, text: punjab ? "JazakAllah,ji!" : "Thank you!" });
    } else {
      s.pops.push({ t0: play, text: "That's not what I asked for!", bad: true });
    }
    s.basket = {};
  };

  const tap = (pt) => {
    if (!running || t < 3 || done) return;
    if (pt.y > 700) {
      const i = Math.floor((pt.x - 60) / 230);
      if (i >= 0 && i < 4) { const k = goods[i].key; s.basket = { ...s.basket, [k]: Math.min(3, (s.basket[k] || 0) + 1) }; return; }
      if (pt.x > 1000 && pt.x < 1260) { s.basket = {}; return; }
      if (pt.x >= 1280) give();
    }
  };

  return (
    <div className="lf-game">
      {!running ? (
        <div className="lf-game-intro">
          <p className="lf-game-emoji" aria-hidden="true">⚖️</p>
          <h2>{punjab ? "Anarkali Bazaar: Sheikh Kareem Bakhsh's Dukan" : "Bazaar: Ali Bey's Stall"}</h2>
          <ol>
            <li>
              {punjab
                ? "Lahori shoppers ask for sweet mangoes (aam), gur jaggery, embroidered phulkari shawls, and cool brass-cup lassi!"
                : "Each customer says what they want in a bubble."}
            </li>
            <li>Tap the goods at the bottom to fill the counter tray. Tap Clear if you slip up.</li>
            <li>Tap Give before their patience runs out!</li>
          </ol>
          <button type="button" className="btn btn-primary lf-big" onClick={() => { g.current = fresh(goods); setRunning(true); }}>
            Start the shift
          </button>
          <p className="small muted">Paid shifts tire you a little; even when tired, helping out improves your trade skill.</p>
        </div>
      ) : (
        <>
          <Hud left={left} score={s.served} unit="served" />
          <GameFrame svgRef={svgRef} onTap={tap} label={punjab ? "Anarkali Bazaar stall" : "Market stall"}>
            <Sky kind="day" />
            {punjab ? (
              <>
                {/* Colourful Lahori kites (patang) swaying in the sky above the bazaar! */}
                {[
                  [260, 110, "#e84238", "#ffd248"],
                  [620, 85, "#249868", "#fff5d8"],
                  [1320, 120, "#e89e24", "#b82848"],
                ].map(([kx, ky, c1, c2], idx) => (
                  <g key={idx} transform={`translate(${num(kx + Math.sin(play * 1.6 + idx * 2) * 18)} ${num(ky + Math.cos(play * 2 + idx) * 10)}) rotate(${num(Math.sin(play * 2 + idx) * 12)})`}>
                    <polygon points="0,-24 22,0 0,24 -22,0" fill={c1} stroke={c2} strokeWidth="3" />
                    <polygon points="0,24 -9,36 9,36" fill={c2} />
                    <path d="M0 24 Q -30 65 -60 95" stroke="#ffffff88" strokeWidth="1.5" fill="none" />
                  </g>
                ))}
                {/* Old Lahore red-brick Anarkali shopfronts, wooden jharokhas & scalloped Mughal cusped arches */}
                <rect y="350" width="1600" height="550" fill="#b4533c" />
                {[0, 1, 2, 3, 4].map((i) => (
                  <g key={i} transform={`translate(${i * 325 + 15} 350)`}>
                    <rect width="285" height="190" y="-175" fill={i % 2 ? "#a64630" : "#be5a40"} stroke="#7a2e1e" strokeWidth="4" />
                    {/* Carved wooden overhanging jharokha balcony above each shop */}
                    <rect x="72" y="-152" width="140" height="78" rx="6" fill="#5c341c" stroke="#d8a248" strokeWidth="3" />
                    <path d="M72 -152 Q142 -184 212 -152 Z" fill="#7a4424" />
                    {/* Striped shamiana cloth awning */}
                    <path d="M-8 -42 H293 L275 4 H10 Z" fill={["#d83a34", "#1f7a54", "#e09a24"][i % 3]} />
                    {/* Hanging marigold toran garlands (gainda phool) */}
                    {[30, 85, 142, 200, 255].map((gx) => (
                      <circle key={gx} cx={gx} cy="12" r="9" fill={gx % 2 ? "#ffa018" : "#ffd028"} />
                    ))}
                  </g>
                ))}
                <path d="M0 640 H1600 V900 H0 Z" fill="#c78262" />
              </>
            ) : (
              <>
                <rect y="380" width="1600" height="520" fill="#d8b888" />
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <g key={i} transform={`translate(${i * 300 - 40} 380)`}>
                    <rect width="240" height="160" y="-160" fill={["#c9a074", "#b8906a", "#d0aa80"][i % 3]} />
                    <path d="M-10 -160 h260 l-20 40 h-220 Z" fill={["#c84a3a", "#3a6ab0", "#3a8a5a"][i % 3]} opacity=".8" />
                  </g>
                ))}
                <path d="M0 640 H1600 V900 H0 Z" fill="#c9a476" />
              </>
            )}

            <Figure s={who} />

            {/* Counter (carved dark sheesham wood with brass scale in Punjab) */}
            <rect x="700" y="560" width="560" height="120" fill={punjab ? "#5e341c" : "#7a5232"} />
            <rect x="690" y="548" width="580" height="18" rx="6" fill={punjab ? "#8c4e28" : "#9a6a3e"} />
            {punjab && (
              <g transform="translate(748 518)">
                <line x1="0" y1="30" x2="0" y2="-28" stroke="#d8a238" strokeWidth="5" />
                <line x1="-26" y1="-22" x2="26" y2="-22" stroke="#d8a238" strokeWidth="4" />
                <ellipse cx="-26" cy="2" rx="13" ry="5" fill="#e8b848" />
                <ellipse cx="26" cy="2" rx="13" ry="5" fill="#e8b848" />
              </g>
            )}

            {/* Order bubble */}
            {waiting && (
              <g transform={`translate(${COUNTER} 250)`}>
                <rect x="-190" y="-80" width="380" height="140" rx="30" fill="#fff8e8" stroke={punjab ? "#9e3e28" : "#8a6a3a"} strokeWidth="4" />
                <path d="M-10 60 l10 30 l20 -30 Z" fill="#fff8e8" stroke={punjab ? "#9e3e28" : "#8a6a3a"} strokeWidth="4" />
                {Object.entries(c.order).map(([k, n], i, arr) => (
                  <g key={k} transform={`translate(${(i - (arr.length - 1) / 2) * 120} -12)`}>
                    <Good kind={k} s={1.1} />
                    <text y="46" textAnchor="middle" fontSize="30" fontWeight="900" fill="#5a3a1a" fontFamily="Inter, sans-serif">×{n}</text>
                  </g>
                ))}
                <rect x="-170" y="70" width="340" height="10" rx="5" fill="#0002" />
                <rect x="-170" y="70" width={num(340 * clamp(patience))} height="10" rx="5" fill={patience < 0.3 ? "#e05a4a" : "#3aa06a"} />
              </g>
            )}

            {/* Goods placed on the counter */}
            <g transform="translate(980 540)">
              {goods.flatMap(({ key }) => Array.from({ length: s.basket[key] || 0 }, (_, j) => [key, j])).map(([k], i) => (
                <g key={i} transform={`translate(${(i % 5) * 50 - 100} ${-Math.floor(i / 5) * 30})`}>
                  <Good kind={k} s={0.8} />
                </g>
              ))}
            </g>

            {/* Bottom goods buttons */}
            <rect y="700" width="1600" height="200" fill={punjab ? "#4c2418" : "#5a3a22"} />
            {goods.map(({ key, label }, i) => (
              <g key={key} transform={`translate(${60 + i * 230} 712)`}>
                <rect width="210" height="170" rx="22" fill="#fff4dc" stroke={punjab ? "#d48c38" : "#c9a074"} strokeWidth="5" />
                <g transform="translate(105 70)"><Good kind={key} s={1.45} /></g>
                <text x="105" y="150" textAnchor="middle" fontSize="25" fontWeight="800" fill="#5a3a1a" fontFamily="Inter, sans-serif">{label}</text>
              </g>
            ))}
            <g transform="translate(1010 712)">
              <rect width="250" height="170" rx="22" fill="#e8dccc" />
              <text x="125" y="98" textAnchor="middle" fontSize="34" fontWeight="800" fill="#7a5a3a" fontFamily="Inter, sans-serif">Clear</text>
            </g>
            <g transform="translate(1280 712)">
              <rect width="300" height="170" rx="22" fill={waiting ? "#2f8a5a" : "#7a9a8a"} />
              <text x="150" y="102" textAnchor="middle" fontSize="44" fontWeight="900" fill="#fff" fontFamily="Inter, sans-serif">Give ✓</text>
            </g>
            {s.pops.filter((p) => play - p.t0 < 1.4).map((p, i) => {
              const u = (play - p.t0) / 1.4;
              return (
                <text key={i} x={COUNTER} y={num(200 - u * 60)} textAnchor="middle" fontSize="40" fontWeight="900"
                  fill={p.bad ? "#c0392b" : "#2f8a5a"} opacity={num(1 - u)} fontFamily="Inter, sans-serif">
                  {p.text}
                </text>
              );
            })}
          </GameFrame>
          <Countdown t={t} />
          {done && <div className="lf-count lf-over">Shift over! ⚖️ {s.served}</div>}
        </>
      )}
    </div>
  );
}
