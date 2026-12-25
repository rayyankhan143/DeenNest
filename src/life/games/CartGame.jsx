// Tonga & Caravan Cart Run:
// - Punjab / Old Lahore: race a decorated red-and-gold Lahori Tonga along the
//   brick-lined Lahore Irrigation Canal (Nehr) shaded by mango & banyan trees!
//   Collect brass milk churns (doodh) and fluffy white cotton bales while
//   dodging slow humped zebu bullocks (bail) and monsoon puddles.
// - Ottoman Anatolia: steer a wooden caravan cart past stone hills & cypresses,
//   collecting spice crates & wool bales while dodging mud ruts and stray goats.
import { useEffect, useRef, useState } from "react";
import { lerp, num } from "../../anim/motion.js";
import { SHIFT_SECONDS } from "../rules.js";
import { Countdown, GameFrame, Hud, useGameClock } from "./Shell.jsx";

const LANES = [435, 588, 740];
const CART_X = 330;

function fresh() {
  return {
    lane: 1,
    y: LANES[1],
    last: 3,
    nextSpawn: 0.4,
    items: [],
    pops: [],
    delivered: 0,
    streak: 0,
    hits: 0,
    shake: 0,
    seed: 19,
  };
}

export default function CartGame({ setting = "ottoman", ownsHorse = false, onDone }) {
  const punjab = setting === "punjab";
  const [running, setRunning] = useState(false);
  const t = useGameClock(running);
  const svgRef = useRef(null);
  const g = useRef(fresh());
  const s = g.current;
  const play = Math.max(0, t - 3);
  const left = SHIFT_SECONDS - play;
  const done = running && left <= 0;

  useEffect(() => {
    if (!running) return undefined;
    const onKey = (e) => {
      const k = e.key.toLowerCase();
      if (k === "arrowup" || k === "w") { e.preventDefault(); g.current.lane = Math.max(0, g.current.lane - 1); }
      if (k === "arrowdown" || k === "s") { e.preventDefault(); g.current.lane = Math.min(2, g.current.lane + 1); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [running]);

  if (running && t >= 3 && !done) {
    const dt = Math.min(0.05, Math.max(0, t - s.last));
    s.last = t;
    const speed = 520 + Math.min(220, play * 5.5) + s.streak * 12;
    s.y = lerp(s.y, LANES[s.lane], Math.min(1, dt * 13));
    s.shake = Math.max(0, s.shake - dt * 3);

    if (play >= s.nextSpawn) {
      s.seed = (s.seed * 16807) % 2147483647;
      const r1 = (s.seed % 1000) / 1000;
      s.seed = (s.seed * 16807) % 2147483647;
      const r2 = (s.seed % 1000) / 1000;
      const ln = Math.floor(r1 * 3);
      const isGood = r2 < 0.56;
      const kind = isGood ? (r1 < 0.5 ? "crate" : "bale") : (r1 < 0.5 ? "mud" : "goat");
      s.items.push({ id: play + r1, lane: ln, x: 1700, kind, good: isGood, done: false });
      s.nextSpawn = play + Math.max(0.46, 0.85 - play * 0.008);
    }

    for (const it of s.items) {
      it.x -= speed * dt;
      if (!it.done && Math.abs(it.x - CART_X) < 88 && Math.abs(LANES[it.lane] - s.y) < 58) {
        it.done = true;
        if (it.good) {
          s.streak += 1;
          const bonus = s.streak >= 5 ? 2 : 1;
          s.delivered += bonus;
          s.pops.push({
            x: CART_X + 40,
            y: s.y - 70,
            t0: play,
            text: bonus > 1 ? `+${bonus} Shabash!` : (punjab ? "+1 Sawari Load!" : "+1 Parcel!"),
          });
        } else {
          s.streak = 0;
          s.hits += 1;
          s.shake = 1;
          s.delivered = Math.max(0, s.delivered - 1);
          s.pops.push({
            x: CART_X + 20,
            y: s.y - 70,
            t0: play,
            text: it.kind === "goat" ? (punjab ? "Whoa! Zebu bullock!" : "Baa! Stray goat!") : "Splash! -1",
            bad: true,
          });
        }
      }
    }
    s.items = s.items.filter((it) => it.x > -160 && !(it.done && it.good));
  }

  if (done && !s.ended) {
    s.ended = true;
    setTimeout(() => onDone(Math.min(24, s.delivered)), 900);
  }

  const tap = (pt) => {
    if (!running || t < 3 || done) return;
    let best = 0, bd = 9999;
    LANES.forEach((ly, idx) => {
      const d = Math.abs(pt.y - ly);
      if (d < bd) { bd = d; best = idx; }
    });
    s.lane = best;
  };

  const scroll = (play * 520) % 320;
  const wheelRot = (play * 420) % 360;
  const trot = Math.sin(play * 18) * 14;

  return (
    <div className="lf-game">
      {!running ? (
        <div className="lf-game-intro">
          <p className="lf-game-emoji" aria-hidden="true">🐎</p>
          <h2>{punjab ? "Lahore Canal Tonga Run" : "Caravan Cart Run"}</h2>
          <ol>
            <li>
              Tap any of the <b>3 {punjab ? "canal-bank lanes" : "road lanes"}</b> (or press Up/Down keys) to steer your{" "}
              {punjab ? "jingling Lahori tonga along the Nehr" : "horse cart"}.
            </li>
            <li>
              Pick up <b>{punjab ? "brass milk churns & cotton bales" : "spice crates & wool bales"}</b> — 5 in a row starts a <b>×2 streak</b>!
            </li>
            <li>
              Steer around <b>{punjab ? "humped zebu bullocks & puddles" : "stray goats & mud ruts"}</b> so you don&apos;t spill cargo.
            </li>
          </ol>
          <button type="button" className="btn btn-primary lf-big" onClick={() => { g.current = fresh(); setRunning(true); }}>
            Start the run
          </button>
          <p className="small muted">
            {ownsHorse ? "Driving your own horse (+45% bonus wages)!" : "Driving the serai's borrowed rig — buy your own horse later for +45% wages!"}
          </p>
        </div>
      ) : (
        <>
          <Hud
            left={left}
            score={s.delivered}
            unit={punjab ? "loads" : "parcels"}
            extra={s.streak >= 2 ? <span className="lf-hud-can">🔥 {s.streak} streak</span> : null}
          />
          <GameFrame svgRef={svgRef} onTap={tap} label={punjab ? "Lahore Canal Tonga road" : "Caravan cart road"}>
            {punjab ? (
              <>
                {/* Warm Punjab plain sky (zero mountains!), distant Badshahi domes & golden sarson field */}
                <rect width="1600" height="240" fill="#d9eef9" />
                {/* Distant Lahore skyline silhouette on the flat plain */}
                <g opacity=".38" fill="#9c543c">
                  <rect x="180" y="135" width="16" height="65" />
                  <rect x="330" y="135" width="16" height="65" />
                  <ellipse cx="262" cy="175" rx="44" ry="28" />
                  <rect x="210" y="175" width="105" height="25" />
                </g>
                <rect y="195" width="1600" height="58" fill="#efc92e" />
                {/* Flowing Lahore Irrigation Canal (Nehr) with red-brick embankments & animated ripples! */}
                <rect y="248" width="1600" height="14" fill="#9e4832" />
                <rect y="262" width="1600" height="78" fill="#3a8cb0" />
                {[0, 1, 2, 3, 4, 5, 6].map((i) => {
                  const rx = 1660 - (((play * 360) + i * 260) % 1820);
                  return <line key={i} x1={num(rx)} y1={284 + (i % 2) * 26} x2={num(rx + 85)} y2={284 + (i % 2) * 26} stroke="#9ed8ee" strokeWidth="4" strokeLinecap="round" opacity=".75" />;
                })}
                <rect y="340" width="1600" height="16" fill="#9e4832" />
                {/* Scrolling mango trees (dotted with golden mangoes) & banyan aerial roots along the canal bank */}
                {[0, 1, 2, 3, 4].map((i) => {
                  const tx = 1680 - ((scroll + i * 384) % 1920);
                  return (
                    <g key={i} transform={`translate(${num(tx)} 250)`}>
                      <rect x="-10" y="-32" width="20" height="38" fill="#5e3c20" />
                      {i % 2 === 0 && (
                        <>
                          <line x1="-26" y1="-34" x2="-26" y2="4" stroke="#6e4828" strokeWidth="4" />
                          <line x1="26" y1="-34" x2="26" y2="4" stroke="#6e4828" strokeWidth="4" />
                        </>
                      )}
                      <ellipse cy="-56" rx="54" ry="38" fill="#3e7c34" />
                      <circle cx="-22" cy="-52" r="5" fill="#ffb624" />
                      <circle cx="16" cy="-64" r="5" fill="#ffb624" />
                      <circle cx="26" cy="-44" r="5" fill="#ffb624" />
                    </g>
                  );
                })}
              </>
            ) : (
              <>
                {/* Anatolian highland sky, distant blue mountains, wheat fields & tall cypresses */}
                <rect width="1600" height="330" fill="#bfe0f5" />
                <polygon points="0,240 220,120 460,240" fill="#8ca2bc" opacity=".55" />
                <polygon points="360,240 640,95 920,240" fill="#7c92ae" opacity=".55" />
                <polygon points="840,240 1140,115 1440,240" fill="#8ca2bc" opacity=".55" />
                <rect y="230" width="1600" height="125" fill="#c8b464" />
                <rect y="295" width="1600" height="60" fill="#8fa458" />
                {[0, 1, 2, 3, 4, 5].map((i) => {
                  const tx = 1680 - ((scroll + i * 320) % 1920);
                  return (
                    <g key={i} transform={`translate(${num(tx)} 292)`}>
                      <rect x="-5" y="-14" width="10" height="24" fill="#6a4828" />
                      <polygon points="0,-96 -22,-12 22,-12" fill="#2f5e3c" />
                    </g>
                  );
                })}
              </>
            )}

            {/* The 3-lane trade road (Lahori brick-paved GT road vs Anatolian stone track) */}
            <rect y="356" width="1600" height="474" fill={punjab ? "#b87352" : "#b89f74"} />
            <rect y="356" width="1600" height="12" fill={punjab ? "#8a422c" : "#7a5a3a"} />
            <rect y="818" width="1600" height="16" fill={punjab ? "#8a422c" : "#7a5a3a"} />
            {[510, 664].map((ly) => (
              <line key={ly} x1={num(-scroll)} y1={ly} x2="1900" y2={ly} stroke="#f3e2be" strokeWidth="5" strokeDasharray="36 36" opacity=".55" />
            ))}

            {/* Lane tap hints on the right edge */}
            {LANES.map((ly, idx) => (
              <g key={idx} transform={`translate(1535 ${ly})`} opacity={s.lane === idx ? "0.95" : "0.38"}>
                <circle r="24" fill={s.lane === idx ? "#2f6f50" : "#3a2410"} />
                <text y="8" textAnchor="middle" fontSize="22" fontWeight="900" fill="#fff8e8" fontFamily="Inter, sans-serif">{idx + 1}</text>
              </g>
            ))}

            {/* Road items */}
            {s.items.map((it) => {
              const iy = LANES[it.lane];
              return (
                <g key={it.id} transform={`translate(${num(it.x)} ${iy})`}>
                  {it.kind === "crate" && (
                    punjab ? (
                      /* Shiny Punjabi brass milk churn (doodh da garwa) */
                      <g>
                        <ellipse cy="12" rx="26" ry="20" fill="#dfa838" stroke="#8a5e14" strokeWidth="3.5" />
                        <rect x="-15" y="-22" width="30" height="20" rx="5" fill="#efc04e" stroke="#8a5e14" strokeWidth="3.5" />
                        <ellipse cy="-24" rx="18" ry="6" fill="#ffe07a" stroke="#8a5e14" strokeWidth="3" />
                      </g>
                    ) : (
                      <g>
                        <rect x="-34" y="-34" width="68" height="58" rx="10" fill="#c8833c" stroke="#6a3e18" strokeWidth="4" />
                        <path d="M-34 -6 H34 M0 -34 V24" stroke="#ffe49a" strokeWidth="5" />
                      </g>
                    )
                  )}
                  {it.kind === "bale" && (
                    punjab ? (
                      /* Fluffy white Punjab Kapas cotton bale tied with jute */
                      <g>
                        <circle cx="-16" cy="0" r="22" fill="#fffdf8" />
                        <circle cx="16" cy="0" r="22" fill="#fffdf8" />
                        <circle cx="0" cy="-12" r="22" fill="#ffffff" />
                        <ellipse rx="38" ry="24" fill="none" stroke="#9e6e34" strokeWidth="4" />
                        <line x1="-14" y1="-24" x2="-14" y2="24" stroke="#c48e42" strokeWidth="4" />
                        <line x1="14" y1="-24" x2="14" y2="24" stroke="#c48e42" strokeWidth="4" />
                      </g>
                    ) : (
                      <g>
                        <ellipse rx="38" ry="28" fill="#d84a3a" stroke="#7a5230" strokeWidth="4" />
                        <path d="M-24 -12 H24 M-26 10 H26" stroke="#c99b42" strokeWidth="4" />
                      </g>
                    )
                  )}
                  {it.kind === "mud" && (
                    <g>
                      <ellipse cy="10" rx="54" ry="22" fill={punjab ? "#4e6e7c" : "#5e4028"} />
                      <ellipse cx="-8" cy="8" rx="36" ry="13" fill={punjab ? "#74a2b8" : "#7a5638"} />
                    </g>
                  )}
                  {it.kind === "goat" && (
                    punjab ? (
                      /* Distinct South Asian Humped Zebu Bullock (Bail) with curved horns! */
                      <g>
                        <ellipse cx="4" cy="-4" rx="38" ry="22" fill="#f2eadc" stroke="#7a6852" strokeWidth="3" />
                        {/* Prominent zebu shoulder hump */}
                        <ellipse cx="-14" cy="-24" rx="14" ry="12" fill="#e6dcc8" stroke="#7a6852" strokeWidth="3" />
                        <circle cx="-36" cy="-14" r="14" fill="#f2eadc" stroke="#7a6852" strokeWidth="3" />
                        {/* Curved bullock horns */}
                        <path d="M-40 -26 Q-48 -44 -34 -46 M-30 -26 Q-22 -44 -34 -46" stroke="#4a3c2e" strokeWidth="4" fill="none" />
                        <line x1="-20" y1="16" x2="-20" y2="34" stroke="#6a5844" strokeWidth="5" />
                        <line x1="22" y1="16" x2="22" y2="34" stroke="#6a5844" strokeWidth="5" />
                      </g>
                    ) : (
                      <g>
                        <ellipse cy="-4" rx="28" ry="18" fill="#eee6d6" stroke="#6a5a48" strokeWidth="3" />
                        <circle cx="-26" cy="-18" r="12" fill="#eee6d6" stroke="#6a5a48" strokeWidth="3" />
                        <line x1="-16" y1="12" x2="-16" y2="28" stroke="#5a4a3a" strokeWidth="4" />
                        <line x1="14" y1="12" x2="14" y2="28" stroke="#5a4a3a" strokeWidth="4" />
                      </g>
                    )
                  )}
                </g>
              );
            })}

            {/* Player's Tonga (Punjab) or Caravan Cart (Ottoman) + trotting horse */}
            <g transform={`translate(${num(CART_X + (s.shake ? Math.sin(play * 50) * 8 : 0))} ${num(s.y)})`}>
              <ellipse cx="35" cy="36" rx="135" ry="20" fill="#0000002b" />
              <line x1="-20" y1="2" x2="95" y2="4" stroke="#5c361e" strokeWidth="7" />
              {/* Trotting horse (with red kalgi plume & brass ghungroo collar in Punjab!) */}
              <g transform="translate(105 -8)">
                <line x1="-24" y1="18" x2={num(-24 + trot)} y2="44" stroke="#4a2a16" strokeWidth="7" strokeLinecap="round" />
                <line x1="-10" y1="18" x2={num(-10 - trot)} y2="44" stroke="#3a2010" strokeWidth="7" strokeLinecap="round" />
                <line x1="24" y1="18" x2={num(24 - trot)} y2="44" stroke="#4a2a16" strokeWidth="7" strokeLinecap="round" />
                <line x1="34" y1="18" x2={num(34 + trot)} y2="44" stroke="#3a2010" strokeWidth="7" strokeLinecap="round" />
                <rect x="-36" y="-12" width="76" height="34" rx="14" fill={ownsHorse ? "#6e3b1e" : "#8c5832"} />
                <path d="M26 -6 L52 -34 L72 -22 L44 8 Z" fill={ownsHorse ? "#6e3b1e" : "#8c5832"} />
                <rect x="-8" y="-14" width="24" height="10" rx="4" fill={punjab ? "#e8a828" : "#b8362a"} />
                {punjab && <path d="M56 -34 L62 -52 L50 -46 Z" fill="#e0342e" />}
              </g>
              {/* Cart / Lahori Tonga body */}
              <g transform="translate(-48 -12)">
                <rect x="-46" y="-18" width="92" height="36" rx="8" fill={punjab ? "#a63022" : "#7a4e2c"} stroke="#4a2a14" strokeWidth="3" />
                {punjab && (
                  <>
                    <rect x="-40" y="-12" width="80" height="10" rx="3" fill="#f0be42" />
                    <line x1="-34" y1="-18" x2="-34" y2="-68" stroke="#5c361e" strokeWidth="4" />
                    <line x1="34" y1="-18" x2="34" y2="-68" stroke="#5c361e" strokeWidth="4" />
                    <path d="M-50 -66 Q0 -94 50 -66 Z" fill="#c83828" stroke="#f0be42" strokeWidth="4" />
                    {[-36, -18, 0, 18, 36].map((fx) => <circle key={fx} cx={fx} cy="-63" r="4" fill="#ffd248" />)}
                  </>
                )}
                {/* Driver silhouette (faceless, with Punjabi turra pagri or Ottoman fez) */}
                <circle cx="14" cy="-38" r="11" fill="#e4c8a4" />
                <ellipse cx="14" cy="-47" rx="13" ry="7" fill={punjab ? "#f0ae32" : "#b8282a"} />
                {punjab && <polygon points="14,-54 8,-66 20,-62" fill="#f0ae32" />}
                <g transform={`translate(-6 22) rotate(${num(wheelRot)})`}>
                  <circle r="28" fill="none" stroke={punjab ? "#8c281c" : "#4a2a14"} strokeWidth="7" />
                  <line x1="-26" y1="0" x2="26" y2="0" stroke={punjab ? "#e8b03c" : "#7a4e2c"} strokeWidth="4" />
                  <line x1="0" y1="-26" x2="0" y2="26" stroke={punjab ? "#e8b03c" : "#7a4e2c"} strokeWidth="4" />
                  <circle r="6" fill="#d8a642" />
                </g>
              </g>
            </g>

            {/* Foreground verge: swaying green sugarcane stalks in Punjab */}
            <rect y="832" width="1600" height="68" fill={punjab ? "#5a9c42" : "#8fa458"} />
            {punjab && [0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
              const sx = 1650 - (((scroll * 1.15) + i * 220) % 1840);
              return (
                <g key={i} transform={`translate(${num(sx)} 895)`} stroke="#3c7a2a" strokeWidth="5" fill="none">
                  <path d="M0 0 Q-8 -38 -22 -54" />
                  <path d="M8 0 Q14 -42 28 -56" />
                </g>
              );
            })}

            {s.pops.filter((p) => play - p.t0 < 1.1).map((p, i) => {
              const u = (play - p.t0) / 1.1;
              return (
                <text key={i} x={p.x} y={num(p.y - u * 55)} textAnchor="middle" fontSize="36" fontWeight="900"
                  fill={p.bad ? "#ff7a6a" : "#ffe26a"} stroke="#2a1608" strokeWidth="1.5" opacity={num(1 - u)} fontFamily="Inter, sans-serif">
                  {p.text}
                </text>
              );
            })}
          </GameFrame>
          <Countdown t={t} />
          {done && <div className="lf-count lf-over">Run complete! 📦 {s.delivered}</div>}
        </>
      )}
    </div>
  );
}
