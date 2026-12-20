// /life: the 1850s Ottoman town in low-poly 3D (drawn by Village3D.js).
// Move with the thumb stick, WASD / arrow keys, or tap the ground; drag to
// turn/tilt the camera and pinch or scroll to zoom. Walk up to your plot,
// the bakery, the covered bazaar, the masjid, the caravanserai, the konak
// and the people of the town. Nobody has a face (only a soft light).
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../state/auth.jsx";
import { rng } from "../surprise/Kit.jsx";
import { clamp } from "../anim/motion.js";
import {
  CROPS, CROP_KEYS, FAMILIES, FARM_TIRE, HORSE_COST, HOUSES, JOBS, LESSON_STAMINA,
  MAHR, MARRY_KNOW, MONEY, PEOPLE, PEOPLE_KEYS, SEASONS, SKILLS, WEDDING_FEAST,
  bedState, clockText, gameClock, msUntilMin, nextPrayer, prayerNow, skillNext, skyOf,
} from "./rules.js";
import { startSound, step, stopSound } from "./sound.js";
import { createVillage } from "./Village3D.js";

const WW = 2700, WH = 1750;
const WALK_SPEED = 285;
const RIDE_SPEED = 440;
const REACH = 135;

/* ---------- where every building stands in the Ottoman town ---------- */
export const SPOTS = {
  neighbour: { x: 300, y: 560, w: 190, d: 120 },
  house:     { x: 580, y: 560, w: 260, d: 150 },
  widow:     { x: 340, y: 1380, w: 190, d: 120 },
  masjid:    { x: 1350, y: 460, w: 360, d: 220 },
  fountain:  { x: 1120, y: 770, w: 140, d: 90 },
  mektep:    { x: 1120, y: 1240, w: 250, d: 140 },
  konak:     { x: 1920, y: 430, w: 310, d: 170 },
  grain:     { x: 1640, y: 880, w: 150, d: 100 },
  bazaar:    { x: 1960, y: 860, w: 420, d: 150 },
  bakery:    { x: 2380, y: 860, w: 210, d: 130 },
  smithy:    { x: 2320, y: 1260, w: 200, d: 130 },
  khan:      { x: 1780, y: 1460, w: 380, d: 210 },
  horses:    { x: 2260, y: 1470, w: 250, d: 140 },
};
const FIELD = { x0: 260, x1: 720, y0: 840, y1: 1120 };
const SQUARE = { x: 1350, y: 720 };

const LAMPS = [[440, 650], [790, 680], [1140, 650], [1540, 650], [1920, 640], [1680, 960], [2180, 960], [1420, 1180], [1780, 1520]];
const ROADS = [
  [`M120 680 C500 690 950 700 ${SQUARE.x} ${SQUARE.y} S1950 930 2560 930`, 88],
  [`M${SQUARE.x} ${SQUARE.y} C1420 980 1560 1240 1780 1530`, 76],
  [`M580 570 V830 M1920 450 V700 M1120 820 V1260 M2320 930 V1480`, 62],
];
const HOUSES_ROW = [
  [240, 290, 150, 2, "#efe6d2"], [430, 285, 140, 1, "#e8dcc4"], [860, 310, 160, 2, "#f2ead8"],
  [1040, 300, 145, 2, "#e6d8be"], [1630, 300, 150, 1, "#efe6d2"], [2240, 310, 160, 2, "#f0e4cc"],
  [2440, 320, 150, 2, "#e6d8be"], [860, 1420, 155, 1, "#efe6d2"], [1380, 1460, 160, 2, "#e8dcc4"],
];
const TREES = [
  ["c", 1150, 380, 1.1], ["c", 1555, 380, 1.15], ["pl", 1220, 620, 1.05], ["pl", 1540, 640, 0.95],
  ["p", 180, 500, 1.1], ["p", 210, 920, 1.0], ["p", 780, 1020, 1.05], ["p", 2560, 640, 1.15],
  ["p", 2540, 1120, 1.05], ["pl", 1740, 520, 0.95], ["c", 2100, 390, 1.05], ["pl", 920, 960, 0.9],
  ["b", 460, 810, 0.9], ["b", 740, 810, 0.85], ["b", 1260, 1280, 0.9], ["b", 2060, 1490, 0.9],
];
const MAP = { square: SQUARE, field: FIELD, lamps: LAMPS, roads: ROADS, houses: HOUSES_ROW, trees: TREES };

// Where each named townsperson stands so you can always find them.
const NPC_POS = {
  muhtar:  { x: 1860, y: 605 },
  rival:   { x: 1985, y: 605 },
  imam:    { x: 1470, y: 530 },
  baker:   { x: 2380, y: 915 },
  cloth:   { x: 1960, y: 925 },
  grain:   { x: 1640, y: 930 },
  khanci:  { x: 1780, y: 1515 },
  horse:   { x: 2220, y: 1525 },
  smith:   { x: 2320, y: 1315 },
  teacher: { x: 1120, y: 1295 },
  midwife: { x: 1135, y: 835 },
  widow:   { x: 340, y: 1430 },
  farmer:  { x: 300, y: 615 },
};

const LINES = {
  muhtar:  "Keep your word and look after your street. A town remembers everything.",
  imam:    "As-salamu alaykum. When the call comes, join us in the courtyard — that's how neighbours stay brothers.",
  baker:   "Hot loaves since Fajr! Whenever you want a shift at the oven, step right up.",
  cloth:   "Caravans from Aleppo brought fine cloth yesterday. Come help at the stall when you're ready.",
  grain:   "Bring me onions, chickpeas or wheat from your plot. Honest weight, honest kuruş.",
  khanci:  "Travellers come and go through this khan every day. Once you own a horse, I always need goods carted.",
  horse:   "A good Anatolian horse costs 800 kuruş and carries you twice as fast.",
  smith:   "Iron doesn't lie, friend. Strike it straight while it's glowing.",
  teacher: "The children are learning Surat al-Fatiha today. May Allah bless those who care for the mektep.",
  midwife: "Drink clean water from the çeşme and rest when your arms ache.",
  widow:   "May Allah reward every neighbour who checks on our street.",
  farmer:  "Turn the soil well and harvest on time — leave a ripe bed two days and it spoils!",
  rival:   "Running a town takes wealth and connections, my friend. Remember that on voting day.",
};
const GREET = ["As-salamu alaykum!", "Wa alaykum as-salam!", "Fine weather over the hills.", "Fresh bread at Hasan Usta's fırın!", "Have you checked your plot?"];

