// DeenNest Worker: serves the app from dist/ and a small API.
// The database is Cloudflare D1, connected in wrangler.jsonc as "DB".
//
//   POST /api/signup   {name, email, password}  -> creates an account and logs in
//   POST /api/login    {email, password}        -> logs in
//   POST /api/logout                            -> logs out
//   GET  /api/me                                -> who is logged in (or null)
//   /api/password/... and /api/logout-others    -> forgot / reset / change password (worker/safety.js)
//   GET  /api/admin/stats                       -> numbers for the admin page (admins only)
//   POST /api/admin/users {name, email, password, role} -> admin adds an account
//   POST /api/names, GET /api/names             -> old name-only sign-up (kept for links that still use it)
//
// Passwords are never stored. We keep a salted PBKDF2-SHA256 hash instead.
// The very first account created becomes the admin.

import { COMPETITION_TABLES, COMPETITION_COLUMNS, competitionRoutes } from "./competitions.js";
import { BOOKMARK_TABLES, XP_TABLES, bookmarkRoutes, xpRoutes } from "./xp.js";
import { DESK_TABLES, deskRoutes } from "./desk.js";
import { REPORT_TABLES, reportRoutes } from "./reports.js";
import { COMMUNITY_COLUMNS, COMMUNITY_TABLES, communityRoutes, deenId } from "./community.js";
import { ACADEMY_TABLES, academyRoutes } from "./academy.js";
import { PUSH_TABLES, pushRoutes, runPushCron } from "./push.js";
import { STORY_TABLES, storyRoutes } from "./stories.js";
import { LEVEL_TABLES, levelRoutes } from "./levels.js";
import { TRACKER_TABLES, trackerRoutes } from "./trackers.js";
import { LIVE_TABLES, LIVE_COLUMNS, liveRoutes } from "./livequiz.js";
import { REWARD_COLUMNS, REWARD_TABLES, rewardRoutes } from "./rewards.js";
import { SPACE_TABLES, SPACE_COLUMNS, USERNAME_DOMAIN, spaceRoutes, validBirth } from "./spaces.js";
import { PLAN_IDS } from "../src/plans.js";
import { sharedPlan } from "./plans.js";
import { LIFE_TABLES, lifeRoutes } from "./life.js";
import { NOTIFY_TABLES, notifyRoutes, isQuizRoute, afterQuiz } from "./notify.js";
import { SAFETY_TABLES, safetyRoutes, blocked, record, clearAttempts, clientIp, TOO_MANY_LOGINS, TOO_MANY_TRIES } from "./safety.js";

const SESSION_COOKIE = "dh_session";
const SESSION_DAYS = 30;
const PBKDF2_ITERATIONS = 100000; // the most Cloudflare Workers allows

const SETUP = [
  `CREATE TABLE IF NOT EXISTS names (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    password_salt TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'user',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    last_login_at TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL,
    expires_at TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  )`,
  // Where each log in came from (admin's "shared account?" flag).
  `CREATE TABLE IF NOT EXISTS login_places (
    user_id INTEGER NOT NULL,
    ip TEXT NOT NULL,
    place TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  )`,
  "CREATE INDEX IF NOT EXISTS login_places_user ON login_places (user_id, created_at)",
];

