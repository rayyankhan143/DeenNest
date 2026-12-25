// Baker:
// - Ottoman Anatolia (Fırın): 4 brick wall-oven arches where you slide in round loaves.
// - Punjab / Old Lahore (Tandoor): top-down glowing sunken clay Tandoor pit with 5 wall
//   spots in a circle! Tap the hot clay wall to slap on an oval sesame/kalonji naan;
//   watch it bubble and blister golden, then tap with iron chimta tongs to pull it off!
import { useRef, useState } from "react";
import { clamp, num, lerp } from "../../anim/motion.js";
import { SHIFT_SECONDS } from "../rules.js";
import { Countdown, GameFrame, Hud, useGameClock } from "./Shell.jsx";

const OTTOMAN_SLOTS = [
  { x: 380, y: 560, a: 0 },
  { x: 650, y: 560, a: 0 },
  { x: 920, y: 560, a: 0 },
  { x: 1190, y: 560, a: 0 },
];

// 5 circular positions around the inner wall of a sunken Punjabi clay tandoor
const TANDOOR_CX = 800;
const TANDOOR_CY = 490;
const TANDOOR_R = 205;
const PUNJAB_SLOTS = Array.from({ length: 5 }, (_, i) => {
  const ang = -Math.PI / 2 + (i * Math.PI * 2) / 5;
  return {
    x: Math.round(TANDOOR_CX + Math.cos(ang) * TANDOOR_R),
    y: Math.round(TANDOOR_CY + Math.sin(ang) * TANDOOR_R),
    a: (ang * 180) / Math.PI + 90,
  };
});

