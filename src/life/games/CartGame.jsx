// Tonga & Caravan Cart Run: steer a horse-drawn Lahori Tonga (in Punjab) or
// Ottoman wooden cart down a 3-lane road from the Serai/Adda to the Bazaar!
// Tap any lane (or press Up/Down / W/S) to change lanes, collect crates &
// bundles along the road, and dodge mud ruts, boulders and stray goats.
import { useEffect, useRef, useState } from "react";
import { lerp, num } from "../../anim/motion.js";
import { SHIFT_SECONDS } from "../rules.js";
import { Countdown, GameFrame, Hud, useGameClock } from "./Shell.jsx";

const LANES = [430, 585, 740];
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
          s.pops.push({ x: CART_X + 40, y: s.y - 70, t0: play, text: bonus > 1 ? `+${bonus} Streak!` : "+1 Parcel!" });
        } else {
          s.streak = 0;
          s.hits += 1;
          s.shake = 1;
          s.delivered = Math.max(0, s.delivered - 1);
          s.pops.push({ x: CART_X + 20, y: s.y - 70, t0: play, text: it.kind === "goat" ? "Baa! Dodged late!" : "Splash! -1", bad: true });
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
          <h2>{punjab ? "Lahori Tonga Run" : "Caravan Cart Run"}</h2>
          <ol>
            <li>Tap any of the <b>3 road lanes</b> (or press Up/Down keys) to steer your {punjab ? "tonga" : "horse cart"}.</li>
            <li>Pick up <b>parcels &amp; bales</b> along the road — 5 in a row starts a <b>×2 streak</b>!</li>
            <li>Steer clear of <b>mud ruts</b> and <b>stray goats</b> so you don&apos;t drop a crate.</li>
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
            unit="parcels"
            extra={s.streak >= 2 ? <span className="lf-hud-can">🔥 {s.streak} streak</span> : null}
          />
          <GameFrame svgRef={svgRef} onTap={tap} label={punjab ? "Lahori Tonga road" : "Caravan cart road"}>
            {/* Sky & distant horizon */}
            <rect width="1600" height="330" fill={punjab ? "#cbe8f8" : "#bfe0f5"} />
            {/* Fields along the road: golden yellow sarson in Punjab, wheat in Ottoman */}
            <rect y="230" width="1600" height="140" fill={punjab ? "#ecc832" : "#c8b464"} />
            <rect y="295" width="1600" height="65" fill={punjab ? "#6aa64c" : "#8fa458"} />
            {/* Scrolling roadside trees & milestones */}
            {[0, 1, 2, 3, 4, 5].map((i) => {
              const tx = 1680 - ((scroll + i * 320) % 1920);
              return (
                <g key={i} transform={`translate(${num(tx)} 285)`}>
                  <rect x="-8" y="-20" width="16" height="42" fill="#6a4828" />
                  <circle cy="-42" r={punjab ? "38" : "28"} fill={punjab ? "#4e8e3e" : "#5a9244"} />
                </g>
              );
            })}

            {/* The 3-lane dirt & brick trade road */}
            <rect y="355" width="1600" height="475" fill={punjab ? "#b97e58" : "#b89f74"} />
            <rect y="355" width="1600" height="14" fill="#7a5a3a" />
            <rect y="818" width="1600" height="16" fill="#7a5a3a" />
            {[508, 662].map((ly) => (
              <line key={ly} x1={num(-scroll)} y1={ly} x2="1900" y2={ly} stroke="#f3e2be" strokeWidth="5" strokeDasharray="36 36" opacity=".55" />
            ))}

            {/* Lane tap hints on the right edge */}
            {LANES.map((ly, idx) => (
              <g key={idx} transform={`translate(1535 ${ly})`} opacity={s.lane === idx ? "0.95" : "0.38"}>
                <circle r="24" fill={s.lane === idx ? "#2f6f50" : "#3a2410"} />
                <text y="8" textAnchor="middle" fontSize="22" fontWeight="900" fill="#fff8e8" fontFamily="Inter, sans-serif">{idx + 1}</text>
              </g>
            ))}

            {/* Road items (parcels, cotton/spice bales, mud puddles, goats) */}
            {s.items.map((it) => {
              const iy = LANES[it.lane];
              return (
                <g key={it.id} transform={`translate(${num(it.x)} ${iy})`}>
                  {it.kind === "crate" && (
                    <g>
                      <rect x="-34" y="-34" width="68" height="58" rx="10" fill="#c8833c" stroke="#6a3e18" strokeWidth="4" />
                      <path d="M-34 -6 H34 M0 -34 V24" stroke="#ffe49a" strokeWidth="5" />
                    </g>
                  )}
                  {it.kind === "bale" && (
                    <g>
                      <ellipse rx="38" ry="28" fill={punjab ? "#fffdf8" : "#d84a3a"} stroke="#7a5230" strokeWidth="4" />
                      <path d="M-24 -12 H24 M-26 10 H26" stroke="#c99b42" strokeWidth="4" />
                    </g>
                  )}
                  {it.kind === "mud" && (
                    <g>
                      <ellipse cy="10" rx="54" ry="22" fill="#5e4028" />
                      <ellipse cx="-8" cy="8" rx="36" ry="13" fill="#7a5638" />
                    </g>
                  )}
                  {it.kind === "goat" && (
                    <g>
                      <ellipse cy="-4" rx="28" ry="18" fill="#eee6d6" stroke="#6a5a48" strokeWidth="3" />
                      <circle cx="-26" cy="-18" r="12" fill="#eee6d6" stroke="#6a5a48" strokeWidth="3" />
                      <line x1="-16" y1="12" x2="-16" y2="28" stroke="#5a4a3a" strokeWidth="4" />
                      <line x1="14" y1="12" x2="14" y2="28" stroke="#5a4a3a" strokeWidth="4" />
                    </g>
                  )}
                </g>
              );
            })}

            {/* Player's Tonga (Punjab) or Caravan Cart (Ottoman) + trotting horse */}
            <g transform={`translate(${num(CART_X + (s.shake ? Math.sin(play * 50) * 8 : 0))} ${num(s.y)})`}>
              <ellipse cx="35" cy="36" rx="135" ry="20" fill="#0000002b" />
              {/* Shafts */}
              <line x1="-20" y1="2" x2="95" y2="4" stroke="#5c361e" strokeWidth="7" />
              {/* Trotting horse in front */}
              <g transform="translate(105 -8)">
                <line x1="-24" y1="18" x2={num(-24 + trot)} y2="44" stroke="#4a2a16" strokeWidth="7" strokeLinecap="round" />
                <line x1="-10" y1="18" x2={num(-10 - trot)} y2="44" stroke="#3a2010" strokeWidth="7" strokeLinecap="round" />
                <line x1="24" y1="18" x2={num(24 - trot)} y2="44" stroke="#4a2a16" strokeWidth="7" strokeLinecap="round" />
                <line x1="34" y1="18" x2={num(34 + trot)} y2="44" stroke="#3a2010" strokeWidth="7" strokeLinecap="round" />
                <rect x="-36" y="-12" width="76" height="34" rx="14" fill={ownsHorse ? "#6e3b1e" : "#8c5832"} />
                <path d="M26 -6 L52 -34 L72 -22 L44 8 Z" fill={ownsHorse ? "#6e3b1e" : "#8c5832"} />
                <rect x="-8" y="-14" width="24" height="10" rx="4" fill="#b8362a" />
              </g>
              {/* Cart / Lahori Tonga body + canopy */}
              <g transform="translate(-48 -12)">
                <rect x="-46" y="-18" width="92" height="36" rx="8" fill={punjab ? "#a63626" : "#7a4e2c"} stroke="#4a2a14" strokeWidth="3" />
                {punjab && (
                  <>
                    {/* Curved Lahori Tonga chhatri canopy! */}
                    <line x1="-34" y1="-18" x2="-34" y2="-68" stroke="#5c361e" strokeWidth="4" />
                    <line x1="34" y1="-18" x2="34" y2="-68" stroke="#5c361e" strokeWidth="4" />
                    <path d="M-48 -66 Q0 -92 48 -66 Z" fill="#c84230" stroke="#e8b848" strokeWidth="4" />
                  </>
                )}
                {/* Driver silhouette (faceless) */}
                <circle cx="14" cy="-38" r="11" fill="#e4c8a4" />
                <ellipse cx="14" cy="-47" rx="13" ry="7" fill={punjab ? "#e8a838" : "#b8282a"} />
                {/* Spoked wheel spinning */}
                <g transform={`translate(-6 22) rotate(${num(wheelRot)})`}>
                  <circle r="28" fill="none" stroke="#4a2a14" strokeWidth="7" />
                  <line x1="-26" y1="0" x2="26" y2="0" stroke="#7a4e2c" strokeWidth="4" />
                  <line x1="0" y1="-26" x2="0" y2="26" stroke="#7a4e2c" strokeWidth="4" />
                  <circle r="6" fill="#d8a642" />
                </g>
              </g>
            </g>

            <rect y="832" width="1600" height="68" fill={punjab ? "#6aa64c" : "#8fa458"} />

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
