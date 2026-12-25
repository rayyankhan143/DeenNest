// My Life: from peasant to town leader. Open rules shared by app and server.
// Story choices and their hidden consequences live only in worker/lifeStory.js.
// Supports multiple historical settings (c. 1850): Ottoman Anatolia & Punjab
// (old Lahore), with Hijaz coming next.

/* ---------- settings ---------- */
export const SETTINGS = {
  ottoman: {
    label: "Ottoman town",
    place: "Anatolia, around 1850",
    emoji: "🕌",
    open: true,
    money: "kuruş",
    leaderTitle: "Muhtar",
    hallName: "Konak",
    bakeryName: "Fırın",
    bazaarName: "Covered Bazaar",
    khanName: "Caravanserai",
    cartName: "Horse cart",
    fountainName: "Çeşme",
    schoolName: "Mektep",
    blurb: "Stone-and-timber houses, a domed masjid, a covered bazaar, a caravanserai on the trade road, horses and wheat fields.",
  },
  punjab: {
    label: "Punjab town",
    place: "near old Lahore, around 1850",
    emoji: "🌾",
    open: true,
    money: "rupees",
    leaderTitle: "Chaudhry",
    hallName: "Bari Haveli",
    bakeryName: "Tandoor",
    bazaarName: "Anarkali Bazaar",
    khanName: "Serai & Tonga Adda",
    cartName: "Lahori Tonga",
    fountainName: "Khooh (Well)",
    schoolName: "Maktab",
    blurb: "Carved brick havelis, a three-domed Lahori masjid, sarson mustard and cotton fields, hot tandoors and horse-drawn tongas.",
  },
  hijaz: {
    label: "Hijaz port",
    place: "old Jeddah, around 1850",
    emoji: "⛵",
    open: false,
    money: "riyals",
    leaderTitle: "Sheikh",
    hallName: "Majlis",
    blurb: "Coral-stone towers, Hajj ships, pilgrims from every land and Red Sea trade.",
  },
};

export const themeOf = (setting) => SETTINGS[setting] || SETTINGS.ottoman;
export const MONEY = "kuruş"; // fallback when no setting is active

/* ---------- the game's own clock ---------- */
// Every town shares one 40-minute day/night clock, completely separate from
// real prayer times (which pause the game via worker/lifePrayer.js).
export const GAME_DAY_MS = 40 * 60 * 1000;
export const GAME_EPOCH = Date.UTC(2026, 0, 1);
export function gameClock(now = Date.now()) {
  const ms = now - GAME_EPOCH;
  const day = Math.floor(ms / GAME_DAY_MS);
  const min = Math.floor(((ms - day * GAME_DAY_MS) / GAME_DAY_MS) * 1440);
  return { day, min, h: Math.floor(min / 60), m: min % 60 };
}
export const clockText = (min) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
export const msUntilMin = (from, to) => (((to - from) % 1440) + 1440) % 1440 * (GAME_DAY_MS / 1440);

export const GAME_PRAYERS = [
  { id: "fajr", label: "Fajr", min: 5 * 60 },
  { id: "dhuhr", label: "Dhuhr", min: 12 * 60 + 30 },
  { id: "asr", label: "Asr", min: 15 * 60 + 45 },
  { id: "maghrib", label: "Maghrib", min: 18 * 60 + 15 },
  { id: "isha", label: "Isha", min: 19 * 60 + 45 },
];
export const JAMAAH_MIN = 55;
export function prayerNow(min) {
  return GAME_PRAYERS.find((p) => min >= p.min && min < p.min + JAMAAH_MIN) || null;
}
export function nextPrayer(min) {
  return GAME_PRAYERS.find((p) => p.min > min) || GAME_PRAYERS[0];
}
export function skyOf(min) {
  if (min >= 4 * 60 + 30 && min < 6 * 60 + 30) return "dawn";
  if (min >= 6 * 60 + 30 && min < 17 * 60 + 30) return "day";
  if (min >= 17 * 60 + 30 && min < 19 * 60 + 15) return "dusk";
  return "night";
}