/* ---------- collision map ---------- */
function blockers() {
  const out = [];
  const add = (k, pad = 0) => {
    const s = SPOTS[k];
    out.push({ x0: s.x - s.w / 2 - pad, x1: s.x + s.w / 2 + pad, y0: s.y - s.d - 10, y1: s.y + 6 });
  };
  for (const k of ["neighbour", "house", "widow", "masjid", "mektep", "konak", "bazaar", "bakery", "smithy", "khan"]) add(k);
  out.push({ x0: SPOTS.horses.x - 130, x1: SPOTS.horses.x + 130, y0: SPOTS.horses.y - 90, y1: SPOTS.horses.y + 75 });
  return out;
}
function blocked(x, y, rects) {
  if (x < 70 || x > WW - 70 || y < 250 || y > 1575) return true;
  return rects.some((r) => x > r.x0 && x < r.x1 && y > r.y0 && y < r.y1);
}

/* ---------- background townsfolk ---------- */
const STOPS = [[780, 680], [1180, 690], [1480, 710], [1820, 940], [2160, 940], [1640, 1200], [1280, 1140], [920, 740], [1760, 1525]];
function folkAt(i, t) {
  const r = rng(i * 37 + 11);
  const order = Array.from({ length: 5 }, () => STOPS[Math.floor(r() * STOPS.length)]);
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
      return { x: a[0] + d.x * f, y: a[1] + d.y * f, dir: moving ? { x: d.x / m, y: d.y / m } : { x: 0, y: 1 }, moving, phase: u * 9 };
    }
    u -= lens[k];
  }
  return { x: STOPS[0][0], y: STOPS[0][1], dir: { x: 0, y: 1 }, moving: false, phase: 0 };
}

/* ---------- thumb stick ---------- */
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

const fmtLeft = (ms) => {
  if (ms <= 0) return "ready";
  const m = Math.ceil(ms / 60000);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60), r = m % 60;
  return r ? `${h}h ${r}m` : `${h}h`;
};

