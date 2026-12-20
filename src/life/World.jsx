// /life: the walk-around village of My Life, in simple low-poly 3D
// (three.js, drawn by Village3D.js). You move your character with the thumb
// stick (or WASD / arrow keys, or by tapping the ground), walk up to the
// palms, the oven, the stall, people and your pet, and press the big button
// to play. Built for a phone held sideways, full screen, also iPad and laptop.
// This file runs the game (moving, the pet, villagers, goals, popups) on the
// same flat map as before; the 3D view follows you from behind and above.
// Nobody has a face (only a soft light where it would be).
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { rng } from "../surprise/Kit.jsx";
import { clamp } from "../anim/motion.js";
import { BUILDINGS, JOBS, PETS, PET_WEAR, SEASONS, buildOpen } from "./rules.js";
import { skyNow } from "./Village.jsx";
import { startSound, step, stopSound } from "./sound.js";
import { createVillage } from "./Village3D.js";
import Trade from "./Trade.jsx";

const WW = 2700, WH = 1750;         // the whole village
const SPEED = 290;                  // walking speed, units per second
const REACH = 120;                  // how close you must be to use something

/* ---------- where everything stands ---------- */
// x, y = the front edge of a building on the ground; w = width, d = depth.
const SPOTS = {
  house: { x: 700, y: 560, w: 280, d: 150 },
  stable: { x: 1010, y: 560, w: 170, d: 110 },
  masjid: { x: 1330, y: 400, w: 330, d: 190 },
  stall: { x: 1880, y: 620, w: 220, d: 110 },
  oven: { x: 2190, y: 620, w: 170, d: 120 },
  school: { x: 1880, y: 1180, w: 290, d: 160 },
  library: { x: 2240, y: 1180, w: 240, d: 150 },
  madrasa: { x: 2300, y: 380, w: 260, d: 170 },
  inn: { x: 1700, y: 1520, w: 320, d: 170 },
  mill: { x: 950, y: 1500, w: 180, d: 130 },
  orchard: { x: 520, y: 1520, w: 300, d: 120 },
  channel: { x: 1060, y: 1080, w: 230, d: 60 },
};
const POND = { x: 1330, y: 830, rx: 240, ry: 120 };
const FIELD = { x0: 220, x1: 640, y0: 860, y1: 1260 };
const SQUARE = { x: 1010, y: 820 };    // where the village elder waits with today's choice
const FAIR = { x: 2420, y: 900 };
const BOARD = { x: 1600, y: 980 };
const GATE = { x: 120, y: 700 };
const CARAVAN = { x: 330, y: 560 };   // the caravan camp: trade with other towns

const LAMPS = [[420, 640], [860, 700], [1240, 650], [1620, 640], [2050, 690], [1300, 1040], [1500, 1250]];
const ROADS = [
  [`M${GATE.x} ${GATE.y} C600 720 900 700 ${SQUARE.x} ${SQUARE.y} S1500 680 1880 700 S2300 760 ${FAIR.x} ${FAIR.y}`, 90],
  [`M${SQUARE.x} ${SQUARE.y} C1100 1000 1500 1100 1880 1260 M1330 960 V1500`, 70],
  [`M${SPOTS.house.x} ${SPOTS.house.y} V700`, 60],
];
const MAP = { pond: POND, field: FIELD, square: SQUARE, fair: FAIR, board: BOARD, gate: GATE, caravan: CARAVAN, lamps: LAMPS, roads: ROADS };
const GREET = ["As-salamu alaykum!", "Wa alaykum as-salam!", "Nice day for the market.", "Have you fed your pet today?", "The dates look good this year."];

/* ---------- the map: things that block your way ---------- */
function blockers(b) {
  const out = [];
  const add = (k, pad = 0) => { const s = SPOTS[k]; out.push({ x0: s.x - s.w / 2 - pad, x1: s.x + s.w / 2 + pad, y0: s.y - s.d - 10, y1: s.y + 8 }); };
  add("house");
  if (b.masjid) add("masjid");
  if (b.school) add("school");
  if (b.library) add("library");
  if (b.inn) add("inn");
  if (b.madrasa) add("madrasa");
  if (b.mill) add("mill");
  if (b.oven) add("oven");
  if (b.stall) add("stall");
  return out;
}
function blocked(x, y, rects) {
  if (x < 60 || x > WW - 60 || y < 230 || y > WH - 40) return true;
  const dx = (x - POND.x) / (POND.rx + 10), dy = (y - POND.y) / (POND.ry + 10);
  if (dx * dx + dy * dy < 1) return true;
  return rects.some((r) => x > r.x0 && x < r.x1 && y > r.y0 && y < r.y1);
}

