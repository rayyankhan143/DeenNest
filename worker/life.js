// My Life: the halal life game (src/life/). The whole game runs here, on the
// server, so coins can't be faked and nobody can read what a choice leads to.
// One row per player (life_games.state = JSON). Open rules in src/life/rules.js,
// the choices and their results in worker/lifeStory*.js (server only).
//
//   GET  /api/life?day=YYYY-MM-DD      -> my game (starts a new game day if the date moved on)
//   POST /api/life/start {town, pet, pet_name}
//   POST /api/life/work  {job, score}  -> one shift (1 action)
//   POST /api/life/build {what}        -> build or grow a building (1 action + coins)
//   POST /api/life/choose {id, option} -> today's choice
//   POST /api/life/fix {id}            -> tawbah: go back and make a past choice right
//   POST /api/life/pet {do, ...}       -> feed / wear (no action needed)
//   POST /api/life/race {place}        -> the fair's pet race (fair days, 1 action)
//   POST /api/life/legacy {child}      -> end of a life: build the family well, play on as your child
//   POST /api/life/earn {source}       -> +1 energy for a real lesson (Quran page, Sins video)
//   GET  /api/life/town?id=            -> a friend's or family member's town (never their choices)
//   GET  /api/life/neighbours          -> friends and family who have a town
//   GET  /api/life/board?scope=        -> this week's town growth (friends / everyone)
//
// Game days: each real day you open the game is one game day, so being away
// for a week doesn't make you miss anything. Results of choices arrive a few
// game days later.
import { BONUS_MAX, BUILDINGS, CHAPTERS, CHAPTER_XP, FREE_ACTIONS, INHERIT, JOBS, LEGACY_COST, MAX_BASKETS, PETS, PET_FOOD, PET_WEAR, SEASONS, buildOpen, growthOf, isFairDay, jobOpen, seasonOf, GOODS, GOOD_KEYS, TRADE_TOWNS, TRIP_ENERGY, priceOf, shiftGoods, storeCap, townTrade } from "../src/life/rules.js";
import { canUse } from "../src/plans.js";
import { planOf } from "./plans.js";
import { hasProfanity } from "./community.js";
import { BAD_DAYS, GOOD_DAYS, SEASONAL, STORY, findChoice } from "./lifeStory.js";

