// /life: 1850s Ottoman Anatolia & Punjab (old Lahore) in low-poly 3D
// (drawn by Village3D.js). Move with thumb stick, WASD / arrow keys, or tap
// the ground; drag to orbit/tilt and pinch or scroll to zoom.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../state/auth.jsx";
import { rng } from "../surprise/Kit.jsx";
import { clamp } from "../anim/motion.js";
import {
  CROP_KEYS, FARM_TIRE, HORSE_COST, JOBS, LESSON_STAMINA, MAHR, MARRY_KNOW,
  PEOPLE_KEYS, SEASONS, SETTINGS, SKILLS, TEND_TIRE, WEDDING_FEAST, bedState,
  clockText, cropDef, familiesOf, gameClock, housesOf, jobLabel, msUntilMin,
  nextPrayer, peopleOf, prayerNow, skillNext, skyOf, themeOf,
} from "./rules.js";
import { startSound, step, stopSound } from "./sound.js";
import { createVillage } from "./Village3D.js";

const WW = 2700;
const WALK_SPEED = 290;
const RIDE_SPEED = 455;
const REACH = 138;

const OTTOMAN_LAYOUT = {
  spots: {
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
  },
  field: { x0: 260, x1: 720, y0: 840, y1: 1120 },
  square: { x: 1350, y: 720 },
  choicePos: { x: 1350, y: 730 },
  lamps: [[440, 650], [790, 680], [1140, 650], [1540, 650], [1920, 640], [1680, 960], [2180, 960], [1420, 1180], [1780, 1520]],
  roads: [
    ["M120 680 C500 690 950 700 1350 720 S1950 930 2560 930", 88],
    ["M1350 720 C1420 980 1560 1240 1780 1530", 76],
    ["M580 570 V830 M1920 450 V700 M1120 820 V1260 M2320 930 V1480", 62],
  ],
  houses: [
    [240, 290, 150, 2, "#efe6d2"], [430, 285, 140, 1, "#e8dcc4"], [860, 310, 160, 2, "#f2ead8"],
    [1040, 300, 145, 2, "#e6d8be"], [1630, 300, 150, 1, "#efe6d2"], [2240, 310, 160, 2, "#f0e4cc"],
    [2440, 320, 150, 2, "#e6d8be"], [860, 1420, 155, 1, "#efe6d2"], [1380, 1460, 160, 2, "#e8dcc4"],
  ],
  trees: [
    ["c", 1150, 380, 1.1], ["c", 1555, 380, 1.15], ["pl", 1220, 620, 1.05], ["pl", 1540, 640, 0.95],
    ["p", 180, 500, 1.1], ["p", 210, 920, 1.0], ["p", 780, 1020, 1.05], ["p", 2560, 640, 1.15],
    ["p", 2540, 1120, 1.05], ["pl", 1740, 520, 0.95], ["c", 2100, 390, 1.05], ["pl", 920, 960, 0.9],
    ["b", 460, 810, 0.9], ["b", 740, 810, 0.85], ["b", 1260, 1280, 0.9], ["b", 2060, 1490, 0.9],
  ],
  npcPos: {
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
  },
  stops: [[780, 680], [1180, 690], [1480, 710], [1820, 940], [2160, 940], [1640, 1200], [1280, 1140], [920, 740], [1760, 1525]],
  landmarks: null,
};

// 1850s Punjab / Old Lahore: completely rearranged geography!
// - West: Walled Lahori Darwaza gate, Grand Badshahi-style Jama Masjid & red-sandstone wudu sehan, GT Road Serai & Tonga Adda
// - Center: Giant spreading Bohar (Banyan) Chowk chabutra, Verandah Maktab, Lohar bamboo forge, Persian-wheel Khooh
// - North-East: Cotton & Grain Mandi, Anarkali Bazaar Gali, Open-air Dhaba Tandoor
// - East / South-East: Walled Bari Haveli Charbagh estate, your canal-side farmhouse, sarson/cotton plot & flowing brick Nehr canal!
const PUNJAB_LAYOUT = {
  spots: {
    masjid:    { x: 560,  y: 490,  w: 380, d: 220 },
    grain:     { x: 1120, y: 470,  w: 170, d: 110 },
    bazaar:    { x: 1560, y: 470,  w: 430, d: 150 },
    bakery:    { x: 2010, y: 480,  w: 230, d: 135 },
    mektep:    { x: 920,  y: 840,  w: 250, d: 140 },
    konak:     { x: 2210, y: 830,  w: 310, d: 170 },
    widow:     { x: 340,  y: 1060, w: 190, d: 120 },
    smithy:    { x: 1180, y: 1210, w: 200, d: 125 },
    fountain:  { x: 1490, y: 1180, w: 150, d: 100 },
    house:     { x: 1860, y: 1210, w: 260, d: 150 },
    neighbour: { x: 2230, y: 1210, w: 190, d: 120 },
    khan:      { x: 560,  y: 1380, w: 380, d: 210 },
    horses:    { x: 980,  y: 1430, w: 250, d: 140 },
  },
  field: { x0: 1740, x1: 2240, y0: 1355, y1: 1555 },
  square: { x: 560, y: 690 },
  choicePos: { x: 1280, y: 940 },
  lamps: [[280, 720], [560, 560], [840, 620], [1140, 555], [1560, 555], [1980, 560], [1280, 940], [2080, 960], [1510, 1265], [1860, 1295], [560, 1445]],
  roads: [
    // Grand Trunk Road entering through Lahori Darwaza into Masjid Sehan, curving past Bohar Chowk to the Canal Bridge
    ["M90 740 L560 720 C900 710 1080 880 1280 910 S1780 1285 2620 1280", 88],
    // Anarkali Bazaar avenue branching north-east from Masjid Sehan
    ["M720 660 C920 575 1320 565 2180 575", 78],
    // Mohalla & Serai Tonga Adda road heading south-west, plus Haveli lane
    ["M560 820 V1450 M560 1440 H1020 M1280 910 C1620 935 1940 975 2210 990 M1490 925 V1265", 66],
  ],
  houses: [
    [290, 295, 145, 2, "#f3dfb8"], [890, 295, 150, 2, "#edd4aa"], [2285, 325, 155, 2, "#f4e2c2"],
    [1345, 1490, 155, 1, "#edd6b0"], [1535, 1500, 150, 2, "#f2dfc0"],
  ],
  trees: [
    // "m" = Mango tree with golden mangoes, "palm" = Date/fan palm, "cane" = Sugarcane clump, "b" = Bush
    ["palm", 350, 520, 1.1], ["palm", 770, 520, 1.05], ["m", 820, 1120, 1.1], ["m", 1650, 1080, 1.05],
    ["m", 2040, 1035, 1.0], ["palm", 2380, 1080, 1.1], ["m", 2370, 520, 1.1], ["palm", 180, 960, 1.05],
    ["cane", 2375, 1410, 1.0], ["cane", 2375, 1510, 1.05], ["cane", 1655, 1460, 1.0],
    ["cane", 2585, 1140, 1.1], ["cane", 2585, 1420, 1.1],
    ["b", 1045, 550, 0.9], ["b", 1810, 550, 0.9], ["b", 1710, 1345, 0.9], ["b", 2270, 1345, 0.9],
  ],
  npcPos: {
    imam:    { x: 675,  y: 545 },
    grain:   { x: 1120, y: 525 },
    cloth:   { x: 1560, y: 535 },
    baker:   { x: 2010, y: 540 },
    teacher: { x: 920,  y: 895 },
    muhtar:  { x: 2150, y: 995 },
    rival:   { x: 2275, y: 995 },
    widow:   { x: 340,  y: 1115 },
    smith:   { x: 1180, y: 1265 },
    midwife: { x: 1505, y: 1245 },
    farmer:  { x: 2230, y: 1265 },
    khanci:  { x: 560,  y: 1435 },
    horse:   { x: 950,  y: 1485 },
  },
  stops: [[560, 690], [820, 635], [1140, 575], [1560, 575], [1960, 580], [1380, 935], [1760, 965], [1520, 1280], [920, 945]],
  landmarks: {
    gate: { x: 200, y: 740 },
    banyan: { x: 1280, y: 840 },
    canalX: 2490,
    bridgeY: 1280,
    hauz: { x: 560, y: 690 },
  },
};