let setupDone = false;
async function ensureTables(env) {
  if (setupDone) return;
  await env.DB.batch([...SETUP, ...COMPETITION_TABLES, ...XP_TABLES, ...DESK_TABLES, ...BOOKMARK_TABLES, ...COMMUNITY_TABLES, ...ACADEMY_TABLES, ...PUSH_TABLES, ...STORY_TABLES, ...LEVEL_TABLES, ...TRACKER_TABLES, ...SAFETY_TABLES, ...SPACE_TABLES, ...LIVE_TABLES, ...REPORT_TABLES, ...REWARD_TABLES, ...NOTIFY_TABLES, ...LIFE_TABLES].map((sql) => env.DB.prepare(sql)));
  // Columns added after launch. ALTER fails harmlessly if the column already exists.
  for (const sql of [
    "ALTER TABLE users ADD COLUMN xp INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE users ADD COLUMN is_locked INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE users ADD COLUMN birth_date TEXT",
    "ALTER TABLE users ADD COLUMN trial_started_at TEXT",
    "ALTER TABLE users ADD COLUMN plan TEXT NOT NULL DEFAULT 'free'",
    ...REWARD_COLUMNS,
    ...COMPETITION_COLUMNS,
    ...COMMUNITY_COLUMNS,
    ...SPACE_COLUMNS,
    ...LIVE_COLUMNS,
  ]) {
    try {
      await env.DB.prepare(sql).run();
    } catch {
      // already there
    }
  }
  setupDone = true;
}

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store", ...headers },
  });
}

// ---------- small crypto helpers ----------
const enc = new TextEncoder();
const toHex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
const randomHex = (bytes) => toHex(crypto.getRandomValues(new Uint8Array(bytes)));

async function hashPassword(password, saltHex) {
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const salt = new Uint8Array(saltHex.match(/../g).map((h) => parseInt(h, 16)));
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations: PBKDF2_ITERATIONS },
    key,
    256
  );
  return toHex(bits);
}

async function sha256(text) {
  return toHex(await crypto.subtle.digest("SHA-256", enc.encode(text)));
}

function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

// ---------- sessions ----------
function readCookie(request, name) {
  const header = request.headers.get("cookie") || "";
  for (const part of header.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return v.join("=");
  }
  return null;
}

