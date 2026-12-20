// Farmer: water the date palms and harvest them when they're ripe.
// Tap a palm: the farmer walks there (feet planted, the same people as the
// stories) and waters it, or picks its dates if they're ripe. The can holds
// three waterings; tap the well to fill it. A palm left dry wilts.
import { useRef, useState } from "react";
import { Figure, solve } from "../../sins/People.jsx";
import { Sky, Sun, Dunes } from "../../surprise/Kit.jsx";
import { Clouds } from "../../surprise/Stage.jsx";
import { clamp, num, lerp } from "../../anim/motion.js";
import { SHIFT_SECONDS } from "../rules.js";
import { Countdown, GameFrame, Hud, useGameClock } from "./Shell.jsx";

const PALMS = [330, 590, 850, 1110, 1370];
const WELL = 120;
const FLOOR = 800;
const CAN = 3;

function fresh() {
  return {
    palms: PALMS.map((x, i) => ({ x, water: 0.55 + (i % 3) * 0.12, ripe: 0.3 + i * 0.12, drain: 0.055 + (i % 3) * 0.012, wilt: 0 })),
    go: [], queue: [], can: CAN, baskets: 0, last: 3, flying: [], splash: [], said: null,
  };
}

function Palm({ p, t, hit }) {
  const sw = Math.sin(t * 0.9 + p.x) * 2.5;
  const dry = p.water <= 0;
  const leaf = dry ? "#8a8a4a" : "#3f7a3a";
  const leaf2 = dry ? "#9a9a5a" : "#4f8f44";
  const rip = clamp(p.ripe);
  const dateC = rip >= 1 ? "#a8441e" : rip > 0.6 ? "#d8742e" : rip > 0.3 ? "#e0b040" : "#9ab040";
  return (
    <g transform={`translate(${p.x} ${FLOOR})`}>
      <ellipse cy="4" rx="70" ry="12" fill="#5a3a1a" opacity=".2" />
      <ellipse cy="0" rx="58" ry="12" fill={p.water > 0.3 ? "#7a5030" : "#b8956a"} />
      <path d="M-12 0 C-8 -100 -18 -210 4 -310 L20 -308 C6 -210 14 -100 14 0 Z" fill="#8a6038" />
      {Array.from({ length: 11 }, (_, i) => <path key={i} d={`M${-11 + (i % 2) * 2} ${-22 - i * 26} h24`} stroke="#6a4424" strokeWidth="5" />)}
      <g transform={`rotate(${num(sw + (dry ? 8 : 0))} 12 -310)`}>
        {[-165, -130, -95, -60, -25, 10, 45, 85, 125].map((a, i) => (
          <g key={i} transform={`translate(12 -310) rotate(${a + (dry ? 20 : 0)})`}><path d="M0 0 C48 -16 116 -10 168 30 C116 8 48 12 0 8 Z" fill={i % 2 ? leaf : leaf2} /></g>
        ))}
        {[[-22, -290], [36, -286], [6, -278]].map(([dx, dy], i) => (
          <g key={i}>{Array.from({ length: 9 }, (_, j) => <circle key={j} cx={dx + (j % 3) * 9 - 9} cy={dy + Math.floor(j / 3) * 10} r={num(5 + rip * 3)} fill={dateC} />)}</g>
        ))}
        {rip >= 1 && <circle cx="10" cy="-282" r="64" fill="url(#sv-glow)" opacity={num(0.55 + Math.sin(t * 5) * 0.2)} />}
      </g>
      {/* water and ripeness */}
      <g transform="translate(-50 34)">
        <rect width="100" height="12" rx="6" fill="#00000033" />
        <rect width={num(100 * clamp(p.water))} height="12" rx="6" fill={p.water < 0.25 ? "#e05a4a" : "#3aa0d8"} />
        <text x="50" y="40" textAnchor="middle" fontSize="24" fontWeight="800" fill={rip >= 1 ? "#a8441e" : "#5a3a1a"} fontFamily="Inter, sans-serif">{dry ? "Thirsty!" : rip >= 1 ? "Ripe! Pick" : `${Math.round(rip * 100)}%`}</text>
      </g>
      {hit && <circle cy="-150" r="170" fill="none" stroke="#fff6d0" strokeWidth="6" opacity=".7" />}
    </g>
  );
}

