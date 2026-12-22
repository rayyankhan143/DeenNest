// My Life: from peasant to town leader (src/life/). Act 1, supporting BOTH
// Ottoman Anatolia and Punjab (old Lahore, Pakistan) around 1850.
// Players can keep a separate saved town in each open setting and switch
// between them any time without losing progress.
import {
  CHILD_DAYS, CROPS, FARM_TIRE, GOAL_XP, HORSE_COST, JOBS, LEADER_DIES_DAY, LEADER_ILL_DAY,
  LESSONS_MAX, LESSON_STAMINA, MAHR, MARRY_KNOW, MARRY_NAME, MASJID_KNOW, MASJID_PER_DAY,
  NEXT_YEAR_DAYS, PEOPLE_KEYS, SETTINGS, SKILLS, STAMINA_MAX, TALK_KNOW, TEND_BOOST_MS,
  TEND_COOLDOWN_MS, TEND_TIRE, TOWNSFOLK, VOTE_AFTER, WEDDING_FEAST, bedState, bedsFor,
  cropDef, cropPrice, cropYield, dailyOrders, familiesOf, gameClock, householdCost,
  housesOf, jobLabel, peopleOf, prayerNow, seasonOf, shiftPay, shiftSkill, skillLevel,
  staminaAt, standingTier, themeOf,
} from "../src/life/rules.js";
import { hasProfanity } from "./community.js";
import { badDaysFor, campaignFor, findChoice, goodDaysFor, storyFor } from "./lifeStory.js";
import { PRAYER_TABLES, cityRoutes, lockState } from "./lifePrayer.js";