/* ---------- strength (tiredness) ---------- */
export const STAMINA_MAX = 100;
export const STAMINA_PER_HOUR = 24;
export const LESSON_STAMINA = 30;
export const LESSONS_MAX = 3;
export const QURAN_PAGE_MS = 40000;
export function staminaAt(st, at, now = Date.now()) {
  return Math.min(STAMINA_MAX, Math.max(0, st + ((now - at) / 3.6e6) * STAMINA_PER_HOUR));
}

/* ---------- skills ---------- */
export const SKILLS = {
  farm: { label: "Farming", emoji: "🌾" },
  craft: { label: "Baking", emoji: "🫓" },
  trade: { label: "Trade & Driving", emoji: "⚖️" },
};
const LEVELS = [0, 40, 100, 180, 300, 450, 650, 900, 1200, 1600, 2100];
export const SKILL_MAX = LEVELS.length - 1;
export function skillLevel(xp = 0) {
  let l = 0;
  while (l < SKILL_MAX && xp >= LEVELS[l + 1]) l++;
  return l;
}
export const skillNext = (xp = 0) => LEVELS[Math.min(SKILL_MAX, skillLevel(xp) + 1)];

/* ---------- day jobs ---------- */
// Anyone can drive a borrowed cart/tonga at the serai/khan; owning your own
// horse boosts carting pay by 45%!
export const SHIFT_SECONDS = 40;
export const MAX_SCORE = 24;
export const JOBS = {
  bakery:  { label: "Bakery", emoji: "🫓", boss: "baker", tire: 26, pay: [12, 28], skill: "craft", blurb: "Bake fresh bread just right, not burnt", game: "baker" },
  bazaar:  { label: "Bazaar stall", emoji: "⚖️", boss: "cloth", tire: 26, pay: [12, 28], skill: "trade", blurb: "Serve each customer what they asked for", game: "merchant" },
  carting: { label: "Tonga & Cart", emoji: "🐎", boss: "khanci", tire: 24, pay: [14, 30], skill: "trade", blurb: "Steer the road, dodge obstacles and deliver goods", game: "cart" },
};
export function jobLabel(job, setting) {
  if (setting === "punjab") {
    if (job === "bakery") return "Tandoor";
    if (job === "bazaar") return "Anarkali Stall";
    if (job === "carting") return "Tonga Run";
  } else {
    if (job === "bakery") return "Fırın Bakery";
    if (job === "bazaar") return "Bazaar Stall";
    if (job === "carting") return "Caravan Cart";
  }
  return JOBS[job]?.label || job;
}
export function shiftPay(job, score, skillXp, name, ownsHorse = false) {
  const j = JOBS[job];
  const n = Math.max(0, Math.min(MAX_SCORE, Math.round(Number(score) || 0)));
  const base = j.pay[0] + ((j.pay[1] - j.pay[0]) * n) / MAX_SCORE;
  const skill = 1 + skillLevel(skillXp) * 0.08;
  const trust = 0.85 + (Math.max(0, Math.min(100, name)) / 100) * 0.3;
  const rig = job === "carting" && ownsHorse ? 1.45 : 1;
  return { total: Math.round(base * skill * trust * rig), score: n, skill, trust, rig };
}
export const shiftSkill = (score) => 12 + Math.round(Math.max(0, Math.min(MAX_SCORE, score)) / 2);

