// The frame every job game runs in: how to play, 3-2-1, the timer, and the
// end card. The game itself is a function of the clock (seconds since the
// start) and keeps its own state in a ref, mutated on taps and each frame.
import { useEffect, useRef, useState } from "react";
import { Defs } from "../../surprise/Kit.jsx";

// A game clock: seconds since `running` turned true, one render per frame.
export function useGameClock(running) {
  const [t, setT] = useState(0);
  const start = useRef(0);
  useEffect(() => {
    if (!running) return undefined;
    let raf = 0;
    start.current = performance.now();
    const loop = (now) => { setT((now - start.current) / 1000); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [running]);
  return running ? t : 0;
}

// SVG point from a pointer event (for taps on the game board).
export function svgPoint(e, svg) {
  const pt = svg.createSVGPoint();
  pt.x = e.clientX; pt.y = e.clientY;
  return pt.matrixTransform(svg.getScreenCTM().inverse());
}

export function GameFrame({ children, svgRef, onTap, label }) {
  return (
    <svg ref={svgRef} viewBox="0 0 1600 900" className="lf-game-svg" role="application" aria-label={label}
      onPointerDown={(e) => { if (svgRef.current) onTap?.(svgPoint(e, svgRef.current), e); }}>
      <Defs />
      {children}
    </svg>
  );
}

export function Hud({ left, score, unit, extra }) {
  return (
    <div className="lf-hud">
      <span className="lf-hud-time" style={{ "--k": Math.max(0, left) }}>⏱ {Math.ceil(Math.max(0, left))}s</span>
      <span className="lf-hud-score">{score} {unit}</span>
      {extra}
    </div>
  );
}

export function Intro({ title, emoji, steps, onStart, busy }) {
  return (
    <div className="lf-game-intro">
      <p className="lf-game-emoji" aria-hidden="true">{emoji}</p>
      <h2>{title}</h2>
      <ol>{steps.map((s) => <li key={s}>{s}</li>)}</ol>
      <button type="button" className="btn btn-primary lf-big" onClick={onStart} disabled={busy}>Start the shift</button>
      <p className="small muted">A shift tires you a little (if you're tired, you still practise the skill).</p>
    </div>
  );
}

export function Countdown({ t }) {
  const n = 3 - Math.floor(t);
  if (n <= 0) return null;
  return <div className="lf-count" key={n}>{n}</div>;
}
