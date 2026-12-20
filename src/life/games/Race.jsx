// The village fair: a pet race. Tap (or press the space bar) as fast as you
// can to cheer your pet on; the cheering fades, so keep going. A happy,
// well-fed pet gets a small head start. Rivals are the same kind as yours.
import { useEffect, useRef, useState } from "react";
import { Sky, Sun } from "../../surprise/Kit.jsx";
import { Clouds } from "../../surprise/Stage.jsx";
import { num } from "../../anim/motion.js";
import { PetFigure } from "../Pet.jsx";
import { Countdown, GameFrame, useGameClock } from "./Shell.jsx";

const START = 160, FINISH = 1440;
const LANES = [500, 610, 720, 830];
const RIVALS = [["Barq", "red"], ["Sahm", "blue"], ["Riyah", "green"]];

function fresh(joy) {
  return {
    me: { x: START + (joy / 100) * 60, v: 0 },
    rivals: RIVALS.map((_, i) => ({ x: START, v: 0, ph: i * 2.1, base: 150 + i * 9 })),
    last: 3, taps: 0, finished: [], place: null,
  };
}

export default function RaceGame({ pet, onDone }) {
  const [running, setRunning] = useState(false);
  const t = useGameClock(running);
  const svgRef = useRef(null);
  const g = useRef(fresh(pet?.joy ?? 70));
  const s = g.current;
  const play = Math.max(0, t - 3);
  const done = s.place != null;
  if (running && t >= 3 && !done) {
    const dt = Math.min(0.06, play - s.last);
    s.last = play;
    s.me.v *= Math.exp(-1.7 * dt);
    s.me.x += s.me.v * dt;
    s.rivals.forEach((r, i) => {
      if (r.x >= FINISH) return;
      r.v = r.base + Math.sin(play * (0.9 + i * 0.3) + r.ph) * 45 + (Math.sin(play * 2.7 + i) > 0.85 ? 80 : 0);
      r.x = Math.min(FINISH, r.x + r.v * dt);
      if (r.x >= FINISH && !s.finished.includes(i)) s.finished.push(i);
    });
    if (s.me.x >= FINISH || play > 25) {
      s.place = s.me.x >= FINISH ? 1 + s.finished.length : 1 + s.rivals.filter((r) => r.x > s.me.x).length;
      setTimeout(() => onDone(s.place), 1400);
    }
  }
  const cheer = () => { if (running && t >= 3 && !done) { s.me.v = Math.min(330, s.me.v + 46); s.taps += 1; } };
  useEffect(() => {
    const key = (e) => { if (e.code === "Space") { e.preventDefault(); cheer(); } };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });

  const fly = pet?.kind === "falcon";
  const racer = (p, x, v, lane, key, name) => (
    <g key={key}>
      <PetFigure pet={p} x={x} y={LANES[lane]} t={play} s={0.62} mv={{ x, dist: x, v, dir: 1, fly }} />
      <text x={num(x)} y={LANES[lane] + 36} textAnchor="middle" fontSize="22" fontWeight="800" fill="#4a2a10" fontFamily="Inter, sans-serif">{name}</text>
    </g>
  );
  return (
    <div className="lf-game">
      {!running ? (
        <div className="lf-game-intro">
          <p className="lf-game-emoji" aria-hidden="true">🏁</p>
          <h2>The fair: {pet?.name}'s race</h2>
          <ol>
            <li>When it says Go, tap the big Cheer button as fast as you can (or press the space bar).</li>
            <li>Your cheering fades, so keep tapping all the way to the line.</li>
            <li>A well-fed, happy pet gets a little head start.</li>
          </ol>
          <button type="button" className="btn btn-primary lf-big" onClick={() => { g.current = fresh(pet?.joy ?? 70); setRunning(true); }}>To the starting line</button>
          <p className="small muted">The race uses 1 energy. Prizes: 30, 18, 10 or 4 coins.</p>
        </div>
      ) : (
        <>
          <GameFrame svgRef={svgRef} onTap={cheer} label="Pet race">
            <Sky kind="day" />
            <Sun x={300} y={130} r={46} />
            <Clouds t={t} o={0.7} />
            {/* crowd and bunting */}
            <rect y="300" width="1600" height="140" fill="#c9a074" />
            {Array.from({ length: 40 }, (_, i) => <g key={i} transform={`translate(${20 + i * 40} ${370 + (i % 2) * 14 + Math.sin(t * 6 + i) * (done ? 6 : 2)})`}><rect x="-12" y="-30" width="24" height="44" rx="12" fill={["#e8dcc4", "#7a5a6a", "#3f5a6a", "#c9b48e", "#6a5a4a"][i % 5]} /><circle cy="-38" r="10" fill="#fff1cf" opacity=".9" /></g>)}
            <path d="M0 300 Q800 360 1600 300" stroke="#5a3a1a" strokeWidth="3" fill="none" />
            {Array.from({ length: 30 }, (_, i) => { const x = i * 55; const y = 300 + Math.sin((x / 1600) * Math.PI) * 30; return <path key={i} d={`M${x} ${y} l14 30 l14 -30 Z`} fill={["#c84a3a", "#e8c060", "#3a8a5a", "#3a6ab0"][i % 4]} />; })}
            <rect y="440" width="1600" height="460" fill="#e4c38c" />
            {LANES.map((y, i) => <path key={i} d={`M0 ${y + 50} H1600`} stroke="#c9a070" strokeWidth="4" strokeDasharray="30 20" />)}
            <rect x={FINISH} y="440" width="20" height="460" fill="url(#lf-check)" />
            <defs><pattern id="lf-check" width="20" height="40" patternUnits="userSpaceOnUse"><rect width="10" height="20" fill="#222" /><rect x="10" y="20" width="10" height="20" fill="#222" /><rect x="10" width="10" height="20" fill="#fff" /><rect y="20" width="10" height="20" fill="#fff" /></pattern></defs>
            {s.rivals.map((r, i) => racer({ ...pet, wear: RIVALS[i][1], name: RIVALS[i][0] }, r.x, r.v, i + 1, i, RIVALS[i][0]))}
            {racer(pet, s.me.x, s.me.v, 0, "me", `⭐ ${pet?.name}`)}
          </GameFrame>
          {!done && t >= 3 && <button type="button" className="lf-cheer" onPointerDown={(e) => { e.preventDefault(); cheer(); }}>Cheer! 📣</button>}
          <Countdown t={t} />
          {t >= 3 && t < 3.8 && <div className="lf-count">Go!</div>}
          {done && <div className="lf-count lf-over">{["🥇 1st!", "🥈 2nd!", "🥉 3rd!", "4th"][s.place - 1]}</div>}
        </>
      )}
    </div>
  );
}