const LAYOUTS = {
  ottoman: OTTOMAN_LAYOUT,
  punjab: PUNJAB_LAYOUT,
};
export const SPOTS = OTTOMAN_LAYOUT.spots;

const LINES = {
  ottoman: {
    muhtar:  "Keep your word and look after your street. A town remembers everything.",
    imam:    "As-salamu alaykum. When the call comes, join us in the courtyard — that's how neighbours stay brothers.",
    baker:   "Hot loaves since Fajr! Step up to the fırın whenever you want a shift.",
    cloth:   "Caravans from Aleppo brought fine cloth yesterday. Come serve at the stall!",
    grain:   "Bring me onions, chickpeas or wheat — and check today's special Town Orders for bonus pay!",
    khanci:  "Drive a caravan cart run from the khan to the bazaar any time — once you own a horse, you earn +45% more!",
    horse:   `A sturdy Anatolian horse costs ${HORSE_COST} kuruş and carries you swiftly across town.`,
    smith:   "Iron doesn't lie, friend. Strike it straight while it glows.",
    teacher: "The children are reciting Surat al-Fatiha today. May Allah bless those who care for the mektep.",
    midwife: "Drink clean water from the çeşme and rest when your arms ache.",
    widow:   "May Allah reward every neighbour who checks on our street.",
    farmer:  "Water your growing beds to shave half an hour off their grow time!",
    rival:   "Running a town takes wealth and connections, my friend. Remember that on voting day.",
  },
  punjab: {
    muhtar:  "Keep your zaban (word) and care for your mohalla. Lahore remembers an honest hand.",
    imam:    "As-salamu alaykum! Come sit by the wudu hauz in the Jama Masjid sehan after jama'ah — hearts meet there.",
    baker:   "Garama-garam kalonji naan and kulchas straight from the sunken clay tandoor! Take a shift whenever you're ready.",
    cloth:   "Sweet Multani mangoes, gur, phulkari shawls and cool lassi in Anarkali Bazaar today — come run the dukan!",
    grain:   "Bring your sarson, kapas cotton and kanak wheat to my mandi — special Town Orders pay extra rupees!",
    khanci:  "Steer a jingling Lahori Tonga along the Nehr canal bank! With your own mare, you keep +45% more.",
    horse:   `A fine Punjab mare costs ${HORSE_COST} rupees — ride across the canal bridge and earn top tonga fares!`,
    smith:   "Under this bamboo shed, honest steel outlasts big boasts, bhai. Keep your work clean.",
    teacher: "The children on the maktab verandah just finished Juz Amma. Pray for them!",
    midwife: "Cool water drawn by the bullock khooh and a clean heart — the best hakim medicine.",
    widow:   "May Allah put barakah in every home that looks out for orphans in our mohalla.",
    farmer:  "Open the khal sluice from the canal to water your sarson and cotton beds — they'll ripen 35 minutes faster!",
    rival:   "A Chaudhry needs land and silver, friend. We'll see whom the biradari chooses at the Bari Haveli gardens.",
  },
};

const GREET = {
  ottoman: ["As-salamu alaykum!", "Wa alaykum as-salam!", "Fine breeze over the hills.", "Fresh loaves at Hasan Usta's fırın!", "Check today's Town Orders at Rıza's stall!"],
  punjab:  ["As-salamu alaykum!", "Wa alaykum as-salam!", "Look at the kites over Anarkali!", "Cool breeze off the Nehr canal!", "Hot kalonji naans at Fazal Din's tandoor!", "Tonga leaving from Lahori Darwaza!"],
};

function blockers(M) {
  const out = [];
  const S = M.spots;
  const add = (k, pad = 0) => {
    const s = S[k];
    out.push({ x0: s.x - s.w / 2 - pad, x1: s.x + s.w / 2 + pad, y0: s.y - s.d - 10, y1: s.y + 6 });
  };
  for (const k of ["neighbour", "house", "widow", "masjid", "mektep", "konak", "bazaar", "bakery", "smithy", "khan"]) add(k);
  out.push({ x0: S.horses.x - 130, x1: S.horses.x + 130, y0: S.horses.y - 90, y1: S.horses.y + 75 });
  if (M.landmarks) {
    const { gate, banyan, canalX, bridgeY } = M.landmarks;
    if (gate) {
      out.push({ x0: gate.x - 46, x1: gate.x + 46, y0: gate.y - 150, y1: gate.y - 58 });
      out.push({ x0: gate.x - 46, x1: gate.x + 46, y0: gate.y + 58, y1: gate.y + 150 });
    }
    if (banyan) out.push({ x0: banyan.x - 68, x1: banyan.x + 68, y0: banyan.y - 52, y1: banyan.y + 46 });
    if (canalX) {
      out.push({ x0: canalX - 44, x1: canalX + 44, y0: 240, y1: bridgeY - 52 });
      out.push({ x0: canalX - 44, x1: canalX + 44, y0: bridgeY + 52, y1: 1585 });
    }
  }
  return out;
}
function blocked(x, y, rects) {
  if (x < 70 || x > WW - 70 || y < 250 || y > 1575) return true;
  return rects.some((r) => x > r.x0 && x < r.x1 && y > r.y0 && y < r.y1);
}

function folkAt(i, t, stops) {
  const r = rng(i * 37 + 11);
  const order = Array.from({ length: 5 }, () => stops[Math.floor(r() * stops.length)]);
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
  return { x: stops[0][0], y: stops[0][1], dir: { x: 0, y: 1 }, moving: false, phase: 0 };
}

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