const mix = (a, b, k) => {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const A = p(a), B = p(b);
  return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], clamp(k)))).join(",")})`;
};

function crust(u, punjab) {
  if (u < 0.8) return mix(punjab ? "#f7eed8" : "#f4e6c8", punjab ? "#efc870" : "#e8b860", u / 0.8);
  if (u < 1.2) return mix(punjab ? "#efc870" : "#e8b860", "#c27a34", (u - 0.8) / 0.4);
  return mix("#c27a34", "#362415", (u - 1.2) / 0.3);
}

function fresh(n) {
  return { slots: Array.from({ length: n }, () => null), good: 0, lost: 0, pops: [], stack: 0, last: 3, seed: 1 };
}

export default function BakeryGame({ setting = "ottoman", onDone }) {
  const punjab = setting === "punjab";
  const SLOTS = punjab ? PUNJAB_SLOTS : OTTOMAN_SLOTS;
  const [running, setRunning] = useState(false);
  const t = useGameClock(running);
  const svgRef = useRef(null);
  const g = useRef(fresh(SLOTS.length));
  if (g.current.slots.length !== SLOTS.length && !running) g.current = fresh(SLOTS.length);
  const s = g.current;
  const play = Math.max(0, t - 3);
  const left = SHIFT_SECONDS - play;
  const done = running && left <= 0;

  if (running && t >= 3 && !done) {
    for (let i = 0; i < s.slots.length; i++) {
      const b = s.slots[i];
      if (b && (play - b.t0) / b.dur > 1.55) {
        s.slots[i] = null;
        s.lost += 1;
        s.pops.push({ x: SLOTS[i].x, y: SLOTS[i].y, t0: play, text: punjab ? "Charred!" : "Burnt!", bad: true });
      }
    }
  }
  if (done && !s.ended) {
    s.ended = true;
    setTimeout(() => onDone(s.good), 900);
  }

  const tap = (pt) => {
    if (!running || t < 3 || done) return;
    let best = -1, bd = punjab ? 128 : 120;
    SLOTS.forEach((sl, idx) => {
      const d = punjab ? Math.hypot(pt.x - sl.x, pt.y - sl.y) : ( pt.y >= 300 ? Math.abs(pt.x - sl.x) : 9999 );
      if (d < bd) { bd = d; best = idx; }
    });
    if (best < 0) return;
    const b = s.slots[best];
    const sl = SLOTS[best];
    if (!b) {
      s.seed = (s.seed * 9301 + 49297) % 233280;
      s.slots[best] = { t0: play, dur: (punjab ? 3.1 : 3.4) + (s.seed / 233280) * 2.1 };
      return;
    }
    const u = (play - b.t0) / b.dur;
    s.slots[best] = null;
    if (u >= 0.8 && u <= 1.2) {
      s.good += 1;
      s.stack += 1;
      s.pops.push({ x: sl.x, y: sl.y, t0: play, text: u > 0.92 && u < 1.08 ? (punjab ? "Crisp Naan!" : "Perfect!") : (punjab ? "Garama-garam!" : "Good!") });
    } else {
      s.lost += 1;
      s.pops.push({ x: sl.x, y: sl.y, t0: play, text: u < 0.8 ? "Kacha (raw)!" : "Burnt!", bad: true });
    }
  };

  return (
    <div className="lf-game">
      {!running ? (
        <div className="lf-game-intro">
          <p className="lf-game-emoji" aria-hidden="true">{punjab ? "🫓" : "🍞"}</p>
          <h2>{punjab ? "Dhaba Tandoor: Ustad Fazal Din's Clay Pit" : "Fırın: Hasan Usta's Clay Oven"}</h2>
          {punjab ? (
            <ol>
              <li>Look down into the glowing circular <b>clay tandoor pit</b> — there are <b>5 hot wall spots</b> around the rim.</li>
              <li>Tap an empty clay spot with the <b>gaddi cushion</b> to slap on a fresh kalonji naan.</li>
              <li>Watch blisters puff up! When the golden ring glows, tap to pull it off with iron <b>chimta tongs</b>.</li>
            </ol>
          ) : (
            <ol>
              <li>Tap an empty arch in the brick oven to slide in a round of dough.</li>
              <li>Watch it puff up and turn golden. When the ring glows, tap it to take it out.</li>
              <li>Too soon is doughy, too late is burnt. Keep all four places busy!</li>
            </ol>
          )}
          <button type="button" className="btn btn-primary lf-big" onClick={() => { g.current = fresh(SLOTS.length); setRunning(true); }}>
            Start the shift
          </button>
          <p className="small muted">Paid shifts tire you a little; even when tired, helping out improves your baking skill.</p>
        </div>
      ) : (
        <>
          <Hud
            left={left}
            score={s.good}
            unit={punjab ? (s.good === 1 ? "naan" : "naans") : (s.good === 1 ? "loaf" : "loaves")}
            extra={<span className="lf-hud-can">🔥 {s.lost} lost</span>}
          />
          <GameFrame svgRef={svgRef} onTap={tap} label={punjab ? "Punjabi clay tandoor pit" : "Bakery oven"}>
            {punjab ? (
              <>
                {/* Terracotta Lahori brick dhaba chabutra floor around the sunken tandoor */}
                <rect width="1600" height="900" fill="#7c3b28" />
                {Array.from({ length: 10 }, (_, r) =>
                  Array.from({ length: 14 }, (_, c) => (
                    <rect
                      key={`${r}-${c}`}
                      x={c * 122 + (r % 2) * 61 - 40}
                      y={r * 92}
                      width="116"
                      height="86"
                      rx="6"
                      fill={(r + c) % 2 ? "#944832" : "#88402b"}
                    />
                  ))
                )}

                {/* Left side props: cloth gaddi slap-cushion & bowl of black kalonji / sesame seeds */}
                <g transform="translate(220 300)">
                  <circle r="86" fill="#5c361e" />
                  <circle r="72" fill="#e8d2a6" stroke="#c89a48" strokeWidth="6" />
                  <circle r="38" fill="#c84632" opacity=".85" />
                  <text y="122" textAnchor="middle" fontSize="24" fontWeight="800" fill="#ffe8c2" fontFamily="Inter, sans-serif">Gaddi pad</text>
                </g>
                <g transform="translate(220 640)">
                  <circle r="64" fill="#b87c38" stroke="#6a4218" strokeWidth="6" />
                  <circle r="48" fill="#f2e4c4" />
                  {[-18, -6, 8, 20, -12, 14, 0].map((dx, k) => (
                    <circle key={k} cx={dx} cy={((k * 19) % 36) - 18} r="4" fill="#221a14" />
                  ))}
                  <text y="98" textAnchor="middle" fontSize="22" fontWeight="800" fill="#ffe8c2" fontFamily="Inter, sans-serif">Kalonji &amp; til</text>
                </g>

                {/* Iron chimta tongs resting on the right */}
                <g transform="translate(1365 250) rotate(24)">
                  <path d="M-12 -110 L-28 110 M12 -110 L28 110" stroke="#36383e" strokeWidth="12" strokeLinecap="round" />
                  <circle cy="-114" r="16" fill="#26282c" />
                </g>

                {/* Top-down circular sunken Punjabi clay Tandoor! */}
                <g transform={`translate(${TANDOOR_CX} ${TANDOOR_CY})`}>
                  <circle r="365" fill="#4a2216" opacity=".45" />
                  {/* Thick moulded mud-clay outer rim */}
                  <circle r="340" fill="#c47448" stroke="#8c4828" strokeWidth="14" />
                  <circle r="302" fill="#a65834" />
                  {/* Deep glowing charcoal pit inside */}
                  <circle r="272" fill="#231008" />
                  <circle r="165" fill="#3b160a" />
                  {/* Live glowing charcoal embers at the bottom of the pit */}
                  {[
                    [-55, -35, 34], [48, -42, 28], [0, 15, 42], [-62, 48, 30], [60, 44, 34], [-12, -68, 26], [18, 72, 25],
                  ].map(([ex, ey, er], idx) => {
                    const pulse = 0.65 + Math.sin(play * 7 + idx * 1.7) * 0.25;
                    return (
                      <circle
                        key={idx}
                        cx={ex}
                        cy={ey}
                        r={er}
                        fill={idx % 2 ? "#ff6e24" : "#ffa834"}
                        opacity={num(pulse)}
                      />
                    );
                  })}
                  <circle r="195" fill="url(#sv-lamp)" opacity={num(0.55 + Math.sin(play * 6) * 0.12)} />
                </g>

                {/* 5 Naan slap-spots arranged around the inner clay wall */}
                {SLOTS.map((sl, i) => {
                  const b = s.slots[i];
                  const u = b ? (play - b.t0) / b.dur : 0;
                  const golden = b && u >= 0.8 && u <= 1.2;
                  return (
                    <g key={i} transform={`translate(${sl.x} ${sl.y})`}>
                      <g transform={`rotate(${num(sl.a)})`}>
                        {!b ? (
                          <>
                            <ellipse rx="72" ry="44" fill="#ffffff14" stroke="#ffcf8a" strokeWidth="3" strokeDasharray="10 8" />
                            <text y="8" textAnchor="middle" fontSize="22" fontWeight="800" fill="#ffe0aa" opacity=".85" fontFamily="Inter, sans-serif">
                              slap naan
                            </text>
                          </>
                        ) : (
                          <g transform={`scale(${num(0.88 + clamp(u, 0, 1) * 0.18)})`}>
                            {/* Teardrop / oval Punjabi naan stuck to the hot clay wall */}
                            <path
                              d="M 0 -52 C 48 -46 76 -12 72 22 C 68 46 36 56 0 56 C -36 56 -68 46 -72 22 C -76 -12 -48 -46 0 -52 Z"
                              fill={crust(u, true)}
                              stroke="#8a5224"
                              strokeWidth="3"
                            />
                            {/* Bubbling tandoori blisters & char spots */}
                            <circle cx="-22" cy="-8" r={num(8 + clamp(u) * 5)} fill={u > 0.75 ? "#b86424" : "#fff5dc"} opacity=".55" />
                            <circle cx="24" cy="10" r={num(7 + clamp(u) * 6)} fill={u > 0.85 ? "#9e4e18" : "#fff5dc"} opacity=".55" />
                            <circle cx="4" cy="24" r={num(6 + clamp(u) * 4)} fill={u > 0.95 ? "#7a3610" : "#fff5dc"} opacity=".5" />
                            {/* Black kalonji seeds & coriander flecks */}
                            {[-26, -8, 12, 28, -14, 18].map((sx, k) => (
                              <circle key={k} cx={sx} cy={((k * 17) % 44) - 18} r="2.6" fill={k % 2 ? "#1e1812" : "#4e7e34"} />
                            ))}
                            {u > 1.3 && [0, 1].map((j) => (
                              <circle key={j} cx={-12 + j * 24} cy={num(-25 - ((play * 50 + j * 25) % 55))} r={num(9 + j * 3)} fill="#555" opacity=".55" />
                            ))}
                          </g>
                        )}
                        {golden && (
                          <ellipse rx="86" ry="58" fill="none" stroke="#ffe46a" strokeWidth="8" opacity={num(0.65 + Math.sin(play * 11) * 0.3)} />
                        )}
                      </g>
                      {b && (
                        <g transform="translate(0 68)">
                          <rect x="-52" y="0" width="104" height="11" rx="5" fill="#00000066" />
                          <rect x="-52" y="0" width={num(104 * clamp(u / 1.5))} height="11" rx="5" fill={u < 0.8 ? "#efe0b4" : u <= 1.2 ? "#ffd24a" : "#d64232"} />
                        </g>
                      )}
                    </g>
                  );
                })}

                {/* Woven changair reed basket stacked with hot finished naans */}
                <g transform="translate(1385 690)">
                  <circle r="118" fill="#c89648" stroke="#7a5220" strokeWidth="10" />
                  <circle r="96" fill="#df4a36" opacity=".85" />
                  {Array.from({ length: Math.min(14, s.stack) }, (_, j) => (
                    <ellipse
                      key={j}
                      cx={(j % 3) * 14 - 14}
                      cy={-j * 8 + 26}
                      rx="54"
                      ry="32"
                      fill="#e8b254"
                      stroke="#9e6224"
                      strokeWidth="3"
                    />
                  ))}
                  <text y="148" textAnchor="middle" fontSize="24" fontWeight="800" fill="#ffe8c2" fontFamily="Inter, sans-serif">
                    Changair ({s.good})
                  </text>
                </g>
              </>
            ) : (
              <>
                <rect width="1600" height="900" fill="#3a2418" />
                {Array.from({ length: 9 }, (_, r) =>
                  Array.from({ length: 14 }, (_, c) => (
                    <rect key={`${r}-${c}`} x={c * 120 + (r % 2) * 60 - 60} y={r * 56} width="114" height="50" rx="4" fill="#4a3022" />
                  ))
                )}
                <path d="M160 760 V420 C160 250 1440 250 1440 420 V760 Z" fill="#b8703a" />
                <path d="M160 760 V420 C160 250 1440 250 1440 420 V760 Z" fill="url(#sv-shade-v)" />
                <rect x="120" y="740" width="1360" height="60" rx="10" fill="#8a5030" />
                {SLOTS.map((sl, i) => {
                  const b = s.slots[i];
                  const u = b ? (play - b.t0) / b.dur : 0;
                  const golden = b && u >= 0.8 && u <= 1.2;
                  const fire = 0.6 + Math.sin(play * 9 + i * 2) * 0.2;
                  return (
                    <g key={i} transform={`translate(${sl.x} ${sl.y})`}>
                      <path d="M-110 120 V0 C-110 -110 110 -110 110 0 V120 Z" fill="#1a0e08" />
                      <ellipse cy="110" rx="100" ry="20" fill="#ff7a2a" opacity={num(fire * 0.5)} />
                      <ellipse cy="80" rx="120" ry="80" fill="url(#sv-lamp)" opacity={num(fire)} />
                      {b && (
                        <g transform={`translate(0 ${num(80 - clamp(u) * 10)}) scale(${num(0.85 + clamp(u, 0, 1) * 0.2)})`}>
                          <ellipse rx="78" ry="30" fill={crust(u, false)} />
                          <ellipse cy="-6" rx="60" ry="18" fill="#fff" opacity=".15" />
                          {u > 1.3 && [0, 1, 2].map((j) => (
                            <circle key={j} cx={-20 + j * 20} cy={num(-40 - ((play * 60 + j * 30) % 80))} r={num(10 + j * 3)} fill="#555" opacity=".5" />
                          ))}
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
                <g transform="translate(1500 860)">
                  {Array.from({ length: Math.min(14, s.stack) }, (_, j) => (
                    <ellipse key={j} cx={(j % 2) * 18 - 9} cy={-j * 16} rx="46" ry="14" fill="#d89a4a" stroke="#a86a2a" strokeWidth="3" />
                  ))}
                </g>
              </>
            )}
            {s.pops.filter((p) => play - p.t0 < 1).map((p, i) => {
              const u = (play - p.t0) / 1;
              return (
                <text key={i} x={p.x} y={num((p.y || 560) - 65 - u * 75)} textAnchor="middle" fontSize="38" fontWeight="900"
                  fill={p.bad ? "#ff8a7a" : "#ffe27a"} stroke="#2a1408" strokeWidth="1.5" opacity={num(1 - u)} fontFamily="Inter, sans-serif">
                  {p.text}
                </text>
              );
            })}
          </GameFrame>
          <Countdown t={t} />
          {done && <div className="lf-count lf-over">Shift over! {punjab ? "🫓" : "🍞"} {s.good}</div>}
        </>
      )}
    </div>
  );
}
