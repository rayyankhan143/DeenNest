// My Life: the real prayer lock. The game must never pull anyone away from
// salah, so it locks from the minute of each real adhan in the player's city
// for LOCK_MIN minutes (jama'ah about 20 minutes after the adhan, the prayer,
// then tasbih), and longer on Friday for Jumu'ah. Overlapping locks join up.
// The server enforces it on every game call; the app only shows it.
//
// The game's city lives here (table life_city), apart from the profile city,
// and can only be changed once every CITY_LOCK_DAYS, so nobody hops to a
// different time zone just to keep playing. Times come from AlAdhan (free, no
// key) by coordinates, as ISO times with their offset, and are cached per
// place and date in life_times. If AlAdhan can't be reached the game stays
// open (it never punishes the player for an outage).
//
//   GET  /api/life/city               -> { city, canChangeAt, lock }
//   POST /api/life/city {city, lat, lon, method, school}
import { CITY_LOCK_DAYS, JUMUAH_LOCK_MIN, LOCK_MIN } from "../src/life/rules.js";

export const PRAYER_TABLES = [
  `CREATE TABLE IF NOT EXISTS life_city (
    user_id INTEGER PRIMARY KEY,
    city TEXT NOT NULL,
    lat REAL NOT NULL,
    lon REAL NOT NULL,
    method INTEGER NOT NULL,
    school INTEGER NOT NULL,
    set_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS life_times (
    k TEXT PRIMARY KEY,
    data TEXT NOT NULL,
    at INTEGER NOT NULL
  )`,
];

const PRAYERS = [["Fajr", "fajr"], ["Dhuhr", "dhuhr"], ["Asr", "asr"], ["Maghrib", "maghrib"], ["Isha", "isha"]];
const LABEL = { fajr: "Fajr", dhuhr: "Dhuhr", asr: "Asr", maghrib: "Maghrib", isha: "Isha", jumuah: "Jumu'ah" };
const DAY = 864e5;
const mem = new Map();

const ddmmyyyy = (ms) => {
  const d = new Date(ms);
  return `${String(d.getUTCDate()).padStart(2, "0")}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${d.getUTCFullYear()}`;
};

// The lock windows of one local date at one place: [{ id, start, end }] in ms.
async function dayWindows(env, c, date) {
  const k = `${(+c.lat).toFixed(3)},${(+c.lon).toFixed(3)},${c.method},${c.school},${date}`;
  if (mem.has(k)) return mem.get(k);
  let data = null;
  const row = await env.DB.prepare("SELECT data FROM life_times WHERE k = ?").bind(k).first();
  if (row) {
    try { data = JSON.parse(row.data); } catch { data = null; }
  }
  if (!data) {
    const url = `https://api.aladhan.com/v1/timings/${date}?latitude=${c.lat}&longitude=${c.lon}&method=${c.method}&school=${c.school}&iso8601=true`;
    const r = await fetch(url);
    if (!r.ok) throw new Error(`AlAdhan ${r.status}`);
    const j = await r.json();
    const t = j?.data?.timings;
    if (!t) throw new Error("No timings");
    const friday = j.data?.date?.gregorian?.weekday?.en === "Friday";
    data = PRAYERS.map(([key, id]) => {
      const start = Date.parse(t[key]);
      const jumuah = id === "dhuhr" && friday;
      return { id: jumuah ? "jumuah" : id, start, end: start + (jumuah ? JUMUAH_LOCK_MIN : LOCK_MIN) * 60000 };
    }).filter((w) => Number.isFinite(w.start));
    if (data.length !== 5) throw new Error("Bad timings");
    await env.DB.prepare("INSERT OR REPLACE INTO life_times (k, data, at) VALUES (?, ?, ?)").bind(k, JSON.stringify(data), Date.now()).run();
    // keep the cache small
    if (Math.random() < 0.02) await env.DB.prepare("DELETE FROM life_times WHERE at < ?").bind(Date.now() - 4 * DAY).run();
  }
  mem.set(k, data);
  if (mem.size > 400) mem.clear();
  return data;
}