export default function World({ L, ui }) {
  const { game, events, setEvents, act, busy, err, setErr } = L;
  const { ChoiceModal, EventCard, Modal } = ui;
  const { user } = useAuth();
  const nav = useNavigate();

  const setting = game.setting || "ottoman";
  const M = LAYOUTS[setting] || OTTOMAN_LAYOUT;
  const curSpots = M.spots;
  const curField = M.field;
  const curSquare = M.square;
  const curNpcPos = M.npcPos;
  const T = themeOf(setting);
  const P = peopleOf(setting);
  const FAMS = familiesOf(setting);
  const HLIST = housesOf(setting);
  const money = T.money;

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
      x: curSpots.house.x, y: curSpots.house.y + 85, dir: { x: 0, y: 1 }, moving: false, phase: 0,
      horseAt: { x: curSpots.house.x + 150, y: curSpots.house.y + 65 },
      t: 0, dt: 0, folk: [], target: null, keys: {}, puffs: [],
    };
  }
  const [riding, setRiding] = useState(false);
  const ridingRef = useRef(false);
  ridingRef.current = !!(game.horse && riding);
  const settingRef = useRef(setting);
  settingRef.current = setting;
  const stopsRef = useRef(M.stops);
  stopsRef.current = M.stops;
  const stick = useRef({ x: 0, y: 0 });
  const [sound, setSound] = useState(() => localStorage.getItem("deenhub_life_sound") !== "off");
  const soundOn = useRef(sound);
  soundOn.current = sound;
  const audioWoken = useRef(false);
  useEffect(() => () => stopSound(), []);

  const clock = gameClock(now);
  const skyOverride = useMemo(() => (typeof location !== "undefined" && new URLSearchParams(location.search).get("sky")) || "", []);
  const sky = skyOverride || skyOf(clock.min);
  const night = sky === "night";
  const curPrayer = prayerNow(clock.min);
  const nxtPrayer = nextPrayer(clock.min);
  const prayedThis = curPrayer && game.prayed?.includes(curPrayer.id);

  const wake = () => {
    audioWoken.current = true;
    if (soundOn.current) startSound(night, setting);
  };
  useEffect(() => {
    if (audioWoken.current && soundOn.current) startSound(night, setting);
  }, [night, setting]);

  const [panel, setPanel] = useState(null);
  const [choiceOpen, setChoiceOpen] = useState(false);
  const [after, setAfter] = useState(false);
  const [say, setSay] = useState(null);
  const tutKey = `deenhub_life_tut_${setting}`;
  const [tut, setTut] = useState(() => !localStorage.getItem(tutKey));
  const [goalsOpen, setGoalsOpen] = useState(false);
  const [horseName, setHorseName] = useState("");
  const [voteResult, setVoteResult] = useState(null);
  const [gain, setGain] = useState(null);

  // When switching worlds (Ottoman <-> Punjab), snap player & horse to that town's home courtyard
  const prevSetting = useRef(setting);
  useEffect(() => {
    if (prevSetting.current !== setting) {
      prevSetting.current = setting;
      const hs = (LAYOUTS[setting] || OTTOMAN_LAYOUT).spots.house;
      st.current.x = hs.x;
      st.current.y = hs.y + 85;
      st.current.horseAt = { x: hs.x + 150, y: hs.y + 65 };
      st.current.target = null;
      st.current.puffs = [];
      setRiding(false);
      setTut(!localStorage.getItem(`deenhub_life_tut_${setting}`));
    }
  }, [setting]);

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

  const rects = useMemo(() => blockers(M), [M]);
  const liveBeds = useMemo(() => game.beds.map((b) => ({ ...b, ...bedState(b, now) })), [game.beds, now]);

  const startJob = useCallback((job) => {
    if (!JOBS[job]) return;
    nav(`/life/work/${job}`);
  }, [nav]);

  const openPerson = useCallback((who) => {
    setPanel({ person: who });
    if (!game.people?.[who]?.talked) act("talk", { who });
  }, [act, game.people]);

  /* ---------- interactive spots ---------- */
  const spots = useMemo(() => {
    const list = [];
    const ripeCount = liveBeds.filter((b) => b.stage === "ripe" || b.stage === "late").length;
    const tendCount = liveBeds.filter((b) => b.canTend).length;
    const readyOrders = (game.orders || []).filter((o) => !o.done && (game.store[o.crop] || 0) >= o.qty).length;
    const cp = M.choicePos || { x: curSquare.x, y: curSquare.y + 10 };

    if (game.choice) {
      list.push({ id: "choice", x: cp.x, y: cp.y, icon: game.choice.big ? "⭐" : "💬", label: game.choice.big ? "Night before the vote" : "Today's choice", go: () => setChoiceOpen(true) });
    }
    list.push({ id: "house", x: curSpots.house.x, y: curSpots.house.y + 45, icon: "🏠", label: "Your home & goals", go: () => setPanel({ house: true }) });
    list.push({
      id: "plot", x: (curField.x0 + curField.x1) / 2, y: curField.y0 - 25,
      icon: ripeCount ? "🌾" : tendCount ? "💧" : "🌱",
      label: ripeCount ? `Harvest (${ripeCount} ripe!)` : tendCount ? `Water plot (${tendCount})` : "Your plot",
      go: () => setPanel({ plot: true }),
    });
    list.push({ id: "masjid", x: curSpots.masjid.x, y: curSpots.masjid.y + 45, icon: "🕌", label: curPrayer && !prayedThis ? `Pray ${curPrayer.label} jama'ah` : "The Masjid", go: () => setPanel({ masjid: true }) });
    list.push({ id: "bakery", x: curSpots.bakery.x, y: curSpots.bakery.y + 45, icon: "🫓", label: `Work: ${jobLabel("bakery", setting)}`, go: () => startJob("bakery") });
    list.push({ id: "bazaar", x: curSpots.bazaar.x, y: curSpots.bazaar.y + 45, icon: "⚖️", label: `Work: ${jobLabel("bazaar", setting)}`, go: () => startJob("bazaar") });
    list.push({ id: "grain", x: curSpots.grain.x, y: curSpots.grain.y + 45, icon: readyOrders ? "📜" : "🌾", label: readyOrders ? `Deliver Order (${readyOrders}!)` : `${P.grain.name}'s Mandi`, go: () => setPanel({ grain: true }) });
    list.push({ id: "khan", x: curSpots.khan.x, y: curSpots.khan.y + 45, icon: "🐎", label: `Drive: ${jobLabel("carting", setting)}`, go: () => setPanel({ khan: true }) });
    list.push({ id: "horses", x: curSpots.horses.x, y: curSpots.horses.y + 65, icon: "🐎", label: game.horse ? `${game.horse.name} & ${P.horse.name}` : `${P.horse.name}'s horses`, go: () => setPanel({ horses: true }) });
    list.push({ id: "konak", x: curSpots.konak.x, y: curSpots.konak.y + 165, icon: "🏛️", label: game.leader.phase === "vote" ? `Vote at ${T.hallName}!` : game.leader.phase === "campaign" ? `Stand for ${T.leaderTitle}` : `The ${T.hallName}`, go: () => setPanel({ konak: true }) });

    for (const who of PEOPLE_KEYS) {
      if (who === "muhtar" && game.leader.phase !== "alive") continue;
      if (who === "rival" && game.leader.phase === "alive") continue;
      const pos = curNpcPos[who];
      if (!pos) continue;
      const hasAsk = game.promise?.who === who;
      list.push({ id: `npc-${who}`, x: pos.x, y: pos.y + 12, icon: hasAsk ? "🤝" : "🗣️", label: `${hasAsk ? "Promise: " : ""}${P[who].name}`, go: () => openPerson(who) });
    }
    return list;
  }, [game, liveBeds, curPrayer, prayedThis, setting, M, curSpots, curField, curSquare, curNpcPos, P, T, startJob, openPerson]);

  const s = st.current;
  let near = null, best = REACH;
  for (const p of spots) {
    const d = Math.hypot(p.x - s.x, p.y - s.y);
    if (d < best) { best = d; near = p; }
  }

  const npcs3d = useMemo(() => {
    const out = [];
    const cp = M.choicePos || { x: curSquare.x, y: curSquare.y };
    for (const who of PEOPLE_KEYS) {
      if (who === "muhtar" && game.leader.phase !== "alive") continue;
      if (who === "rival" && game.leader.phase === "alive") continue;
      const pos = curNpcPos[who];
      if (!pos) continue;
      const bang = game.promise?.who === who ? (game.promise.status === "ask" ? "?" : "!") : null;
      out.push({ id: who, look: who, x: pos.x, y: pos.y, face: true, bang });
    }
    if (game.choice) out.push({ id: "choice_giver", look: "teacher", x: cp.x, y: cp.y - 16, face: true, bang: "!" });
    if (game.spouse) out.push({ id: "spouse", look: game.look === "man" ? "spouseW" : "spouseM", x: curSpots.house.x - 95, y: curSpots.house.y + 40, face: true });
    (game.kids || []).forEach((kid, i) => {
      out.push({ id: `kid-${i}`, look: kid.boy ? "man" : "woman", x: curSpots.house.x - 45 + i * 48, y: curSpots.house.y + 55, face: true, kid: true });
    });
    return out;
  }, [game.leader.phase, game.promise, game.choice, game.spouse, game.kids, game.look, M, curSquare, curNpcPos, curSpots]);

  const guideItems = [
    ...(curPrayer && !prayedThis ? [{ id: "pray", done: false, icon: "🕌", label: `${curPrayer.label} jama'ah at masjid`, spot: spots.find((p) => p.id === "masjid") }] : []),
    ...(game.promise ? [{ id: "promise", done: false, icon: "🤝", label: `${game.promise.status === "ask" ? "Request:" : "Promise:"} ${game.promise.name}`, spot: spots.find((p) => p.id === `npc-${game.promise.who}`) }] : []),
    ...(game.choice ? [{ id: "choice", done: false, icon: "💬", label: game.choice.title, spot: spots.find((p) => p.id === "choice") }] : []),
    ...(game.leader.phase === "campaign" && !game.leader.registered ? [{ id: "stand", done: false, icon: "🏛️", label: `Stand for ${T.leaderTitle}`, spot: spots.find((p) => p.id === "konak") }] : []),
    ...(game.leader.phase === "vote" ? [{ id: "vote", done: false, icon: "🗳️", label: `Voting day at ${T.hallName}!`, spot: spots.find((p) => p.id === "konak") }] : []),
    { id: "house_goal", done: game.goals.house, icon: "🏠", label: `Upgrade home (${HLIST[2].cost})`, spot: spots.find((p) => p.id === "house") },
    { id: "horse_goal", done: game.goals.horse, icon: "🐎", label: `Buy a horse (${HORSE_COST})`, spot: spots.find((p) => p.id === "horses") },
    { id: "marry_goal", done: game.goals.marry, icon: "💍", label: "Marry & start a family", spot: spots.find((p) => p.id === "house") },
  ];
  const activeGuide = guideItems.find((g) => !g.done && g.spot);
  const goTo = (spot) => {
    if (!spot) return;
    setGoalsOpen(false);
    setPanel(null);
    s.target = { x: spot.x, y: spot.y + 18, then: () => spot.go() };
  };

  const modalOpen = !!(panel || choiceOpen || after || voteResult || tut || events.some((x) => !x.quiet));
  const paused = useRef(false);
  paused.current = modalOpen;

  const goalFar = activeGuide?.spot && Math.hypot(activeGuide.spot.x - s.x, activeGuide.spot.y - s.y) > 260 ? activeGuide.spot : null;
  const sceneRef = useRef({});
  sceneRef.current = {
    setting,
    look: game.look === "woman" ? "woman" : "man",
    horse: !!game.horse,
    riding: ridingRef.current,
    npcs: npcs3d,
    near,
    goal: goalFar,
  };

  useEffect(() => {
    let v = null;
    try { v = createVillage(mountRef.current, M); } catch { setNoGl(true); return undefined; }
    v3.current = v;
    return () => { v3.current = null; v.dispose(); };
  }, []);

  useEffect(() => { v3.current?.setSky(sky); }, [sky, noGl]);

  const layout = useMemo(() => ({
    setting,
    S: curSpots,
    map: {
      square: M.square,
      field: M.field,
      lamps: M.lamps,
      roads: M.roads,
      houses: M.houses,
      trees: M.trees,
      landmarks: M.landmarks,
    },
    house: game.house || 1,
    night,
    beds: liveBeds.map((b) => ({ crop: b.crop, stage: b.stage })),
    season: game.season || null,
  }), [setting, curSpots, M, game.house, night, liveBeds, game.season]);
  const layoutKey = JSON.stringify(layout);
  useEffect(() => { v3.current?.setLayout(layout); }, [layoutKey, noGl, layout]);

  useEffect(() => {
    let raf = 0, last = performance.now();
    const down = (e) => {
      audioWoken.current = true;
      if (soundOn.current) startSound(skyOf(gameClock().min) === "night", settingRef.current);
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
          if (soundOn.current) step(settingRef.current === "punjab" && ridingRef.current);
        }
      }
      if (ridingRef.current) s.horseAt = { x: s.x + 55, y: s.y + 15 };
      s.puffs = s.puffs.filter((p) => s.t - p.t < 0.7);
      s.folk = Array.from({ length: 8 }, (_, i) => ({ ...folkAt(i, s.t, stopsRef.current), kid: i % 4 === 3 }));
      s.dt = dt;
      const v = v3.current;
      if (v) {
        const sc = sceneRef.current;
        v.frame({
          t: s.t, dt, me: s, folk: s.folk, setting: sc.setting, look: sc.look,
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

  const v = v3.current;
  const nearPt = v && near ? v.project(near.x, near.y, 2.3) : null;
  let closest = null, cd = 110;
  s.folk.forEach((f, i) => {
    const d = Math.hypot(f.x - s.x, f.y - s.y);
    if (d < cd && !(near && Math.hypot(f.x - near.x, f.y - near.y) < 95)) { cd = d; closest = { f, i }; }
  });
  const greetList = GREET[setting] || GREET.ottoman;
  const bubbles = v && closest ? [{ i: closest.i, p: v.project(closest.f.x, closest.f.y, 1.75), text: greetList[(closest.i + Math.floor(s.t / 6)) % greetList.length] }].filter((x) => x.p.on) : [];

  const goalsDone = [game.goals.house, game.goals.horse, game.goals.marry].filter(Boolean).length;
  const mahrCost = game.look === "man" ? MAHR + WEDDING_FEAST : WEDDING_FEAST;
  const linesMap = LINES[setting] || LINES.ottoman;

  return (
    <div className="wd-root" onPointerDownCapture={wake} onContextMenu={(e) => e.preventDefault()}>
      <div ref={mountRef} className="wd-3d" onPointerDown={pDown} onPointerMove={pMove} onPointerUp={pUp}
        onPointerCancel={(e) => { touches.current.delete(e.pointerId); if (!touches.current.size) drag.current = null; }}
        role="application" aria-label={`The town of ${game.town}. Walk with arrow keys or the stick.`} />
      {noGl && <div className="wd-say err">Your browser can&apos;t show 3D right now. Try Chrome or Safari, or turn on hardware acceleration.</div>}
      <div className={"wd-vig" + (night ? " night" : "")} aria-hidden="true" />
      {bubbles.map((bb) => <div key={bb.i} className="wd-bubble" style={{ transform: `translate(${Math.round(bb.p.x)}px, ${Math.round(bb.p.y)}px)` }}>{bb.text}</div>)}
      {nearPt?.on && <div className="wd-near" style={{ transform: `translate(${Math.round(nearPt.x)}px, ${Math.round(nearPt.y + Math.sin(s.t * 4) * 5)}px)` }} aria-hidden="true">{near.icon}</div>}

      {/* top HUD */}
      <div className="wd-top">
        <button type="button" className="wd-chip" onClick={() => nav("/home")} aria-label="Leave the game">✕</button>
        <div className="wd-name" onClick={() => setPanel({ house: true })} style={{ cursor: "pointer" }}>
          <b>{T.emoji} {game.title ? `${game.title} of ` : ""}{game.town}</b>
          <small>Day {game.day} · {clockText(clock.min)} {night ? "🌙" : "☀️"} · {game.standing?.badge} {game.standing?.label}</small>
        </div>
        <button type="button" className="wd-chip gold" onClick={() => setPanel({ house: true })} aria-label={`${game.coins} ${money}`}>
          🪙 {game.coins} <small>{money}</small>
        </button>
        {gain && <span className="wd-gain" aria-live="polite">+{gain} 🪙</span>}
        <button type="button" className="wd-chip" onClick={() => setPanel({ stamina: true })} title="Your strength">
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
        <button type="button" className="wd-chip" onClick={() => setPanel({ map: true })} title="Quick-walk anywhere in town">
          🧭 Places
        </button>
        {game.season && SEASONS[game.season] && <span className="wd-chip">{SEASONS[game.season].emoji} {SEASONS[game.season].label}</span>}
        <span className="wd-grow" />
        <button type="button" className="wd-chip" onClick={() => nav("/life/journal")}>📔 Journal</button>
        <button type="button" className="wd-chip" onClick={() => {
          audioWoken.current = true;
          const next = !sound;
          setSound(next);
          localStorage.setItem("deenhub_life_sound", next ? "on" : "off");
          if (next) startSound(night, setting); else stopSound();
        }} aria-label={sound ? "Sound off" : "Sound on"}>{sound ? "🔊" : "🔈"}</button>
        <button type="button" className="wd-chip" onClick={full} aria-label="Full screen">⛶</button>
      </div>

      <div className="wd-view">
        {viewMoved && <button type="button" className="wd-chip" onClick={resetView}>🎥 Reset view</button>}
      </div>
      {say && <div className="wd-say">{say}</div>}
      {err && !panel && <div className="wd-say err" onClick={() => setErr("")}>{err}</div>}

      <Stick vec={stick} />
      <button type="button" className={"wd-act" + (near ? " on" : "")} disabled={!near} onClick={() => near?.go()}>
        <span>{near ? near.icon : "✋"}</span>
        <small>{near ? near.label : "Walk up to something"}</small>
      </button>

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
        <div className="wd-tut" onClick={() => { setTut(false); localStorage.setItem(tutKey, "1"); }}>
          <div>
            <h2>Welcome to {game.town}! ({T.place})</h2>
            <p>🌱 <b>Plot &amp; watering:</b> plant {setting === "punjab" ? "sarson mustard, cotton and wheat" : "onions, chickpeas and wheat"}. Water growing beds to shave <b>35 minutes</b> off their clock, and fill <b>Town Orders</b> at the mandi for 1.4× bonus pay!</p>
            <p>🐎 <b>3 lively jobs:</b> bake at the {T.bakeryName}, serve customers at {T.bazaarName}, or steer a <b>{T.cartName}</b> down the trade road!</p>
            <p>🕌 <b>In-game prayers:</b> walk to the masjid at town prayer times to meet neighbours (salah never gives game energy; real prayer times pause the game).</p>
            <p>🗳️ <b>Rise to {T.leaderTitle}:</b> build a trusted name, marry, buy a horse, upgrade your home — and win the town vote when old {P.muhtar.name} passes on!</p>
            <button type="button" className="btn btn-primary">Step into {game.town}</button>
          </div>
        </div>
      )}

      <div className="wd-rotate"><div className="wd-phone" /><p>Turn your phone sideways to play</p></div>

      {/* ---------- MODALS ---------- */}
      {ev && showable.includes(ev) && !choiceOpen && (
        <EventCard ev={ev} money={money} left={showable.length - 1} onNext={() => setEvents((q) => q.slice(1))} />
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

      {/* Quick-Travel Town Map & People Directory */}
      {panel?.map && (
        <Modal onClose={() => setPanel(null)} wide>
          <h2>🧭 {game.town} Directory (Tap to walk there)</h2>
          <div className="lf-dir-grid">
            {[
              ["plot", "🌱", "Your crop plot"],
              ["house", "🏠", "Your home & goals"],
              ["bakery", "🫓", `Job: ${jobLabel("bakery", setting)}`],
              ["bazaar", "⚖️", `Job: ${jobLabel("bazaar", setting)}`],
              ["khan", "🐎", `Job: ${jobLabel("carting", setting)}`],
              ["grain", "🌾", `${P.grain.name}'s Mandi & Orders`],
              ["masjid", "🕌", "The Masjid"],
              ["horses", "🐎", `${P.horse.name}'s horses`],
              ["konak", "🏛️", `The ${T.hallName}`],
            ].map(([id, ic, lbl]) => {
              const sp = spots.find((p) => p.id === id);
              return sp ? (
                <button key={id} type="button" className="lf-dir-btn" onClick={() => goTo(sp)}>
                  <span>{ic}</span><b>{lbl}</b>
                </button>
              ) : null;
            })}
          </div>
          <h3>🗣️ People of {game.town}</h3>
          <div className="lf-dir-grid">
            {PEOPLE_KEYS.map((who) => {
              const sp = spots.find((p) => p.id === `npc-${who}`);
              if (!sp) return null;
              const kn = game.people?.[who]?.k || 0;
              return (
                <button key={who} type="button" className="lf-dir-btn" onClick={() => goTo(sp)}>
                  <span>{game.promise?.who === who ? "🤝" : "🗣️"}</span>
                  <span><b>{P[who].name}</b><small className="muted"> · {kn}/100</small></span>
                </button>
              );
            })}
          </div>
        </Modal>
      )}

      {/* Strength */}
      {panel?.stamina && (
        <Modal onClose={() => setPanel(null)}>
          <h2>💪 Your strength ({game.stamina.now}%)</h2>
          <div className="lf-progress"><span style={{ width: `${game.stamina.now}%` }} /></div>
          <p className="small muted">
            {game.stamina.now >= 100 ? "You are fully rested." : `Recovers naturally over real time (full in ${fmtLeft(game.stamina.full - now)}).`}
          </p>
          <p className="small">
            Play as long as you like: even when tired, you can practise any job mini-game to raise your skills, talk to neighbours and attend the masjid!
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

      {/* Your Plot (with interactive Water & Weed speed boost!) */}
      {panel?.plot && (
        <Modal onClose={() => { setPanel(null); setErr(""); }} wide>
          <h2>🌱 Your plot ({liveBeds.length} beds)</h2>
          <p className="small muted">
            Crops grow on a real clock — and you can <b>water &amp; weed</b> each growing bed every 20 minutes to shave <b>35 minutes</b> off its timer!
          </p>
          <div className="lf-beds">
            {liveBeds.map((b, i) => {
              const C = b.crop ? cropDef(b.crop, setting) : null;
              return (
                <div key={i} className={"lf-bed-card s-" + b.stage}>
                  <div className="lf-bed-head">
                    <b>Bed {i + 1}: {C ? `${C.emoji} ${C.label}` : "Empty soil"}</b>
                    <span className="lf-badge">
                      {b.stage === "empty" ? "Ready to plant" : b.stage === "ripe" ? "Ripe!" : b.stage === "late" ? "Pick soon!" : b.stage === "spoiled" ? "Spoiled" : `Ready in ${fmtLeft((b.ready || 0) - now)}`}
                    </span>
                  </div>
                  {(b.stage === "sprout" || b.stage === "growing") && (
                    <>
                      <div className="lf-progress"><span style={{ width: `${Math.round(clamp(b.k) * 100)}%` }} /></div>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        disabled={busy || !b.canTend || game.stamina.now < TEND_TIRE}
                        onClick={async () => {
                          const d = await act("tend", { bed: i });
                          if (d) setSay("💧 Watered & weeded! (-35m grow time, +5 Farming XP)");
                        }}
                      >
                        {b.canTend ? `💧 Water & weed (-35m · -${TEND_TIRE}% strength)` : `💧 Watered (next in ${fmtLeft((b.nextTend || 0) - now)})`}
                      </button>
                    </>
                  )}
                  {(b.stage === "empty" || b.stage === "spoiled") && (
                    <div className="lf-btns">
                      {b.stage === "spoiled" ? (
                        <button type="button" disabled={busy} onClick={() => act("harvest", { bed: i })}>Clear spoiled bed</button>
                      ) : CROP_KEYS.map((ck) => {
                        const cr = cropDef(ck, setting);
                        return (
                          <button key={ck} type="button" disabled={busy || game.coins < cr.seed || game.stamina.now < FARM_TIRE}
                            onClick={() => act("plant", { bed: i, crop: ck })}>
                            {cr.emoji} {cr.label} ({cr.seed} {money} · {cr.hours}h)
                          </button>
                        );
                      })}
                    </div>
                  )}
                  {(b.stage === "ripe" || b.stage === "late") && (
                    <button type="button" className="btn btn-primary btn-sm" disabled={busy || game.stamina.now < FARM_TIRE}
                      onClick={() => act("harvest", { bed: i })}>
                      Harvest {C.label} (-{FARM_TIRE}% strength)
                    </button>
                  )}
                </div>
              );
            })}
          </div>
          <div className="lf-store">
            <b>Storeroom:</b>
            {CROP_KEYS.map((k) => {
              const C = cropDef(k, setting);
              return (
                <span key={k} className={"lf-good" + ((game.store[k] || 0) ? "" : " none")}>
                  {C.emoji} {C.label}: {game.store[k] || 0}
                </span>
              );
            })}
          </div>
        </Modal>
      )}

      {/* Grain / Mandi Stall + Daily Town Orders */}
      {panel?.grain && (
        <Modal onClose={() => { setPanel(null); setErr(""); }} wide>
          <h2>🌾 {P.grain.name}&apos;s Mandi Stall</h2>
          {game.orders?.length > 0 && (
            <div className="card lf-subcard">
              <b>📜 Today&apos;s Special Town Orders (~1.4× bonus pay + familiarity!)</b>
              {game.orders.map((ord) => {
                const have = game.store[ord.crop] || 0;
                return (
                  <div key={ord.id} className={"lf-build" + (ord.done ? " done" : "")}>
                    <span className="lf-build-emoji">{ord.emoji}</span>
                    <span className="lf-build-text">
                      <b>{ord.buyerName}: {ord.qty} sacks of {ord.cropLabel}</b>
                      <small>You have {have}/{ord.qty} · Pays {ord.pay} {money} + trust</small>
                    </span>
                    {ord.done ? <span className="lf-built">Delivered ✓</span> : (
                      <button type="button" className="btn btn-primary btn-sm" disabled={busy || have < ord.qty}
                        onClick={async () => {
                          const d = await act("order", { id: ord.id });
                          if (d) setSay(`📜 Order delivered to ${ord.buyerName}: +${d.pay} ${money}!`);
                        }}>
                        Deliver (+{ord.pay})
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <h3>Regular Mandi Rates</h3>
          <div className="lf-build-list">
            {CROP_KEYS.map((k) => {
              const C = cropDef(k, setting);
              const have = game.store[k] || 0;
              const price = game.prices[k];
              return (
                <div key={k} className="lf-build">
                  <span className="lf-build-emoji">{C.emoji}</span>
                  <span className="lf-build-text">
                    <b>{C.label} ({have} in store)</b>
                    <small>Today: {price} {money} per sack</small>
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
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => openPerson("grain")}>🗣️ Talk to {P.grain.name}</button>
          </div>
        </Modal>
      )}

      {/* Masjid */}
      {panel?.masjid && (
        <Modal onClose={() => { setPanel(null); setErr(""); }}>
          <h2>🕌 The Town Masjid</h2>
          <p className="small muted">Town clock: <b>{clockText(clock.min)}</b> (40 real minutes per town day; real prayer times pause the game).</p>
          {curPrayer ? (
            <div className="card lf-subcard">
              <b>🕌 {curPrayer.label} jama&apos;ah is gathered now</b>
              <p className="small">Praying together gives no game energy or coins — afterwards you sit in the courtyard and get to know your neighbours.</p>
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
            <p className="small">Next jama&apos;ah: <b>{nxtPrayer.label}</b> at {clockText(nxtPrayer.min)} (in {fmtLeft(msUntilMin(clock.min, nxtPrayer.min))}).</p>
          )}
          <div className="lf-row" style={{ marginTop: 10 }}>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => openPerson("imam")}>🗣️ Greet {P.imam.name}</button>
          </div>
        </Modal>
      )}

      {/* Caravanserai / Serai & Tonga Adda */}
      {panel?.khan && (
        <Modal onClose={() => { setPanel(null); setErr(""); }}>
          <h2>🐎 {T.khanName}</h2>
          <p className="small">
            {setting === "punjab"
              ? "Travellers from Amritsar, Multan and Kashmir rest in the red-brick serai while tongas rattle out toward Anarkali Bazaar."
              : "Merchants from Bursa, Konya and Aleppo unload crates in the stone courtyard."}
          </p>
          <div className="card lf-subcard">
            <b>🐎 {jobLabel("carting", setting)} (3-lane road mini-game!)</b>
            <p className="small muted">
              {game.horse
                ? `Hitch ${game.horse.name} to your own ${T.cartName.toLowerCase()} for +45% bonus wages!`
                : `Drive the serai's borrowed ${T.cartName.toLowerCase()} now — and earn +45% more once you buy your own horse from ${P.horse.name}!`}
            </p>
            <button type="button" className="btn btn-primary" onClick={() => { setPanel(null); startJob("carting"); }}>
              Start {jobLabel("carting", setting)}
            </button>
          </div>
          <div className="lf-row" style={{ marginTop: 10 }}>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => openPerson("khanci")}>🗣️ Talk to {P.khanci.name}</button>
          </div>
        </Modal>
      )}

      {/* Horses */}
      {panel?.horses && (
        <Modal onClose={() => { setPanel(null); setErr(""); }}>
          <h2>🐎 {P.horse.name}&apos;s horses</h2>
          {game.horse ? (
            <>
              <p><b>{game.horse.name}</b> is your horse! Tap 🐎 in the top bar any time to ride swiftly across {game.town}, and earn +45% higher pay on every {jobLabel("carting", setting)}.</p>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => { setRiding((r) => !r); setPanel(null); }}>
                {riding ? "Dismount" : `Ride ${game.horse.name}`}
              </button>
            </>
          ) : (
            <>
              <p className="small">Your own horse costs <b>{HORSE_COST} {money}</b> — ride 55% faster across town and earn +45% more on every {T.cartName.toLowerCase()} run!</p>
              <form className="lf-row" onSubmit={async (e) => {
                e.preventDefault();
                const d = await act("horse", { name: horseName });
                if (d) { setRiding(true); setPanel(null); }
              }}>
                <input value={horseName} onChange={(e) => setHorseName(e.target.value)} placeholder={setting === "punjab" ? "Name (e.g. Badal or Sher)" : "Name (e.g. Rüzgar)"} maxLength={16} required />
                <button type="submit" className="btn btn-primary" disabled={busy || game.coins < HORSE_COST}>
                  Buy ({HORSE_COST} {money})
                </button>
              </form>
            </>
          )}
          <div className="lf-row" style={{ marginTop: 12 }}>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => openPerson("horse")}>🗣️ Talk to {P.horse.name}</button>
          </div>
        </Modal>
      )}

      {/* Named Person */}
      {panel?.person && P[panel.person] && (() => {
        const who = panel.person;
        const personObj = P[who];
        const kn = game.people?.[who]?.k || 0;
        const pr = game.promise?.who === who ? game.promise : null;
        const fam = FAMS[who];
        return (
          <Modal onClose={() => { setPanel(null); setErr(""); }}>
            <h2>🗣️ {personObj.name}</h2>
            <p className="small muted">{personObj.role[0].toUpperCase() + personObj.role.slice(1)} · Familiarity: {kn}/100</p>
            <div className="lf-progress"><span style={{ width: `${kn}%` }} /></div>
            <p className="lf-quote">“{linesMap[who]}”</p>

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
                <b>💍 Ask {personObj.name}&apos;s family about marriage</b>
                <p className="small">
                  Proposal to marry <b>{fam[game.look]}</b>. Needs familiarity {kn}/{MARRY_KNOW}, a trusted good name, and{" "}
                  <b>{mahrCost} {money}</b> ({game.look === "man" ? `${MAHR} mahr + ${WEDDING_FEAST} walima` : `${WEDDING_FEAST} walima`}).
                </p>
                <button type="button" className="btn btn-primary btn-sm" disabled={busy || kn < MARRY_KNOW || game.coins < mahrCost}
                  onClick={async () => { const d = await act("marry", { family: who }); if (d) setPanel(null); }}>
                  Ask for marriage ({mahrCost} {money})
                </button>
              </div>
            )}
          </Modal>
        );
      })()}

      {/* Konak / Bari Haveli & Election */}
      {panel?.konak && (
        <Modal onClose={() => { setPanel(null); setErr(""); }} wide>
          <h2>🏛️ The {T.hallName}</h2>
          <p className="small"><b>Your standing:</b> {game.standing?.badge} {game.standing?.label} — <i>{game.mood}</i></p>
          {game.act >= 2 && (
            <div className="card lf-subcard">
              <b>🌟 You are the {T.leaderTitle} of {game.town}!</b>
              <p className="small">
                Alhamdulillah — the households of {game.town} entrusted leadership to you. <b>Act 2: Town Leader</b> (taxes &amp; zakat, building wells, roads, school &amp; hospital, caravans &amp; railway, court days and crises) unlocks from this save next!
              </p>
            </div>
          )}
          {game.leader.phase === "alive" && (
            <>
              <p className="small">Old <b>{P.muhtar.name}</b> has served as {T.leaderTitle} of {game.town} for decades. One day the town will gather here to choose a successor they trust.</p>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => openPerson("muhtar")}>🗣️ Speak with {P.muhtar.name}</button>
            </>
          )}
          {game.leader.phase === "ill" && (
            <p className="small"><b>{P.muhtar.name}</b> is resting indoors, gravely ill. Neighbours are praying for him at the masjid.</p>
          )}
          {game.leader.phase === "campaign" && (
            <div className="card lf-subcard">
              <b>🗳️ Election in {game.leader.voteIn} day{game.leader.voteIn === 1 ? "" : "s"}</b>
              <p className="small">
                <b>{P.rival.name}</b> is standing to become {T.leaderTitle}. Enter your name — votes come from your good name, kept promises and neighbours who know you.
              </p>
              {game.leader.registered ? (
                <p className="lf-fixed">✓ Your name is entered for the vote.</p>
              ) : (
                <button type="button" className="btn btn-primary" disabled={busy} onClick={() => act("stand", {})}>
                  Stand for {T.leaderTitle}
                </button>
              )}
            </div>
          )}
          {game.leader.phase === "vote" && (
            <div className="card lf-subcard">
              <b>🗳️ Voting day at the {T.hallName}!</b>
              <p className="small">Elders and heads of every lane have gathered to count the votes.</p>
              <button type="button" className="btn btn-primary" disabled={busy}
                onClick={async () => {
                  const d = await act("vote", {});
                  if (d?.result) { setPanel(null); setVoteResult(d.result); }
                }}>
                Hear the town&apos;s vote
              </button>
            </div>
          )}
        </Modal>
      )}

      {/* Vote Tally */}
      {voteResult && (
        <Modal onClose={() => setVoteResult(null)} wide>
          <div className="lf-event">
            <p className="lf-event-icon" aria-hidden="true">{voteResult.won ? "🌟" : "📜"}</p>
            <h2>{voteResult.won ? `Chosen as ${T.leaderTitle} of ${game.town}!` : `${P.rival.name} wins the vote`}</h2>
            {!voteResult.absent && <p className="lf-pay-total">Your votes: {voteResult.mine} · {P.rival.name}: {voteResult.theirs}</p>}
            <ul className="lf-why">{voteResult.why.map((w, i) => <li key={i}>{w}</li>)}</ul>
            {voteResult.voters?.length > 0 && (
              <div className="lf-voters">
                {voteResult.voters.map((vt) => (
                  <span key={vt.who} className={"lf-good " + (vt.yes ? "" : "none")}>
                    {vt.yes ? "✓" : "–"} {vt.name}
                  </span>
                ))}
              </div>
            )}
            <button type="button" className="btn btn-primary" onClick={() => setVoteResult(null)}>Continue</button>
          </div>
        </Modal>
      )}

      {/* Your Home, Goals, Skills, Setting Switcher & Admin Tools */}
      {panel?.house && (
        <Modal onClose={() => { setPanel(null); setErr(""); }} wide>
          <h2>🏠 {HLIST[game.house]?.label || "Your home"}</h2>
          <p className="small muted">
            {game.hero} · {T.label}
            {game.spouse ? ` · Married to ${game.spouse.name}` : " · Unmarried"}
            {game.kids?.length ? ` · Children: ${game.kids.map((k) => k.name).join(", ")}` : ""}
            {` · Daily household cost: ${game.household} ${money}`}
          </p>
          <p className="small"><b>Standing in {game.town}:</b> {game.standing?.badge} {game.standing?.label} — <i>{game.mood}</i></p>

          <h3>🎯 Act 1 Goals</h3>
          <div className="lf-build-list">
            <div className={"lf-build" + (game.goals.house ? " done" : "")}>
              <span className="lf-build-emoji">🏠</span>
              <span className="lf-build-text">
                <b>{HLIST[game.house + 1] ? `Upgrade: ${HLIST[game.house + 1].label}` : `${HLIST[3].label} (Max)`}</b>
                <small>{HLIST[game.house + 1]?.blurb || "Two storeys, courtyard fountain and 4 crop beds."}</small>
              </span>
              {HLIST[game.house + 1] ? (
                <button type="button" className="btn btn-primary btn-sm" disabled={busy || game.coins < HLIST[game.house + 1].cost}
                  onClick={() => act("house", {})}>
                  🪙 {HLIST[game.house + 1].cost}
                </button>
              ) : <span className="lf-built">Built ✓</span>}
            </div>

            <div className={"lf-build" + (game.goals.horse ? " done" : "")}>
              <span className="lf-build-emoji">🐎</span>
              <span className="lf-build-text">
                <b>{game.horse ? `Horse: ${game.horse.name}` : "Buy your own horse"}</b>
                <small>Ride 55% faster and earn +45% wages on every {jobLabel("carting", setting)}.</small>
              </span>
              {game.horse ? <span className="lf-built">Owned ✓</span> : (
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => goTo(spots.find((p) => p.id === "horses"))}>
                  Walk to {P.horse.name} ({HORSE_COST})
                </button>
              )}
            </div>

            <div className={"lf-build" + (game.goals.marry ? " done" : "")}>
              <span className="lf-build-emoji">💍</span>
              <span className="lf-build-text">
                <b>{game.spouse ? `Family with ${game.spouse.name}` : "Marry & start a family"}</b>
                <small>Build a trusted name and get to know {P.smith.name}, {P.grain.name} or {P.teacher.name} ({mahrCost} {money}).</small>
              </span>
              {game.spouse ? <span className="lf-built">Married ✓</span> : (
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setPanel({ map: true })}>Meet elders</button>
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

          {/* Switch between Ottoman Anatolia & Pakistan/Punjab towns without losing either save! */}
          <div className="card lf-subcard">
            <b>🌍 Play another historical setting (each setting keeps its own saved town!)</b>
            <div className="lf-row">
              {Object.entries(SETTINGS).filter(([, v]) => v.open).map(([k, v]) => {
                const saved = (game.worlds || []).find((w) => w.setting === k);
                const active = k === setting;
                return (
                  <button
                    key={k}
                    type="button"
                    className={active ? "btn btn-primary btn-sm" : "btn btn-ghost btn-sm"}
                    disabled={busy || active}
                    onClick={async () => {
                      const d = await act("switch", { setting: k });
                      if (d) setPanel(null);
                    }}
                  >
                    {v.emoji} {v.label}{active ? " (Here)" : saved ? ` (${saved.town})` : " (Start new)"}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="wd-house" style={{ marginTop: 10 }}>
            <button type="button" className="wd-row" onClick={() => setPanel({ plot: true })}><span>🌱</span>Your crop beds &amp; watering</button>
            <button type="button" className="wd-row" onClick={() => setPanel({ grain: true })}><span>📜</span>Today&apos;s Special Town Orders</button>
            <button type="button" className="wd-row" onClick={() => setPanel({ konak: true })}><span>🏛️</span>{T.leaderTitle} &amp; election status</button>
            <button type="button" className="wd-row" onClick={() => nav("/life/journal")}><span>📔</span>Your journal, tawbah &amp; reflections</button>
          </div>

          {user?.role === "admin" && (
            <details className="lf-energy-help" style={{ marginTop: 12 }}>
              <summary>🔧 Admin testing tools</summary>
              <div className="lf-btns" style={{ marginTop: 6 }}>
                <button type="button" disabled={busy} onClick={() => act("admin", { do: "ripen" })}>🌾 Ripen crops</button>
                <button type="button" disabled={busy} onClick={() => act("admin", { do: "rest" })}>💪 Full strength</button>
                <button type="button" disabled={busy} onClick={() => act("admin", { do: "coins" })}>🪙 +500 {money}</button>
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