/* ---------- the world ---------- */
export default function World({ L, ui }) {
  const { game, events, setEvents, act, busy, err, setErr } = L;
  const { ChoiceModal, EventCard, Modal } = ui;
  const { user } = useAuth();
  const nav = useNavigate();
  const mountRef = useRef(null);
  const v3 = useRef(null);
  const [noGl, setNoGl] = useState(false);
  const [, setFrame] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 2000);
    return () => clearInterval(id);
  }, []);

  const st = useRef(null);
  if (!st.current) {
    st.current = {
      x: SPOTS.house.x, y: SPOTS.house.y + 85, dir: { x: 0, y: 1 }, moving: false, phase: 0,
      horseAt: { x: SPOTS.house.x + 150, y: SPOTS.house.y + 65 },
      t: 0, dt: 0, folk: [], target: null, keys: {}, puffs: [],
    };
  }
  const [riding, setRiding] = useState(false);
  const ridingRef = useRef(false);
  ridingRef.current = !!(game.horse && riding);
  const stick = useRef({ x: 0, y: 0 });
  const [sound, setSound] = useState(() => localStorage.getItem("deenhub_life_sound") !== "off");
  const soundOn = useRef(sound);
  soundOn.current = sound;
  useEffect(() => () => stopSound(), []);

  const clock = gameClock(now);
  const skyOverride = useMemo(() => (typeof location !== "undefined" && new URLSearchParams(location.search).get("sky")) || "", []);
  const sky = skyOverride || skyOf(clock.min);
  const night = sky === "night";
  const curPrayer = prayerNow(clock.min);
  const nxtPrayer = nextPrayer(clock.min);
  const prayedThis = curPrayer && game.prayed?.includes(curPrayer.id);

  const wake = () => { if (soundOn.current) startSound(night); };
  const [panel, setPanel] = useState(null);
  const [choiceOpen, setChoiceOpen] = useState(false);
  const [after, setAfter] = useState(false);
  const [say, setSay] = useState(null);
  const [tut, setTut] = useState(() => !localStorage.getItem("deenhub_life_ott_tut"));
  const [goalsOpen, setGoalsOpen] = useState(false);
  const [horseName, setHorseName] = useState("");
  const [voteResult, setVoteResult] = useState(null);
  const [gain, setGain] = useState(null);

  useEffect(() => {
    const k = "deenhub_life_coins";
    const before = Number(sessionStorage.getItem(k));
    if (sessionStorage.getItem(k) !== null && game.coins > before) {
      setGain(game.coins - before);
      const id = setTimeout(() => setGain(null), 2600);
      sessionStorage.setItem(k, String(game.coins));
      return () => clearTimeout(id);
    }
    sessionStorage.setItem(k, String(game.coins));
  }, [game.coins]);

  const rects = useMemo(() => blockers(), []);
  const liveBeds = useMemo(() => game.beds.map((b) => ({ ...b, ...bedState(b, now) })), [game.beds, now]);

  const startJob = useCallback((job) => {
    const J = JOBS[job];
    if (!J) return;
    if (J.needs && !game[J.needs]) { setErr("Buy a horse from Kemal at the caravanserai first."); return; }
    if (J.game) nav(`/life/work/${job}`);
    else act("work", { job, score: 16 }).then((d) => {
      if (d?.pay) setSay(d.pay.paid ? `Carting trip done: +${d.pay.total} ${MONEY}!` : "You were tired, so you practised handling the cart (Trade skill up).");
    });
  }, [act, game, nav, setErr]);

  const openPerson = useCallback((who) => {
    setPanel({ person: who });
    if (!game.people?.[who]?.talked) act("talk", { who });
  }, [act, game.people]);

  /* ---------- interactive spots on the map ---------- */
  const spots = useMemo(() => {
    const list = [];
    const ripeCount = liveBeds.filter((b) => b.stage === "ripe" || b.stage === "late").length;
    if (game.choice) {
      list.push({ id: "choice", x: SQUARE.x, y: SQUARE.y + 10, icon: game.choice.big ? "⭐" : "💬", label: game.choice.big ? "Night before the vote" : "Today's choice", go: () => setChoiceOpen(true) });
    }
    list.push({ id: "house", x: SPOTS.house.x, y: SPOTS.house.y + 45, icon: "🏠", label: "Your house & goals", go: () => setPanel({ house: true }) });
    list.push({ id: "plot", x: (FIELD.x0 + FIELD.x1) / 2, y: FIELD.y0 - 25, icon: ripeCount ? "🌾" : "🌱", label: ripeCount ? `Harvest (${ripeCount} ready)` : "Your plot", go: () => setPanel({ plot: true }) });
    list.push({ id: "masjid", x: SPOTS.masjid.x, y: SPOTS.masjid.y + 45, icon: "🕌", label: curPrayer && !prayedThis ? `Pray ${curPrayer.label} jama'ah` : "The masjid", go: () => setPanel({ masjid: true }) });
    list.push({ id: "bakery", x: SPOTS.bakery.x, y: SPOTS.bakery.y + 45, icon: "🍞", label: "Bake at the fırın", go: () => startJob("bakery") });
    list.push({ id: "bazaar", x: SPOTS.bazaar.x, y: SPOTS.bazaar.y + 45, icon: "⚖️", label: "Work at the bazaar", go: () => startJob("bazaar") });
    list.push({ id: "grain", x: SPOTS.grain.x, y: SPOTS.grain.y + 45, icon: "🌾", label: "Rıza's grain stall", go: () => setPanel({ grain: true }) });
    list.push({ id: "khan", x: SPOTS.khan.x, y: SPOTS.khan.y + 45, icon: "🏛️", label: game.horse ? "Caravanserai & carting" : "The caravanserai", go: () => setPanel({ khan: true }) });
    list.push({ id: "horses", x: SPOTS.horses.x, y: SPOTS.horses.y + 65, icon: "🐎", label: game.horse ? `${game.horse.name} & Kemal` : "Kemal's horses", go: () => setPanel({ horses: true }) });
    list.push({ id: "konak", x: SPOTS.konak.x, y: SPOTS.konak.y + 165, icon: "🏛️", label: game.leader.phase === "vote" ? "Voting day at the Konak!" : game.leader.phase === "campaign" ? "Stand for Muhtar" : "The Muhtar's Konak", go: () => setPanel({ konak: true }) });
    // people you can talk to directly
    for (const who of PEOPLE_KEYS) {
      if (who === "muhtar" && game.leader.phase !== "alive") continue;
      if (who === "rival" && game.leader.phase === "alive") continue;
      const pos = NPC_POS[who];
      if (!pos) continue;
      const hasAsk = game.promise?.who === who;
      list.push({ id: `npc-${who}`, x: pos.x, y: pos.y + 12, icon: hasAsk ? "🤝" : "🗣️", label: `${hasAsk ? "Promise: " : ""}${PEOPLE[who].name}`, go: () => openPerson(who) });
    }
    return list;
  }, [game, liveBeds, curPrayer, prayedThis, startJob, openPerson]);

  const s = st.current;
  let near = null, best = REACH;
  for (const p of spots) {
    const d = Math.hypot(p.x - s.x, p.y - s.y);
    if (d < best) { best = d; near = p; }
  }

  /* ---------- named NPCs rendered in 3D ---------- */
  const npcs3d = useMemo(() => {
    const out = [];
    for (const who of PEOPLE_KEYS) {
      if (who === "muhtar" && game.leader.phase !== "alive") continue;
      if (who === "rival" && game.leader.phase === "alive") continue;
      const pos = NPC_POS[who];
      if (!pos) continue;
      const bang = game.promise?.who === who ? (game.promise.status === "ask" ? "?" : "!") : null;
      out.push({ id: who, look: who, x: pos.x, y: pos.y, face: true, bang });
    }
    if (game.choice) {
      out.push({ id: "choice_giver", look: "teacher", x: SQUARE.x, y: SQUARE.y - 10, face: true, bang: "!" });
    }
    if (game.spouse) {
      out.push({ id: "spouse", look: game.look === "man" ? "spouseW" : "spouseM", x: SPOTS.house.x - 95, y: SPOTS.house.y + 40, face: true });
    }
    (game.kids || []).forEach((kid, i) => {
      out.push({ id: `kid-${i}`, look: kid.boy ? "man" : "woman", x: SPOTS.house.x - 45 + i * 48, y: SPOTS.house.y + 55, face: true, kid: true });
    });
    return out;
  }, [game.leader.phase, game.promise, game.choice, game.spouse, game.kids, game.look]);

  /* ---------- waypoint / quick guide ---------- */
  const guideItems = [
    ...(curPrayer && !prayedThis ? [{ id: "pray", done: false, icon: "🕌", label: `${curPrayer.label} jama'ah at masjid`, spot: spots.find((p) => p.id === "masjid") }] : []),
    ...(game.promise ? [{ id: "promise", done: false, icon: "🤝", label: `${game.promise.status === "ask" ? "Request from" : "Promise to"} ${game.promise.name}`, spot: spots.find((p) => p.id === `npc-${game.promise.who}`) }] : []),
    ...(game.choice ? [{ id: "choice", done: false, icon: "💬", label: game.choice.title, spot: spots.find((p) => p.id === "choice") }] : []),
    ...(game.leader.phase === "campaign" && !game.leader.registered ? [{ id: "stand", done: false, icon: "🏛️", label: "Stand for Muhtar at Konak", spot: spots.find((p) => p.id === "konak") }] : []),
    ...(game.leader.phase === "vote" ? [{ id: "vote", done: false, icon: "🗳️", label: "Voting day at the Konak!", spot: spots.find((p) => p.id === "konak") }] : []),
    { id: "house_goal", done: game.goals.house, icon: "🏠", label: "Build a stone house (1,200)", spot: spots.find((p) => p.id === "house") },
    { id: "horse_goal", done: game.goals.horse, icon: "🐎", label: "Buy a horse (800)", spot: spots.find((p) => p.id === "horses") },
    { id: "marry_goal", done: game.goals.marry, icon: "💍", label: "Marry & start a family", spot: spots.find((p) => p.id === "house") },
  ];
  const activeGuide = guideItems.find((g) => !g.done && g.spot);
  const goTo = (spot) => {
    if (!spot) return;
    setGoalsOpen(false);
    s.target = { x: spot.x, y: spot.y + 18, then: () => spot.go() };
  };

  const modalOpen = !!(panel || choiceOpen || after || voteResult || tut || events.some((x) => !x.quiet));
  const paused = useRef(false);
  paused.current = modalOpen;

  const goalFar = activeGuide?.spot && Math.hypot(activeGuide.spot.x - s.x, activeGuide.spot.y - s.y) > 260 ? activeGuide.spot : null;
  const sceneRef = useRef({});
  sceneRef.current = {
    look: game.look === "woman" ? "woman" : "man",
    horse: !!game.horse,
    riding: ridingRef.current,
    npcs: npcs3d,
    near,
    goal: goalFar,
  };

  // start 3D renderer once
  useEffect(() => {
    let v = null;
    try { v = createVillage(mountRef.current, MAP); } catch { setNoGl(true); return undefined; }
    v3.current = v;
    return () => { v3.current = null; v.dispose(); };
  }, []);

  useEffect(() => { v3.current?.setSky(sky); }, [sky, noGl]);

  const layout = useMemo(() => ({
    S: SPOTS,
    house: game.house || 1,
    night,
    beds: liveBeds.map((b) => ({ crop: b.crop, stage: b.stage })),
    season: game.season || null,
  }), [game.house, night, liveBeds, game.season]);
  const layoutKey = JSON.stringify(layout);
  useEffect(() => { v3.current?.setLayout(layout); }, [layoutKey, noGl]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ---------- game loop ---------- */
  useEffect(() => {
    let raf = 0, last = performance.now();
    const down = (e) => {
      if (soundOn.current) startSound(skyOf(gameClock().min) === "night");
      s.keys[e.key.toLowerCase()] = true;
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(e.key.toLowerCase())) e.preventDefault();
    };
    const up = (e) => { s.keys[e.key.toLowerCase()] = false; };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    const loop = (tNow) => {
      const dt = Math.min(0.05, (tNow - last) / 1000);
      last = tNow;
      s.t += dt;
      let vx = 0, vy = 0;
      if (!paused.current) {
        const k = s.keys;
        vx = (k.d || k.arrowright ? 1 : 0) - (k.a || k.arrowleft ? 1 : 0) + stick.current.x;
        vy = (k.s || k.arrowdown ? 1 : 0) - (k.w || k.arrowup ? 1 : 0) + stick.current.y;
        const yaw = v3.current ? v3.current.viewYaw() : 0;
        if (yaw) { const c = Math.cos(yaw), sn = Math.sin(yaw); [vx, vy] = [vx * c + vy * sn, -vx * sn + vy * c]; }
        if (k.q) v3.current?.orbit(-dt * 220, 0);
        if (k.e) v3.current?.orbit(dt * 220, 0);
        if (vx || vy) s.target = null;
        else if (s.target) {
          const dx = s.target.x - s.x, dy = s.target.y - s.y, m = Math.hypot(dx, dy);
          if (m < 18) { const tg = s.target; s.target = null; tg.then?.(); }
          else { vx = dx / m; vy = dy / m; }
        }
      }
      const m = Math.hypot(vx, vy);
      if (m > 1) { vx /= m; vy /= m; }
      s.moving = m > 0.08;
      const spd = ridingRef.current ? RIDE_SPEED : WALK_SPEED;
      if (s.moving) {
        const nx = s.x + vx * spd * dt, ny = s.y + vy * spd * dt;
        let moved = false;
        if (!blocked(nx, s.y, rects)) { s.x = nx; moved = true; }
        if (!blocked(s.x, ny, rects)) { s.y = ny; moved = true; }
        if (!moved && s.target) s.target = null;
        s.dir = { x: vx, y: vy };
        s.phase += dt * (ridingRef.current ? 14 : 11) * Math.min(1, m);
        if (Math.floor(s.phase / Math.PI) !== Math.floor((s.phase - dt * 11) / Math.PI)) {
          s.puffs.push({ x: s.x, y: s.y, t: s.t });
          if (soundOn.current) step();
        }
      }
      if (ridingRef.current) s.horseAt = { x: s.x + 55, y: s.y + 15 };
      s.puffs = s.puffs.filter((p) => s.t - p.t < 0.7);
      s.folk = Array.from({ length: 8 }, (_, i) => ({ ...folkAt(i, s.t), kid: i % 4 === 3 }));
      s.dt = dt;
      const v = v3.current;
      if (v) {
        const sc = sceneRef.current;
        v.frame({
          t: s.t, dt, me: s, folk: s.folk, look: sc.look,
          horse: sc.horse, riding: sc.riding, horseAt: s.horseAt,
          npcs: sc.npcs, near: sc.near, goal: sc.goal, puffs: s.puffs,
        });
      }
      setFrame((f) => (f + 1) % 1e6);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); };
  }, [rects, s]);

  useEffect(() => {
    const h = (e) => { if ((e.key === " " || e.key === "Enter") && !paused.current && near) { e.preventDefault(); near.go(); } };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  });

  /* ---------- camera orbit, zoom & tap-to-walk ---------- */
  const touches = useRef(new Map());
  const drag = useRef(null);
  const [viewMoved, setViewMoved] = useState(false);
  const pinchDist = () => { const [a, c] = [...touches.current.values()]; return a && c ? Math.hypot(a.x - c.x, a.y - c.y) : 0; };
  const pDown = (e) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (touches.current.size === 1) drag.current = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false, pinch: 0 };
    else if (drag.current) { drag.current.moved = true; drag.current.pinch = pinchDist(); }
  };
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
  const tap = (e) => {
    const v = v3.current;
    if (paused.current || !v) return;
    const w = v.toMap(e.clientX, e.clientY);
    if (!w) return;
    const r = mountRef.current.getBoundingClientRect();
    let hit = null, hb = 62;
    for (const p of spots) {
      for (const h of [0.2, 1.1]) {
        const q = v.project(p.x, p.y, h);
        const d = Math.hypot(q.x - (e.clientX - r.left), q.y - (e.clientY - r.top));
        if (d < hb) { hb = d; hit = p; }
      }
    }
    if (hit) s.target = { x: hit.x, y: hit.y + 24, then: () => hit.go() };
    else s.target = { x: w.x, y: w.y };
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

  /* ---------- events & choices ---------- */
  const showable = events.filter((x) => !x.quiet && x.kind !== "choice");
  const ev = events[0];
  useEffect(() => { if (ev && !showable.includes(ev)) setEvents((q) => q.slice(1)); });
  const pick = async (i) => {
    const d = await act("choose", { id: game.choice.id, option: i });
    if (d) { setChoiceOpen(false); setAfter(true); setEvents((q) => q.filter((x) => x.kind !== "choice")); }
  };
  useEffect(() => {
    if (!say) return undefined;
    const id = setTimeout(() => setSay(null), 3800);
    return () => clearTimeout(id);
  }, [say]);

  const full = () => {
    const el = document.documentElement;
    const p = el.requestFullscreen ? el.requestFullscreen() : null;
    Promise.resolve(p).then(() => screen.orientation?.lock?.("landscape")).catch(() => {});
  };

  /* ---------- bubbles over 3D ---------- */
  const v = v3.current;
  const nearPt = v && near ? v.project(near.x, near.y, 2.3) : null;
  let closest = null, cd = 110;
  s.folk.forEach((f, i) => {
    const d = Math.hypot(f.x - s.x, f.y - s.y);
    if (d < cd && !(near && Math.hypot(f.x - near.x, f.y - near.y) < 95)) { cd = d; closest = { f, i }; }
  });
  const bubbles = v && closest ? [{ i: closest.i, p: v.project(closest.f.x, closest.f.y, 1.75), text: GREET[(closest.i + Math.floor(s.t / 6)) % GREET.length] }].filter((x) => x.p.on) : [];

  const goalsDone = [game.goals.house, game.goals.horse, game.goals.marry].filter(Boolean).length;
  const mahrCost = game.look === "man" ? MAHR + WEDDING_FEAST : WEDDING_FEAST;

  return (
    <div className="wd-root" onPointerDownCapture={wake} onContextMenu={(e) => e.preventDefault()}>
      <div ref={mountRef} className="wd-3d" onPointerDown={pDown} onPointerMove={pMove} onPointerUp={pUp}
        onPointerCancel={(e) => { touches.current.delete(e.pointerId); if (!touches.current.size) drag.current = null; }}
        role="application" aria-label={`The Ottoman town of ${game.town}. Walk with the arrow keys or the stick. Drag to turn the view.`} />
      {noGl && <div className="wd-say err">Your browser can&apos;t show 3D right now. Try Chrome or Safari, or turn on hardware acceleration.</div>}
      <div className={"wd-vig" + (night ? " night" : "")} aria-hidden="true" />
      {bubbles.map((bb) => <div key={bb.i} className="wd-bubble" style={{ transform: `translate(${Math.round(bb.p.x)}px, ${Math.round(bb.p.y)}px)` }}>{bb.text}</div>)}
      {nearPt?.on && <div className="wd-near" style={{ transform: `translate(${Math.round(nearPt.x)}px, ${Math.round(nearPt.y + Math.sin(s.t * 4) * 5)}px)` }} aria-hidden="true">{near.icon}</div>}

      {/* top HUD bar */}
      <div className="wd-top">
        <button type="button" className="wd-chip" onClick={() => nav("/home")} aria-label="Leave the game">✕</button>
        <div className="wd-name">
          <b>{game.title ? `${game.title} of ` : ""}{game.town}</b>
          <small>Day {game.day} · {clockText(clock.min)} {night ? "🌙" : "☀️"}</small>
        </div>
        <button type="button" className="wd-chip gold" onClick={() => setPanel({ house: true })} aria-label={`${game.coins} ${MONEY}`}>
          🪙 {game.coins} <small>{MONEY}</small>
        </button>
        {gain && <span className="wd-gain" aria-live="polite">+{gain} 🪙</span>}
        <button type="button" className="wd-chip" onClick={() => setPanel({ stamina: true })} title="Your strength (rests over real time)">
          💪 {game.stamina.now}%
        </button>
        {curPrayer && !prayedThis && (
          <button type="button" className="wd-chip wd-pray-chip" onClick={() => goTo(spots.find((p) => p.id === "masjid"))}>
            🕌 {curPrayer.label} jama&apos;ah
          </button>
        )}
        {game.horse && (
          <button type="button" className={"wd-chip" + (riding ? " gold" : "")} onClick={() => setRiding((r) => !r)}>
            🐎 {riding ? "Riding" : game.horse.name}
          </button>
        )}
        {game.season && SEASONS[game.season] && <span className="wd-chip">{SEASONS[game.season].emoji} {SEASONS[game.season].label}</span>}
        <span className="wd-grow" />
        <button type="button" className="wd-chip" onClick={() => nav("/life/journal")}>📔 Journal</button>
        <button type="button" className="wd-chip" onClick={() => {
          const next = !sound;
          setSound(next);
          localStorage.setItem("deenhub_life_sound", next ? "on" : "off");
          if (next) startSound(night); else stopSound();
        }} aria-label={sound ? "Sound off" : "Sound on"}>{sound ? "🔊" : "🔈"}</button>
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

      {/* collapsible goals & town prompts */}
      {!goalsOpen ? (
        <button type="button" className="wd-chip wd-goals-chip" onClick={() => setGoalsOpen(true)}>
          🎯 Goals {goalsDone}/3{(curPrayer && !prayedThis) || game.promise || game.choice || game.leader.phase === "vote" ? " · !" : ""}
        </button>
      ) : (
        <div className="wd-goals" aria-label="Goals and town news">
          <b onClick={() => setGoalsOpen(false)} style={{ cursor: "pointer" }}>🎯 Act 1 &amp; Town ▾</b>
          {guideItems.map((g) => (
            <button type="button" key={g.id} className={"wd-goal" + (g.done ? " done" : "")} disabled={g.done || !g.spot} onClick={() => goTo(g.spot)}>
              <span>{g.done ? "✅" : g.icon}</span>{g.label}
            </button>
          ))}
        </div>
      )}

      {/* first-time welcome */}
      {tut && !showable.length && (
        <div className="wd-tut" onClick={() => { setTut(false); localStorage.setItem("deenhub_life_ott_tut", "1"); }}>
          <div>
            <h2>Welcome to {game.town} (c. 1850)</h2>
            <p>🌱 You start as a peasant with a one-room house, two crop beds and 60 {MONEY}.</p>
            <p>🌾 <b>Farm &amp; work:</b> crops grow on a real clock. Bake at the fırın or serve at the bazaar for daily wages — work tires you, and even when tired you can practise your skills.</p>
            <p>🕌 <b>In-game prayers:</b> the town has its own 40-minute day/night clock. Walk to the masjid at prayer times to meet neighbours (salah never gives game energy).</p>
            <p>🤝 <b>Your good name:</b> choices, honesty and kept promises quietly build trust. When old {PEOPLE.muhtar.name} passes on, the town votes for a new Muhtar.</p>
            <p className="wd-works">🕹️ Move with the stick, WASD/arrows, or tap anywhere. Drag to turn the 3D view, scroll/pinch to zoom.</p>
            <button type="button" className="btn btn-primary">Step into town</button>
          </div>
        </div>
      )}

      <div className="wd-rotate"><div className="wd-phone" /><p>Turn your phone sideways to play</p></div>

      {/* ---------- MODALS ---------- */}
      {ev && showable.includes(ev) && !choiceOpen && (
        <EventCard ev={ev} left={showable.length - 1} onNext={() => setEvents((q) => q.slice(1))} />
      )}
      {choiceOpen && game.choice && <ChoiceModal choice={game.choice} busy={busy} onPick={pick} onClose={() => setChoiceOpen(false)} />}
      {after && !ev && (
        <Modal onClose={() => setAfter(false)}>
          <div className="lf-event">
            <p className="lf-event-icon" aria-hidden="true">✍️</p>
            <h2>Your choice is made</h2>
            <p className="lf-event-text">Life in {game.town} goes on. What comes of it, you&apos;ll see in the days ahead.</p>
            <button type="button" className="btn btn-primary" onClick={() => setAfter(false)}>OK</button>
          </div>
        </Modal>
      )}

      {/* Strength / learning help */}
      {panel?.stamina && (
        <Modal onClose={() => setPanel(null)}>
          <h2>💪 Your strength ({game.stamina.now}%)</h2>
          <div className="lf-progress"><span style={{ width: `${game.stamina.now}%` }} /></div>
          <p className="small muted">
            {game.stamina.now >= 100
              ? "You are well rested."
              : `Strength recovers naturally over real time (full in ${fmtLeft(game.stamina.full - now)}).`}
          </p>
          <p className="small">
            Play as long as you like: even if you&apos;re too tired for paid wages, you can still help at the bakery or bazaar to raise your skills, talk to neighbours and attend the masjid.
          </p>
          <div className="card lf-subcard">
            <b>📖 Real learning refreshes you (+{LESSON_STAMINA}% each, {game.lessons.used}/{game.lessons.max} today)</b>
            <ul className="small">
              <li><Link to="/academy">Pass an Academy lesson</Link></li>
              <li><Link to="/quran">Read a Quran page to its end</Link></li>
              <li><Link to="/sins">Finish a Sins lesson &amp; quiz</Link></li>
            </ul>
            <p className="small muted">Salah and dhikr never give game energy — they are worship, not a game.</p>
          </div>
        </Modal>
      )}

      {/* Your Plot */}
      {panel?.plot && (
        <Modal onClose={() => { setPanel(null); setErr(""); }} wide>
          <h2>🌱 Your plot ({liveBeds.length} beds)</h2>
          <p className="small muted">
            Crops grow on a real clock. Sell harvested sacks to Rıza at the grain stall by the bazaar. Upgrading your house adds more beds.
          </p>
          <div className="lf-beds">
            {liveBeds.map((b, i) => {
              const C = b.crop ? CROPS[b.crop] : null;
              return (
                <div key={i} className={"lf-bed-card s-" + b.stage}>
                  <div className="lf-bed-head">
                    <b>Bed {i + 1}: {C ? `${C.emoji} ${C.label}` : "Empty soil"}</b>
                    <span className="lf-badge">{b.stage === "empty" ? "Ready to plant" : b.stage === "ripe" ? "Ripe!" : b.stage === "late" ? "Pick soon!" : b.stage === "spoiled" ? "Spoiled" : `Ready in ${fmtLeft((b.ready || 0) - now)}`}</span>
                  </div>
                  {(b.stage === "sprout" || b.stage === "growing") && (
                    <div className="lf-progress"><span style={{ width: `${Math.round(clamp(b.k) * 100)}%` }} /></div>
                  )}
                  {(b.stage === "empty" || b.stage === "spoiled") && (
                    <div className="lf-btns">
                      {b.stage === "spoiled" ? (
                        <button type="button" disabled={busy} onClick={() => act("harvest", { bed: i })}>Clear spoiled bed</button>
                      ) : CROP_KEYS.map((ck) => {
                        const cr = CROPS[ck];
                        return (
                          <button key={ck} type="button" disabled={busy || game.coins < cr.seed || game.stamina.now < FARM_TIRE}
                            onClick={() => act("plant", { bed: i, crop: ck })}>
                            {cr.emoji} {cr.label} ({cr.seed} {MONEY} · {cr.hours}h)
                          </button>
                        );
                      })}
                    </div>
                  )}
                  {(b.stage === "ripe" || b.stage === "late") && (
                    <button type="button" className="btn btn-primary btn-sm" disabled={busy || game.stamina.now < FARM_TIRE}
                      onClick={() => act("harvest", { bed: i })}>
                      Harvest {C.label.toLowerCase()} (-{FARM_TIRE}% strength)
                    </button>
                  )}
                </div>
              );
            })}
          </div>
          <div className="lf-store">
            <b>Storeroom:</b>
            {CROP_KEYS.map((k) => (
              <span key={k} className={"lf-good" + ((game.store[k] || 0) ? "" : " none")}>
                {CROPS[k].emoji} {CROPS[k].label}: {game.store[k] || 0}
              </span>
            ))}
          </div>
        </Modal>
      )}

      {/* Rıza's Grain Stall */}
      {panel?.grain && (
        <Modal onClose={() => { setPanel(null); setErr(""); }}>
          <h2>🌾 Rıza&apos;s grain stall</h2>
          <p className="small muted">Today&apos;s bazaar prices move a little each day. Higher Trade skill earns a slightly better rate.</p>
          <div className="lf-build-list">
            {CROP_KEYS.map((k) => {
              const C = CROPS[k];
              const have = game.store[k] || 0;
              const price = game.prices[k];
              return (
                <div key={k} className="lf-build">
                  <span className="lf-build-emoji">{C.emoji}</span>
                  <span className="lf-build-text">
                    <b>{C.label} ({have} in store)</b>
                    <small>Today: {price} {MONEY} per sack</small>
                  </span>
                  <div className="lf-btns">
                    <button type="button" disabled={busy || have < 1} onClick={() => act("sell", { crop: k, n: 1 })}>Sell 1</button>
                    {have > 1 && <button type="button" disabled={busy} onClick={() => act("sell", { crop: k, n: have })}>Sell all ({have})</button>}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="lf-row" style={{ marginTop: 12 }}>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => openPerson("grain")}>🗣️ Talk to Rıza</button>
          </div>
        </Modal>
      )}

      {/* The Masjid */}
      {panel?.masjid && (
        <Modal onClose={() => { setPanel(null); setErr(""); }}>
          <h2>🕌 The Town Masjid</h2>
          <p className="small muted">
            Town time: <b>{clockText(clock.min)}</b> (an in-game day is 40 real minutes; real prayer times pause the game instead).
          </p>
          {curPrayer ? (
            <div className="card lf-subcard">
              <b>🕌 {curPrayer.label} jama&apos;ah is gathered now</b>
              <p className="small">Praying with the congregation gives no game energy or coins — afterwards you sit in the courtyard and get to know your neighbours.</p>
              <button type="button" className="btn btn-primary" disabled={busy || prayedThis}
                onClick={async () => {
                  const d = await act("masjid", {});
                  if (d) {
                    const who = (d.met || []).map((m) => m.name).join(" and ");
                    setSay(who ? `After ${d.prayer}, you spoke with ${who} in the courtyard.` : d.text || `You prayed ${curPrayer.label} with the jama'ah.`);
                    setPanel(null);
                  }
                }}>
                {prayedThis ? `Prayed ${curPrayer.label} with the jama'ah ✓` : `Join ${curPrayer.label} jama'ah`}
              </button>
            </div>
          ) : (
            <p className="small">
              The prayer hall is quiet right now. Next jama&apos;ah: <b>{nxtPrayer.label}</b> at {clockText(nxtPrayer.min)} (in {fmtLeft(msUntilMin(clock.min, nxtPrayer.min))}).
            </p>
          )}
          <div className="lf-row" style={{ marginTop: 10 }}>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => openPerson("imam")}>🗣️ Greet {PEOPLE.imam.name}</button>
          </div>
        </Modal>
      )}

      {/* Caravanserai */}
      {panel?.khan && (
        <Modal onClose={() => { setPanel(null); setErr(""); }}>
          <h2>🏛️ The Caravanserai (Khan)</h2>
          <p className="small">Merchants from Bursa, Konya and Aleppo rest their horses and unload crates in the courtyard.</p>
          {game.horse ? (
            <div className="card lf-subcard">
              <b>🐎 Carting with {game.horse.name}</b>
              <p className="small muted">Haul crates from the khan to the covered bazaar (~26 {MONEY}, -{JOBS.carting.tire}% strength, builds Trade skill).</p>
              <button type="button" className="btn btn-primary" disabled={busy} onClick={() => { setPanel(null); startJob("carting"); }}>
                Run a carting trip
              </button>
            </div>
          ) : (
            <p className="small muted">Once you buy a horse from Kemal next door ({HORSE_COST} {MONEY}), Selim can hire you for well-paid carting runs.</p>
          )}
          <div className="lf-row" style={{ marginTop: 10 }}>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => openPerson("khanci")}>🗣️ Talk to {PEOPLE.khanci.name}</button>
          </div>
        </Modal>
      )}

      {/* Kemal's Horses */}
      {panel?.horses && (
        <Modal onClose={() => { setPanel(null); setErr(""); }}>
          <h2>🐎 Kemal&apos;s horses</h2>
          {game.horse ? (
            <>
              <p><b>{game.horse.name}</b> is your horse! Tap the 🐎 button in the top bar any time to mount or dismount, and take carting runs at the caravanserai.</p>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => { setRiding((r) => !r); setPanel(null); }}>
                {riding ? "Dismount" : `Ride ${game.horse.name}`}
              </button>
            </>
          ) : (
            <>
              <p className="small">A sturdy Anatolian horse costs <b>{HORSE_COST} {MONEY}</b>. You can ride across town and take carting work at the caravanserai.</p>
              <form className="lf-row" onSubmit={async (e) => {
                e.preventDefault();
                const d = await act("horse", { name: horseName });
                if (d) { setRiding(true); setPanel(null); }
              }}>
                <input value={horseName} onChange={(e) => setHorseName(e.target.value)} placeholder="Name your horse (e.g. Rüzgar)" maxLength={16} required />
                <button type="submit" className="btn btn-primary" disabled={busy || game.coins < HORSE_COST}>
                  Buy ({HORSE_COST} {MONEY})
                </button>
              </form>
            </>
          )}
          <div className="lf-row" style={{ marginTop: 12 }}>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => openPerson("horse")}>🗣️ Talk to {PEOPLE.horse.name}</button>
          </div>
        </Modal>
      )}

      {/* Named Person: talk, promises, marriage proposal */}
      {panel?.person && PEOPLE[panel.person] && (() => {
        const who = panel.person;
        const P = PEOPLE[who];
        const kn = game.people?.[who]?.k || 0;
        const pr = game.promise?.who === who ? game.promise : null;
        const fam = FAMILIES[who];
        return (
          <Modal onClose={() => { setPanel(null); setErr(""); }}>
            <h2>🗣️ {P.name}</h2>
            <p className="small muted">{P.role[0].toUpperCase() + P.role.slice(1)} · Familiarity: {kn}/100</p>
            <div className="lf-progress"><span style={{ width: `${kn}%` }} /></div>
            <p className="lf-quote">“{LINES[who]}”</p>

            {pr && (
              <div className="card lf-subcard">
                <b>🤝 {pr.status === "ask" ? "A neighbour asks your help" : "Your promise"}</b>
                <p className="small">{pr.line}</p>
                {pr.status === "ask" ? (
                  <div className="lf-row">
                    <button type="button" className="btn btn-primary btn-sm" disabled={busy}
                      onClick={async () => { const d = await act("promise", { id: pr.id, do: "accept" }); if (d?.said) setSay(d.said); }}>
                      I promise — I&apos;ll do it
                    </button>
                    <button type="button" className="btn btn-ghost btn-sm" disabled={busy}
                      onClick={async () => { const d = await act("promise", { id: pr.id, do: "decline" }); if (d?.said) { setSay(d.said); setPanel(null); } }}>
                      Say honestly I can&apos;t right now
                    </button>
                  </div>
                ) : (
                  <div>
                    <p className="small muted">{pr.text} ({fmtLeft(pr.until - now)} left)</p>
                    <button type="button" className="btn btn-primary btn-sm" disabled={busy}
                      onClick={async () => { const d = await act("promise", { id: pr.id, do: "keep" }); if (d) setPanel(null); }}>
                      Keep your promise
                    </button>
                  </div>
                )}
              </div>
            )}

            {fam && !game.spouse && (
              <div className="card lf-subcard">
                <b>💍 Ask {P.name}&apos;s family about marriage</b>
                <p className="small">
                  Proposal to marry <b>{fam[game.look]}</b>. Requires {P.name} to know you well ({kn}/{MARRY_KNOW}), a trusted good name in town, and{" "}
                  <b>{mahrCost} {MONEY}</b> ({game.look === "man" ? `${MAHR} mahr for the bride + ${WEDDING_FEAST} walima feast` : `${WEDDING_FEAST} walima feast`}).
                </p>
                <button type="button" className="btn btn-primary btn-sm" disabled={busy || kn < MARRY_KNOW || game.coins < mahrCost}
                  onClick={async () => { const d = await act("marry", { family: who }); if (d) setPanel(null); }}>
                  Ask for marriage ({mahrCost} {MONEY})
                </button>
              </div>
            )}
          </Modal>
        );
      })()}

      {/* The Konak & Election */}
      {panel?.konak && (
        <Modal onClose={() => { setPanel(null); setErr(""); }} wide>
          <h2>🏛️ The Muhtar&apos;s Konak</h2>
          <p className="small italic">{game.mood}</p>
          {game.act >= 2 && (
            <div className="card lf-subcard">
              <b>🌟 You are the Muhtar of {game.town}!</b>
              <p className="small">
                Alhamdulillah — the people of {game.town} entrusted the town to you. <b>Act 2: Town Leader</b> (setting taxes and zakat, building wells, roads, school and hospital, sending caravans and the railway, court days and crises) arrives in the next update. Your town and family are saved!
              </p>
            </div>
          )}
          {game.leader.phase === "alive" && (
            <>
              <p className="small">Old <b>{PEOPLE.muhtar.name}</b> has led {game.town} for thirty years. One day the town will have to choose someone they trust to sit in this konak.</p>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => openPerson("muhtar")}>🗣️ Speak with {PEOPLE.muhtar.name}</button>
            </>
          )}
          {game.leader.phase === "ill" && (
            <p className="small"><b>{PEOPLE.muhtar.name}</b> is resting indoors, gravely ill. Neighbours are making dua for him at the masjid.</p>
          )}
          {game.leader.phase === "campaign" && (
            <div className="card lf-subcard">
              <b>🗳️ Election in {game.leader.voteIn} day{game.leader.voteIn === 1 ? "" : "s"}</b>
              <p className="small">
                Kadir Bey, the rich landowner, has written his name to become Muhtar. Any settled resident may stand — votes come from your good name, honesty and the neighbours who truly know you.
              </p>
              {game.leader.registered ? (
                <p className="lf-fixed">✓ Your name is entered for the vote.</p>
              ) : (
                <button type="button" className="btn btn-primary" disabled={busy} onClick={() => act("stand", {})}>
                  Write your name to stand for Muhtar
                </button>
              )}
            </div>
          )}
          {game.leader.phase === "vote" && (
            <div className="card lf-subcard">
              <b>🗳️ Voting day in {game.town}!</b>
              <p className="small">The elders and heads of every street have gathered outside the konak to count the votes.</p>
              <button type="button" className="btn btn-primary" disabled={busy}
                onClick={async () => {
                  const d = await act("vote", {});
                  if (d?.result) { setPanel(null); setVoteResult(d.result); }
                }}>
                Hear the town&apos;s vote
              </button>
            </div>
          )}
          {game.leader.results?.length > 0 && (
            <p className="small muted" style={{ marginTop: 10 }}>
              Past elections: {game.leader.results.map((r) => `Day ${r.d}: ${r.mine}/${r.total} (${r.won ? "Won" : "Lost"})`).join(" · ")}
            </p>
          )}
        </Modal>
      )}

      {/* Election Result Tally */}
      {voteResult && (
        <Modal onClose={() => setVoteResult(null)} wide>
          <div className="lf-event">
            <p className="lf-event-icon" aria-hidden="true">{voteResult.won ? "🌟" : "📜"}</p>
            <h2>{voteResult.won ? `Chosen as Muhtar of ${game.town}!` : "Kadir Bey wins the vote"}</h2>
            {!voteResult.absent && (
              <p className="lf-pay-total">Your votes: {voteResult.mine} · Kadir Bey: {voteResult.theirs}</p>
            )}
            <ul className="lf-why">
              {voteResult.why.map((w, i) => <li key={i}>{w}</li>)}
            </ul>
            {voteResult.voters?.length > 0 && (
              <div className="lf-voters">
                {voteResult.voters.map((vt) => (
                  <span key={vt.who} className={"lf-good " + (vt.yes ? "" : "none")}>
                    {vt.yes ? "✓" : "–"} {vt.name}
                  </span>
                ))}
              </div>
            )}
            <p className="small muted">
              {voteResult.won
                ? "Act 2 (Town Leader: economy, caravans & railway, defence, court days and crises) will unlock right from this save!"
                : "If you lose, it is never the end — the town votes again next year (7 days). Keep helping neighbours, attending the masjid and trading honestly."}
            </p>
            <button type="button" className="btn btn-primary" onClick={() => setVoteResult(null)}>Continue</button>
          </div>
        </Modal>
      )}

      {/* Your House, Family, Skills & Life Goals */}
      {panel?.house && (
        <Modal onClose={() => { setPanel(null); setErr(""); }} wide>
          <h2>🏠 {HOUSES[game.house]?.label || "Your house"}</h2>
          <p className="small muted">
            {game.hero}
            {game.spouse ? ` · Married to ${game.spouse.name}` : " · Unmarried"}
            {game.kids?.length ? ` · Children: ${game.kids.map((k) => k.name).join(", ")}` : ""}
            {` · Daily household bread & oil: ${game.household} ${MONEY}`}
          </p>
          <p className="small italic">{game.mood}</p>

          <h3>🎯 Act 1 Goals</h3>
          <div className="lf-build-list">
            <div className={"lf-build" + (game.goals.house ? " done" : "")}>
              <span className="lf-build-emoji">🏠</span>
              <span className="lf-build-text">
                <b>{HOUSES[game.house + 1] ? `Upgrade: ${HOUSES[game.house + 1].label}` : "House with a courtyard (Max)"}</b>
                <small>{HOUSES[game.house + 1]?.blurb || "Two floors, courtyard fountain and 4 plot beds."}</small>
              </span>
              {HOUSES[game.house + 1] ? (
                <button type="button" className="btn btn-primary btn-sm" disabled={busy || game.coins < HOUSES[game.house + 1].cost}
                  onClick={() => act("house", {})}>
                  🪙 {HOUSES[game.house + 1].cost}
                </button>
              ) : <span className="lf-built">Built ✓</span>}
            </div>

            <div className={"lf-build" + (game.goals.horse ? " done" : "")}>
              <span className="lf-build-emoji">🐎</span>
              <span className="lf-build-text">
                <b>{game.horse ? `Horse: ${game.horse.name}` : "Buy a horse"}</b>
                <small>Ride faster across town and unlock carting at the caravanserai.</small>
              </span>
              {game.horse ? <span className="lf-built">Owned ✓</span> : (
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setPanel(null); goTo(spots.find((p) => p.id === "horses")); }}>
                  Walk to Kemal ({HORSE_COST})
                </button>
              )}
            </div>

            <div className={"lf-build" + (game.goals.marry ? " done" : "")}>
              <span className="lf-build-emoji">💍</span>
              <span className="lf-build-text">
                <b>{game.spouse ? `Family with ${game.spouse.name}` : "Marry & start a family"}</b>
                <small>Earn a good name and get to know Osman Usta, Rıza or Hoca Ahmed ({mahrCost} {MONEY}).</small>
              </span>
              {game.spouse ? <span className="lf-built">Married ✓</span> : (
                <span className="small muted">Meet families</span>
              )}
            </div>
          </div>

          <h3>🛠️ Skills</h3>
          <div className="lf-skills">
            {Object.entries(SKILLS).map(([k, sk]) => {
              const cur = game.skills?.[k] || { xp: 0, level: 0 };
              const nxt = skillNext(cur.xp);
              return (
                <div key={k} className="lf-skill">
                  <div><b>{sk.emoji} {sk.label}</b> <small>Lv {cur.level}</small></div>
                  <div className="lf-progress"><span style={{ width: `${Math.min(100, Math.round((cur.xp / Math.max(1, nxt)) * 100))}%` }} /></div>
                </div>
              );
            })}
          </div>

          <div className="wd-house" style={{ marginTop: 12 }}>
            <button type="button" className="wd-row" onClick={() => { setPanel({ plot: true }); }}><span>🌱</span>Check your crop beds &amp; storeroom</button>
            <button type="button" className="wd-row" onClick={() => { setPanel({ konak: true }); }}><span>🏛️</span>Muhtar &amp; election status</button>
            <button type="button" className="wd-row" onClick={() => nav("/life/journal")}><span>📔</span>Your journal, tawbah &amp; reflections</button>
          </div>

          {user?.role === "admin" && (
            <details className="lf-energy-help" style={{ marginTop: 12 }}>
              <summary>🔧 Admin testing tools</summary>
              <p className="small muted">Test crops, strength and the 15-day election arc without waiting:</p>
              <div className="lf-btns">
                <button type="button" disabled={busy} onClick={() => act("admin", { do: "ripen" })}>🌾 Ripen crops</button>
                <button type="button" disabled={busy} onClick={() => act("admin", { do: "rest" })}>💪 Full strength</button>
                <button type="button" disabled={busy} onClick={() => act("admin", { do: "skip", days: 1 })}>⏩ +1 day</button>
                <button type="button" disabled={busy} onClick={() => act("admin", { do: "skip", days: 5 })}>⏩ +5 days</button>
              </div>
            </details>
          )}
        </Modal>
      )}

      {panel && err && <div className="lf-toast" onClick={() => setErr("")}>{err}</div>}
    </div>
  );
}
