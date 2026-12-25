// Real prayer comes first: the game's own city setting (separate from the
// profile city, locked for 7 days once chosen) and the prayer-time pause screen.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useUserState } from "../state/userState.jsx";
import { ccFromName, gpsSpot, lookupCity, methodForCountry, schoolForCountry } from "../state/location.js";
import { CITY_LOCK_DAYS, JUMUAH_LOCK_MIN, LOCK_MIN } from "./rules.js";
import { lifeCityGet, lifeCitySet } from "./api.js";

const fmtClock = (ms) => {
  try { return new Date(ms).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }); }
  catch { return ""; }
};
const fmtDate = (ms) => {
  try { return new Date(ms).toLocaleDateString([], { month: "short", day: "numeric" }); }
  catch { return new Date(ms).toISOString().slice(0, 10); }
};

export function GameCityPicker({ initial, onSaved, compact = false }) {
  const { state } = useUserState();
  const s = state.settings;
  const appLoc = s.prayer_location;
  const [info, setInfo] = useState(initial || null);
  const [city, setCity] = useState("");
  const [country, setCountry] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  useEffect(() => {
    if (initial) { setInfo(initial); return; }
    lifeCityGet().then(setInfo).catch(() => {});
  }, [initial]);

  const canChangeAt = info?.canChangeAt || info?.lock?.canChangeAt || 0;
  const currentCity = info?.city || info?.lock?.city || "";
  const lockedWeek = currentCity && canChangeAt > Date.now();

  async function submitSpot(spot) {
    if (!spot || !Number.isFinite(spot.lat) || !Number.isFinite(spot.lon)) {
      setMsg({ ok: false, text: "We couldn't find coordinates for that city. Try typing city and country, e.g. \"Lahore, Pakistan\"." });
      return;
    }
    const cc = spot.cc || ccFromName(spot.country);
    const method = s.prayer_method_chosen ? (s.prayer_method ?? 3) : (methodForCountry(cc) ?? s.prayer_method ?? 3);
    const school = s.prayer_school_chosen ? (s.prayer_school === 1 ? 1 : 0) : (cc ? schoolForCountry(cc) : (s.prayer_school === 1 ? 1 : 0));
    const label = (spot.label || [spot.city, spot.country].filter(Boolean).join(", ") || "My city").slice(0, 80);
    const res = await lifeCitySet({ city: label, lat: spot.lat, lon: spot.lon, method, school });
    setInfo(res);
    setCity("");
    setCountry("");
    setMsg({ ok: true, text: `Saved ${res.city}. Locked for ${CITY_LOCK_DAYS} days.` });
    onSaved?.(res);
  }

  async function useSavedAppLoc() {
    if (!appLoc) return;
    setBusy(true); setMsg(null);
    try {
      let spot = appLoc;
      if (!Number.isFinite(spot.lat) || !Number.isFinite(spot.lon)) {
        spot = await lookupCity(appLoc.city || appLoc.label, appLoc.country || "");
      }
      await submitSpot(spot);
    } catch (e) { setMsg({ ok: false, text: e.message }); }
    setBusy(false);
  }

  async function useGps() {
    setBusy(true); setMsg(null);
    try { await submitSpot(await gpsSpot()); }
    catch (e) { setMsg({ ok: false, text: e.message }); }
    setBusy(false);
  }

  async function onSubmit(e) {
    e.preventDefault();
    const c = city.trim(), k = country.trim();
    if (!c) return;
    setBusy(true); setMsg(null);
    try {
      const spot = await lookupCity(c, k);
      await submitSpot(spot);
    } catch (err) { setMsg({ ok: false, text: err.message }); }
    setBusy(false);
  }

  return (
    <div className={"lf-city-box" + (compact ? " compact" : "")}>
      {currentCity ? (
        <p className="set-now">🕌 Game city: <b>{currentCity}</b> {lockedWeek && <span className="muted small">(locked until {fmtDate(canChangeAt)})</span>}</p>
      ) : (
        <p className="set-now muted">No game city set yet.</p>
      )}
      <p className="muted small">
        The game pauses for <b>{LOCK_MIN} minutes</b> from each real Adhan in your city ({JUMUAH_LOCK_MIN} minutes for Jumu&apos;ah) for jama&apos;ah, salah and tasbih. Once chosen, your game city cannot be changed for <b>{CITY_LOCK_DAYS} days</b>.
      </p>
      {!lockedWeek && (
        <div className="lf-city-controls">
          <div className="lf-row">
            {appLoc && (appLoc.label || appLoc.city) && (
              <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={useSavedAppLoc}>
                📍 Use {appLoc.label || appLoc.city}
              </button>
            )}
            <button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={useGps}>
              🧭 Use GPS
            </button>
          </div>
          <form className="loc-form lf-city-form" onSubmit={onSubmit}>
            <input placeholder="City (e.g. Konya)" value={city} onChange={(e) => setCity(e.target.value)} aria-label="Game city" required />
            <input placeholder="Country" value={country} onChange={(e) => setCountry(e.target.value)} aria-label="Country" />
            <button type="submit" className="btn btn-primary btn-sm" disabled={busy || !city.trim()}>{busy ? "Saving…" : "Lock in city"}</button>
          </form>
        </div>
      )}
      {msg && <p className={"small " + (msg.ok ? "lf-fixed" : "lf-err")} role="status">{msg.text}</p>}
    </div>
  );
}

export function PrayerLockGate({ lock, onReady }) {
  const [, setTick] = useState(0);
  useEffect(() => {
    if (!lock?.locked || !lock.until) return undefined;
    const id = setInterval(() => {
      if (Date.now() >= lock.until) onReady?.();
      else setTick((n) => n + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [lock, onReady]);

  if (lock?.needCity) {
    return (
      <div className="lf-page">
        <section className="card lf-lock-card">
          <p className="lf-event-icon" aria-hidden="true">🕌</p>
          <h1>Set your city before playing</h1>
          <p className="lf-lead">
            My Life uses its own in-game day and night clock, so it never calls you to the screen at real prayer times. Instead, when the real Adhan sounds in your city, the game locks so salah always comes first.
          </p>
          <GameCityPicker initial={{ city: null, canChangeAt: 0, lock }} onSaved={() => onReady?.()} />
        </section>
      </div>
    );
  }

  const leftMs = Math.max(0, (lock?.until || 0) - Date.now());
  const mins = Math.floor(leftMs / 60000);
  const secs = Math.floor((leftMs % 60000) / 1000);

  return (
    <div className="lf-page">
      <section className="card lf-lock-card">
        <p className="lf-event-icon" aria-hidden="true">🕌</p>
        <h1>It&apos;s {lock?.label || "prayer"} time</h1>
        <p className="lf-lead">
          The game is paused in <b>{lock?.city}</b> until <b>{fmtClock(lock?.until)}</b> ({mins}m {String(secs).padStart(2, "0")}s left).
        </p>
        <p className="small muted">
          From the minute of the Adhan, the town rests for {lock?.prayer === "jumuah" ? JUMUAH_LOCK_MIN : LOCK_MIN} minutes — time for wudu, jama&apos;ah, salah and tasbih. Your crops keep growing while you pray.
        </p>
        <div className="lf-row lf-lock-links">
          <Link to="/worship" className="btn btn-primary">Prayer &amp; Azkar</Link>
          <Link to="/quran" className="btn btn-ghost">Read Quran</Link>
          <Link to="/home" className="btn btn-ghost">Back to Home</Link>
        </div>
      </section>
    </div>
  );
}