/* ---------- villagers walk between spots ---------- */
const STOPS = [[820, 680], [1150, 640], [1580, 700], [1880, 700], [2180, 720], [1600, 1060], [1900, 1290], [1100, 980], [900, 760], [2200, 1290], [1500, 1600], [700, 700]];
function folkAt(i, t) {
  const r = rng(i * 37 + 11);
  const order = Array.from({ length: 5 }, () => STOPS[Math.floor(r() * STOPS.length)]);
  // walk, pause, walk... one loop through the stops
  const legs = order.map((p, k) => [p, order[(k + 1) % order.length]]);
  const lens = legs.map(([a, c]) => Math.hypot(c[0] - a[0], c[1] - a[1]) / 70 + 4);
  const total = lens.reduce((a, c) => a + c, 0);
  let u = (t + r() * total) % total;
  for (let k = 0; k < legs.length; k++) {
    if (u < lens[k]) {
      const [a, c] = legs[k];
      const walkT = lens[k] - 4;
      const f = clamp(u / walkT);
      const moving = u < walkT;
      const d = { x: c[0] - a[0], y: c[1] - a[1] };
      const m = Math.hypot(d.x, d.y) || 1;
      let px = a[0] + d.x * f, py = a[1] + d.y * f;
      // walk round the pond, not through it
      const ex = (px - POND.x) / (POND.rx + 50), ey = (py - POND.y) / (POND.ry + 50), e = Math.hypot(ex, ey);
      if (e < 1) { px = POND.x + (ex / (e || 1)) * (POND.rx + 50); py = POND.y + (ey / (e || 1)) * (POND.ry + 50); }
      return { x: px, y: py, dir: moving ? { x: d.x / m, y: d.y / m } : { x: 0, y: 1 }, moving, phase: u * 9 };
    }
    u -= lens[k];
  }
  return { x: STOPS[0][0], y: STOPS[0][1], dir: { x: 0, y: 1 }, moving: false, phase: 0 };
}

/* ---------- the joystick ---------- */
function Stick({ vec }) {
  const base = useRef(null);
  const [knob, setKnob] = useState(null);
  const move = (e) => {
    const b = base.current;
    if (!b) return;
    const dx = e.clientX - b.x, dy = e.clientY - b.y;
    const m = Math.hypot(dx, dy), R = 56;
    const k = m > R ? R / m : 1;
    vec.current = { x: (dx * k) / R, y: (dy * k) / R };
    setKnob({ x: dx * k, y: dy * k, bx: b.x, by: b.y });
  };
  return (
    <div className="wd-stick-zone"
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); base.current = { x: e.clientX, y: e.clientY }; setKnob({ x: 0, y: 0, bx: e.clientX, by: e.clientY }); }}
      onPointerMove={(e) => { if (base.current) move(e); }}
      onPointerUp={() => { base.current = null; vec.current = { x: 0, y: 0 }; setKnob(null); }}
      onPointerCancel={() => { base.current = null; vec.current = { x: 0, y: 0 }; setKnob(null); }}>
      {knob ? (
        <div className="wd-stick" style={{ left: knob.bx, top: knob.by }}><span style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }} /></div>
      ) : <div className="wd-stick-hint"><span /></div>}
    </div>
  );
}


