// Merchant: customers walk up to your stall and say what they want. Tap the
// goods to fill the basket, then Give. Right order = a happy customer; wrong
// order or too slow and they walk off.
import { useRef, useState } from "react";
import { Figure, solve } from "../../sins/People.jsx";
import { Sky } from "../../surprise/Kit.jsx";
import { clamp, num } from "../../anim/motion.js";
import { SHIFT_SECONDS } from "../rules.js";
import { Countdown, GameFrame, Hud, useGameClock } from "./Shell.jsx";

const GOODS = ["dates", "bread", "cloth", "spice"];
const LOOKS = ["merchant", "lady", "t1", "oldman", "woman", "traveller", "t2", "lady2", "folk", "scholar"];
const COUNTER = 1080;
const FLOOR = 640;
const PATIENCE = 12;

function Good({ kind, s = 1 }) {
  if (kind === "dates") return <g transform={`scale(${s})`}>{Array.from({ length: 7 }, (_, j) => <ellipse key={j} cx={-18 + (j % 4) * 12} cy={-Math.floor(j / 4) * 12} rx="9" ry="7" fill={j % 2 ? "#8a3a1a" : "#a8441e"} />)}</g>;
  if (kind === "bread") return <g transform={`scale(${s})`}><ellipse rx="30" ry="16" fill="#d89a4a" stroke="#a86a2a" strokeWidth="3" /><path d="M-14 -4 l6 -6 M0 -4 l6 -6 M14 -4 l6 -6" stroke="#a86a2a" strokeWidth="3" /></g>;
  if (kind === "cloth") return <g transform={`scale(${s})`}><rect x="-30" y="-14" width="60" height="26" rx="4" fill="#3a6ab0" /><rect x="-30" y="-14" width="60" height="8" fill="#e8c060" /><rect x="-30" y="2" width="60" height="4" fill="#c84a3a" /></g>;
  return <g transform={`scale(${s})`}><path d="M-30 12 Q0 -30 30 12 Z" fill="#c8553a" /><path d="M-30 12 H30" stroke="#6a4426" strokeWidth="6" /></g>;
}

function newCustomer(n, at) {
  const r = (k) => { const x = Math.sin(n * 91.7 + k * 13.3) * 43758.5; return x - Math.floor(x); };
  const kinds = 1 + Math.floor(r(1) * (n < 2 ? 1.5 : 3));
  const pick = [...GOODS].sort((a, b) => r(a.length + 3) - r(b.length + 7) + (a < b ? 0.01 : -0.01)).slice(0, kinds);
  const order = {};
  for (const k of pick) order[k] = 1 + (r(k.length) < 0.35 ? 1 : 0);
  return { n, k: LOOKS[n % LOOKS.length], order, arrive: at, x: 1720, leave: null, happy: null };
}

function fresh() {
  return { cust: newCustomer(0, 0), basket: {}, served: 0, items: 0, n: 0, pops: [] };
}

const same = (a, b) => GOODS.every((k) => (a[k] || 0) === (b[k] || 0));