function sessionCookie(token, maxAgeSeconds) {
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAgeSeconds}`;
}

// One account, at most MAX_DEVICES logged in at a time (stops selling or sharing
// an account). Logging in on one more device logs out the oldest one.
// Each log in also notes the place (Cloudflare's city/country guess, never shown
// to anyone but the admin) so the admin can spot one account used all over.
const MAX_DEVICES = 2;
async function startSession(env, userId, request) {
  const token = randomHex(32);
  const hash = await sha256(token);
  const expires = new Date(Date.now() + SESSION_DAYS * 864e5).toISOString();
  await env.DB.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)")
    .bind(hash, userId, expires)
    .run();
  await env.DB.batch([
    env.DB.prepare("UPDATE users SET last_login_at = CURRENT_TIMESTAMP WHERE id = ?").bind(userId),
    // Keep this new session and the newest other ones, up to MAX_DEVICES in all.
    env.DB.prepare(
      `DELETE FROM sessions WHERE user_id = ? AND token_hash != ? AND token_hash NOT IN (
         SELECT token_hash FROM sessions WHERE user_id = ? AND token_hash != ? ORDER BY created_at DESC, rowid DESC LIMIT ?)`
    ).bind(userId, hash, userId, hash, MAX_DEVICES - 1),
  ]);
  if (request) {
    try {
      const cf = request.cf || {};
      const place = [cf.city, cf.country].filter(Boolean).join(", ") || "Unknown";
      await env.DB.prepare("INSERT INTO login_places (user_id, ip, place) VALUES (?, ?, ?)")
        .bind(userId, clientIp(request).slice(0, 64), String(place).slice(0, 80)).run();
    } catch { /* never block a log in over this */ }
  }
  return sessionCookie(token, SESSION_DAYS * 86400);
}

async function currentUser(request, env) {
  const token = readCookie(request, SESSION_COOKIE);
  if (!token || !/^[0-9a-f]{64}$/.test(token)) return null;
  return env.DB.prepare(
    `SELECT u.id, u.name, u.email, u.role, u.created_at, u.xp, u.birth_date, u.trial_started_at, u.plus_until, u.plan
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = ? AND s.expires_at > ? AND COALESCE(u.is_locked, 0) = 0`
  )
    .bind(await sha256(token), new Date().toISOString())
    .first();
}

const publicUser = (u) =>
  u ? { id: u.id, name: u.name, email: u.email, role: u.role, created_at: u.created_at, xp: u.xp || 0, deen_id: deenId(u.id), birth_date: u.birth_date || null, trial_started_at: u.trial_started_at || null, plus_until: u.plus_until || null, plan: u.plan || "free" } : null;

async function readJson(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// ---------- routes ----------
async function signup(request, env) {
  const body = await readJson(request);
  const name = String(body?.name ?? "").trim();
  const email = String(body?.email ?? "").trim().toLowerCase();
  const password = String(body?.password ?? "");
  if (!name || name.length > 100) return json({ error: "Please enter your name (up to 100 letters)." }, 400);
  if (!EMAIL_RE.test(email) || email.length > 200) return json({ error: "Please enter a valid email address." }, 400);
  if (password.length < 8 || password.length > 200) return json({ error: "Your password needs at least 8 characters." }, 400);
  const birth = validBirth(body?.birth_date);
  if (!birth) return json({ error: "Please enter your date of birth." }, 400);
  const ip = clientIp(request);
  if (await blocked(env, "signup_ip", ip)) return json({ error: "Too many new accounts from your connection. Please try again in an hour." }, 429);
  await record(env, "signup_ip", ip);

  const exists = await env.DB.prepare("SELECT id FROM users WHERE email = ?").bind(email).first();
  if (exists) return json({ error: "An account with this email already exists. Try logging in." }, 409);

  const salt = randomHex(16);
  const hash = await hashPassword(password, salt);
  const { total } = await env.DB.prepare("SELECT COUNT(*) AS total FROM users").first();
  const role = total === 0 ? "admin" : "user";
  let result;
  try {
    result = await env.DB.prepare(
      "INSERT INTO users (name, email, password_hash, password_salt, role, birth_date) VALUES (?, ?, ?, ?, ?, ?)"
    )
      .bind(name, email, hash, salt, role, birth)
      .run();
  } catch {
    return json({ error: "An account with this email already exists. Try logging in." }, 409);
  }
  const id = result.meta.last_row_id;
  const cookie = await startSession(env, id, request);
  const user = await env.DB.prepare("SELECT id, name, email, role, created_at, birth_date FROM users WHERE id = ?").bind(id).first();
  return json({ user: publicUser(user) }, 201, { "set-cookie": cookie });
}

async function login(request, env) {
  const body = await readJson(request);
  let email = String(body?.email ?? "").trim().toLowerCase();
  // Logins made by a parent or teacher use a username instead of an email.
  if (email && !email.includes("@")) email += USERNAME_DOMAIN;
  const password = String(body?.password ?? "");
  const wrong = json({ error: "That email and password don’t match. Please try again." }, 401);
  if (!email || !password || password.length > 200) return wrong;

  // Stop password guessing: a few wrong tries per account, a few more per connection.
  const ip = clientIp(request);
  if (await blocked(env, "login_ip", ip)) return json({ error: TOO_MANY_TRIES, code: "too_many" }, 429);
  if (await blocked(env, "login_email", email)) return json({ error: TOO_MANY_LOGINS, code: "too_many" }, 429);
  const failed = async () => {
    await record(env, "login_email", email);
    await record(env, "login_ip", ip);
    return wrong;
  };

  const user = await env.DB.prepare("SELECT * FROM users WHERE email = ?").bind(email).first();
  if (!user) {
    await hashPassword(password, randomHex(16)); // same timing whether or not the email exists
    return failed();
  }
  const hash = await hashPassword(password, user.password_salt);
  if (!safeEqual(hash, user.password_hash)) return failed();
  await clearAttempts(env, "login_email", email);
  if (user.is_locked) return json({ error: "This account has been frozen. Please contact DeenNest support." }, 403);

  const cookie = await startSession(env, user.id, request);
  return json({ user: publicUser(user) }, 200, { "set-cookie": cookie });
}

async function logout(request, env) {
  const token = readCookie(request, SESSION_COOKIE);
  if (token && /^[0-9a-f]{64}$/.test(token)) {
    await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await sha256(token)).run();
  }
  return json({ ok: true }, 200, { "set-cookie": sessionCookie("", 0) });
}

async function adminStats(request, env) {
  const user = await currentUser(request, env);
  if (!user) return json({ error: "Please log in." }, 401);
  if (user.role !== "admin") return json({ error: "Admins only." }, 403);

  const now = new Date().toISOString();
  const weekAgo = new Date(Date.now() - 7 * 864e5).toISOString().replace("T", " ").slice(0, 19);
  const [users, newThisWeek, activeSessions, names, recent] = await env.DB.batch([
    env.DB.prepare("SELECT COUNT(*) AS n FROM users"),
    env.DB.prepare("SELECT COUNT(*) AS n FROM users WHERE created_at >= ?").bind(weekAgo),
    env.DB.prepare("SELECT COUNT(DISTINCT user_id) AS n FROM sessions WHERE expires_at > ?").bind(now),
    env.DB.prepare("SELECT COUNT(*) AS n FROM names"),
    env.DB.prepare(
      "SELECT id, name, email, role, created_at, last_login_at FROM users ORDER BY id DESC LIMIT 50"
    ),
  ]);
  // Tidy up expired sessions while we're here.
  await env.DB.prepare("DELETE FROM sessions WHERE expires_at <= ?").bind(now).run();

  return json({
    totals: {
      users: users.results[0].n,
      new_this_week: newThisWeek.results[0].n,
      logged_in: activeSessions.results[0].n,
      early_names: names.results[0].n,
    },
    recent_users: recent.results,
  });
}

// Admins can add an account for someone (for example a test user).
// Admin-added passwords may be a little shorter (6+), since the admin chooses them.
async function adminAddUser(request, env) {
  const admin = await currentUser(request, env);
  if (!admin) return json({ error: "Please log in." }, 401);
  if (admin.role !== "admin") return json({ error: "Admins only." }, 403);

  const body = await readJson(request);
  const name = String(body?.name ?? "").trim();
  const email = String(body?.email ?? "").trim().toLowerCase();
  const password = String(body?.password ?? "");
  const role = body?.role === "admin" ? "admin" : "user";
  const plan = PLAN_IDS.includes(body?.plan) ? body.plan : "free";
  if (!name || name.length > 100) return json({ error: "Please enter a name (up to 100 letters)." }, 400);
  if (!EMAIL_RE.test(email) || email.length > 200) return json({ error: "Please enter a valid email address." }, 400);
  if (password.length < 6 || password.length > 200) return json({ error: "The password needs at least 6 characters." }, 400);

  const exists = await env.DB.prepare("SELECT id FROM users WHERE email = ?").bind(email).first();
  if (exists) return json({ error: "An account with this email already exists." }, 409);

  const salt = randomHex(16);
  const hash = await hashPassword(password, salt);
  const result = await env.DB.prepare(
    "INSERT INTO users (name, email, password_hash, password_salt, role, plan) VALUES (?, ?, ?, ?, ?, ?)"
  )
    .bind(name, email, hash, salt, role, plan)
    .run();
  const user = await env.DB.prepare("SELECT id, name, email, role, created_at, plan FROM users WHERE id = ?")
    .bind(result.meta.last_row_id)
    .first();
  return json({ user: publicUser(user) }, 201);
}

async function names(request, env) {
  if (request.method === "POST") {
    const body = await readJson(request);
    if (!body) return json({ error: "Send JSON like {\"name\": \"Aisha\"}" }, 400);
    const name = String(body?.name ?? "").trim();
    if (!name || name.length > 100) return json({ error: "Please enter a name (up to 100 letters)." }, 400);
    await env.DB.prepare("INSERT INTO names (name) VALUES (?)").bind(name).run();
    const { total } = await env.DB.prepare("SELECT COUNT(*) AS total FROM names").first();
    return json({ ok: true, name, total }, 201);
  }
  // Only the count is public, so nobody can read other people's names.
  const { total } = await env.DB.prepare("SELECT COUNT(*) AS total FROM names").first();
  return json({ total });
}

const ROUTES = {
  "POST /api/signup": signup,
  "POST /api/login": login,
  "POST /api/logout": logout,
  // shared_plan: "family" / "class" when a parent's or teacher's plan covers this account.
  "GET /api/me": async (request, env) => {
    const u = publicUser(await currentUser(request, env));
    if (u) u.shared_plan = await sharedPlan(env, u.id);
    return json({ user: u });
  },
  "GET /api/admin/stats": adminStats,
  "POST /api/admin/users": adminAddUser,
  "POST /api/names": names,
  "GET /api/names": names,
};

Object.assign(ROUTES, competitionRoutes({ json, readJson, currentUser, randomHex }), xpRoutes({ json, readJson, currentUser }),
  deskRoutes({ json, readJson, currentUser, hashPassword, randomHex }),
  bookmarkRoutes({ json, readJson, currentUser }),
  communityRoutes({ json, readJson, currentUser }),
  academyRoutes({ json, readJson, currentUser, randomHex }),
  pushRoutes({ json, readJson, currentUser }),
  storyRoutes({ json, readJson, currentUser }),
  levelRoutes({ json, readJson, currentUser, randomHex }),
  trackerRoutes({ json, readJson, currentUser }),
  spaceRoutes({ json, readJson, currentUser, hashPassword, randomHex }),
  liveRoutes({ json, readJson, currentUser }),
  reportRoutes({ json, readJson, currentUser }),
  rewardRoutes({ json, currentUser }),
  notifyRoutes({ json, readJson, currentUser }),
  lifeRoutes({ json, readJson, currentUser }),
  safetyRoutes({ json, readJson, currentUser, hashPassword, randomHex, sha256, safeEqual, startSession, publicUser, readCookie, SESSION_COOKIE }));

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (url.pathname.startsWith("/api/")) {
      const handler = ROUTES[`${request.method} ${url.pathname}`];
      if (!handler) return json({ error: "Not found" }, 404);
      // Forms must come from our own site (stops other sites posting on a visitor's behalf).
      if (request.method === "POST") {
        const origin = request.headers.get("origin");
        if (origin && origin !== url.origin) return json({ error: "Not allowed" }, 403);
      }
      try {
        await ensureTables(env);
        // Quiz hand-ins are also logged for parents and teachers (worker/notify.js).
        if (request.method === "POST" && isQuizRoute(url.pathname)) {
          const copy = request.clone();
          const res = await handler(request, env, ctx);
          if (res.ok) {
            const out = res.clone();
            const work = (async () => {
              try {
                const [user, sent, got] = await Promise.all([currentUser(copy, env), copy.json().catch(() => ({})), out.json()]);
                await afterQuiz(env, user, url.pathname, sent, got);
              } catch (e) { console.error("afterQuiz", e); }
            })();
            if (ctx?.waitUntil) ctx.waitUntil(work); else await work;
          }
          return res;
        }
        return await handler(request, env, ctx);
      } catch (err) {
        console.error("API error", err);
        return json({ error: "Something went wrong on our side. Please try again." }, 500);
      }
    }

    // Everything else is the app or a file from dist/.
    return env.ASSETS.fetch(request);
  },

  // Cron trigger (every minute, see wrangler.jsonc): sends due prayer notifications.
  async scheduled(event, env, ctx) {
    await ensureTables(env);
    ctx.waitUntil(runPushCron(env));
  },
};