/* ---------- the world ---------- */
export default function World({ L, ui }) {
  const { game, events, setEvents, act, busy, err, setErr } = L;
  const { ChoiceModal, EventCard, BuildPanel, PetPanel, Modal, LegacyCard } = ui;
  const nav = useNavigate();
  const mountRef = useRef(null);
  const v3 = useRef(null);
  const [noGl, setNoGl] = useState(false);
  const [, setFrame] = useState(0);
  const st = useRef(null);
  if (!st.current) st.current = { x: SPOTS.house.x, y: SPOTS.house.y + 70, dir: { x: 0, y: 1 }, moving: false, phase: 0, pet: { x: SPOTS.house.x - 90, y: SPOTS.house.y + 90, dir: { x: 1, y: 0 }, moving: false, phase: 0 }, t: 0, dt: 0, folk: [], target: null, keys: {}, puffs: [] };
  const stick = useRef({ x: 0, y: 0 });
  const [sound, setSound] = useState(() => localStorage.getItem("deenhub_life_sound") !== "off");
  const soundOn = useRef(sound);
  soundOn.current = sound;
  useEffect(() => () => stopSound(), []);
  const wake = () => { if (soundOn.current) startSound(skyNow() === "night"); };
  const [panel, setPanel] = useState(null);
  const [choiceOpen, setChoiceOpen] = useState(false);
  const [after, setAfter] = useState(false);
  const [say, setSay] = useState(null);
  const [coinHelp, setCoinHelp] = useState(false);
  const [goalsOpen, setGoalsOpen] = useState(false);
  const [gain, setGain] = useState(null);
  useEffect(() => {
    const k = "deenhub_life_coins";
    const before = Number(sessionStorage.getItem(k));
    if (sessionStorage.getItem(k) !== null && game.coins > before) { setGain(game.coins - before); const id = setTimeout(() => setGain(null), 2600); sessionStorage.setItem(k, String(game.coins)); return () => clearTimeout(id); }
    sessionStorage.setItem(k, String(game.coins));
  }, [game.coins]);
  const [tut, setTut] = useState(() => !localStorage.getItem("deenhub_life_tut"));
  const sky = useMemo(() => (typeof location !== "undefined" && new URLSearchParams(location.search).get("sky")) || skyNow(), []);
  const night = sky === "night";
  const b = game.b || {};
  const rects = useMemo(() => blockers(b), [JSON.stringify(b)]); // eslint-disable-line react-hooks/exhaustive-deps

  /* things you can walk up to */
  const spots = useMemo(() => {
    const list = [];
    const can = (k) => !(b[k] > 0) && buildOpen(BUILDINGS[k], game.chapter, game.gen || 1);
    if (game.choice) list.push({ id: "choice", x: SQUARE.x, y: SQUARE.y + 10, icon: game.choice.big ? "⭐" : "💬", label: game.choice.big ? "A Big Decision" : "Talk", go: () => setChoiceOpen(true) });
    if (game.jobs.includes("farmer")) list.push({ id: "farmer", x: (FIELD.x0 + FIELD.x1) / 2, y: FIELD.y1 + 30, icon: "🌴", label: "Farm the palms", go: () => work("farmer") });
    if (game.jobs.includes("baker")) list.push({ id: "baker", x: SPOTS.oven.x, y: SPOTS.oven.y + 40, icon: "🍞", label: "Bake bread", go: () => work("baker") });
    if (game.jobs.includes("merchant")) list.push({ id: "merchant", x: SPOTS.stall.x, y: SPOTS.stall.y + 40, icon: "⚖️", label: "Sell at the stall", go: () => work("merchant") });
    list.push({ id: "house", x: SPOTS.house.x, y: SPOTS.house.y + 30, icon: "📔", label: "Your house", go: () => setPanel({ house: true }) });
    list.push({ id: "board", x: BOARD.x, y: BOARD.y + 20, icon: "🏆", label: "This week's towns", go: () => nav("/life/board") });
    list.push({ id: "caravan", x: CARAVAN.x, y: CARAVAN.y + 40, icon: "🐪", label: "Trade with towns", go: () => setPanel({ trade: true }) });
    list.push({ id: "gate", x: GATE.x + 40, y: GATE.y, icon: "🧭", label: "Visit friends", go: () => nav("/life/friends") });
    if (game.fair) list.push({ id: "fair", x: FAIR.x, y: FAIR.y + 40, icon: "🏁", label: `Race ${game.pet.name}`, go: () => (game.energy.left > 0 ? nav("/life/fair") : setErr("No energy left for the race today.")) });
    if (b.masjid) list.push({ id: "masjid", x: SPOTS.masjid.x, y: SPOTS.masjid.y + 30, icon: "🕌", label: "The masjid", go: () => setSay(game.mood.lines[0]) });
    if ((b.palms || 0) < BUILDINGS.palms.max) list.push({ id: "plant", x: FIELD.x1 + 40, y: FIELD.y0 + 60, icon: "🌱", label: "Plant a palm", go: () => setPanel({ build: "palms" }) });
    for (const k of ["stable", "masjid", "stall", "oven", "school", "library", "madrasa", "inn", "mill", "orchard", "channel"]) {
      if (can(k)) list.push({ id: `lot-${k}`, x: SPOTS[k].x, y: SPOTS[k].y + 20, icon: "🔨", label: `Build: ${BUILDINGS[k].label}`, go: () => setPanel({ build: k }), lot: k });
    }
    if (buildOpen(BUILDINGS.homes, game.chapter, game.gen || 1) && (b.homes || 0) < BUILDINGS.homes.max) list.push({ id: "homes", x: 2050, y: 330, icon: "🏡", label: "Build a home for a new family", go: () => setPanel({ build: "homes" }) });
    return list;
  }, [game, b]); // eslint-disable-line react-hooks/exhaustive-deps

  const work = useCallback((job) => {
    if (game.energy.left <= 0) { setErr("No energy left today. Finish a lesson in DeenNest for more, or come back tomorrow."); return; }
    nav(`/life/work/${job}`);
  }, [game.energy.left, nav, setErr]);

  const s = st.current;
  const petSpot = { id: "pet", x: s.pet.x, y: s.pet.y, icon: PETS[game.pet.kind].emoji, label: game.pet.name, go: () => setPanel({ pet: true }) };
  const all = [...spots, petSpot];
  let near = null, best = REACH;
  for (const p of spots) { const d = Math.hypot(p.x - s.x, p.y - s.y); if (d < best) { best = d; near = p; } }

  /* today's three goals, and where each one is */
  const today = game.today || {};
  const jobSpot = spots.find((p) => ["farmer", "baker", "merchant"].includes(p.id));
  const goals = [
    { id: "talked", done: today.talked, icon: "💬", label: game.choice?.big ? "Make the Big Decision" : "Talk to the elder", spot: spots.find((p) => p.id === "choice") },
    { id: "worked", done: today.worked, icon: "🌴", label: "Work one shift", spot: jobSpot },
    { id: "fed", done: today.fed, icon: PETS[game.pet.kind].emoji, label: `Feed ${game.pet.name}`, spot: petSpot },
  ];
  const nextGoal = goals.find((g) => !g.done && g.spot);
  const goTo = (g) => { if (!g.spot) return; if (g.id === "fed") { setPanel({ pet: true }); return; } s.target = { x: g.spot.x, y: g.spot.y, then: () => g.spot.go() }; };
  const modalOpen = !!(panel || choiceOpen || after || events.length || tut || coinHelp);
  const paused = useRef(false);
  paused.current = modalOpen;

  /* what the 3D view needs to know, updated on every render */
  const folkN = useRef(2);
  folkN.current = Math.min(10, 2 + Math.floor((game.pop || 6) / 3));
  const goalFar = nextGoal && nextGoal.id !== "fed" && Math.hypot(nextGoal.spot.x - s.x, nextGoal.spot.y - s.y) > 260;
  const scene = useRef({});
  scene.current = { look: game.look === "woman" ? "woman" : "man", petKind: game.pet.kind, wear: PET_WEAR[game.pet.wear]?.color || null, elder: !!game.choice, near, goal: goalFar ? nextGoal.spot : null };

  // start the 3D view once (and stop it when you leave)
  useEffect(() => {
    let v = null;
    try { v = createVillage(mountRef.current, MAP); } catch { setNoGl(true); return undefined; }
    v.setSky(sky);
    v3.current = v;
    return () => { v3.current = null; v.dispose(); };
  }, [sky]);

  // rebuild the town when something is built
  const lots = spots.filter((p) => p.lot).map((p) => ({ k: p.lot, label: BUILDINGS[p.lot].label }));
  const layout = { S: SPOTS, b, night, closed: !!game.closed, fair: !!game.fair, season: game.season || null, legacy: (game.legacy || []).map((w) => w.name), lots };
  const layoutKey = JSON.stringify(layout);
  useEffect(() => { v3.current?.setLayout({ ...layout, free: (x, y) => !blocked(x, y, rects) }); }, [layoutKey, noGl]); // eslint-disable-line react-hooks/exhaustive-deps

  /* the game loop */
  useEffect(() => {
    let raf = 0, last = performance.now();
    const down = (e) => { if (soundOn.current) startSound(skyNow() === "night"); s.keys[e.key.toLowerCase()] = true; if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(e.key.toLowerCase())) e.preventDefault(); };
    const up = (e) => { s.keys[e.key.toLowerCase()] = false; };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      s.t += dt;
      let vx = 0, vy = 0;
      if (!paused.current) {
        const k = s.keys;
        vx = (k.d || k.arrowright ? 1 : 0) - (k.a || k.arrowleft ? 1 : 0) + stick.current.x;
        vy = (k.s || k.arrowdown ? 1 : 0) - (k.w || k.arrowup ? 1 : 0) + stick.current.y;
        // "up" on the stick always walks away from the camera, however it is turned
        const yaw = v3.current ? v3.current.viewYaw() : 0;
        if (yaw) { const c = Math.cos(yaw), sn = Math.sin(yaw); [vx, vy] = [vx * c + vy * sn, -vx * sn + vy * c]; }
        if (k.q) v3.current?.orbit(-dt * 220, 0);
        if (k.e) v3.current?.orbit(dt * 220, 0);
        if (vx || vy) s.target = null;
        else if (s.target) {
          const dx = s.target.x - s.x, dy = s.target.y - s.y, m = Math.hypot(dx, dy);
          if (m < 14) { const tg = s.target; s.target = null; if (tg.then) tg.then(); }
          else { vx = dx / m; vy = dy / m; }
        }
      }
      const m = Math.hypot(vx, vy);
      if (m > 1) { vx /= m; vy /= m; }
      s.moving = m > 0.08;
      if (s.moving) {
        const nx = s.x + vx * SPEED * dt, ny = s.y + vy * SPEED * dt;
        let moved = false;
        if (!blocked(nx, s.y, rects)) { s.x = nx; moved = true; }
        if (!blocked(s.x, ny, rects)) { s.y = ny; moved = true; }
        if (!moved && s.target) s.target = null;
        s.dir = { x: vx, y: vy };
        s.phase += dt * 11 * Math.min(1, m);
        if (Math.floor(s.phase / Math.PI) !== Math.floor((s.phase - dt * 11) / Math.PI)) { s.puffs.push({ x: s.x, y: s.y, t: s.t }); if (soundOn.current) step(); }
      }
      s.puffs = s.puffs.filter((p) => s.t - p.t < 0.7);
      // the pet follows a little behind
      const p = s.pet;
      const behind = { x: s.x - (s.dir.x || 0) * 90 - 40, y: s.y - (s.dir.y || 0) * 50 + 20 };
      const pdx = behind.x - p.x, pdy = behind.y - p.y, pm = Math.hypot(pdx, pdy);
      p.moving = pm > 30;
      if (p.moving) {
        const sp = Math.min(SPEED * 1.05, pm * 2.2) * dt;
        const nx = p.x + (pdx / pm) * sp, ny = p.y + (pdy / pm) * sp;
        if (!blocked(nx, p.y, rects)) p.x = nx;
        if (!blocked(p.x, ny, rects)) p.y = ny;
        p.dir = { x: pdx / pm, y: pdy / pm };
        p.phase += dt * 9;
      }
      // villagers walking about
      s.folk = Array.from({ length: folkN.current }, (_, i) => ({ ...folkAt(i, s.t), kid: i % 4 === 3 }));
      s.dt = dt;
      const v = v3.current;
      if (v) {
        const sc = scene.current;
        v.frame({ t: s.t, dt, me: s, pet: s.pet, folk: s.folk, look: sc.look, petKind: sc.petKind, wear: sc.wear, elder: sc.elder, near: sc.near, goal: sc.goal, puffs: s.puffs });
      }
      setFrame((f) => (f + 1) % 1e6);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); };
  }, [rects, s]);

  // Space / Enter uses what is near.
  useEffect(() => {
    const h = (e) => { if ((e.key === " " || e.key === "Enter") && !paused.current && near) { e.preventDefault(); near.go(); } };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  });

  // Drag to turn the view (up/down tilts it), pinch or scroll to zoom.
  // A short tap without dragging walks you there.
  const touches = useRef(new Map());
  const drag = useRef(null);
  const [viewMoved, setViewMoved] = useState(false);
  const pDown = (e) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (touches.current.size === 1) drag.current = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false, pinch: 0 };
    else if (drag.current) { drag.current.moved = true; drag.current.pinch = pinchDist(); }
  };
  const pinchDist = () => { const [a, c] = [...touches.current.values()]; return a && c ? Math.hypot(a.x - c.x, a.y - c.y) : 0; };
  const pMove = (e) => {
    const d = drag.current;
    if (!d || !touches.current.has(e.pointerId)) return;
    touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const v = v3.current;
    if (!v) return;
    if (touches.current.size >= 2) {
      const pd = pinchDist();
      if (d.pinch && pd) v.zoomBy(d.pinch / pd);
      d.pinch = pd;
      setViewMoved(true);
      return;
    }
    if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 10) return;
    d.moved = true;
    v.orbit(e.clientX - d.x, e.clientY - d.y);
    d.x = e.clientX; d.y = e.clientY;
    setViewMoved(true);
  };
  const pUp = (e) => {
    const d = drag.current;
    touches.current.delete(e.pointerId);
    if (touches.current.size === 0) { drag.current = null; if (d && !d.moved) tap(e); }
  };
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return undefined;
    const wheel = (e) => { e.preventDefault(); v3.current?.zoomBy(e.deltaY > 0 ? 1.08 : 1 / 1.08); setViewMoved(true); };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, []);
  const resetView = () => { v3.current?.resetView(); setViewMoved(false); };

  // Tap the ground to walk there; tap something to walk to it and use it.
  const tap = (e) => {
    const v = v3.current;
    if (paused.current || !v) return;
    const w = v.toMap(e.clientX, e.clientY);
    if (!w) return;
    // a tap on (or just above) something walks you to it and uses it
    const r = mountRef.current.getBoundingClientRect();
    let hit = null, hb = 60;
    for (const p of all) {
      for (const h of [0.2, 1]) {
        const q = v.project(p.x, p.y, h);
        const d = Math.hypot(q.x - (e.clientX - r.left), q.y - (e.clientY - r.top));
        if (d < hb) { hb = d; hit = p; }
      }
    }
    if (hit) s.target = { x: hit.x, y: hit.y + 30, then: () => hit.go() };
    else s.target = { x: w.x, y: w.y };
  };

  // events (results of earlier choices) shown one by one
  const showable = events.filter((x) => !["work", "build", "pet", "trade"].includes(x.kind));
  const ev = events[0];
  useEffect(() => { if (ev && !showable.includes(ev)) setEvents((q) => q.slice(1)); });
  const pick = async (i) => {
    const d = await act("choose", { id: game.choice.id, option: i });
    if (d) { setChoiceOpen(false); setAfter(true); setEvents((q) => q.filter((x) => x.kind !== "choice")); }
  };
  useEffect(() => { if (!say) return undefined; const id = setTimeout(() => setSay(null), 3500); return () => clearTimeout(id); }, [say]);

  const full = () => {
    const el = document.documentElement;
    const p = el.requestFullscreen ? el.requestFullscreen() : null;
    Promise.resolve(p).then(() => screen.orientation?.lock?.("landscape")).catch(() => {});
  };


  /* words and bubbles over the 3D view */
  const v = v3.current;
  const t = s.t;
  const season = game.season;
  const nearPt = v && near ? v.project(near.x, near.y, 2.3) : null;
  const greet = [...GREET.slice(0, 2), ...(game.mood?.lines || []), ...GREET.slice(2)];
  // only the closest villager greets you, and not while the big button points at someone right there
  let closest = null, cd = 110;
  s.folk.forEach((f, i) => { const d = Math.hypot(f.x - s.x, f.y - s.y); if (d < cd && !(near && Math.hypot(f.x - near.x, f.y - near.y) < 90)) { cd = d; closest = { f, i }; } });
  const bubbles = v && closest ? [{ i: closest.i, p: v.project(closest.f.x, closest.f.y, 1.75), text: (greet[(closest.i + Math.floor(t / 6)) % greet.length] || "").slice(0, 40) }].filter((x) => x.p.on) : [];

  return (
    <div className="wd-root" onPointerDownCapture={wake} onContextMenu={(e) => e.preventDefault()}>
      <div ref={mountRef} className="wd-3d" onPointerDown={pDown} onPointerMove={pMove} onPointerUp={pUp} onPointerCancel={(e) => { touches.current.delete(e.pointerId); if (!touches.current.size) drag.current = null; }} role="application" aria-label={`The village of ${game.town}. Walk with the arrow keys or the stick. Drag to turn the view, Q and E turn it too.`} />
      {noGl && <div className="wd-say err">Your browser can't show 3D right now. Try Chrome or Safari, or turn on hardware acceleration.</div>}
      <div className={"wd-vig" + (night ? " night" : "")} aria-hidden="true" />
      {bubbles.map((bb) => <div key={bb.i} className="wd-bubble" style={{ transform: `translate(${Math.round(bb.p.x)}px, ${Math.round(bb.p.y)}px)` }}>{bb.text}</div>)}
      {nearPt?.on && <div className="wd-near" style={{ transform: `translate(${Math.round(nearPt.x)}px, ${Math.round(nearPt.y + Math.sin(t * 4) * 5)}px)` }} aria-hidden="true">{near.icon}</div>}
      {(season === "ramadan" || season === "eid") && <span className="sr-only">{SEASONS[season].label}</span>}

      {/* top bar */}
      <div className="wd-top">
        <button type="button" className="wd-chip" onClick={() => nav("/home")} aria-label="Leave the game">✕</button>
        <div className="wd-name"><b>{game.town}</b><small>Day {game.g}{game.gen > 1 ? ` · Generation ${game.gen}` : ""}</small></div>
        <button type="button" className="wd-chip gold" onClick={() => setCoinHelp(true)} aria-label={`${game.coins} coins. How do I earn more?`}>🪙 {game.coins} <small className="wd-q">?</small></button>
        {gain && <span className="wd-gain" aria-live="polite">+{gain} 🪙</span>}
        <span className="wd-chip" aria-label={`${game.energy.left} energy left`}>⚡ {game.energy.left}</span>
        {season && <span className="wd-chip">{SEASONS[season].emoji} {SEASONS[season].label}</span>}
        <button type="button" className="wd-chip" onClick={() => setPanel({ pet: true })} aria-label={`Your pet ${game.pet.name}`}>{PETS[game.pet.kind].emoji} {game.pet.name}</button>
        <span className="wd-grow" />
        <button type="button" className="wd-chip" onClick={() => nav("/life/journal")}>📔 Journal</button>
        <button type="button" className="wd-chip" onClick={() => { const v = !sound; setSound(v); localStorage.setItem("deenhub_life_sound", v ? "on" : "off"); if (v) startSound(skyNow() === "night"); else stopSound(); }} aria-label={sound ? "Sound off" : "Sound on"}>{sound ? "🔊" : "🔈"}</button>
        <button type="button" className="wd-chip" onClick={full} aria-label="Full screen">⛶</button>
      </div>
      <div className="wd-view">
        {viewMoved && <button type="button" className="wd-chip" onClick={resetView}>🎥 Reset view</button>}
      </div>
      {say && <div className="wd-say">{say}</div>}
      {err && !panel && <div className="wd-say err" onClick={() => setErr("")}>{err}</div>}

      {/* controls */}
      <Stick vec={stick} />
      <button type="button" className={"wd-act" + (near ? " on" : "")} disabled={!near} onClick={() => near?.go()}>
        <span>{near ? near.icon : "✋"}</span>
        <small>{near ? near.label : "Walk up to something"}</small>
      </button>
      {false && <div className="wd-hint">💬 Someone is waiting for you at the village square</div>}

      {!goalsOpen ? <button type="button" className="wd-chip wd-goals-chip" onClick={() => setGoalsOpen(true)}>🎯 {goals.filter((g) => g.done).length}/3{goals.every((g) => g.done) && !today.claimed ? " 🎁" : ""}</button> :
      <div className="wd-goals" aria-label="Today's goals">
        <b onClick={() => setGoalsOpen(false)} style={{ cursor: "pointer" }}>🎯 Today ▾</b>
        {goals.map((g) => <button type="button" key={g.id} className={"wd-goal" + (g.done ? " done" : "")} disabled={g.done || !g.spot} onClick={() => goTo(g)}><span>{g.done ? "✅" : g.icon}</span>{g.label}</button>)}
        {today.claimed ? <span className="wd-goal done"><span>🔥</span>{today.streak} day{today.streak === 1 ? "" : "s"} in a row</span>
          : goals.every((g) => g.done) ? <button type="button" className="wd-claim" disabled={busy} onClick={() => act("daily", {})}>🎁 Collect +{today.reward} 🪙</button>
          : <small className="wd-goal-note">All 3 = +{today.reward || 5} 🪙{today.streak ? ` · 🔥 ${today.streak}` : ""}</small>}
      </div>}

      {tut && !events.length && (
        <div className="wd-tut" onClick={() => { setTut(false); localStorage.setItem("deenhub_life_tut", "1"); }}>
          <div>
            <h2>Welcome to {game.town}!</h2>
            <p>🕹️ Move with the stick on the left (or the arrow keys), or tap where you want to go.</p>
            <p>✨ Walk up to the palms, the oven, the stall, people and your pet. Press the big button to use them.</p>
            <p>💬 Someone with a <b>!</b> over their head has a choice for you today.</p>
            <p>🎥 Drag the picture to turn the view, pinch or scroll to zoom (Q and E on a keyboard).</p>
            <p>🐪 The caravan camp next to your house trades with other towns.</p>
            <p className="wd-works">📱 💻 Works on phone, iPad and laptop. On a laptop use the arrow keys or WASD, and Space to use things.</p>
            <button type="button" className="btn btn-primary">Let's go</button>
          </div>
        </div>
      )}
      {coinHelp && (
        <Modal onClose={() => setCoinHelp(false)}>
          <h2>🪙 How to earn coins</h2>
          <div className="wd-house wd-earn">
            {goals[1].spot ? <button type="button" className="wd-row" onClick={() => { setCoinHelp(false); goTo(goals[1]); }}><span>🌴</span><span><b>Work a shift</b> (best way): walk to the palms{game.jobs.includes("baker") ? ", the oven" : ""}{game.jobs.includes("merchant") ? " or the stall" : ""} and press the big button. The better you play, the more you earn: about 12 to 45 coins. Tap here to walk there.</span></button> : null}
            <div className="wd-row"><span>🏗️</span><span><b>Build to earn more each shift.</b> Every palm adds +1 to the farm, an orchard +2, an oven +4, a mill +3, a stall or inn more for selling.</span></div>
            <div className="wd-row"><span>🎯</span><span><b>Finish today's 3 goals</b> (top left) for +{today.reward || 5} coins. Do it every day for a streak: up to +10.</span></div>
            <div className="wd-row"><span>🐪</span><span><b>Trade with other towns.</b> Your shifts fill your storeroom with dates, bread and fruit. At the caravan camp (left of your house), send your caravan to a town (⚡1) and sell what they need, buy what they make cheaply.</span></div>
            <div className="wd-row"><span>🏁</span><span><b>The fair</b> comes every 7th day. Race {game.pet.name}: a happy, well-fed pet runs faster.</span></div>
            <div className="wd-row"><span>🤝</span><span><b>Your good name.</b> People pay and help more when they trust you. Some choices pay more today, but think about later.</span></div>
          </div>
          <details className="lf-energy-help"><summary>⚡ Out of energy?</summary><p>You get 3 actions a day. Each real lesson you finish in DeenNest today adds 1 more, up to 3 extra: pass an Academy lesson, read a Quran page properly, or watch a Sins video and answer its questions.</p></details>
        </Modal>
      )}
      <div className="wd-rotate"><div className="wd-phone" /><p>Turn your phone sideways to play</p></div>

      {ev && showable.includes(ev) && !choiceOpen && <EventCard ev={ev} left={showable.length - 1} onNext={() => setEvents((q) => q.slice(1))} />}
      {choiceOpen && game.choice && <ChoiceModal choice={game.choice} busy={busy} onPick={pick} onClose={() => setChoiceOpen(false)} />}
      {after && !ev && (
        <Modal onClose={() => setAfter(false)}>
          <div className="lf-event">
            <p className="lf-event-icon" aria-hidden="true">✍️</p>
            <h2>Your choice is made</h2>
            <p className="lf-event-text">Life goes on. What comes of it, you'll see.</p>
            <button type="button" className="btn btn-primary" onClick={() => setAfter(false)}>OK</button>
          </div>
        </Modal>
      )}
      {panel?.build !== undefined && <BuildPanel game={game} act={async (...a) => { const d = await act(...a); if (d) setPanel(null); }} busy={busy} focus={panel.build} onClose={() => { setPanel(null); setErr(""); }} />}
      {panel?.house && (
        <Modal onClose={() => setPanel(null)}>
          <h2>🏠 Your house</h2>
          <p className="small muted">Chapter {game.chapter}: {game.choicesMade} of {game.choicesTotal} choices made · +30 XP when the chapter ends</p>
          {game.lifeDone && <LegacyCard game={game} act={act} busy={busy} err={err} />}
          <div className="wd-house">
            <button type="button" className="wd-row" onClick={() => setPanel({ build: "house" })}><span>🔨</span>Make your house bigger</button>
            <button type="button" className="wd-row" onClick={() => nav("/life/journal")}><span>📔</span>Your journal and this week's reflection</button>
            <button type="button" className="wd-row" onClick={() => nav("/life/board")}><span>🏆</span>This week's towns</button>
            <button type="button" className="wd-row" onClick={() => nav("/life/friends")}><span>🧭</span>Visit friends' towns</button>
            <button type="button" className="wd-row" onClick={() => setPanel({ trade: true })}><span>🐪</span>Trade with other towns</button>
          </div>
          <details className="lf-energy-help"><summary>⚡ How do I get more energy?</summary><p>You get 3 actions a day. Each real lesson you finish in DeenNest today adds 1 more, up to 3 extra: pass an Academy lesson, read a Quran page properly, or watch a Sins video and answer its questions. Salah and dhikr never give energy.</p></details>
        </Modal>
      )}
      {panel?.trade && <Trade game={game} act={act} busy={busy} err={err} setErr={setErr} onClose={() => { setPanel(null); setErr(""); }} Modal={Modal} />}
      {panel?.pet && <PetPanel game={game} act={act} busy={busy} onClose={() => { setPanel(null); setErr(""); }} />}
      {panel && err && <div className="lf-toast">{err}</div>}
      <span className="sr-only">{JOBS.farmer.label}</span>
    </div>
  );
}
