// My Life: from peasant to town leader. The OPEN rules, shared by the app and
// the server (worker/life.js). Nothing secret lives here: the story choices
// and what they lead to are server-only (worker/lifeStory.js).
//
// Act 1 (this file): you start as a peasant with a one-room house and a small
// plot. Crops grow on a real clock, day jobs tire you, you walk to the masjid
// at the game's own prayer times to meet people, and a hidden good name grows
// from your choices. Goals: marry, buy a horse, build a bigger house. When the
// old muhtar (town leader) dies, the town votes. Act 2 (being the leader)
// comes in a later update.

/* ---------- settings (the player picks one; more come later) ---------- */
export const SETTINGS = {
  ottoman: { label: "Ottoman town", place: "Anatolia, around 1850", emoji: "🕌", open: true, blurb: "Stone houses, a covered bazaar, a caravanserai on the trade road, horses and wheat fields." },
  punjab: { label: "Punjab town", place: "near old Lahore, around 1850", emoji: "🌾", open: false, blurb: "Havelis, wheat and cotton fields, tonga horse carts." },
  hijaz: { label: "Hijaz port", place: "old Jeddah, around 1850", emoji: "⛵", open: false, blurb: "Hajj ships, pilgrims and sea trade." },
};
export const MONEY = "kuruş";

/* ---------- the game's own clock ---------- */
// Every town shares one clock. One game day = 40 real minutes, so day and
// night come round while you play. It has nothing to do with real prayer
// times: real prayer times LOCK the game (worker/lifePrayer.js).
export const GAME_DAY_MS = 40 * 60 * 1000;
export const GAME_EPOCH = Date.UTC(2026, 0, 1);
export function gameClock(now = Date.now()) {
  const ms = now - GAME_EPOCH;
  const day = Math.floor(ms / GAME_DAY_MS);
  const min = Math.floor(((ms - day * GAME_DAY_MS) / GAME_DAY_MS) * 1440);
  return { day, min, h: Math.floor(min / 60), m: min % 60 };
}
export const clockText = (min) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
// Real milliseconds until a game minute of the day comes round.
export const msUntilMin = (from, to) => (((to - from) % 1440) + 1440) % 1440 * (GAME_DAY_MS / 1440);

// Prayer times in the game (game minutes of the day). The jama'ah at the
// masjid lasts JAMAAH_MIN game minutes (about a minute and a half for real).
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
// Work tires you; rest comes back on a real clock. Play as long as you like:
// when you're tired you can still help out and learn the trade, you just
// don't get paid.
export const STAMINA_MAX = 100;
export const STAMINA_PER_HOUR = 20;
// A real lesson in DeenNest (Academy lesson, Quran page read properly, Sins
// video with its questions) gives back some strength, a few times a day.
export const LESSON_STAMINA = 30;
export const LESSONS_MAX = 3;
export const QURAN_PAGE_MS = 40000;
export function staminaAt(st, at, now = Date.now()) {
  return Math.min(STAMINA_MAX, Math.max(0, st + ((now - at) / 3.6e6) * STAMINA_PER_HOUR));
}