export default function FarmGame({ look = "man", onDone }) {
  const [running, setRunning] = useState(false);
  const t = useGameClock(running);
  const svgRef = useRef(null);
  const g = useRef(fresh());
  const s = g.current;
  const play = Math.max(0, t - 3);
  const left = SHIFT_SECONDS - play;
  const done = running && left <= 0;

  const farmer = { k: look === "woman" ? "lady2" : "man", x: 200, go: s.go, s: 0.44, speed: 2.1 };
  const me = solve(farmer, play, { floor: FLOOR + 30 });

  // world update
  if (running && t >= 3 && !done) {
    const dt = Math.min(0.1, play - s.last);
    s.last = play;
    for (const p of s.palms) {
      p.water = Math.max(0, p.water - p.drain * dt);
      if (p.water > 0.15 && p.ripe < 1) p.ripe = Math.min(1, p.ripe + dt * (0.07 + p.water * 0.07));
    }
    // arrived at the next target?
    const next = s.queue[0];
    if (next && !me.moving && Math.abs(me.x - next.x) < 4 && play >= next.at) {
      s.queue.shift();
      if (next.kind === "well") {
        s.can = CAN;
        s.said = { text: "Can full!", until: play + 1.2, x: me.x };
        s.splash.push({ x: WELL, t0: play });
      } else {
        const p = s.palms[next.i];
        if (p.ripe >= 1) {
          p.ripe = 0;
          s.baskets += 1;
          s.flying.push({ from: [p.x, FLOOR - 290], to: [180, FLOOR - 20], t0: play });
          s.said = { text: "+1 basket", until: play + 1, x: me.x };
        } else if (s.can > 0) {
          s.can -= 1;
          p.water = 1;
          s.splash.push({ x: p.x, t0: play });
        } else {
          s.said = { text: "The can is empty! Go to the well.", until: play + 1.6, x: me.x };
        }
      }
    }
  }
  if (done && !s.ended) { s.ended = true; setTimeout(() => onDone(s.baskets), 900); }

  const tap = (pt) => {
    if (!running || t < 3 || done) return;
    let target = null;
    if (Math.abs(pt.x - WELL) < 90 && pt.y > 560) target = { kind: "well", x: WELL + 70 };
    else {
      const i = PALMS.findIndex((x) => Math.abs(pt.x - x) < 120);
      if (i >= 0) target = { kind: "palm", i, x: PALMS[i] - 70 };
    }
    if (!target) return;
    s.go.push([play, target.x]);
    s.queue.push({ ...target, at: play });
  };

  const holding = s.can;
  return (
    <div className="lf-game">
      {!running ? (
        <div className="lf-game-intro">
          <p className="lf-game-emoji" aria-hidden="true">🌴</p>
          <h2>Farmer: the date palms</h2>
          <ol>
            <li>Tap a palm to walk there and water it. The blue bar is its water.</li>
            <li>When the dates glow, tap the palm again to pick them.</li>
            <li>Your can holds 3 waterings. Tap the well to fill it.</li>
          </ol>
          <button type="button" className="btn btn-primary lf-big" onClick={() => { g.current = fresh(); setRunning(true); }}>Start the shift</button>
          <p className="small muted">A shift uses 1 energy when you collect your pay.</p>
        </div>
      ) : (
        <>
          <Hud left={left} score={s.baskets} unit={s.baskets === 1 ? "basket" : "baskets"} extra={<span className="lf-hud-can">🪣 {"💧".repeat(holding)}{"·".repeat(CAN - holding)}</span>} />
          <GameFrame svgRef={svgRef} onTap={tap} label="Date palm farm">
            <Sky kind="day" />
            <Sun x={1380} y={140} r={50} />
            <Clouds t={t} o={0.7} />
            <Dunes y={600} color="#d9a865" seed={8} />
            <rect y="620" width="1600" height="280" fill="#e4c38c" />
            <path d="M0 840 C400 820 1200 860 1600 830 V900 H0 Z" fill="#d8b27a" />
            {/* well */}
            <g transform={`translate(${WELL} ${FLOOR})`}>
              <ellipse cy="-60" rx="80" ry="20" fill="#2a1a10" />
              <path d="M-80 -60 V0 H80 V-60" fill="#9a8a72" />
              <path d="M-80 -60 Q0 -44 80 -60" fill="none" stroke="#6a5a48" strokeWidth="6" />
              <rect x="-70" y="-160" width="10" height="100" fill="#7a5232" /><rect x="60" y="-160" width="10" height="100" fill="#7a5232" />
              <path d="M-80 -162 L0 -196 L80 -162 Z" fill="#8a5a3a" />
              <text y="40" textAnchor="middle" fontSize="24" fontWeight="800" fill="#2a5a8a" fontFamily="Inter, sans-serif">Well</text>
            </g>
            {/* basket of harvested dates */}
            <g transform={`translate(180 ${FLOOR + 10})`}>
              <path d="M-50 0 L-40 -50 H40 L50 0 Z" fill="#b8884a" />
              {Array.from({ length: Math.min(12, s.baskets * 2) }, (_, j) => <circle key={j} cx={-30 + (j % 6) * 12} cy={-54 - Math.floor(j / 6) * 10} r="7" fill="#a8441e" />)}
            </g>
            {s.palms.map((p, i) => <Palm key={i} p={p} t={play} hit={s.queue.some((q) => q.i === i)} />)}
            {s.splash.filter((sp) => play - sp.t0 < 0.8).map((sp, i) => {
              const u = (play - sp.t0) / 0.8;
              return <g key={i}>{Array.from({ length: 8 }, (_, j) => <circle key={j} cx={num(sp.x - 40 + j * 12 + Math.sin(j) * 8)} cy={num(FLOOR - 40 - Math.sin(u * Math.PI) * (30 + j * 4))} r="6" fill="#7ac8f0" opacity={num(1 - u)} />)}</g>;
            })}
            {s.flying.filter((f) => play - f.t0 < 1).map((f, i) => {
              const u = clamp((play - f.t0) / 0.9);
              const x = lerp(f.from[0], f.to[0], u), y = lerp(f.from[1], f.to[1], u) - Math.sin(u * Math.PI) * 220;
              return <g key={i} transform={`translate(${num(x)} ${num(y)})`}>{[0, 1, 2, 3].map((j) => <circle key={j} cx={(j % 2) * 12} cy={Math.floor(j / 2) * 10} r="8" fill="#a8441e" />)}</g>;
            })}
            <Figure s={me} />
            {/* the watering can, carried */}
            <g transform={`translate(${num(me.handF[0])} ${num(me.handF[1])}) scale(${me.face < 0 ? -1 : 1} 1)`}>
              <path d="M-14 0 h28 l-4 30 h-20 Z" fill="#6a8aa0" /><path d="M14 6 l22 -12" stroke="#6a8aa0" strokeWidth="6" />
              <rect x="-14" y="4" width="28" height={num(24 * (holding / CAN))} transform={`translate(0 ${num(24 * (1 - holding / CAN))})`} fill="#3aa0d8" opacity=".5" />
            </g>
            {s.said && play < s.said.until && (
              <g transform={`translate(${num(Math.min(1300, Math.max(260, s.said.x)))} ${FLOOR - 300})`}>
                <rect x={-s.said.text.length * 8.5 - 20} y="-34" width={s.said.text.length * 17 + 40} height="52" rx="26" fill="#fff8e8" stroke="#8a6a3a" strokeWidth="3" />
                <text textAnchor="middle" fontSize="26" fontWeight="800" fill="#5a3a1a" fontFamily="Inter, sans-serif">{s.said.text}</text>
              </g>
            )}
          </GameFrame>
          <Countdown t={t} />
          {done && <div className="lf-count lf-over">Shift over! 🧺 {s.baskets}</div>}
        </>
      )}
    </div>
  );
}
