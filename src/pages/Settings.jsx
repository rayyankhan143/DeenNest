import PageHero from "../components/PageHero.jsx";
import { useUserState } from "../state/userState.jsx";
import { LocationSetup, MethodSetup } from "./TodayWidgets.jsx";
import { ThemeToggle } from "../components/Layout.jsx";
import { GameCityPicker } from "../life/GameCity.jsx";
import { useState } from "react";
import { api } from "../compete/api.js";

// Change your password, or log out of every other phone / computer.
function SecurityCard() {
  const [f, setF] = useState({ current: "", a: "", b: "" });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const others = (n) => (n ? ` ${n} other device${n === 1 ? " was" : "s were"} logged out.` : "");

  async function change(e) {
    e.preventDefault();
    setMsg(null);
    if (f.a.length < 8) return setMsg({ ok: false, text: "Your new password needs at least 8 characters." });
    if (f.a !== f.b) return setMsg({ ok: false, text: "The two new passwords don’t match." });
    setBusy(true);
    try {
      const d = await api("/api/password/change", { current: f.current, password: f.a });
      setF({ current: "", a: "", b: "" });
      setMsg({ ok: true, text: "Password changed." + others(d.logged_out) });
    } catch (err) { setMsg({ ok: false, text: err.message }); }
    setBusy(false);
  }
  async function logoutOthers() {
    setMsg(null);
    try {
      const d = await api("/api/logout-others", {});
      setMsg({ ok: true, text: d.logged_out ? "Done." + others(d.logged_out) : "You’re not logged in anywhere else." });
    } catch (err) { setMsg({ ok: false, text: err.message }); }
  }

  return (
    <div className="card set-card" id="security">
      <h2 className="sec-title">Password &amp; security</h2>
      <form className="set-pw" onSubmit={change} noValidate>
        <label className="field"><span>Current password</span><input type="password" autoComplete="current-password" value={f.current} onChange={set("current")} maxLength={200} /></label>
        <label className="field"><span>New password</span><input type="password" autoComplete="new-password" placeholder="At least 8 characters" value={f.a} onChange={set("a")} maxLength={200} /></label>
        <label className="field"><span>New password again</span><input type="password" autoComplete="new-password" value={f.b} onChange={set("b")} maxLength={200} /></label>
        <button className="btn btn-primary" type="submit" disabled={busy || !f.current || !f.a}>{busy ? "Saving…" : "Change password"}</button>
      </form>
      <div className="set-row set-others">
        <span>Lost a phone, or logged in on a shared computer?</span>
        <button type="button" className="btn btn-ghost btn-sm" onClick={logoutOthers}>Log out other devices</button>
      </div>
      {msg && <div className={"notice" + (msg.ok ? " ok" : "")} role="status">{msg.text}</div>}
    </div>
  );
}

// One place for the visitor's settings (they are kept on this device).
export default function Settings() {
  const { state, updateSettings } = useUserState();
  const s = state.settings;
  return (
    <section className="th sec">
      <PageHero kicker="Your account" title="Settings">
        <p>Appearance, location and Quran settings are saved on this device. Your password is part of your account.</p>
      </PageHero>

      <div className="card set-card">
        <h2 className="sec-title">Appearance</h2>
        <div className="set-row"><span>Dark mode</span><ThemeToggle /></div>
      </div>

      <div className="card set-card" id="location">
        <h2 className="sec-title">Your location</h2>
        <p className="set-now">
          {s.prayer_location ? <>📍 <b>{s.prayer_location.label || s.prayer_location.city}</b></> : <span className="muted">No location set yet.</span>}
        </p>
        <p className="muted small">Set it once here. Prayer times, prayer alerts, Qibla, mosques near you and Ramadan times all use it.</p>
        <LocationSetup compact />
      </div>

      <div className="card set-card" id="game-city">
        <h2 className="sec-title">My Life game prayer lock</h2>
        <GameCityPicker compact />
      </div>

      <div className="card set-card" id="prayer-method">
        <h2 className="sec-title">Salah time calculation</h2>
        <p className="muted small">Different countries calculate Fajr and Isha a little differently. When you set your location we pick your country's usual method; change it here if your mosque uses another.</p>
        <MethodSetup />
      </div>

      <div className="card set-card">
        <h2 className="sec-title">Quran reading</h2>
        <label className="set-row">
          <span>Arabic text size ({s.quran_font_size}px)</span>
          <input type="range" min="14" max="48" value={s.quran_font_size} onChange={(e) => updateSettings({ quran_font_size: Number(e.target.value) })} />
        </label>
        <label className="set-row">
          <span>Show the translation (English or Urdu)</span>
          <input type="checkbox" checked={s.quran_show_translation} onChange={(e) => updateSettings({ quran_show_translation: e.target.checked })} />
        </label>
      </div>

      <SecurityCard />
    </section>
  );
}