/* ---------- skills ---------- */
export const SKILLS = {
  farm: { label: "Farming", emoji: "🌾" },
  craft: { label: "Baking", emoji: "🍞" },
  trade: { label: "Trade", emoji: "⚖️" },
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
// One short mini-game each (src/life/games/). Pay grows with the score, your
// skill and your good name, but money comes slowly on purpose.
export const SHIFT_SECONDS = 40;
export const MAX_SCORE = 24;
export const JOBS = {
  bakery: { label: "Bakery", emoji: "🍞", boss: "baker", tire: 30, pay: [10, 26], skill: "craft", blurb: "Bake the bread just right, not burnt", game: "baker" },
  bazaar: { label: "Bazaar stall", emoji: "⚖️", boss: "cloth", tire: 30, pay: [10, 26], skill: "trade", blurb: "Serve each customer what they asked for", game: "merchant" },
  carting: { label: "Carting", emoji: "🐎", boss: "khanci", tire: 25, pay: [26, 26], skill: "trade", blurb: "Carry goods from the caravanserai to the bazaar", needs: "horse" },
};
export function shiftPay(job, score, skillXp, name) {
  const j = JOBS[job];
  const n = Math.max(0, Math.min(MAX_SCORE, Math.round(Number(score) || 0)));
  const base = j.pay[0] + ((j.pay[1] - j.pay[0]) * n) / MAX_SCORE;
  const skill = 1 + skillLevel(skillXp) * 0.08;
  const trust = 0.85 + (Math.max(0, Math.min(100, name)) / 100) * 0.3;
  return { total: Math.round(base * skill * trust), score: n, skill, trust };
}
export const shiftSkill = (score) => 12 + Math.round(Math.max(0, Math.min(MAX_SCORE, score)) / 2);

/* ---------- your plot ---------- */
// Crops grow on a real clock. Ripe crops wait a day, then start to spoil.
export const CROPS = {
  onion: { label: "Onions", emoji: "🧅", seed: 3, hours: 1.5, yield: 3, price: 3 },
  chickpea: { label: "Chickpeas", emoji: "🫘", seed: 6, hours: 4, yield: 3, price: 6 },
  wheat: { label: "Wheat", emoji: "🌾", seed: 10, hours: 8, yield: 4, price: 9 },
};
export const CROP_KEYS = Object.keys(CROPS);
export const FARM_TIRE = 6; // planting or harvesting a bed
export const SPOIL_HOURS = 24;
export const bedsFor = (house) => 1 + Math.min(3, house || 1); // 2, 3, 4 beds
export function bedState(bed, now = Date.now()) {
  if (!bed?.crop) return { stage: "empty", k: 0 };
  const c = CROPS[bed.crop];
  const k = (now - bed.at) / (c.hours * 3.6e6);
  if (k < 1) return { stage: k < 0.5 ? "sprout" : "growing", k, ready: bed.at + c.hours * 3.6e6 };
  const late = (now - bed.at) / 3.6e6 - c.hours;
  if (late > SPOIL_HOURS * 2) return { stage: "spoiled", k: 1 };
  return { stage: late > SPOIL_HOURS ? "late" : "ripe", k: 1 };
}
export const cropYield = (crop, farmXp, stage) => {
  const full = CROPS[crop].yield + Math.floor(skillLevel(farmXp) / 3);
  return stage === "ripe" ? full : stage === "late" ? Math.ceil(full / 2) : 0;
};
// The grain merchant's prices move a little each real day.
export function cropPrice(crop, day) {
  const h = [...`${crop}${day}`].reduce((a, ch) => (Math.imul(a, 31) + ch.charCodeAt(0)) | 0, 9);
  const drift = ((h >>> 0) % 41 - 20) / 100; // -20% .. +20%
  return Math.max(1, Math.round(CROPS[crop].price * (1 + drift)));
}

/* ---------- life goals ---------- */
export const HOUSES = [
  null,
  { label: "One-room house", blurb: "Where you start: one room, a hearth and a door." },
  { label: "Two-room stone house", cost: 1200, blurb: "A proper stone house with a second room and a bigger plot." },
  { label: "House with a courtyard", cost: 2400, blurb: "Two floors, a courtyard and a fountain. The finest house on your street." },
];
export const HORSE_COST = 800;
export const MAHR = 500;         // given to the bride, hers to keep
export const WEDDING_FEAST = 250; // the walima for the whole street
export const MARRY_NAME = 55;     // good name needed before families say yes
export const MARRY_KNOW = 40;     // and the family must know you this well
export const CHILD_DAYS = [3, 9]; // real days after the wedding
// Each real day the household eats: bread, oil, lamp oil.
export const householdCost = (s) => 5 + (s.spouse ? 5 : 0) + (s.kids?.length || 0) * 3 + (s.horse ? 3 : 0);
export const GOAL_XP = 30;

/* ---------- the people of the town ---------- */
// Everyone you can meet. Families for marriage are proposed to through their
// elder; the player never sees a face (only a soft light) and there's no
// romance: families meet families.
export const PEOPLE = {
  muhtar: { name: "Mehmed Ağa", role: "the muhtar, the old town leader", spot: "konak" },
  imam: { name: "Imam Yusuf Efendi", role: "the imam of the masjid", spot: "masjid" },
  baker: { name: "Hasan Usta", role: "the baker", spot: "bakery" },
  cloth: { name: "Ali Bey", role: "the cloth seller in the bazaar", spot: "bazaar" },
  grain: { name: "Rıza", role: "the grain merchant", spot: "grain" },
  khanci: { name: "Selim", role: "keeper of the caravanserai", spot: "khan" },
  horse: { name: "Kemal", role: "the horse trader", spot: "horses" },
  smith: { name: "Osman Usta", role: "the blacksmith", spot: "smithy" },
  teacher: { name: "Hoca Ahmed", role: "the teacher at the mektep", spot: "mektep" },
  midwife: { name: "Fatma Hanım", role: "the midwife and healer", spot: "fountain" },
  widow: { name: "Ayşe Hanım", role: "a widow raising three children", spot: "widow" },
  farmer: { name: "Mustafa", role: "your neighbour, a farmer", spot: "neighbour" },
  rival: { name: "Kadir Bey", role: "a rich landowner", spot: "konak" },
};
export const PEOPLE_KEYS = Object.keys(PEOPLE);
// Families you can join by marriage (through the family's elder).
export const FAMILIES = {
  smith: { man: "Osman Usta's daughter Zeynep", woman: "Osman Usta's son Ömer" },
  grain: { man: "Rıza's daughter Emine", woman: "Rıza's son Yakup" },
  teacher: { man: "Hoca Ahmed's daughter Hatice", woman: "Hoca Ahmed's son İbrahim" },
};
export const TALK_KNOW = 3;     // a chat, once per person per game day
export const MASJID_KNOW = 7;   // meeting someone after the jama'ah
export const MASJID_PER_DAY = 6; // jama'ahs that count each real day

/* ---------- the election ---------- */
// Real days after you start: the old muhtar falls ill, dies, and the town
// votes. Lose and you can stand again next year (a game year = 7 real days).
export const LEADER_ILL_DAY = 11;
export const LEADER_DIES_DAY = 13;
export const VOTE_AFTER = 2;
export const NEXT_YEAR_DAYS = 7;
export const TOWNSFOLK = 40;

/* ---------- seasons from the real Hijri calendar (lanterns in town) ---------- */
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

/* ---------- real prayer lock (rules; the server enforces them) ---------- */
export const LOCK_MIN = 45;       // from the adhan: jama'ah ~20 min later, salah, tasbih
export const JUMUAH_LOCK_MIN = 75; // Friday Dhuhr: khutbah and Jumu'ah
export const CITY_LOCK_DAYS = 7;   // the game's city can change once a week
