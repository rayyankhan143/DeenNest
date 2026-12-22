// Baker: four places in the clay oven. Tap an empty place to slide in a
// round of dough; it puffs up and browns. Tap it again when it's golden (the
// ring glows). Too soon and it's doughy, too late and it burns.
import { useRef, useState } from "react";
import { clamp, num, lerp } from "../../anim/motion.js";
import { SHIFT_SECONDS } from "../rules.js";
import { Countdown, GameFrame, Hud, useGameClock } from "./Shell.jsx";

const SLOTS = [380, 650, 920, 1190];
const OVEN_Y = 560;
const mix = (a, b, k) => { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const A = p(a), B = p(b); return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], clamp(k)))).join(",")})`; };
// dough -> golden -> dark -> burnt
function crust(u) {
  if (u < 0.8) return mix("#f4e6c8", "#e8b860", u / 0.8);
  if (u < 1.2) return mix("#e8b860", "#c27a34", (u - 0.8) / 0.4);
  return mix("#c27a34", "#3a2a1a", (u - 1.2) / 0.3);
}

function fresh() {
  return { slots: SLOTS.map(() => null), good: 0, lost: 0, pops: [], stack: 0, last: 3, seed: 1 };
}

export default function BakeryGame({ setting = "ottoman", onDone }) {
  const punjab = setting === "punjab";
  const [running, setRunning] = useState(false);
  const t = useGameClock(running);
  const svgRef = useRef(null);
  const g = useRef(fresh());
  const s = g.current;
  const play = Math.max(0, t - 3);
  const left = SHIFT_SECONDS - play;
  const done = running && left <= 0;
  if (running && t >= 3 && !done) {
    for (let i = 0; i < s.slots.length; i++) {
      const b = s.slots[i];
      if (b && (play - b.t0) / b.dur > 1.55) { s.slots[i] = null; s.lost += 1; s.pops.push({ x: SLOTS[i], t0: play, text: "Burnt!", bad: true }); }
    }
  }
  if (done && !s.ended) { s.ended = true; setTimeout(() => onDone(s.good), 900); }

  const tap = (pt) => {
    if (!running || t < 3 || done) return;
    const i = SLOTS.findIndex((x) => Math.abs(pt.x - x) < 120);
    if (i < 0 || pt.y < 300) return;
    const b = s.slots[i];
    if (!b) { s.seed = (s.seed * 9301 + 49297) % 233280; s.slots[i] = { t0: play, dur: 3.4 + (s.seed / 233280) * 2.2 }; return; }
    const u = (play - b.t0) / b.dur;
    s.slots[i] = null;
    if (u >= 0.8 && u <= 1.2) { s.good += 1; s.stack += 1; s.pops.push({ x: SLOTS[i], t0: play, text: u > 0.92 && u < 1.08 ? "Perfect!" : "Good!" }); }
    else { s.lost += 1; s.pops.push({ x: SLOTS[i], t0: play, text: u < 0.8 ? "Too soon!" : "Burnt!", bad: true }); }
  };

  return (
    <div className="lf-game">
      {!running ? (
        <div className="lf-game-intro">
          <p className="lf-game-emoji" aria-hidden="true">🍞</p>
          <h2>{punjab ? "Tandoor: Ustad Fazal Din's oven" : "Fırın: Hasan Usta's clay oven"}</h2>
          <ol>
            <li>Tap an empty place in the oven to put in a round of dough.</li>
            <li>Watch it puff up and turn golden. When the ring glows, tap it to take it out.</li>
            <li>Too soon is doughy, too late is burnt. Keep all four places busy!</li>
          </ol>
          <button type="button" className="btn btn-primary lf-big" onClick={() => { g.current = fresh(); setRunning(true); }}>Start the shift</button>
          <p className="small muted">Paid shifts tire you a little; even when tired, helping out improves your baking skill.</p>
        </div>
      ) : (
        <>
          <Hud left={left} score={s.good} unit={s.good === 1 ? "loaf" : "loaves"} extra={<span className="lf-hud-can">🔥 {s.lost} lost</span>} />
          <GameFrame svgRef={svgRef} onTap={tap} label="Bakery oven">
            <rect width="1600" height="900" fill="#3a2418" />
            {Array.from({ length: 9 }, (_, r) => Array.from({ length: 14 }, (_, c) => <rect key={`${r}-${c}`} x={c * 120 + (r % 2) * 60 - 60} y={r * 56} width="114" height="50" rx="4" fill="#4a3022" />))}
            {/* the oven */}
            <path d="M160 760 V420 C160 250 1440 250 1440 420 V760 Z" fill="#b8703a" />
            <path d="M160 760 V420 C160 250 1440 250 1440 420 V760 Z" fill="url(#sv-shade-v)" />
            <rect x="120" y="740" width="1360" height="60" rx="10" fill="#8a5030" />
            {SLOTS.map((x, i) => {
              const b = s.slots[i];
              const u = b ? (play - b.t0) / b.dur : 0;
              const golden = b && u >= 0.8 && u <= 1.2;
              const fire = 0.6 + Math.sin(play * 9 + i * 2) * 0.2;
              return (
                <g key={i} transform={`translate(${x} ${OVEN_Y})`}>
                  <path d="M-110 120 V0 C-110 -110 110 -110 110 0 V120 Z" fill="#1a0e08" />
                  <ellipse cy="110" rx="100" ry="20" fill="#ff7a2a" opacity={num(fire * 0.5)} />
                  <ellipse cy="80" rx="120" ry="80" fill="url(#sv-lamp)" opacity={num(fire)} />
                  {b && (
                    <g transform={`translate(0 ${num(80 - clamp(u) * 10)}) scale(${num(0.85 + clamp(u, 0, 1) * 0.2)})`}>
                      <ellipse rx="78" ry="30" fill={crust(u)} />
                      <ellipse cy="-6" rx="60" ry="18" fill="#fff" opacity=".15" />
                      {u > 1.3 && [0, 1, 2].map((j) => <circle key={j} cx={-20 + j * 20} cy={num(-40 - ((play * 60 + j * 30) % 80))} r={num(10 + j * 3)} fill="#555" opacity=".5" />)}
                    </g>
                  )}
                  {golden && <ellipse cy="80" rx="100" ry="46" fill="none" stroke="#ffe27a" strokeWidth="8" opacity={num(0.6 + Math.sin(play * 10) * 0.3)} />}
                  {!b && <text y="96" textAnchor="middle" fontSize="26" fontWeight="800" fill="#ffcf9a" opacity=".7" fontFamily="Inter, sans-serif">tap: dough</text>}
                  {b && <rect x="-60" y="150" width="120" height="12" rx="6" fill="#00000055" />}
                  {b && <rect x="-60" y="150" width={num(120 * clamp(u / 1.5))} height="12" rx="6" fill={u < 0.8 ? "#e8d8a8" : u <= 1.2 ? "#ffd04a" : "#c0392b"} />}
                  {b && <rect x={-60 + 120 * (0.8 / 1.5)} y="146" width={120 * (0.4 / 1.5)} height="20" rx="4" fill="none" stroke="#ffd04a" strokeWidth="3" />}
                </g>
              );
            })}
            {/* the stack of good loaves on the counter */}
            <g transform="translate(1500 860)">
              {Array.from({ length: Math.min(14, s.stack) }, (_, j) => <ellipse key={j} cx={(j % 2) * 18 - 9} cy={-j * 16} rx="46" ry="14" fill="#d89a4a" stroke="#a86a2a" strokeWidth="3" />)}
            </g>
            {s.pops.filter((p) => play - p.t0 < 1).map((p, i) => {
              const u = (play - p.t0) / 1;
              return <text key={i} x={p.x} y={num(OVEN_Y - 80 - u * 80)} textAnchor="middle" fontSize="40" fontWeight="900" fill={p.bad ? "#ff8a7a" : "#ffe27a"} opacity={num(1 - u)} fontFamily="Inter, sans-serif">{p.text}</text>;
            })}
          </GameFrame>
          <Countdown t={t} />
          {done && <div className="lf-count lf-over">Shift over! 🍞 {s.good}</div>}
        </>
      )}
    </div>
  );
}