export const LIFE_TABLES = [
  `CREATE TABLE IF NOT EXISTS life_towns (
    user_id INTEGER PRIMARY KEY,
    setting TEXT NOT NULL,
    town TEXT NOT NULL,
    state TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS life_worlds (
    user_id INTEGER NOT NULL,
    setting TEXT NOT NULL,
    town TEXT NOT NULL,
    state TEXT NOT NULL,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, setting)
  )`,
  `CREATE TABLE IF NOT EXISTS life_energy (
    user_id INTEGER NOT NULL,
    source TEXT NOT NULL,
    day TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, source)
  )`,
  "CREATE INDEX IF NOT EXISTS life_energy_day ON life_energy (user_id, day)",
  ...PRAYER_TABLES,
];

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
function dayOf(v) {
  const d = String(v || "");
  const server = new Date().toISOString().slice(0, 10);
  if (!DAY_RE.test(d)) return server;
  return Math.abs(Date.parse(d + "T12:00:00Z") - Date.now()) < 1.6 * 864e5 ? d : server;
}
const daysBetween = (a, b) => Math.round((Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 864e5);
const shiftDay = (d, n) => new Date(Date.parse(d + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10);

function seeded(n) {
  let a = (Number(n) || 0) * 2654435761 + 1013;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const hashStr = (s) => [...String(s)].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7);
const clampN = (v, a, b) => Math.max(a, Math.min(b, v));
const firstName = (n) => String(n || "").trim().split(/\s+/)[0].slice(0, 20) || "You";
const cleanName = (v, max) => String(v || "").trim().replace(/\s+/g, " ").slice(0, max);
const okName = (v, min, max) => v.length >= min && v.length <= max && /^[\p{L}\p{M} '-]+$/u.test(v) && !hasProfanity(v);

const BABY_NAMES = {
  ottoman: {
    boy: ["Yusuf", "Ömer", "Ali", "Hamza", "İsmail", "Bilal", "Salih", "Zekeriya"],
    girl: ["Meryem", "Hatice", "Asiye", "Rukiye", "Esma", "Sümeyye", "Safiye", "Hafsa"],
  },
  punjab: {
    boy: ["Abdullah", "Hamza", "Bilal", "Usman", "Hassan", "Ibrahim", "Tariq", "Zayd"],
    girl: ["Fatima", "Ayesha", "Zainab", "Maryam", "Khadija", "Hafsa", "Ruqayyah", "Amina"],
  },
};

function newGame(setting, town, hero, look, day, now) {
  return {
    v: 3, setting, town, hero, look, startDay: day, day, coins: 70,
    st: STAMINA_MAX, stAt: now, skills: { farm: 0, craft: 0, trade: 0 },
    beds: [{ crop: null }, { crop: null }], store: { onion: 0, chickpea: 0, wheat: 0 },
    ordersDone: [],
    name: 50, lies: 0, kept: 0, broken: 0,
    people: {}, prayed: [], masjid: { day, n: 0 },
    house: 1, horse: null, spouse: null, kids: [],
    promise: null, promiseNext: now + 15 * 60000,
    choices: [], choiceDay: null, pending: [], log: [],
    xp: [], lessons: { day, n: 0 }, flags: {},
    act: 1, tries: 0, voteIdx: LEADER_DIES_DAY + VOTE_AFTER, registered: false, campaign: null, results: [],
    lastShift: 0,
  };
}

function addLog(s, ev) {
  s.log.push({ d: daysBetween(s.startDay, s.day) + 1, ...ev });
  if (s.log.length > 80) s.log = s.log.slice(-80);
  return ev;
}
const know = (s, who) => s.people[who]?.k || 0;
function addKnow(s, who, n) {
  if (!PEOPLE_KEYS.includes(who) || !n) return;
  const p = s.people[who] || (s.people[who] = { k: 0, t: -1 });
  p.k = clampN(p.k + n, 0, 100);
}
function apply(s, eff) {
  if (eff.coins) s.coins = Math.max(0, s.coins + eff.coins);
  if (eff.name) s.name = clampN(s.name + eff.name, 0, 100);
  if (eff.know) for (const [w, n] of Object.entries(eff.know)) addKnow(s, w, n);
}
const stamina = (s, now) => staminaAt(s.st, s.stAt, now);
function setStamina(s, v, now) { s.st = clampN(v, 0, STAMINA_MAX); s.stAt = now; }

/* ---------- leader & election ---------- */
function leaderPhase(s) {
  const d = daysBetween(s.startDay, s.day);
  if (s.act >= 2) return { phase: "won" };
  if (d < LEADER_ILL_DAY) return { phase: "alive", d };
  if (d < LEADER_DIES_DAY) return { phase: "ill", d };
  if (d < s.voteIdx) return { phase: "campaign", d, voteIn: s.voteIdx - d };
  return { phase: "vote", d };
}

function tally(s, uid) {
  const P = peopleOf(s.setting);
  const r = seeded(uid * 97 + s.tries * 13 + hashStr(s.setting));
  const named = PEOPLE_KEYS.filter((k) => k !== "rival" && k !== "muhtar");
  const voters = named.map((k) => {
    const score = know(s, k) * 0.6 + s.name * 0.4 - s.lies * 5 - s.broken * 3 + (s.campaign === "talk" ? 4 : 0);
    return { who: k, yes: score >= 42 + (r() - 0.5) * 14 };
  });
  const knownBy = named.filter((k) => know(s, k) >= 25).length;
  let share = 0.08 + (s.name - 50) / 70 + knownBy * 0.025 + (s.spouse ? 0.06 : 0) + (s.house - 1) * 0.04 + (s.horse ? 0.02 : 0)
    - s.lies * 0.045 - s.broken * 0.03 + (s.campaign === "talk" ? 0.06 : 0);
  const bought = s.campaign === "bought";
  if (bought) share -= 0.25;
  share = clampN(share, 0.03, 0.92);
  const folk = clampN(Math.round(TOWNSFOLK * share + (r() - 0.5) * 4), 0, TOWNSFOLK);
  const mine = folk + voters.filter((v) => v.yes).length;
  const total = TOWNSFOLK + named.length + 1;
  const theirs = total - mine;
  const why = [];
  if (s.name >= 65) why.push("People say you are honest in trade and keep your word.");
  else if (s.name < 45) why.push("Some neighbours weren't sure they could trust you.");
  if (knownBy >= 6) why.push(`${knownBy} respected people in town know you well.`);
  else why.push("Many households barely know you yet — meeting people after prayers at the masjid and filling town orders builds bonds.");
  if (s.lies) why.push(s.lies >= 3 ? "Stories of dishonesty went round the bazaar." : "Someone remembered a time you weren't straightforward.");
  if (s.broken) why.push("People remembered a promise you didn't keep.");
  if (s.kept >= 2) why.push("People remembered promises you kept.");
  if (bought) why.push("Elders found out about money sent to households before the vote — most turned against it.");
  if (s.spouse) why.push("A settled family household carries extra trust.");
  return { mine, theirs, total, won: mine > theirs, voters: voters.map((v) => ({ who: v.who, name: P[v.who].name, yes: v.yes })), folk, why };
}

/* ---------- daily advance ---------- */
function advance(s, day, uid) {
  const events = [];
  if (day <= s.day) return events;
  const P = peopleOf(s.setting);
  const T = themeOf(s.setting);
  const gap = Math.min(7, daysBetween(s.day, day));
  s.day = day;
  const idx = daysBetween(s.startDay, day);
  const due = s.pending.filter((p) => p.due <= idx);
  s.pending = s.pending.filter((p) => p.due > idx);
  for (const p of due) {
    if (p.kind === "repay") {
      s.coins += p.coins;
      addKnow(s, p.who, 4);
      events.push(addLog(s, { kind: "good", title: "Paid back", text: `${P[p.who].name} paid back the ${p.coins} ${T.money} you lent, right on time.`, coins: p.coins }));
      continue;
    }
    const c = findChoice(p.c);
    const item = c?.options[p.o]?.later?.[p.i];
    if (!item) continue;
    apply(s, item);
    events.push(addLog(s, { kind: "result", title: c.title, text: item.text, coins: item.coins || 0, see: { d: p.from + 1, past: c.options[p.o].past } }));
  }
  const cost = householdCost(s) * gap;
  s.coins = Math.max(0, s.coins - cost);
  events.push({ kind: "home", title: "Household", text: `Flour, oil and lamp oil for your household: ${cost} ${T.money}.`, coins: -cost, quiet: true });
  const r = seeded(uid * 1000 + idx + hashStr(s.setting));
  const roll = r();
  const pGood = 0.12 + (s.name / 100) * 0.35;
  const pBad = 0.05 + ((100 - s.name) / 100) * 0.2;
  const size = 9 + Math.floor(r() * 13);
  const goods = goodDaysFor(s.setting);
  const bads = badDaysFor(s.setting);
  if (roll < pGood) {
    s.coins += size;
    events.push(addLog(s, { kind: "good", title: "A blessed day", text: goods[Math.floor(r() * goods.length)], coins: size }));
  } else if (roll < pGood + pBad) {
    const loss = Math.min(s.coins, Math.round(size * 0.8));
    s.coins -= loss;
    events.push(addLog(s, { kind: "bad", title: "A hard day", text: bads[Math.floor(r() * bads.length)], coins: -loss }));
  }
  if (s.spouse && s.kids.length < CHILD_DAYS.length && daysBetween(s.spouse.day, day) >= CHILD_DAYS[s.kids.length]) {
    const boy = r() < 0.5;
    const pool = (BABY_NAMES[s.setting] || BABY_NAMES.ottoman)[boy ? "boy" : "girl"];
    const name = pool[(Math.abs(hashStr(s.town)) + s.kids.length * 3) % pool.length];
    s.kids.push({ name, boy, day });
    events.push(addLog(s, { kind: "family", title: "Alhamdulillah, a baby!", text: `${boy ? "A son" : "A daughter"} is born to your household. You name ${boy ? "him" : "her"} ${name}. ${P.midwife.name} says mother and baby are doing well.` }));
  }
  leaderNews(s, events);
  return events;
}

function leaderNews(s, events) {
  const ph = leaderPhase(s);
  const P = peopleOf(s.setting);
  const T = themeOf(s.setting);
  if (["ill", "campaign", "vote"].includes(ph.phase) && !s.flags.ill) {
    s.flags.ill = true;
    events.push(addLog(s, { kind: "news", title: `The ${T.leaderTitle} is ill`, text: `${P.muhtar.name}, the old ${T.leaderTitle}, has fallen gravely ill. Neighbours pray for him at the masjid, and elders whisper about who could lead ${s.town} next.` }));
  }
  if (["campaign", "vote"].includes(ph.phase) && !s.flags.died) {
    s.flags.died = true;
    events.push(addLog(s, { kind: "news", title: "Inna lillahi wa inna ilayhi raji'un", text: `${P.muhtar.name} has passed away. The whole town prayed his janazah. In ${VOTE_AFTER} days ${s.town} will choose a new ${T.leaderTitle}. Visit the ${T.hallName} to stand against ${P.rival.name}.` }));
  }
}

/* ---------- neighbour promises ---------- */
const PROMISE_ASK_MS = 6 * 3.6e6;
const PROMISE_DUE_MS = 24 * 3.6e6;
const PROMISE_GAP_MS = 3 * 3.6e6;
function sync(s, now, uid) {
  const events = [];
  const P = peopleOf(s.setting);
  const T = themeOf(s.setting);
  const p = s.promise;
  if (p && p.status === "ask" && now > p.until) { s.promise = null; s.promiseNext = now + PROMISE_GAP_MS; }
  if (p && p.status === "open" && now > p.due) {
    s.promise = null;
    s.promiseNext = now + PROMISE_GAP_MS;
    s.broken += 1;
    s.name = clampN(s.name - 5, 0, 100);
    addKnow(s, p.who, -15);
    events.push(addLog(s, { kind: "bad", title: "A promise not kept", text: `${P[p.who].name} waited for you. ${p.text.replace(/\.$/, "")}: you gave your word and didn't come.` }));
  }
  if (!s.promise && now >= s.promiseNext) {
    const r = seeded(uid * 31 + Math.floor(now / PROMISE_GAP_MS) + hashStr(s.setting));
    const ph = leaderPhase(s).phase;
    const who = PEOPLE_KEYS.filter((k) => k !== "rival" && !(k === "muhtar" && ph !== "alive"));
    const w = who[Math.floor(r() * who.length)];
    const kinds = ["goods", "labour", "loan"];
    const kind = kinds[Math.floor(r() * kinds.length)];
    const pname = P[w].name;
    let ask;
    if (kind === "goods") {
      const crop = ["onion", "chickpea", "wheat"][Math.floor(r() * 3)];
      const clabel = cropDef(crop, s.setting).label.toLowerCase();
      const n = 2 + Math.floor(r() * 2);
      ask = { kind, crop, n, text: `Bring ${pname} ${n} sacks of ${clabel}`, line: `"My household needs ${clabel}. Could you bring me ${n} sacks by tomorrow? I'll pay the full mandi rate."` };
    } else if (kind === "labour") {
      ask = { kind, tire: 18, text: `Help ${pname} with heavy work`, line: `"I need a strong pair of hands for a few hours — lifting, stacking and mending. Can you help me by tomorrow?"` };
    } else {
      const coins = 20 + Math.floor(r() * 3) * 10;
      ask = { kind, coins, text: `Lend ${pname} ${coins} ${T.money}`, line: `"Could you lend me ${coins} ${T.money} for three days? Qard hasanah — every coin back, not one more, not one less."` };
    }
    s.promise = { id: Math.floor(now / 1000), who: w, status: "ask", until: now + PROMISE_ASK_MS, ...ask };
  }
  return events;
}
const showPromise = (p, setting) => p && {
  id: p.id, who: p.who, name: peopleOf(setting)[p.who].name, status: p.status, kind: p.kind,
  text: p.text, line: p.line, crop: p.crop || null, n: p.n || 0, coins: p.coins || 0,
  tire: p.tire || 0, until: p.status === "ask" ? p.until : p.due,
};

/* ---------- today's choice ---------- */
function choiceOrder(uid, setting) {
  const list = storyFor(setting);
  const r = seeded(uid * 7 + 101 + hashStr(setting));
  const ids = list.map((c) => c.id);
  for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
  return ids;
}
function todayChoice(s, uid) {
  if (s.choiceDay === s.day) return null;
  const camp = campaignFor(s.setting);
  const ph = leaderPhase(s).phase;
  if (ph === "campaign" && s.registered && !s.campaign) return camp;
  const done = new Set(s.choices.map((c) => c.id));
  const next = choiceOrder(uid, s.setting).find((id) => !done.has(id));
  return next ? findChoice(next) : null;
}
const showChoice = (c) => c && {
  id: c.id, art: c.art, title: c.title, text: c.text, big: !!c.big,
  options: c.options.map((o, i) => ({ i, label: o.label, coins: o.coins || 0 })),
};

function journal(s) {
  return s.choices.map((ch) => {
    const c = findChoice(ch.id);
    const o = c?.options[ch.o];
    return c && o && { id: c.id, title: c.title, picked: o.label, d: ch.d + 1, fixed: !!ch.fixed, note: o.note || "", ayah: o.ayah || null, hadith: o.hadith || null, big: !!c.big };
  }).filter(Boolean);
}

function moodOf(s) {
  const n = s.name;
  if (n >= 70) return "Neighbours greet you warmly by name and ask your counsel. Your word is trusted across town.";
  if (n >= 55) return "People nod with respect in the lane. Your name carries a good scent.";
  if (n >= 40) return "The town goes about its business. Most households are still getting to know you.";
  return "People lower their voices when you walk past.";
}

function myView(s, uid, now, worlds) {
  const st = stamina(s, now);
  const ph = leaderPhase(s);
  const gday = gameClock(now).day;
  const T = themeOf(s.setting);
  const P = peopleOf(s.setting);
  const ordersDone = new Set(s.ordersDone || []);
  const orders = dailyOrders(s.day, s.setting).map((o) => ({
    ...o,
    buyerName: P[o.who]?.name || o.who,
    done: ordersDone.has(o.id),
  }));
  return {
    setting: s.setting, town: s.town, hero: s.hero, look: s.look, act: s.act,
    title: s.act >= 2 ? T.leaderTitle : null,
    worlds,
    day: daysBetween(s.startDay, s.day) + 1, coins: s.coins,
    standing: standingTier(s.name),
    stamina: { now: Math.floor(st), max: STAMINA_MAX, full: st >= STAMINA_MAX ? 0 : now + ((STAMINA_MAX - st) / 24) * 3.6e6 },
    skills: Object.fromEntries(Object.keys(SKILLS).map((k) => [k, { xp: s.skills[k] || 0, level: skillLevel(s.skills[k] || 0) }])),
    beds: s.beds.map((b) => ({ crop: b.crop, at: b.at || 0, tendedAt: b.tendedAt || 0, ...bedState(b, now) })),
    store: { ...s.store },
    prices: Object.fromEntries(Object.keys(CROPS).map((k) => [k, cropPrice(k, s.day)])),
    orders,
    people: Object.fromEntries(PEOPLE_KEYS.map((k) => [k, { k: know(s, k), talked: s.people[k]?.t === gday }])),
    prayed: s.prayed.filter((x) => x.startsWith(`${gday}-`)).map((x) => x.split("-")[1]),
    masjidLeft: Math.max(0, MASJID_PER_DAY - (s.masjid.day === s.day ? s.masjid.n : 0)),
    house: s.house, horse: s.horse, spouse: s.spouse, kids: s.kids,
    goals: { marry: !!s.spouse, horse: !!s.horse, house: s.house >= 2 },
    promise: showPromise(s.promise, s.setting),
    choice: showChoice(todayChoice(s, uid)),
    leader: { ...ph, registered: s.registered, tries: s.tries, results: s.results.slice(-3) },
    mood: moodOf(s),
    log: s.log.slice(-30).reverse(),
    journal: journal(s),
    jobs: Object.keys(JOBS),
    lessons: { used: s.lessons.day === s.day ? s.lessons.n : 0, max: LESSONS_MAX },
    household: householdCost(s),
    season: seasonOf(s.day)?.id || null,
  };
}

export function lifeRoutes({ json, readJson, currentUser }) {
  async function listWorlds(env, uid) {
    try {
      const rows = (await env.DB.prepare("SELECT setting, town FROM life_worlds WHERE user_id = ?").bind(uid).all())?.results || [];
      return rows;
    } catch { return []; }
  }
  async function load(env, uid) {
    const r = await env.DB.prepare("SELECT setting, town, state FROM life_towns WHERE user_id = ?").bind(uid).first();
    if (!r) return null;
    try {
      const parsed = JSON.parse(r.state);
      parsed.setting = parsed.setting || r.setting || "ottoman";
      return parsed;
    } catch { return null; }
  }
  async function save(env, uid, s) {
    const raw = JSON.stringify(s);
    await env.DB.prepare(
      `INSERT INTO life_towns (user_id, setting, town, state, updated_at) VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
         ON CONFLICT(user_id) DO UPDATE SET setting = excluded.setting, town = excluded.town, state = excluded.state, updated_at = CURRENT_TIMESTAMP`
    ).bind(uid, s.setting, s.town, raw).run();
    await env.DB.prepare(
      `INSERT INTO life_worlds (user_id, setting, town, state, updated_at) VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
         ON CONFLICT(user_id, setting) DO UPDATE SET town = excluded.town, state = excluded.state, updated_at = CURRENT_TIMESTAMP`
    ).bind(uid, s.setting, s.town, raw).run();
  }

  async function lessons(env, uid, s, day, now) {
    try {
      await env.DB.prepare(
        `INSERT OR IGNORE INTO life_energy (user_id, source, day)
           SELECT user_id, 'academy:' || course || ':' || lesson, ? FROM academy_progress
            WHERE user_id = ? AND passed_at >= datetime('now', '-20 hours')`
      ).bind(day, uid).run();
    } catch { /* academy tables not made yet */ }
    const n = (await env.DB.prepare("SELECT COUNT(*) AS n FROM life_energy WHERE user_id = ? AND day = ?").bind(uid, day).first())?.n || 0;
    if (s.lessons.day !== day) s.lessons = { day, n: 0 };
    const add = Math.min(LESSONS_MAX, n) - s.lessons.n;
    if (add > 0) {
      s.lessons.n += add;
      setStamina(s, stamina(s, now) + add * LESSON_STAMINA, now);
      return [{ kind: "good", title: "Refreshed by learning", text: `You completed ${add === 1 ? "a lesson" : `${add} lessons`} in DeenNest today and regained strength.`, quiet: false }];
    }
    return [];
  }

  function game(fn, { needGame = true, read = false } = {}) {
    return async (request, env) => {
      const user = await currentUser(request, env);
      if (!user) return json({ error: "Please log in." }, 401);
      const now = Date.now();
      const lock = await lockState(env, user.id, now);
      if (lock.needCity || lock.locked) {
        if (read) return json({ ok: true, lock, game: null, now });
        return json({ error: lock.needCity ? "Choose your city first." : `It's ${lock.label} time. The game reopens after prayer.`, code: lock.needCity ? "city" : "prayer", lock }, 423);
      }
      const url = new URL(request.url);
      const body = request.method === "POST" ? (await readJson(request)) || {} : {};
      const day = dayOf(body.day || url.searchParams.get("day"));
      let s = await load(env, user.id);
      if (!s && needGame) return json({ error: "Start your life first.", code: "nogame" }, 404);
      let events = [];
      if (s) {
        events = advance(s, day, user.id);
        events.push(...sync(s, now, user.id));
        events.push(...(await lessons(env, user.id, s, day, now)));
        leaderNews(s, events);
      }
      const out = await fn({ request, env, user, body, url, day, s, events, now });
      if (out instanceof Response) return out;
      if (out.noGame) {
        const worlds = await listWorlds(env, user.id);
        return json({ ok: true, ...out.extra, events: [], lock, now, worlds, game: null });
      }
      s = out.s ?? s;
      if (s) await save(env, user.id, s);
      const worlds = await listWorlds(env, user.id);
      return json({ ok: true, ...out.extra, events, lock, now, worlds, game: s ? myView(s, user.id, now, worlds) : null });
    };
  }
  const tired = (what) => json({ error: `You're too tired to ${what}. Rest a little or complete a lesson in DeenNest.`, code: "tired" }, 409);
  const poor = (n, setting) => json({ error: `You need ${n} ${themeOf(setting).money} for that.`, code: "coins" }, 400);

  return {
    ...cityRoutes({ json, readJson, currentUser }),

    "GET /api/life": game(async () => ({}), { needGame: false, read: true }),

    // Start a new town in any open setting (also works when switching into a
    // second setting for the first time, keeping your first town in life_worlds).
    "POST /api/life/start": game(async ({ env, user, body, day, s, now }) => {
      const setting = SETTINGS[body.setting]?.open ? body.setting : null;
      if (!setting) return json({ error: "That setting isn't open yet." }, 400);
      const existing = await env.DB.prepare("SELECT state FROM life_worlds WHERE user_id = ? AND setting = ?").bind(user.id, setting).first();
      if (existing) {
        const loaded = JSON.parse(existing.state);
        return { s: loaded };
      }
      if (s && s.setting === setting) return json({ error: "You already have a town in this setting." }, 409);
      const town = cleanName(body.town, 24);
      if (!okName(town, 2, 24)) return json({ error: "Give your town a name of 2 to 24 letters." }, 400);
      const look = body.look === "woman" ? "woman" : "man";
      const g = newGame(setting, town, firstName(user.name), look, day, now);
      const P = peopleOf(setting);
      const T = themeOf(setting);
      addLog(g, {
        kind: "start",
        title: "A new life begins",
        text: `${g.hero} begins in ${town} (${SETTINGS[setting].place}) with a one-room home, two crop beds and 70 ${T.money}. At the ${T.hallName}, old ${P.muhtar.name} leads the town.`,
      });
      return { s: g };
    }, { needGame: false }),

    // Switch to another open setting: loads your saved town there if one exists,
    // or opens the Start screen for that setting while keeping your current town safe!
    "POST /api/life/switch": game(async ({ env, user, body, s }) => {
      const setting = SETTINGS[body.setting]?.open ? body.setting : null;
      if (!setting) return json({ error: "That setting isn't open yet." }, 400);
      if (s) await save(env, user.id, s);
      const row = await env.DB.prepare("SELECT state FROM life_worlds WHERE user_id = ? AND setting = ?").bind(user.id, setting).first();
      if (row) {
        const next = JSON.parse(row.state);
        next.setting = setting;
        return { s: next };
      }
      return { noGame: true, extra: { wantSetting: setting } };
    }, { needGame: false }),

    "POST /api/life/work": game(async ({ body, s, events, now }) => {
      const job = JOBS[body.job] ? body.job : null;
      if (!job) return json({ error: "Unknown job." }, 400);
      const J = JOBS[job];
      const P = peopleOf(s.setting);
      const T = themeOf(s.setting);
      if (now - (s.lastShift || 0) < 22000) return json({ error: "One shift at a time." }, 429);
      s.lastShift = now;
      const st = stamina(s, now);
      const paid = st >= J.tire;
      const pay = shiftPay(job, body.score, s.skills[J.skill] || 0, s.name, !!s.horse);
      const xp = shiftSkill(pay.score);
      s.skills[J.skill] = (s.skills[J.skill] || 0) + xp;
      addKnow(s, J.boss, 2);
      if (paid) {
        setStamina(s, st - J.tire, now);
        s.coins += pay.total;
        events.push(addLog(s, { kind: "work", title: `Shift: ${jobLabel(job, s.setting)}`, text: `You worked well and earned ${pay.total} ${T.money}.`, coins: pay.total, quiet: true }));
      } else {
        events.push({ kind: "work", title: "Skill practice", text: `Too tired for paid wages, you helped ${P[J.boss].name} and sharpened your ${SKILLS[J.skill].label.toLowerCase()}.`, quiet: true });
      }
      return { extra: { pay: { ...pay, total: paid ? pay.total : 0, paid, xp, skill: J.skill } } };
    }),

    "POST /api/life/plant": game(async ({ body, s, now }) => {
      const i = Number(body.bed);
      const crop = CROPS[body.crop] ? body.crop : null;
      if (!crop || !Number.isInteger(i) || i < 0 || i >= s.beds.length) return json({ error: "Pick a bed and a crop." }, 400);
      const st = bedState(s.beds[i], now).stage;
      if (st !== "empty" && st !== "spoiled") return json({ error: "Something is already growing there." }, 409);
      if (s.coins < CROPS[crop].seed) return poor(CROPS[crop].seed, s.setting);
      if (stamina(s, now) < FARM_TIRE) return tired("dig");
      setStamina(s, stamina(s, now) - FARM_TIRE, now);
      s.coins -= CROPS[crop].seed;
      s.beds[i] = { crop, at: now, tendedAt: 0 };
      s.skills.farm += 4;
      return {};
    }),

    // Water & weed a growing crop bed: shaves 35 minutes off remaining grow time!
    "POST /api/life/tend": game(async ({ body, s, now }) => {
      const i = Number(body.bed);
      const b = s.beds[i];
      if (!b?.crop) return json({ error: "Nothing growing in that bed." }, 400);
      const st = bedState(b, now);
      if (st.stage !== "sprout" && st.stage !== "growing") return json({ error: "This crop is already ripe!" }, 409);
      if (b.tendedAt && now - b.tendedAt < TEND_COOLDOWN_MS) return json({ error: "Already watered recently — let the soil drink first." }, 409);
      if (stamina(s, now) < TEND_TIRE) return tired("water the bed");
      setStamina(s, stamina(s, now) - TEND_TIRE, now);
      b.at -= TEND_BOOST_MS;
      b.tendedAt = now;
      s.skills.farm += 5;
      return { extra: { tended: i } };
    }),

    "POST /api/life/harvest": game(async ({ body, s, events, now }) => {
      const i = Number(body.bed);
      const b = s.beds[i];
      if (!b?.crop) return json({ error: "Nothing to harvest there." }, 400);
      const { stage } = bedState(b, now);
      if (stage === "sprout" || stage === "growing") return json({ error: "Not ripe yet." }, 409);
      if (stage !== "spoiled" && stamina(s, now) < FARM_TIRE) return tired("harvest");
      const n = cropYield(b.crop, s.skills.farm, stage);
      if (stage !== "spoiled") setStamina(s, stamina(s, now) - FARM_TIRE, now);
      s.store[b.crop] = (s.store[b.crop] || 0) + n;
      s.skills.farm += n ? 9 : 0;
      const C = cropDef(b.crop, s.setting);
      events.push({ kind: "farm", quiet: true, title: "Harvest", text: n ? `${n} sacks of ${C.label} went into your storeroom.` : `The ${C.label} spoiled; you cleared the bed.` });
      s.beds[i] = { crop: null };
      return { extra: { got: n } };
    }),

    "POST /api/life/sell": game(async ({ body, s, events }) => {
      const crop = CROPS[body.crop] ? body.crop : null;
      const n = clampN(Math.round(Number(body.n) || 1), 1, 50);
      if (!crop) return json({ error: "Unknown crop." }, 400);
      if ((s.store[crop] || 0) < n) return json({ error: `You only have ${s.store[crop] || 0}.` }, 400);
      const each = Math.round(cropPrice(crop, s.day) * (1 + skillLevel(s.skills.trade) * 0.02));
      const T = themeOf(s.setting);
      const C = cropDef(crop, s.setting);
      s.store[crop] -= n;
      s.coins += each * n;
      s.skills.trade += n;
      addKnow(s, "grain", 1);
      events.push({ kind: "trade", quiet: true, title: "Sold", text: `${n} ${C.label} for ${each * n} ${T.money}.`, coins: each * n });
      return {};
    }),

    // Fulfill a special daily town order (~1.42x pay + familiarity with buyer!)
    "POST /api/life/order": game(async ({ body, s, events }) => {
      const orders = dailyOrders(s.day, s.setting);
      const ord = orders.find((o) => o.id === body.id);
      if (!ord) return json({ error: "That order expired." }, 404);
      s.ordersDone = s.ordersDone || [];
      if (s.ordersDone.includes(ord.id)) return json({ error: "Order already delivered!" }, 409);
      if ((s.store[ord.crop] || 0) < ord.qty) {
        return json({ error: `You need ${ord.qty} sacks of ${ord.cropLabel} in your storeroom.` }, 400);
      }
      const P = peopleOf(s.setting);
      const T = themeOf(s.setting);
      s.store[ord.crop] -= ord.qty;
      s.coins += ord.pay;
      s.ordersDone.push(ord.id);
      if (s.ordersDone.length > 20) s.ordersDone = s.ordersDone.slice(-20);
      s.skills.trade += 5;
      addKnow(s, ord.who, 6);
      addKnow(s, "grain", 2);
      s.name = clampN(s.name + 1, 0, 100);
      events.push(addLog(s, { kind: "trade", quiet: true, title: "Town order delivered", text: `Delivered ${ord.qty} ${ord.cropLabel} for ${P[ord.who].name} (+${ord.pay} ${T.money}).`, coins: ord.pay }));
      return { extra: { delivered: ord.id, pay: ord.pay } };
    }),

    "POST /api/life/talk": game(async ({ body, s, now }) => {
      const who = PEOPLE_KEYS.includes(body.who) ? body.who : null;
      if (!who) return json({ error: "Who?" }, 400);
      if (who === "muhtar" && leaderPhase(s).phase !== "alive" && leaderPhase(s).phase !== "ill") return json({ error: "He has passed away." }, 409);
      const gday = gameClock(now).day;
      const p = s.people[who] || (s.people[who] = { k: 0, t: -1 });
      const first = !p.k;
      if (p.t === gday) return { extra: { first: false } };
      p.t = gday;
      addKnow(s, who, first ? 6 : TALK_KNOW);
      return { extra: { first } };
    }),

    // Masjid jama'ah on the game's own clock: never gives coins or energy, only meets neighbours.
    "POST /api/life/masjid": game(async ({ user, s, events, now }) => {
      const clock = gameClock(now);
      const pr = prayerNow(clock.min);
      if (!pr) return json({ error: "There's no jama'ah right now. Come back at the next town prayer time." }, 409);
      const key = `${clock.day}-${pr.id}`;
      if (s.prayed.includes(key)) return json({ error: "You already prayed this jama'ah." }, 409);
      const P = peopleOf(s.setting);
      s.prayed.push(key);
      if (s.prayed.length > 30) s.prayed = s.prayed.slice(-30);
      if (s.masjid.day !== s.day) s.masjid = { day: s.day, n: 0 };
      if (s.masjid.n >= MASJID_PER_DAY) return { extra: { met: [], text: `You prayed ${pr.label} with the jama'ah. The courtyard is peaceful.` } };
      s.masjid.n += 1;
      const r = seeded(user.id * 17 + clock.day * 5 + hashStr(pr.id));
      const pool = PEOPLE_KEYS.filter((k) => k !== "imam" && !(k === "muhtar" && leaderPhase(s).phase !== "alive"))
        .sort((a, b) => know(s, a) - know(s, b) + (r() - 0.5) * 30);
      const met = ["imam", ...pool.slice(0, 2)];
      met.forEach((k, i) => addKnow(s, k, i === 0 ? 3 : MASJID_KNOW));
      const names = met.slice(1).map((k) => P[k].name);
      events.push(addLog(s, { kind: "masjid", quiet: true, title: `${pr.label} with the jama'ah`, text: `After salah you spoke with ${names.join(" and ")} in the courtyard.` }));
      return { extra: { met: met.slice(1).map((k) => ({ who: k, name: P[k].name, role: P[k].role })), prayer: pr.label } };
    }),

    "POST /api/life/promise": game(async ({ body, s, events, now }) => {
      const p = s.promise;
      if (!p || p.id !== Number(body.id)) return json({ error: "That request has passed." }, 409);
      const P = peopleOf(s.setting);
      const pname = P[p.who].name;
      if (body.do === "decline" && p.status === "ask") {
        s.promise = null;
        s.promiseNext = now + PROMISE_GAP_MS;
        return { extra: { said: `"No harm at all — thank you for telling me straight," says ${pname}.` } };
      }
      if (body.do === "accept" && p.status === "ask") {
        p.status = "open";
        p.due = now + PROMISE_DUE_MS;
        return { extra: { said: `"JazakAllahu khayran! I'll count on you," says ${pname}.` } };
      }
      if (body.do === "keep" && p.status === "open") {
        if (p.kind === "goods") {
          const clabel = cropDef(p.crop, s.setting).label;
          if ((s.store[p.crop] || 0) < p.n) return json({ error: `You need ${p.n} sacks of ${clabel} in your storeroom.` }, 400);
          s.store[p.crop] -= p.n;
          s.coins += cropPrice(p.crop, s.day) * p.n;
        } else if (p.kind === "labour") {
          if (stamina(s, now) < p.tire) return tired("help right now");
          setStamina(s, stamina(s, now) - p.tire, now);
        } else if (p.kind === "loan") {
          if (s.coins < p.coins) return poor(p.coins, s.setting);
          s.coins -= p.coins;
          s.pending.push({ kind: "repay", due: daysBetween(s.startDay, s.day) + 3, who: p.who, coins: p.coins });
        }
        s.kept += 1;
        s.name = clampN(s.name + 3, 0, 100);
        addKnow(s, p.who, 12);
        s.promise = null;
        s.promiseNext = now + PROMISE_GAP_MS;
        events.push(addLog(s, { kind: "good", title: "A promise kept", text: `You kept your word to ${pname}. Neighbours notice someone whose word holds.` }));
        return {};
      }
      return json({ error: "That isn't open right now." }, 409);
    }),

    "POST /api/life/choose": game(async ({ user, body, s, events }) => {
      const c = todayChoice(s, user.id);
      if (!c || c.id !== body.id) return json({ error: "That choice isn't open today." }, 409);
      const oi = Number(body.option);
      const o = c.options[oi];
      if (!o) return json({ error: "Pick one of the options." }, 400);
      const idx = daysBetween(s.startDay, s.day);
      const camp = campaignFor(s.setting);
      s.choices.push({ id: c.id, o: oi, d: idx });
      s.choiceDay = s.day;
      s.coins = Math.max(0, s.coins + (o.coins || 0));
      apply(s, { name: o.name, know: o.know });
      if (o.lie) s.lies += o.lie;
      if (c.id === camp.id) s.campaign = o.campaign ? "talk" : o.lie === 2 ? "bought" : "promised";
      const r = seeded(user.id * 31 + hashStr(c.id));
      let hit = false;
      (o.later || []).forEach((item, i) => {
        if (item.p != null && !item.else) { if (r() < item.p) hit = true; else return; }
        if (item.else && hit) return;
        s.pending.push({ due: idx + item.d, c: c.id, o: oi, i, from: idx });
      });
      events.push(addLog(s, { kind: "choice", title: c.title, text: `You ${o.past}.`, coins: o.coins || 0 }));
      return {};
    }),

    "POST /api/life/fix": game(async ({ body, s, events }) => {
      const ch = s.choices.find((x) => x.id === body.id);
      if (!ch) return json({ error: "Not found." }, 404);
      const c = findChoice(ch.id);
      const o = c?.options[ch.o];
      const T = themeOf(s.setting);
      const camp = campaignFor(s.setting);
      if (ch.fixed) return json({ error: "You already made this right." }, 409);
      if (!o?.fix) return { extra: { clean: true, text: "There's nothing to make right here. Your heart can rest." } };
      if (s.coins < o.fix.cost) return json({ error: `Making this right costs ${o.fix.cost} ${T.money}.` }, 400);
      s.coins -= o.fix.cost;
      ch.fixed = true;
      if (o.lie) s.lies = Math.max(0, s.lies - o.lie);
      s.name = clampN(s.name + 3, 0, 100);
      if (c.id === camp.id) s.campaign = "fixed";
      s.pending = s.pending.filter((p) => {
        if (p.c !== ch.id) return true;
        const item = c.options[p.o].later[p.i];
        return (item.coins || 0) >= 0 && (item.name || 0) >= 0 && !Object.values(item.know || {}).some((n) => n < 0);
      });
      events.push(addLog(s, { kind: "fix", title: "You made it right", text: o.fix.text, coins: -o.fix.cost }));
      return { extra: { clean: false, text: o.fix.text } };
    }),

    "POST /api/life/horse": game(async ({ env, user, body, s, events }) => {
      if (s.horse) return json({ error: "You already own a horse." }, 409);
      const name = cleanName(body.name, 16);
      if (!okName(name, 2, 16)) return json({ error: "Give your horse a name (letters only)." }, 400);
      if (s.coins < HORSE_COST) return poor(HORSE_COST, s.setting);
      const P = peopleOf(s.setting);
      const T = themeOf(s.setting);
      s.coins -= HORSE_COST;
      s.horse = { name, day: s.day };
      addKnow(s, "horse", 8);
      events.push(addLog(s, {
        kind: "goal",
        title: "Your own horse!",
        text: `You bought ${name} from ${P.horse.name}! Ride swiftly across ${s.town}, and earn +45% higher wages driving your own ${T.cartName.toLowerCase()}.`,
        coins: -HORSE_COST,
      }));
      await goalXp(env, user, s, "horse", events);
      return {};
    }),

    "POST /api/life/house": game(async ({ env, user, s, events }) => {
      const houses = housesOf(s.setting);
      const next = houses[s.house + 1];
      if (!next) return json({ error: "Your home is at its finest stage." }, 409);
      if (s.coins < next.cost) return poor(next.cost, s.setting);
      s.coins -= next.cost;
      s.house += 1;
      while (s.beds.length < bedsFor(s.house)) s.beds.push({ crop: null });
      events.push(addLog(s, { kind: "goal", title: "A bigger home!", text: `Masons finished your ${next.label.toLowerCase()}, and your plot gained a new crop bed!`, coins: -next.cost }));
      if (s.house === 2) await goalXp(env, user, s, "house", events);
      return {};
    }),

    "POST /api/life/marry": game(async ({ env, user, body, s, events }) => {
      if (s.spouse) return json({ error: "You're already married." }, 409);
      const fams = familiesOf(s.setting);
      const fam = fams[body.family] ? body.family : null;
      if (!fam) return json({ error: "Which family?" }, 400);
      const P = peopleOf(s.setting);
      const T = themeOf(s.setting);
      const elder = P[fam].name;
      if (know(s, fam) < MARRY_KNOW) return json({ error: `${elder} doesn't know you well enough yet (${know(s, fam)}/${MARRY_KNOW}). Chat with him, meet him at the masjid, or deliver town orders.`, code: "know" }, 409);
      if (s.name < MARRY_NAME) return json({ error: `${elder} asked around ${s.town} about you. "Build a steadier good name first," he advises gently.`, code: "name" }, 409);
      const cost = s.look === "man" ? MAHR + WEDDING_FEAST : WEDDING_FEAST;
      if (s.coins < cost) return poor(cost, s.setting);
      s.coins -= cost;
      const partner = fams[fam][s.look];
      const pname = partner.split(" ").pop();
      s.spouse = { name: pname, family: fam, day: s.day };
      addKnow(s, fam, 20);
      s.name = clampN(s.name + 3, 0, 100);
      events.push(addLog(s, {
        kind: "goal",
        title: "Nikah & Walima!",
        text: `${elder}'s family welcomed your proposal. You married ${pname}${s.look === "man" ? ` with a mahr of ${MAHR} ${T.money}` : ""}, and the lane gathered for the walima. BarakAllahu lakuma!`,
        coins: -cost,
      }));
      await goalXp(env, user, s, "marry", events);
      return {};
    }),

    "POST /api/life/stand": game(async ({ s, events }) => {
      const ph = leaderPhase(s).phase;
      const T = themeOf(s.setting);
      const P = peopleOf(s.setting);
      if (ph !== "campaign") return json({ error: ph === "alive" || ph === "ill" ? `The town has a ${T.leaderTitle}.` : "Registration is closed for this vote." }, 409);
      if (s.registered) return { extra: {} };
      s.registered = true;
      s.campaign = null;
      events.push(addLog(s, { kind: "news", title: `Standing for ${T.leaderTitle}`, text: `Your name is entered at the ${T.hallName} alongside ${P.rival.name}. Voting day is in ${s.voteIdx - daysBetween(s.startDay, s.day)} day(s).` }));
      return {};
    }),

    "POST /api/life/vote": game(async ({ env, user, s, events }) => {
      if (leaderPhase(s).phase !== "vote") return json({ error: "It isn't voting day yet." }, 409);
      const T = themeOf(s.setting);
      const P = peopleOf(s.setting);
      const d = daysBetween(s.startDay, s.day);
      const res = !s.registered
        ? { mine: 0, theirs: 0, total: 0, won: false, voters: [], folk: 0, why: [`You didn't stand this time. ${P.rival.name} became ${T.leaderTitle}.`], absent: true }
        : tally(s, user.id);
      s.results.push({ try: s.tries + 1, d: d + 1, won: res.won, mine: res.mine, total: res.total });
      if (res.won) {
        s.act = 2;
        events.push(addLog(s, { kind: "goal", title: `${T.leaderTitle} of ${s.town}!`, text: `The people chose you (${res.mine} of ${res.total} votes)! Act 2: Town Leader arrives in the next update.` }));
        await goalXp(env, user, s, "muhtar", events);
      } else {
        s.tries += 1;
        s.voteIdx = d + NEXT_YEAR_DAYS;
        s.registered = false;
        s.campaign = null;
        events.push(addLog(s, { kind: "news", title: `${P.rival.name} wins for this year`, text: `${res.absent ? "You didn't stand." : `You received ${res.mine} of ${res.total} votes.`} Another vote comes next year (${NEXT_YEAR_DAYS} days).` }));
      }
      return { extra: { result: res } };
    }),

    "POST /api/life/earn": async (request, env) => {
      const user = await currentUser(request, env);
      if (!user) return json({ error: "Please log in." }, 401);
      const body = (await readJson(request)) || {};
      const day = dayOf(body.day || new URL(request.url).searchParams.get("day"));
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
      return json({ ok: true, added: !!r.meta?.changes });
    },

    "POST /api/life/admin": game(async ({ user, body, s, events, now, day }) => {
      if (user.role !== "admin") return json({ error: "Admins only." }, 403);
      if (body.do === "skip") {
        const n = clampN(Math.round(Number(body.days) || 1), 1, 30);
        s.startDay = shiftDay(s.startDay, -n);
        if (s.spouse) s.spouse.day = shiftDay(s.spouse.day, -n);
        s.day = shiftDay(day, -1);
        s.choiceDay = null;
        events.push(...advance(s, day, user.id));
        events.push({ kind: "news", title: "Admin", text: `Skipped ${n} day(s). Now on day ${daysBetween(s.startDay, s.day) + 1}.` });
      } else if (body.do === "ripen") {
        s.beds.forEach((b) => { if (b.crop) b.at = now - CROPS[b.crop].hours * 3.6e6 - 1000; });
      } else if (body.do === "rest") {
        setStamina(s, STAMINA_MAX, now);
      } else if (body.do === "coins") {
        s.coins += 500;
      } else return json({ error: "Unknown." }, 400);
      return {};
    }),
  };
}

async function goalXp(env, user, s, key, events) {
  const k = `${s.setting}:${key}`;
  if (s.xp.includes(k) || s.xp.includes(key)) return;
  s.xp.push(k);
  await env.DB.prepare("UPDATE users SET xp = xp + ? WHERE id = ?").bind(GOAL_XP, user.id).run();
  events.push({ kind: "xp", quiet: true, title: "XP", text: `+${GOAL_XP} XP`, xp: GOAL_XP });
}