export default function MarketGame({ setting = "ottoman", onDone }) {
  const punjab = setting === "punjab";
  const [running, setRunning] = useState(false);
  const t = useGameClock(running);
  const svgRef = useRef(null);
  const g = useRef(fresh());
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
    if (c.leave != null && play - c.leave > 3.2) { s.n += 1; s.cust = newCustomer(s.n, play); }
  }
  if (done && !s.ended) { s.ended = true; setTimeout(() => onDone(s.items), 900); }

  const give = () => {
    if (!waiting) return;
    const ok = same(s.basket, c.order);
    c.leave = play; c.happy = ok;
    if (ok) { s.served += 1; s.items += Object.values(c.order).reduce((a, b) => a + b, 0); s.pops.push({ t0: play, text: "Thank you!" }); }
    else s.pops.push({ t0: play, text: "That's not what I asked for!", bad: true });
    s.basket = {};
  };
  const tap = (pt) => {
    if (!running || t < 3 || done) return;
    if (pt.y > 700) {
      const i = Math.floor((pt.x - 60) / 230);
      if (i >= 0 && i < 4) { const k = GOODS[i]; s.basket = { ...s.basket, [k]: Math.min(3, (s.basket[k] || 0) + 1) }; return; }
      if (pt.x > 1000 && pt.x < 1260) { s.basket = {}; return; }
      if (pt.x >= 1280) give();
    }
  };

  return (
    <div className="lf-game">
      {!running ? (
        <div className="lf-game-intro">
          <p className="lf-game-emoji" aria-hidden="true">⚖️</p>
          <h2>{punjab ? "Anarkali Bazaar: Sheikh Kareem Bakhsh's stall" : "Bazaar: Ali Bey's stall"}</h2>
          <ol>
            <li>Each customer says what they want in a bubble.</li>
            <li>Tap the goods at the bottom to fill the basket. Tap Clear if you make a mistake.</li>
            <li>Tap Give. The right order makes a happy customer. Don't keep them waiting!</li>
          </ol>
          <button type="button" className="btn btn-primary lf-big" onClick={() => { g.current = fresh(); setRunning(true); }}>Start the shift</button>
          <p className="small muted">Paid shifts tire you a little; even when tired, helping out improves your trade skill.</p>
        </div>
      ) : (
        <>
          <Hud left={left} score={s.served} unit="served" />
          <GameFrame svgRef={svgRef} onTap={tap} label="Market stall">
            <Sky kind="day" />
            <rect y="380" width="1600" height="520" fill="#d8b888" />
            {[0, 1, 2, 3, 4, 5].map((i) => <g key={i} transform={`translate(${i * 300 - 40} 380)`}><rect width="240" height="160" y="-160" fill={["#c9a074", "#b8906a", "#d0aa80"][i % 3]} /><path d={`M-10 -160 h260 l-20 40 h-220 Z`} fill={["#c84a3a", "#3a6ab0", "#3a8a5a"][i % 3]} opacity=".8" /></g>)}
            <path d="M0 640 H1600 V900 H0 Z" fill="#c9a476" />
            <Figure s={who} />
            {/* the counter */}
            <rect x="700" y="560" width="560" height="120" fill="#7a5232" />
            <rect x="690" y="548" width="580" height="18" rx="6" fill="#9a6a3e" />
            {/* the order bubble */}
            {waiting && (
              <g transform={`translate(${COUNTER} 250)`}>
                <rect x="-190" y="-80" width="380" height="140" rx="30" fill="#fff8e8" stroke="#8a6a3a" strokeWidth="4" />
                <path d="M-10 60 l10 30 l20 -30 Z" fill="#fff8e8" stroke="#8a6a3a" strokeWidth="4" />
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
            {/* the basket on the counter */}
            <g transform="translate(980 540)">
              {GOODS.flatMap((k) => Array.from({ length: s.basket[k] || 0 }, (_, j) => [k, j])).map(([k], i) => <g key={i} transform={`translate(${(i % 5) * 50 - 100} ${-Math.floor(i / 5) * 30})`}><Good kind={k} s={0.8} /></g>)}
            </g>
            {/* buttons */}
            <rect y="700" width="1600" height="200" fill="#5a3a22" />
            {GOODS.map((k, i) => (
              <g key={k} transform={`translate(${60 + i * 230} 712)`}>
                <rect width="210" height="170" rx="22" fill="#f4e6c8" stroke="#c9a074" strokeWidth="5" />
                <g transform="translate(105 70)"><Good kind={k} s={1.5} /></g>
                <text x="105" y="150" textAnchor="middle" fontSize="28" fontWeight="800" fill="#5a3a1a" fontFamily="Inter, sans-serif">{k[0].toUpperCase() + k.slice(1)}</text>
              </g>
            ))}
            <g transform="translate(1010 712)"><rect width="250" height="170" rx="22" fill="#e8dccc" /><text x="125" y="98" textAnchor="middle" fontSize="34" fontWeight="800" fill="#7a5a3a" fontFamily="Inter, sans-serif">Clear</text></g>
            <g transform="translate(1280 712)"><rect width="300" height="170" rx="22" fill={waiting ? "#2f8a5a" : "#7a9a8a"} /><text x="150" y="102" textAnchor="middle" fontSize="44" fontWeight="900" fill="#fff" fontFamily="Inter, sans-serif">Give ✓</text></g>
            {s.pops.filter((p) => play - p.t0 < 1.4).map((p, i) => {
              const u = (play - p.t0) / 1.4;
              return <text key={i} x={COUNTER} y={num(200 - u * 60)} textAnchor="middle" fontSize="40" fontWeight="900" fill={p.bad ? "#c0392b" : "#2f8a5a"} opacity={num(1 - u)} fontFamily="Inter, sans-serif">{p.text}</text>;
            })}
          </GameFrame>
          <Countdown t={t} />
          {done && <div className="lf-count lf-over">Shift over! ⚖️ {s.served}</div>}
        </>
      )}
    </div>
  );
}