export const LIFE_TABLES = [
  `CREATE TABLE IF NOT EXISTS life_games (
    user_id INTEGER PRIMARY KEY,
    town TEXT NOT NULL,
    growth INTEGER NOT NULL DEFAULT 0,
    state TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
  )`,
  // Energy earned from real lessons. source is unique per player:
  // academy:<course>:<lesson>, sin:<id>, quran:<day>:<page>.
  `CREATE TABLE IF NOT EXISTS life_energy (
    user_id INTEGER NOT NULL,
    source TEXT NOT NULL,
    day TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, source)
  )`,
  "CREATE INDEX IF NOT EXISTS life_energy_day ON life_energy (user_id, day)",
  // Town growth at the start of each week (Monday, UTC), for the weekly board.
  `CREATE TABLE IF NOT EXISTS life_week (
    user_id INTEGER NOT NULL,
    week TEXT NOT NULL,
    base INTEGER NOT NULL,
    PRIMARY KEY (user_id, week)
  )`,
];

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
function dayOf(v) {
  const d = String(v || "");
  const server = new Date().toISOString().slice(0, 10);
  if (!DAY_RE.test(d)) return server;
  return Math.abs(Date.parse(d + "T12:00:00Z") - Date.now()) < 1.6 * 864e5 ? d : server;
}
export function weekOf(now = new Date()) {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

// Repeatable "random" numbers, so reloading never re-rolls a day.
function seeded(n) {
  let a = (Number(n) || 0) * 2654435761 + 1013;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const hashStr = (s) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7);
const clampN = (v, a, b) => Math.max(a, Math.min(b, v));
const firstName = (n) => String(n || "").trim().split(/\s+/)[0].slice(0, 20) || "You";
const cleanName = (v, max) => String(v || "").trim().replace(/\s+/g, " ").slice(0, max);
const okName = (v, min, max) => v.length >= min && v.length <= max && /^[\p{L}\p{M} '-]+$/u.test(v) && !hasProfanity(v);

// Each player meets the small choices of a chapter in their own order (friends
// can't compare "day 3's answer"); the Big Decision always comes last.
function choiceOrder(uid, chapter, gen) {
  const r = seeded(uid * 7 + chapter * 101 + gen * 1009);
  const ids = STORY[chapter].small.map((c) => c.id);
  for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
  return ids;
}
const bigFor = (chapter, gen) => { const b = STORY[chapter].bigs; return b[(gen - 1) % b.length]; };

function newGame(town, day, pet, hero, look) {
  const b = {};
  for (const [k, def] of Object.entries(BUILDINGS)) b[k] = def.start;
  return {
    v: 1, town, hero, look, day, g: 1, used: 0, coins: 30, heart: 50, rep: 50, pop: 6,
    b, flags: {}, closedUntil: 0, pet, choices: [], choiceG: 0, pending: [], log: [],
    chapter: 1, gen: 1, lifeDone: false, legacy: [], xp: [], seasons: [], fairG: 0, ribbons: 0,
    shifts: 0, wear: ["none"],
  };
}

function addLog(s, ev) {
  s.log.push({ g: s.g, gen: s.gen, ...ev });
  if (s.log.length > 80) s.log = s.log.slice(-80);
  return ev;
}

// What a result (now or later) does to the game.
function apply(s, eff) {
  if (eff.coins) s.coins += eff.coins;
  if (eff.rep) s.rep = clampN(s.rep + eff.rep, 0, 100);
  if (eff.pop) s.pop = Math.max(3, s.pop + eff.pop);
  if (eff.flag === "closed") s.closedUntil = s.g + 4;
  else if (eff.flag) s.flags[eff.flag] = true;
}

// A new real day: one more game day, actions refilled, results that are due
// arrive, and a small good or bad thing may happen (barakah follows the heart;
// in Ramadan good deeds weigh more).
function advance(s, day, uid) {
  const events = [];
  if (day <= s.day) return events;
  s.day = day;
  s.g += 1;
  s.used = 0;
  const due = s.pending.filter((p) => p.g <= s.g);
  s.pending = s.pending.filter((p) => p.g > s.g);
  for (const p of due) {
    const c = findChoice(p.c);
    const item = c?.options[p.o]?.later?.[p.i];
    if (!item) continue;
    apply(s, item);
    events.push(addLog(s, { kind: "result", title: c.title, text: item.text, coins: item.coins || 0, see: { g: p.from, past: c.options[p.o].past } }));
  }
  const season = seasonOf(day);
  const r = seeded(uid * 1000 + s.g + s.gen * 100000);
  const roll = r();
  const pGood = (0.08 + (s.heart / 100) * 0.42) * (season?.id === "ramadan" ? 1.25 : 1);
  const pBad = 0.06 + ((100 - s.heart) / 100) * 0.3;
  const size = 8 + Math.floor(r() * 10) + Math.min(14, Math.floor(growthOf(s.b, s.pop) / 8));
  if (roll < pGood) {
    s.coins += size;
    events.push(addLog(s, { kind: "good", title: "A good day", text: GOOD_DAYS[Math.floor(r() * GOOD_DAYS.length)], coins: size }));
  } else if (roll < pGood + pBad) {
    const loss = Math.round(size * 0.8);
    s.coins -= loss;
    events.push(addLog(s, { kind: "bad", title: "A hard day", text: BAD_DAYS[Math.floor(r() * BAD_DAYS.length)], coins: -loss }));
  }
  if (season?.id === "eid" && !s.seasons.includes(`eidmoney-${season.year}`)) {
    s.seasons.push(`eidmoney-${season.year}`);
    s.coins += 20;
    events.push(addLog(s, { kind: "good", title: "Eid Mubarak!", text: "The village elders gave every family Eid money.", coins: 20 }));
  }
  if (s.pet) {
    const drop = s.b.stable ? 8 : 15;
    if (s.pet.fed !== day) s.pet.joy = clampN((s.pet.joy ?? 70) - drop, 0, 100);
  }
  return events;
}

const seasonKey = (se) => `${se.id}-${se.year}`;
function todayChoice(s, uid, season) {
  if (s.choiceG === s.g) return null;
  if (season && SEASONAL[season.id] && !s.seasons.includes(seasonKey(season))) return SEASONAL[season.id];
  if (s.lifeDone) return null;
  const n = s.choices.filter((c) => c.gen === s.gen && c.ch === s.chapter).length;
  if (n < STORY[s.chapter].small.length) return findChoice(choiceOrder(uid, s.chapter, s.gen)[n]);
  if (n === STORY[s.chapter].small.length) return bigFor(s.chapter, s.gen);
  return null;
}

// What the app sees about a choice: never what it leads to.
const showChoice = (c) => c && { id: c.id, art: c.art, title: c.title, text: c.text, big: !!c.big, season: !!c.season, options: c.options.map((o, i) => ({ i, label: o.label, coins: o.coins || 0 })) };

function moodOf(s) {
  const r = s.rep;
  const lines = [];
  if (s.b.masjid) lines.push(r >= 45 ? "The masjid is busy at every prayer." : "The masjid is quiet these days.");
  if (s.b.stall) lines.push(r >= 50 ? "The market is happy and loud." : "Buyers walk past your stall.");
  if (s.b.school) lines.push("Children run to the school each morning.");
  if (s.b.madrasa) lines.push("Students recite in the madrasa courtyard.");
  if (!lines.length) lines.push(r >= 55 ? "People smile when you pass." : r >= 40 ? "The village goes about its day." : "People whisper when you pass.");
  return { level: r >= 60 ? "happy" : r >= 40 ? "calm" : "worried", lines };
}

// The town as anyone allowed to visit sees it: buildings, people, pet, mood,
// the family wells. Never the choices, the coins or the heart.
const townView = (s, season) => ({
  town: s.town, hero: s.hero, look: s.look || "man", b: s.b, pop: s.pop, growth: growthOf(s.b, s.pop), mood: moodOf(s), pet: s.pet, g: s.g,
  gen: s.gen, legacy: s.legacy, ribbons: s.ribbons, closed: s.closedUntil > s.g, season: season ? season.id : null,
});

function journal(s) {
  return s.choices.filter((ch) => ch.gen === s.gen).map((ch) => {
    const c = findChoice(ch.id);
    const o = c?.options[ch.o];
    return c && o && { id: c.id, title: c.title, picked: o.label, g: ch.g, ch: ch.ch, fixed: !!ch.fixed, note: o.note || "", ayah: o.ayah || null, hadith: o.hadith || null, big: !!c.big, season: !!c.season };
  }).filter(Boolean);
}

function myView(s, uid, earned, season) {
  const bonus = Math.min(BONUS_MAX, earned);
  const max = FREE_ACTIONS + bonus;
  const inChapter = s.choices.filter((c) => c.gen === s.gen && c.ch === s.chapter).length;
  return {
    ...townView(s, season),
    coins: s.coins,
    day: s.day,
    energy: { max, used: s.used, left: Math.max(0, max - s.used), earned, bonus, bonusMax: BONUS_MAX },
    choice: showChoice(todayChoice(s, uid, season)),
    chapter: s.chapter,
    lifeDone: s.lifeDone,
    choicesMade: s.lifeDone ? STORY[s.chapter].small.length + 1 : inChapter,
    choicesTotal: STORY[s.chapter].small.length + 1,
    log: s.log.slice(-30).reverse(),
    journal: journal(s),
    wear: s.wear,
    fair: isFairDay(s.g) && s.fairG !== s.g,
    jobs: Object.keys(JOBS).filter((j) => jobOpen(j, s.chapter, s.gen)),
    bonuses: { ...s.flags, palms: s.b.palms },
    today: todayGoals(s, uid, season),
    store: { ...(s.store || {}) },
    storeCap: storeCap(s.b),
  };
}

// The storeroom: goods from your shifts and from trading.
const stock = (s) => { s.store = s.store || {}; return s.store; };
const stored = (s) => GOOD_KEYS.reduce((a, g) => a + (stock(s)[g] || 0), 0);
function addGoods(s, goods) {
  const out = {};
  let room = storeCap(s.b) - stored(s);
  for (const [g, n] of Object.entries(goods)) {
    const k = Math.max(0, Math.min(n, room));
    if (!k) continue;
    stock(s)[g] = (stock(s)[g] || 0) + k;
    room -= k;
    out[g] = k;
  }
  return out;
}
const goodsText = (o) => Object.entries(o).map(([g, n]) => `${n} ${GOODS[g].label.toLowerCase()}`).join(" and ");
// Today's caravan trips: { day, towns: { id: { b: {good: n bought}, s: {good: n sold} } } }.
const tripsOf = (s) => { if (!s.trips || s.trips.day !== s.day) s.trips = { day: s.day, towns: {} }; return s.trips; };

// Three small goals a day; doing all three pays a little (more on a streak).
export const DAILY_COINS = 5;
const dayBefore = (d) => new Date(Date.parse(d + "T12:00:00Z") - 864e5).toISOString().slice(0, 10);
function todayGoals(s, uid, season) {
  const talked = !todayChoice(s, uid, season);
  const worked = s.workDay === s.day;
  const fed = !s.pet || s.pet.fed === s.day;
  const claimed = s.dailyDay === s.day;
  const streak = claimed || s.dailyDay === dayBefore(s.day) ? s.streak || 0 : 0;
  return { talked, worked, fed, claimed, streak, reward: DAILY_COINS + Math.min(5, streak) };
}

// Coins for one shift: effort first (the mini-game score), then the farm and
// the town, then your good name.
function shiftPay(s, job, score) {
  const n = clampN(Math.round(Number(score) || 0), 0, MAX_BASKETS);
  const f = s.flags;
  const parts = [[job === "farmer" ? "Baskets harvested" : job === "baker" ? "Bread baked" : "Customers served", 12 + Math.round(n * 1.2)]];
  if (job === "farmer") {
    parts.push(["Your palms", s.b.palms]);
    if (s.b.orchard) parts.push(["Your orchard", s.b.orchard * 2]);
    if (f.oldman) parts.push(["The old man's watering trick", 2]);
  }
  if (job === "baker") {
    if (s.b.oven) parts.push(["Bakery oven", 4]);
    if (s.b.mill) parts.push(["The mill", 3]);
    if (f.recipe) parts.push(["Your master's recipes", 2]);
  }
  if (job === "merchant") {
    if (s.b.inn) parts.push(["Caravan inn", 4]);
    parts.push(["Your trade", 2 + s.b.house]);
  }
  if (s.b.stall) parts.push(["Market stall", 3]);
  if (f.school) parts.push(["School families buy from you", 3]);
  if (f.patron) parts.push(["The patron's orders", 3]);
  if (f.governor) parts.push(["The governor's trust", 3]);
  if (f.guesthouse) parts.push(["Caravans stop in your village", 3]);
  let total = parts.reduce((a, [, v]) => a + v, 0);
  const name = 0.8 + clampN(s.rep, 0, 100) / 250; // good name: 0.8x to 1.2x
  const closed = s.closedUntil > s.g;
  total = Math.round(total * name * (closed ? 0.6 : 1));
  return { total, parts, closed, score: n };
}

export function lifeRoutes({ json, readJson, currentUser }) {
  async function load(env, uid) {
    const r = await env.DB.prepare("SELECT state FROM life_games WHERE user_id = ?").bind(uid).first();
    if (!r) return null;
    try { return JSON.parse(r.state); } catch { return null; }
  }
  async function save(env, uid, s) {
    await env.DB.prepare("UPDATE life_games SET state = ?, town = ?, growth = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?")
      .bind(JSON.stringify(s), s.town, growthOf(s.b, s.pop), uid).run();
  }
  const earnedToday = async (env, uid, day) =>
    (await env.DB.prepare("SELECT COUNT(*) AS n FROM life_energy WHERE user_id = ? AND day = ?").bind(uid, day).first())?.n || 0;

  // Academy lessons passed in the last 20 hours count by themselves.
  async function scanAcademy(env, uid, day) {
    try {
      await env.DB.prepare(
        `INSERT OR IGNORE INTO life_energy (user_id, source, day)
           SELECT user_id, 'academy:' || course || ':' || lesson, ? FROM academy_progress
            WHERE user_id = ? AND passed_at >= datetime('now', '-20 hours')`
      ).bind(day, uid).run();
    } catch { /* academy tables not made yet */ }
  }

  // Every game route: logged in, plan allows /life, game loaded and moved to today.
  // Admins can look at a season out of its time: ?season=ramadan|eid|hajj.
  function game(fn, { needGame = true } = {}) {
    return async (request, env) => {
      const user = await currentUser(request, env);
      if (!user) return json({ error: "Please log in." }, 401);
      if (!canUse("/life", await planOf(env, user))) return json({ error: "My Life is part of Plus.", code: "plan" }, 403);
      const url = new URL(request.url);
      const body = request.method === "POST" ? (await readJson(request)) || {} : {};
      const day = dayOf(body.day || url.searchParams.get("day"));
      const want = url.searchParams.get("season");
      const season = user.role === "admin" && SEASONS[want] ? { id: want, year: 0 } : seasonOf(day);
      let s = await load(env, user.id);
      if (!s && needGame) return json({ error: "Start your life first.", code: "nogame" }, 404);
      let events = [];
      if (s) {
        await env.DB.prepare("INSERT OR IGNORE INTO life_week (user_id, week, base) VALUES (?, ?, ?)").bind(user.id, weekOf(), growthOf(s.b, s.pop)).run();
        events = advance(s, day, user.id);
      }
      const out = await fn({ request, env, user, body, url, day, s, events, season });
      if (out instanceof Response) return out;
      s = out.s ?? s;
      if (s) await save(env, user.id, s);
      const earned = s ? await earnedToday(env, user.id, day) : 0;
      return json({ ok: true, ...out.extra, events, game: s ? myView(s, user.id, earned, season) : null });
    };
  }

  const spend = (s, earned) => {
    const max = FREE_ACTIONS + Math.min(BONUS_MAX, earned);
    if (s.used >= max) return false;
    s.used += 1;
    return true;
  };
  const noEnergy = () => json({ error: "No energy left today. Finish a lesson in the app for more, or come back tomorrow.", code: "energy" }, 409);

  async function canVisit(env, me, id) {
    if (me.id === id || me.role === "admin") return true;
    const f = await env.DB.prepare("SELECT 1 FROM friendships WHERE status = 'accepted' AND ((user_id = ? AND friend_id = ?) OR (user_id = ? AND friend_id = ?))").bind(me.id, id, id, me.id).first();
    if (f) return true;
    try {
      const fam = await env.DB.prepare("SELECT 1 FROM family_members a JOIN family_members b ON a.family_id = b.family_id WHERE a.user_id = ? AND b.user_id = ?").bind(me.id, id).first();
      return !!fam;
    } catch { return false; }
  }
  const CIRCLE = `SELECT CASE WHEN user_id = ?1 THEN friend_id ELSE user_id END FROM friendships WHERE status = 'accepted' AND (user_id = ?1 OR friend_id = ?1)
            UNION SELECT b.user_id FROM family_members a JOIN family_members b ON a.family_id = b.family_id WHERE a.user_id = ?1 AND b.user_id != ?1`;
  const all = async (stmt) => { try { return (await stmt.all()).results || []; } catch { return []; } };

  // Towns to trade with: the far-away towns, plus friends' and family's towns.
  async function tradeTowns(env, user) {
    const out = Object.entries(TRADE_TOWNS).map(([id, t]) => ({ id, ...t, far: true }));
    const rows = await all(env.DB.prepare(
      `SELECT g.user_id AS id, u.name, g.town, g.state FROM life_games g JOIN users u ON u.id = g.user_id
        WHERE g.user_id IN (${CIRCLE}) ORDER BY g.growth DESC LIMIT 20`
    ).bind(user.id));
    for (const r of rows) {
      let b = {};
      try { b = JSON.parse(r.state).b || {}; } catch { /* skip */ }
      const tt = townTrade(b, r.id);
      out.push({ id: `u${r.id}`, name: r.town, owner: firstName(r.name), emoji: "🏡", blurb: `${firstName(r.name)}'s village.`, ...tt });
    }
    return out;
  }
  async function market(env, user, s, day, towns) {
    const list = towns || (await tradeTowns(env, user));
    const trips = tripsOf(s);
    return {
      day,
      towns: list.map((t) => {
        const trip = trips.towns[t.id];
        const prices = {};
        for (const g of GOOD_KEYS) prices[g] = { buy: priceOf(g, t, day, "buy", trip?.b[g] || 0, s.rep, !!s.b.inn), sell: priceOf(g, t, day, "sell", trip?.s[g] || 0, s.rep, !!s.b.inn) };
        return { id: t.id, name: t.name, emoji: t.emoji, blurb: t.blurb, owner: t.owner || null, makes: t.makes, wants: t.wants, here: !!trip, prices };
      }),
    };
  }

  return {
    "GET /api/life": game(async ({ env, user, day, s }) => {
      if (s) await scanAcademy(env, user.id, day);
      return {};
    }, { needGame: false }),

    "POST /api/life/start": game(async ({ env, user, body, day, s }) => {
      if (s) return json({ error: "You already have a life going." }, 409);
      const town = cleanName(body.town, 24);
      if (!okName(town, 2, 24)) return json({ error: "Give your village a name of 2 to 24 letters." }, 400);
      const kind = PETS[body.pet] ? body.pet : null;
      const name = cleanName(body.pet_name, 16);
      if (!kind) return json({ error: "Pick a pet." }, 400);
      if (!okName(name, 1, 16)) return json({ error: "Give your pet a name (letters only)." }, 400);
      const look = body.look === "woman" ? "woman" : "man";
      const g = newGame(town, day, { kind, name, joy: 80, fed: null, wear: "none" }, firstName(user.name), look);
      addLog(g, { kind: "start", title: "A new life begins", text: `${g.hero} starts out as a young farmer in ${town}, with three date palms, a small house and ${name} the ${PETS[kind].label.toLowerCase()}.` });
      await env.DB.prepare("INSERT INTO life_games (user_id, town, growth, state) VALUES (?, ?, ?, ?)").bind(user.id, town, growthOf(g.b, g.pop), JSON.stringify(g)).run();
      return { s: g };
    }, { needGame: false }),

    "POST /api/life/work": game(async ({ env, user, body, day, s, events }) => {
      const job = JOBS[body.job] ? body.job : "farmer";
      if (!jobOpen(job, s.chapter, s.gen)) return json({ error: "You haven't learned that trade yet." }, 400);
      if (!spend(s, await earnedToday(env, user.id, day))) return noEnergy();
      const pay = shiftPay(s, job, body.score);
      s.coins += pay.total;
      s.shifts += 1;
      s.workDay = day;
      const what = job === "farmer" ? `harvested ${pay.score} basket${pay.score === 1 ? "" : "s"} of dates` : job === "baker" ? `baked ${pay.score} good loa${pay.score === 1 ? "f" : "ves"}` : `served ${pay.score} customer${pay.score === 1 ? "" : "s"}`;
      const got = addGoods(s, shiftGoods(job, pay.score, s.b));
      const extra = Object.keys(got).length ? ` ${goodsText(got)[0].toUpperCase()}${goodsText(got).slice(1)} went into your storeroom, ready for the caravan.` : "";
      events.push(addLog(s, { kind: "work", title: `A day as a ${JOBS[job].label.toLowerCase()}`, text: `You ${what}.${extra}`, coins: pay.total }));
      return { extra: { pay } };
    }),

    "POST /api/life/build": game(async ({ env, user, body, day, s, events }) => {
      const what = String(body.what || "");
      const def = BUILDINGS[what];
      if (!def) return json({ error: "Unknown building." }, 400);
      if (!buildOpen(def, s.chapter, s.gen)) return json({ error: "That isn't open yet." }, 400);
      const lvl = s.b[what] || 0;
      if (lvl >= def.max) return json({ error: "That's built as far as it goes." }, 400);
      const cost = def.cost(lvl);
      if (s.coins < cost) return json({ error: `You need ${cost} coins for that.` }, 400);
      if (!spend(s, await earnedToday(env, user.id, day))) return noEnergy();
      s.coins -= cost;
      s.b[what] = lvl + 1;
      if (def.pop) s.pop += def.pop;
      events.push(addLog(s, { kind: "build", title: "You built something", text: `${def.emoji} ${def.label}${def.max > 1 ? ` (${lvl + 1})` : ""} is ready.`, coins: -cost }));
      return {};
    }),

    "POST /api/life/choose": game(async ({ env, user, body, s, events, season }) => {
      const c = todayChoice(s, user.id, season);
      if (!c || c.id !== body.id) return json({ error: "That choice isn't open today." }, 409);
      const oi = Number(body.option);
      const o = c.options[oi];
      if (!o) return json({ error: "Pick one of the options." }, 400);
      s.choices.push({ id: c.id, o: oi, g: s.g, ch: c.season ? 0 : s.chapter, gen: s.gen });
      if (c.season) s.seasons.push(seasonKey(season));
      s.choiceG = s.g;
      s.coins += o.coins || 0;
      s.heart = clampN(s.heart + (o.heart || 0), 0, 100);
      if (o.rep) s.rep = clampN(s.rep + o.rep, 0, 100);
      // Results come back later. A pair of chance results (p / else): one is picked now, quietly.
      const r = seeded(user.id * 31 + hashStr(c.id) + s.gen * 7);
      let hit = false;
      (o.later || []).forEach((item, i) => {
        if (item.p != null && !item.else) { if (r() < item.p) hit = true; else return; }
        if (item.else && hit) return;
        s.pending.push({ g: s.g + item.d, c: c.id, o: oi, i, from: s.g });
      });
      // No score after a choice: just what you chose.
      events.push(addLog(s, { kind: "choice", title: c.title, text: `You ${o.past}.`, coins: o.coins || 0 }));
      let xp = 0;
      if (c.big) {
        const key = `${s.gen}-${s.chapter}`;
        if (!s.xp.includes(key)) {
          s.xp.push(key);
          xp = CHAPTER_XP;
          await env.DB.prepare("UPDATE users SET xp = xp + ? WHERE id = ?").bind(xp, user.id).run();
        }
        const ch = CHAPTERS[s.chapter - 1];
        events.push(addLog(s, { kind: "chapter", title: `Chapter ${ch.n} complete: ${ch.title}`, text: `+${CHAPTER_XP} XP.` + (s.chapter < CHAPTERS.length ? ` Tomorrow a new chapter begins: ${CHAPTERS[s.chapter].title}. You are now: ${CHAPTERS[s.chapter].stage}.` : " Your life's work is done. Build the family well, and your child carries on in your village.") }));
        if (s.chapter < CHAPTERS.length) s.chapter += 1;
        else s.lifeDone = true;
      }
      return { extra: { xp } };
    }),

    // Tawbah: go back, admit it and put it right. It costs coins, the heart
    // heals, and harm that hasn't happened yet is stopped.
    // All three daily goals done: claim the day's coins once.
    "POST /api/life/daily": game(async ({ user, day, s, events, season }) => {
      const g = todayGoals(s, user.id, season);
      if (g.claimed) return json({ error: "You've had today's reward." }, 409);
      if (!g.talked || !g.worked || !g.fed) return json({ error: "Finish all three of today's goals first." }, 409);
      s.streak = g.streak + 1;
      s.dailyDay = day;
      s.coins += g.reward;
      events.push(addLog(s, { kind: "good", title: "A full day", text: `You talked, worked and cared for ${s.pet ? s.pet.name : "your home"}. Day ${s.streak} in a row.`, coins: g.reward }));
      return {};
    }),

    "POST /api/life/fix": game(async ({ body, s, events }) => {
      const ch = s.choices.find((x) => x.id === body.id && x.gen === s.gen);
      if (!ch) return json({ error: "Not found." }, 404);
      const c = findChoice(ch.id);
      const o = c?.options[ch.o];
      if (ch.fixed) return json({ error: "You already made this right." }, 409);
      if (!o?.fix) return { extra: { clean: true, text: "There's nothing to make right here. Your heart can rest." } };
      if (s.coins < o.fix.cost) return json({ error: `Making this right costs ${o.fix.cost} coins. Work a little first.` }, 400);
      s.coins -= o.fix.cost;
      ch.fixed = true;
      s.heart = clampN(s.heart - (o.heart || 0) + 3, 0, 100);
      s.rep = clampN(s.rep + 3, 0, 100);
      s.pending = s.pending.filter((p) => {
        if (p.c !== ch.id) return true;
        const item = c.options[p.o].later[p.i];
        return (item.coins || 0) >= 0 && (item.rep || 0) >= 0 && (item.pop || 0) >= 0 && item.flag !== "closed";
      });
      events.push(addLog(s, { kind: "fix", title: "You made it right", text: o.fix.text, coins: -o.fix.cost }));
      return { extra: { clean: false, text: o.fix.text } };
    }),

    "POST /api/life/pet": game(async ({ body, day, s, events }) => {
      const p = s.pet;
      if (!p) return json({ error: "No pet." }, 400);
      if (body.do === "feed") {
        if (p.fed === day) return json({ error: `${p.name} has eaten today.` }, 409);
        if (s.coins < PET_FOOD) return json({ error: "Not enough coins for food." }, 400);
        s.coins -= PET_FOOD;
        p.fed = day;
        p.joy = clampN((p.joy ?? 70) + 30, 0, 100);
        return { extra: { said: `${p.name} loved it!` } };
      }
      if (body.do === "wear") {
        const w = String(body.wear || "");
        if (!PET_WEAR[w]) return json({ error: "Unknown." }, 400);
        if (!s.wear.includes(w)) {
          if (s.coins < PET_WEAR[w].cost) return json({ error: `That costs ${PET_WEAR[w].cost} coins.` }, 400);
          s.coins -= PET_WEAR[w].cost;
          s.wear.push(w);
          events.push(addLog(s, { kind: "pet", title: "Something new", text: `You bought ${p.name} a ${PET_WEAR[w].label.toLowerCase()}.`, coins: -PET_WEAR[w].cost }));
        }
        p.wear = w;
        return {};
      }
      return json({ error: "Unknown." }, 400);
    }),

    // The fair's pet race, on fair days. The race is played in the app; a
    // happy, well-fed pet gets a small head start there.
    "POST /api/life/race": game(async ({ env, user, body, day, s, events }) => {
      if (!isFairDay(s.g) || s.fairG === s.g) return json({ error: "The fair isn't on today." }, 409);
      if (!spend(s, await earnedToday(env, user.id, day))) return noEnergy();
      const place = clampN(Math.round(Number(body.place) || 4), 1, 4);
      const prize = [30, 18, 10, 4][place - 1];
      s.fairG = s.g;
      s.coins += prize;
      if (place === 1) s.ribbons += 1;
      if (s.pet) s.pet.joy = clampN((s.pet.joy ?? 70) + 10, 0, 100);
      const word = ["1st", "2nd", "3rd", "4th"][place - 1];
      events.push(addLog(s, { kind: "fair", title: "The village fair", text: `${s.pet?.name || "Your pet"} came ${word} in the race!${place === 1 ? " A blue ribbon for the shelf." : ""}`, coins: prize }));
      return { extra: { prize, place } };
    }),

    // End of a life: build the family well (sadaqah jariyah). Your child
    // carries on in the same village with part of your coins.
    "POST /api/life/legacy": game(async ({ body, s, events }) => {
      if (!s.lifeDone) return json({ error: "Your life's story isn't finished yet." }, 409);
      const child = cleanName(body.child, 20);
      if (!okName(child, 2, 20)) return json({ error: "Give your child a name (letters only)." }, 400);
      if (s.coins < LEGACY_COST) return json({ error: `The family well costs ${LEGACY_COST} coins.` }, 400);
      s.coins -= LEGACY_COST;
      s.legacy.push({ gen: s.gen, name: s.hero, g: s.g });
      const left = Math.max(0, s.coins);
      events.push(addLog(s, { kind: "legacy", title: `The Well of ${s.hero}`, text: `${s.hero} built a well for the whole village. Every drop anyone drinks from it is sadaqah jariyah, charity that keeps on giving.` }));
      s.gen += 1;
      s.hero = child;
      s.coins = Math.round(left * INHERIT);
      s.heart = 50;
      s.rep = Math.round(50 + (s.rep - 50) / 2);
      s.chapter = 1;
      s.lifeDone = false;
      s.pending = [];
      s.closedUntil = 0;
      s.choiceG = s.g;
      delete s.flags.oldman;
      delete s.flags.recipe;
      const district = Object.values(BUILDINGS).find((d) => d.gen === s.gen)?.district;
      events.push(addLog(s, { kind: "start", title: `Generation ${s.gen}: ${child}`, text: `${child} grows up in ${s.town} and inherits ${s.coins} coins and the family's good name.${district ? ` A new part of the village opens: the ${district}.` : ""}` }));
      return {};
    }),

    // +1 energy for a real lesson (max +3 a day; counted in myView).
    "POST /api/life/earn": game(async ({ env, user, body, day }) => {
      const src = String(body.source || "");
      let key = null;
      let m;
      if ((m = /^quran:(\d{1,3})$/.exec(src)) && +m[1] >= 1 && +m[1] <= 604) {
        const last = await env.DB.prepare("SELECT 1 FROM life_energy WHERE user_id = ? AND source LIKE 'quran:%' AND created_at >= datetime('now', '-30 seconds')").bind(user.id).first();
        if (last) return json({ error: "One page at a time." }, 429);
        key = `quran:${day}:${m[1]}`;
      } else if ((m = /^sin:([a-z0-9-]{1,40})$/.exec(src))) {
        const done = await env.DB.prepare("SELECT 1 FROM sin_done WHERE user_id = ? AND sin = ?").bind(user.id, m[1]).first();
        if (!done) return json({ error: "Watch the video first." }, 400);
        key = src;
      }
      if (!key) return json({ error: "Unknown lesson." }, 400);
      const r = await env.DB.prepare("INSERT OR IGNORE INTO life_energy (user_id, source, day) VALUES (?, ?, ?)").bind(user.id, key, day).run();
      return { extra: { added: !!r.meta?.changes } };
    }, { needGame: false }),

    "GET /api/life/town": async (request, env) => {
      const me = await currentUser(request, env);
      if (!me) return json({ error: "Please log in." }, 401);
      const id = Number(new URL(request.url).searchParams.get("id"));
      if (!id || !(await canVisit(env, me, id))) return json({ error: "You can visit the towns of friends and family." }, 403);
      const r = await env.DB.prepare("SELECT g.state, u.name FROM life_games g JOIN users u ON u.id = g.user_id WHERE g.user_id = ?").bind(id).first();
      if (!r) return json({ error: "They haven't started a town yet." }, 404);
      let s;
      try { s = JSON.parse(r.state); } catch { return json({ error: "Not found." }, 404); }
      return json({ owner: firstName(r.name), ...townView(s, seasonOf(new Date().toISOString().slice(0, 10))) });
    },

    "GET /api/life/neighbours": async (request, env) => {
      const me = await currentUser(request, env);
      if (!me) return json({ error: "Please log in." }, 401);
      const rows = await all(env.DB.prepare(
        `SELECT g.user_id AS id, u.name, g.town, g.growth FROM life_games g JOIN users u ON u.id = g.user_id
          WHERE g.user_id IN (${CIRCLE}) ORDER BY g.growth DESC LIMIT 50`
      ).bind(me.id));
      return json({ towns: rows.map((t) => ({ ...t, name: firstName(t.name) })) });
    },

    // Trading: the towns your caravan can reach, with today's prices.
    "GET /api/life/market": game(async ({ env, user, day, s }) => ({ extra: { market: await market(env, user, s, day) } })),

    // Send the caravan to a town (1 energy); then trade there for the rest of the day.
    "POST /api/life/trip": game(async ({ env, user, body, day, s, events }) => {
      const towns = await tradeTowns(env, user);
      const t = towns.find((x) => x.id === body.town);
      if (!t) return json({ error: "Your caravan can't reach that town." }, 400);
      const trips = tripsOf(s);
      if (trips.towns[t.id]) return { extra: { market: await market(env, user, s, day, towns) } };
      if (!spend(s, await earnedToday(env, user.id, day))) return noEnergy();
      trips.towns[t.id] = { b: {}, s: {} };
      events.push(addLog(s, { kind: "trade", title: "The caravan sets out", text: `Your caravan reached ${t.name}. You can buy and sell there for the rest of today.` }));
      return { extra: { market: await market(env, user, s, day, towns) } };
    }),

    // Buy or sell some of one good in a town your caravan is at today.
    "POST /api/life/trade": game(async ({ env, user, body, day, s, events }) => {
      const towns = await tradeTowns(env, user);
      const t = towns.find((x) => x.id === body.town);
      const good = GOODS[body.good] ? body.good : null;
      const side = body.side === "sell" ? "sell" : "buy";
      const qty = clampN(Math.round(Number(body.qty) || 1), 1, 20);
      if (!t || !good) return json({ error: "Unknown trade." }, 400);
      const trip = tripsOf(s).towns[t.id];
      if (!trip) return json({ error: `Send your caravan to ${t.name} first.` }, 409);
      const book = side === "buy" ? trip.b : trip.s;
      const n0 = book[good] || 0;
      let total = 0;
      for (let i = 0; i < qty; i++) total += priceOf(good, t, day, side, n0 + i, s.rep, !!s.b.inn);
      const have = stock(s)[good] || 0;
      if (side === "sell") {
        if (have < qty) return json({ error: `You only have ${have} ${GOODS[good].label.toLowerCase()}.` }, 400);
        stock(s)[good] = have - qty;
        s.coins += total;
      } else {
        if (s.coins < total) return json({ error: `That costs ${total} coins.` }, 400);
        if (stored(s) + qty > storeCap(s.b)) return json({ error: "Your storeroom is full. Sell something, or build a bigger house." }, 400);
        stock(s)[good] = have + qty;
        s.coins -= total;
      }
      book[good] = n0 + qty;
      s.traded = (s.traded || 0) + total;
      events.push({ kind: "trade", title: t.name, text: `${side === "buy" ? "Bought" : "Sold"} ${qty} ${GOODS[good].label.toLowerCase()}`, coins: side === "buy" ? -total : total });
      return { extra: { market: await market(env, user, s, day, towns), total } };
    }),

    // This week's growth (buildings and people added since Monday), never coins or choices.
    "GET /api/life/board": async (request, env) => {
      const me = await currentUser(request, env);
      if (!me) return json({ error: "Please log in." }, 401);
      const scope = new URL(request.url).searchParams.get("scope") === "all" ? "all" : "friends";
      const where = scope === "all" ? "" : `WHERE g.user_id IN (${CIRCLE}) OR g.user_id = ?1`;
      const rows = await all(env.DB.prepare(
        `SELECT g.user_id AS id, u.name, g.town, g.growth, g.growth - COALESCE(w.base, g.growth) AS gained
           FROM life_games g JOIN users u ON u.id = g.user_id
           LEFT JOIN life_week w ON w.user_id = g.user_id AND w.week = ?2
           ${where} ORDER BY gained DESC, g.growth DESC LIMIT 50`
      ).bind(me.id, weekOf()));
      return json({ week: weekOf(), scope, rows: rows.map((t) => ({ ...t, name: firstName(t.name), me: t.id === me.id })) });
    },
  };
}