/* ---------- your plot & crops ---------- */
// Internal keys (onion, chickpea, wheat) stay shared; labels & art adapt to
// Punjab (Sarson mustard, Kapas cotton, Kanak wheat) vs Ottoman!
export const CROPS = {
  onion:    { label: "Onions", emoji: "🧅", seed: 3, hours: 1.5, yield: 3, price: 3 },
  chickpea: { label: "Chickpeas", emoji: "🫘", seed: 6, hours: 4, yield: 3, price: 6 },
  wheat:    { label: "Wheat", emoji: "🌾", seed: 10, hours: 8, yield: 4, price: 9 },
};
const PUNJAB_CROPS = {
  onion:    { label: "Sarson (Mustard)", emoji: "🌼", seed: 3, hours: 1.5, yield: 3, price: 3 },
  chickpea: { label: "Kapas (Cotton)", emoji: "☁️", seed: 6, hours: 4, yield: 3, price: 6 },
  wheat:    { label: "Kanak (Wheat)", emoji: "🌾", seed: 10, hours: 8, yield: 4, price: 9 },
};
export const cropDef = (key, setting) => (setting === "punjab" ? PUNJAB_CROPS[key] : CROPS[key]) || CROPS[key];
export const CROP_KEYS = Object.keys(CROPS);
export const FARM_TIRE = 6;
export const TEND_TIRE = 3;
export const TEND_COOLDOWN_MS = 20 * 60 * 1000; // water & weed every 20 min
export const TEND_BOOST_MS = 35 * 60 * 1000;    // shaves 35 min off grow time!
export const SPOIL_HOURS = 24;
export const bedsFor = (house) => 1 + Math.min(3, house || 1);
export function bedState(bed, now = Date.now()) {
  if (!bed?.crop) return { stage: "empty", k: 0 };
  const c = CROPS[bed.crop];
  const k = (now - bed.at) / (c.hours * 3.6e6);
  if (k < 1) {
    const canTend = !bed.tendedAt || now - bed.tendedAt >= TEND_COOLDOWN_MS;
    return { stage: k < 0.5 ? "sprout" : "growing", k, ready: bed.at + c.hours * 3.6e6, canTend, nextTend: bed.tendedAt ? bed.tendedAt + TEND_COOLDOWN_MS : 0 };
  }
  const late = (now - bed.at) / 3.6e6 - c.hours;
  if (late > SPOIL_HOURS * 2) return { stage: "spoiled", k: 1 };
  return { stage: late > SPOIL_HOURS ? "late" : "ripe", k: 1 };
}
export const cropYield = (crop, farmXp, stage) => {
  const full = CROPS[crop].yield + Math.floor(skillLevel(farmXp) / 3);
  return stage === "ripe" ? full : stage === "late" ? Math.ceil(full / 2) : 0;
};
export function cropPrice(crop, day) {
  const h = [...`${crop}${day}`].reduce((a, ch) => (Math.imul(a, 31) + ch.charCodeAt(0)) | 0, 9);
  const drift = ((h >>> 0) % 41 - 20) / 100;
  return Math.max(1, Math.round(CROPS[crop].price * (1 + drift)));
}

// Daily Mandi / Bazaar orders: 2 special contracts each calendar day paying ~1.4x!
export function dailyOrders(day, setting) {
  const h = [...`ord:${day}:${setting}`].reduce((a, c) => (Math.imul(a, 31) + c.charCodeAt(0)) | 0, 17) >>> 0;
  const buyers = ["baker", "khanci", "teacher", "midwife"];
  return [0, 1].map((idx) => {
    const ck = CROP_KEYS[(h + idx * 2) % CROP_KEYS.length];
    const C = cropDef(ck, setting);
    const qty = ck === "wheat" ? 3 : 3 + ((h + idx) % 2);
    const who = buyers[(h + idx * 3) % buyers.length];
    const unit = cropPrice(ck, day);
    const pay = Math.round(unit * qty * 1.42) + 4;
    return { id: `${day}-${idx}`, crop: ck, cropLabel: C.label, emoji: C.emoji, qty, who, pay };
  });
}