export async function cityOf(env, uid) {
  return env.DB.prepare("SELECT city, lat, lon, method, school, set_at FROM life_city WHERE user_id = ?").bind(uid).first();
}

// Is the game locked right now for this player?
// -> { needCity } | { city, canChangeAt, locked, prayer, label, until, next: { prayer, label, at }, unknown }
export async function lockState(env, uid, now = Date.now()) {
  const c = await cityOf(env, uid);
  if (!c) return { needCity: true };
  const base = { city: c.city, canChangeAt: c.set_at + CITY_LOCK_DAYS * DAY, locked: false };
  try {
    // Yesterday, today and tomorrow in UTC cover every time zone's "today".
    const all = (await Promise.all([-1, 0, 1].map((o) => dayWindows(env, c, ddmmyyyy(now + o * DAY))))).flat().sort((a, b) => a.start - b.start);
    const merged = [];
    for (const w of all) {
      const last = merged[merged.length - 1];
      if (last && w.start <= last.end) last.end = Math.max(last.end, w.end);
      else merged.push({ ...w });
    }
    const cur = merged.find((w) => now >= w.start && now < w.end);
    const next = merged.find((w) => w.start > now);
    return {
      ...base,
      locked: !!cur,
      prayer: cur?.id || null,
      label: cur ? LABEL[cur.id] : null,
      until: cur?.end || null,
      next: next ? { prayer: next.id, label: LABEL[next.id], at: next.start } : null,
    };
  } catch {
    return { ...base, unknown: true };
  }
}

export function cityRoutes({ json, readJson, currentUser }) {
  return {
    "GET /api/life/city": async (request, env) => {
      const user = await currentUser(request, env);
      if (!user) return json({ error: "Please log in." }, 401);
      const c = await cityOf(env, user.id);
      return json({ city: c?.city || null, canChangeAt: c ? c.set_at + CITY_LOCK_DAYS * DAY : 0, lock: await lockState(env, user.id) });
    },

    "POST /api/life/city": async (request, env) => {
      const user = await currentUser(request, env);
      if (!user) return json({ error: "Please log in." }, 401);
      const b = (await readJson(request)) || {};
      const city = String(b.city || "").replace(/\s+/g, " ").trim().slice(0, 80);
      const lat = Number(b.lat), lon = Number(b.lon);
      const method = Number.isInteger(+b.method) && +b.method >= 0 && +b.method <= 23 ? +b.method : 3;
      const school = +b.school === 1 ? 1 : 0;
      if (city.length < 2 || !Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
        return json({ error: "We couldn't find that city. Try typing it with the country, e.g. \"Lahore, Pakistan\"." }, 400);
      }
      const now = Date.now();
      const old = await cityOf(env, user.id);
      if (old && now < old.set_at + CITY_LOCK_DAYS * DAY) {
        const when = new Date(old.set_at + CITY_LOCK_DAYS * DAY).toISOString().slice(0, 10);
        return json({ error: `You can change the game's city once a week. Next change: ${when}.`, code: "citylock", canChangeAt: old.set_at + CITY_LOCK_DAYS * DAY }, 409);
      }
      await env.DB.prepare(
        `INSERT INTO life_city (user_id, city, lat, lon, method, school, set_at) VALUES (?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(user_id) DO UPDATE SET city = excluded.city, lat = excluded.lat, lon = excluded.lon, method = excluded.method, school = excluded.school, set_at = excluded.set_at`
      ).bind(user.id, city, +lat.toFixed(4), +lon.toFixed(4), method, school, now).run();
      return json({ ok: true, city, canChangeAt: now + CITY_LOCK_DAYS * DAY, lock: await lockState(env, user.id, now) });
    },
  };
}