/* ---------- life goals ---------- */
export const HOUSES_BY_SETTING = {
  ottoman: [
    null,
    { label: "One-room stone cottage", blurb: "Where you start: one room, a hearth and two crop beds." },
    { label: "Two-room timbered house", cost: 1100, blurb: "Stone ground floor, timber upper room and a 3rd crop bed." },
    { label: "Konak-style courtyard home", cost: 2200, blurb: "Two floors, walled courtyard fountain and 4 crop beds." },
  ],
  punjab: [
    null,
    { label: "One-room kacha-pakka home", blurb: "Where you start: brick hearth, charpai verandah and two beds." },
    { label: "Pakka brick house", cost: 1100, blurb: "Lahori red brick, carved wooden doorway and a 3rd crop bed." },
    { label: "Courtyard Haveli", cost: 2200, blurb: "Two storeys with carved jharokha balcony, sehan fountain and 4 beds." },
  ],
};
export const HOUSES = HOUSES_BY_SETTING.ottoman;
export const housesOf = (setting) => HOUSES_BY_SETTING[setting] || HOUSES_BY_SETTING.ottoman;

export const HORSE_COST = 750;
export const MAHR = 480;
export const WEDDING_FEAST = 220;
export const MARRY_NAME = 55;
export const MARRY_KNOW = 40;
export const CHILD_DAYS = [3, 9];
export const householdCost = (s) => 5 + (s.spouse ? 5 : 0) + (s.kids?.length || 0) * 3 + (s.horse ? 3 : 0);
export const GOAL_XP = 30;

/* ---------- the people of the town (per setting) ---------- */
export const PEOPLE_BY_SETTING = {
  ottoman: {
    muhtar:  { name: "Mehmed Ağa", role: "the muhtar, the old town leader", spot: "konak" },
    imam:    { name: "Imam Yusuf Efendi", role: "the imam of the masjid", spot: "masjid" },
    baker:   { name: "Hasan Usta", role: "the master baker at the fırın", spot: "bakery" },
    cloth:   { name: "Ali Bey", role: "the cloth seller in the covered bazaar", spot: "bazaar" },
    grain:   { name: "Rıza", role: "the grain merchant", spot: "grain" },
    khanci:  { name: "Selim", role: "keeper of the caravanserai", spot: "khan" },
    horse:   { name: "Kemal", role: "the horse trader", spot: "horses" },
    smith:   { name: "Osman Usta", role: "the blacksmith", spot: "smithy" },
    teacher: { name: "Hoca Ahmed", role: "the teacher at the mektep", spot: "mektep" },
    midwife: { name: "Fatma Hanım", role: "the midwife and healer", spot: "fountain" },
    widow:   { name: "Ayşe Hanım", role: "a widow raising three children", spot: "widow" },
    farmer:  { name: "Mustafa", role: "your neighbour, a farmer", spot: "neighbour" },
    rival:   { name: "Kadir Bey", role: "a rich landowner", spot: "konak" },
  },
  punjab: {
    muhtar:  { name: "Chaudhry Barkat Ali", role: "the old Chaudhry of the town", spot: "konak" },
    imam:    { name: "Maulana Abdul Hakeem", role: "the imam of the Jama Masjid", spot: "masjid" },
    baker:   { name: "Ustad Fazal Din", role: "the tandoorwala baking hot naan & kulcha", spot: "bakery" },
    cloth:   { name: "Sheikh Kareem Bakhsh", role: "cotton & shawl merchant in Anarkali Bazaar", spot: "bazaar" },
    grain:   { name: "Mian Allah Ditta", role: "the arhti (grain & cotton buyer) at the mandi", spot: "grain" },
    khanci:  { name: "Munshi Ghulam Rasool", role: "keeper of the Serai & Tonga Adda", spot: "khan" },
    horse:   { name: "Malik Sher Khan", role: "horse & tonga trader", spot: "horses" },
    smith:   { name: "Ustad Bashir Lohar", role: "the blacksmith", spot: "smithy" },
    teacher: { name: "Hafiz Noor Muhammad", role: "teacher at the masjid maktab", spot: "mektep" },
    midwife: { name: "Haleema Bibi", role: "respected elder and hakim-healer", spot: "fountain" },
    widow:   { name: "Sakina Bibi", role: "a widow raising three orphans on your lane", spot: "widow" },
    farmer:  { name: "Chacha Iqbal", role: "your neighbour, a wheat & sarson farmer", spot: "neighbour" },
    rival:   { name: "Sardar Zafarullah", role: "a wealthy zamindar eyeing the Chaudhry seat", spot: "konak" },
  },
};
export const PEOPLE = PEOPLE_BY_SETTING.ottoman;
export const peopleOf = (setting) => PEOPLE_BY_SETTING[setting] || PEOPLE_BY_SETTING.ottoman;
export const PEOPLE_KEYS = Object.keys(PEOPLE_BY_SETTING.ottoman);

export const FAMILIES_BY_SETTING = {
  ottoman: {
    smith:   { man: "Osman Usta's daughter Zeynep", woman: "Osman Usta's son Ömer" },
    grain:   { man: "Rıza's daughter Emine", woman: "Rıza's son Yakup" },
    teacher: { man: "Hoca Ahmed's daughter Hatice", woman: "Hoca Ahmed's son İbrahim" },
  },
  punjab: {
    smith:   { man: "Ustad Bashir's daughter Amina", woman: "Ustad Bashir's son Bilal" },
    grain:   { man: "Mian Allah Ditta's daughter Zainab", woman: "Mian Allah Ditta's son Hamza" },
    teacher: { man: "Hafiz Noor Muhammad's daughter Maryam", woman: "Hafiz Noor Muhammad's son Usman" },
  },
};
export const FAMILIES = FAMILIES_BY_SETTING.ottoman;
export const familiesOf = (setting) => FAMILIES_BY_SETTING[setting] || FAMILIES_BY_SETTING.ottoman;

export const TALK_KNOW = 3;
export const MASJID_KNOW = 7;
export const MASJID_PER_DAY = 6;

// Qualitative standing tiers (never leaks exact hidden score, gives clear pride & feedback).
export function standingTier(name = 50) {
  if (name >= 78) return { tier: 5, label: "Voice of the Town", badge: "🌟" };
  if (name >= 64) return { tier: 4, label: "Pillar of the Street", badge: "🤝" };
  if (name >= 53) return { tier: 3, label: "Trusted Neighbour", badge: "🌿" };
  if (name >= 42) return { tier: 2, label: "Known Resident", badge: "🏠" };
  return { tier: 1, label: "Doubted Name", badge: "🌧️" };
}

/* ---------- the election ---------- */
export const LEADER_ILL_DAY = 11;
export const LEADER_DIES_DAY = 13;
export const VOTE_AFTER = 2;
export const NEXT_YEAR_DAYS = 7;
export const TOWNSFOLK = 40;

/* ---------- seasons from the real Hijri calendar ---------- */
export const SEASONS = {
  ramadan: { label: "Ramadan", emoji: "🌙" },
  eid: { label: "Eid", emoji: "🎉" },
};
export function hijriParts(day) {
  try {
    const parts = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", { day: "numeric", month: "numeric", year: "numeric", timeZone: "UTC" })
      .formatToParts(new Date(day + "T12:00:00Z"));
    const n = (t) => parseInt(parts.find((p) => p.type === t)?.value, 10);
    return { y: n("year"), m: n("month"), d: n("day") };
  } catch { return null; }
}
export function seasonOf(day) {
  const h = hijriParts(day);
  if (!h) return null;
  if (h.m === 9) return { id: "ramadan", year: h.y };
  if ((h.m === 10 && h.d <= 3) || (h.m === 12 && h.d >= 10 && h.d <= 13)) return { id: "eid", year: h.y };
  return null;
}

/* ---------- real prayer lock ---------- */
export const LOCK_MIN = 45;
export const JUMUAH_LOCK_MIN = 75;
export const CITY_LOCK_DAYS = 7;
