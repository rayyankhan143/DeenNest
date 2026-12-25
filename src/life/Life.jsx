// /life: My Life — from peasant to town leader (Act 1: 1850s Ottoman Anatolia
// & Punjab / Old Lahore). Enforces the real-prayer-time lock first, then opens
// the setting picker, the 3D town (World.jsx), the 3 day-job mini-games, and
// the private journal with tawbah & Quran/Hadith reflections.
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, Navigate, Route, Routes, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../state/auth.jsx";
import { loadAyah, loadHadith } from "../daily/daily.js";
import { JOBS, SETTINGS, SKILLS, jobLabel, themeOf } from "./rules.js";
import { lifeGet, lifePost } from "./api.js";
import { PrayerLockGate } from "./GameCity.jsx";
import World from "./World.jsx";
import ChoiceArt from "./ChoiceArt.jsx";
import BakeryGame from "./games/Bakery.jsx";
import MarketGame from "./games/Market.jsx";
import CartGame from "./games/CartGame.jsx";

function useLife() {
  const [game, setGame] = useState(undefined);
  const [lock, setLock] = useState(null);
  const [worlds, setWorlds] = useState([]);
  const [wantSetting, setWantSetting] = useState(null);
  const [events, setEvents] = useState([]);
  const [err, setErr] = useState("");
  const [loadErr, setLoadErr] = useState("");
  const [busy, setBusy] = useState(false);
  const { refresh } = useAuth();

  const take = useCallback((d) => {
    if (d.lock !== undefined) setLock(d.lock);
    if (d.worlds !== undefined) setWorlds(d.worlds);
    if (d.wantSetting !== undefined) setWantSetting(d.wantSetting);
    if (d.game !== undefined) {
      setGame(d.game);
      if (d.game) setWantSetting(null);
    }
    if (d.events?.length) {
      setEvents((e) => [...e, ...d.events]);
      if (d.events.some((ev) => ev.xp)) refresh?.();
    }
    return d;
  }, [refresh]);

  const reload = useCallback(() => {
    setLoadErr("");
    return lifeGet().then(take).catch((e) => { setLoadErr(e.message); setGame(null); });
  }, [take]);

  useEffect(() => { reload(); }, [reload]);

  useEffect(() => {
    const nextAt = lock?.next?.at;
    if (!nextAt || lock?.locked || lock?.needCity) return undefined;
    const wait = Math.max(1000, Math.min(2147483000, nextAt - Date.now() + 500));
    const id = setTimeout(() => reload(), wait);
    return () => clearTimeout(id);
  }, [lock, reload]);

  const act = useCallback(async (path, body) => {
    setBusy(true); setErr("");
    try { return take(await lifePost(path, body)); }
    catch (e) {
      if (e.code === "prayer" || e.code === "city") reload();
      else setErr(e.message);
      return null;
    }
    finally { setBusy(false); }
  }, [take, reload]);

  return { game, lock, worlds, wantSetting, reload, events, setEvents, err, setErr, loadErr, busy, act };
}

const Coins = ({ n, money = "kuruş" }) => <span className={"lf-coins" + (n < 0 ? " neg" : "")}>🪙 {n} {money}</span>;
const signed = (n) => (n > 0 ? `+${n}` : `${n}`);

function Modal({ children, onClose, wide }) {
  useEffect(() => {
    const k = (e) => { if (e.key === "Escape") onClose?.(); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div className="lf-modal-wrap" onClick={onClose}>
      <div className={"lf-modal" + (wide ? " wide" : "")} role="dialog" onClick={(e) => e.stopPropagation()}>
        {onClose && <button type="button" className="lf-x" onClick={onClose} aria-label="Close">✕</button>}
        {children}
      </div>
    </div>
  );
}

const EVENT_ICON = {
  result: "📜", good: "🌤️", bad: "🌧️", start: "🌱", fix: "🤲",
  work: "🧺", choice: "✍️", family: "👶", goal: "🌟", news: "🏛️", masjid: "🕌", trade: "🌾",
};
function EventCard({ ev, money = "kuruş", onNext, left }) {
  return (
    <Modal onClose={onNext}>
      <div className={`lf-event k-${ev.kind}`}>
        <p className="lf-event-icon" aria-hidden="true">{EVENT_ICON[ev.kind] || "✨"}</p>
        <h2>{ev.title}</h2>
        <p className="lf-event-text">{ev.text}</p>
        {!!ev.coins && <p className={"lf-event-coins" + (ev.coins < 0 ? " neg" : "")}>{signed(ev.coins)} {money}</p>}
        {ev.see && (
          <div className="lf-see">
            <b>SEE:</b> this happened because on day {ev.see.d} you {ev.see.past}.
          </div>
        )}
        <button type="button" className="btn btn-primary" onClick={onNext}>{left > 0 ? `Next (${left})` : "OK"}</button>
      </div>
    </Modal>
  );
}

function ChoiceModal({ choice, onPick, onClose, busy }) {
  return (
    <Modal onClose={onClose} wide>
      <div className={"lf-choice" + (choice.big ? " big" : "")}>
        <ChoiceArt art={choice.art} />
        {choice.big && <p className="lf-tag">⭐ Election Eve</p>}
        <h2>{choice.title}</h2>
        <p className="lf-choice-text">{choice.text}</p>
        <div className="lf-options">
          {choice.options.map((o) => (
            <button key={o.i} type="button" className="lf-option" disabled={busy} onClick={() => onPick(o.i)}>
              <span>{o.label}</span>
              {o.coins !== 0 && <em className={o.coins < 0 ? "neg" : ""}>{signed(o.coins)} 🪙</em>}
            </button>
          ))}
        </div>
        <p className="small muted">There is no score shown here. Choose what you would really do.</p>
      </div>
    </Modal>
  );
}

function Start({ act, busy, err, city, defaultSetting, worlds }) {
  const [setting, setSetting] = useState(defaultSetting || "punjab");
  const [town, setTown] = useState("");
  const [look, setLook] = useState("man");
  useEffect(() => { if (defaultSetting) setSetting(defaultSetting); }, [defaultSetting]);

  const T = themeOf(setting);
  const existing = (worlds || []).find((w) => w.setting === setting);

  return (
    <div className="lf-page">
      <div className="lf-start card">
        <ChoiceArt art="village" />
        <h1>My Life: From Peasant to Town Leader</h1>
        <p className="lf-lead">
          Choose your 1850s world — <b>Punjab (near old Lahore)</b> or <b>Ottoman Anatolia</b>. Each setting has its own architecture, crops, jobs, townsfolk and 16 story dilemmas, and you can play both!
        </p>

        <div className="lf-settings-grid" role="radiogroup" aria-label="Choose a setting">
          {Object.entries(SETTINGS).map(([key, item]) => {
            const saved = (worlds || []).find((w) => w.setting === key);
            return (
              <button
                key={key}
                type="button"
                disabled={!item.open}
                className={"lf-setting-card" + (setting === key ? " on" : "") + (!item.open ? " soon" : "")}
                onClick={() => item.open && setSetting(key)}
              >
                <div className="lf-setting-top">
                  <span>{item.emoji} <b>{item.label}</b></span>
                  <em className="lf-badge">{saved ? `Saved: ${saved.town}` : item.open ? "Playable now" : "Coming soon"}</em>
                </div>
                <small className="muted">{item.place}</small>
                <p className="small">{item.blurb}</p>
              </button>
            );
          })}
        </div>

        {existing ? (
          <div className="lf-row">
            <button type="button" className="btn btn-primary lf-big" disabled={busy} onClick={() => act("switch", { setting })}>
              Enter {existing.town} ({T.label}) →
            </button>
          </div>
        ) : (
          <>
            <ul className="lf-rules small">
              <li>🌾 <b>Active farming &amp; Town Orders:</b> crops grow on a real clock, watering shaves 35 minutes off, and special Mandi Orders pay 1.4× bonus {T.money}.</li>
              <li>🐎 <b>3 lively mini-games:</b> {T.bakeryName}, {T.bazaarName}, and the 3-lane <b>{T.cartName} Run</b>!</li>
              <li>🕌 <b>Salah comes first:</b> town prayers run on an in-game clock (real prayer lock active for <b>{city}</b>). Salah never gives game energy.</li>
              <li>🗳️ <b>Rise to {T.leaderTitle}:</b> marry, buy a horse, build a {setting === "punjab" ? "haveli" : "stone house"} — and win the town vote!</li>
            </ul>

            <form className="lf-start-form" onSubmit={(e) => { e.preventDefault(); act("start", { setting, town, look }); }}>
              <label>
                Name your {T.label.toLowerCase()}
                <input
                  value={town}
                  onChange={(e) => setTown(e.target.value)}
                  maxLength={24}
                  placeholder={setting === "punjab" ? "e.g. Baghbanpura or Raviabad" : "e.g. Akşehir or Hisar"}
                  required
                />
              </label>
              <fieldset>
                <legend>You play as</legend>
                {[["man", "A man"], ["woman", "A woman"]].map(([k, l]) => (
                  <button key={k} type="button" className={"lf-pick" + (look === k ? " on" : "")} onClick={() => setLook(k)}>{l}</button>
                ))}
              </fieldset>
              {err && <p className="lf-err">{err}</p>}
              <button type="submit" className="btn btn-primary lf-big" disabled={busy}>
                Begin in {T.label}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

const GAMES = { bakery: BakeryGame, bazaar: MarketGame, carting: CartGame };
function Work({ L }) {
  const { job } = useParams();
  const { game, act, busy, err } = L;
  const [pay, setPay] = useState(null);
  const nav = useNavigate();
  const J = JOBS[job];
  const Game = J?.game ? GAMES[job] : null;
  const T = themeOf(game.setting);
  if (!J || !Game) {
    return <div className="lf-page"><p className="card">That job isn&apos;t open yet. <Link to="/life">Back to town</Link></p></div>;
  }
  const willPay = game.stamina.now >= J.tire;
  const sk = SKILLS[J.skill];

  if (pay) {
    return (
      <div className="lf-page">
        <section className="card lf-pay">
          <h2>{J.emoji} {jobLabel(job, game.setting)} finished!</h2>
          {pay.paid ? (
            <p className="lf-pay-total">Wages earned: <Coins n={pay.total} money={T.money} /></p>
          ) : (
            <p className="small muted">You were tired, so you practised the craft without taking wages.</p>
          )}
          <p className="lf-fixed">+{pay.xp} {sk.emoji} {sk.label} skill XP</p>
          {job === "carting" && !game.horse && (
            <p className="small muted">Tip: once you buy your own horse, every {jobLabel("carting", game.setting)} pays +45% more!</p>
          )}
          <div className="lf-row">
            <Link className="btn btn-primary" to="/life">Back to {game.town}</Link>
            <button type="button" className="btn btn-ghost" onClick={() => setPay(null)}>
              Play another shift (💪 {game.stamina.now}%)
            </button>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="lf-page lf-work">
      <div className="lf-work-top">
        <Link to="/life" className="lf-back">← {game.town}</Link>
        <span className="lf-coins">💪 {game.stamina.now}% {!willPay && "(Skill practice)"}</span>
      </div>
      <Game
        key={pay ? 1 : 0}
        setting={game.setting}
        ownsHorse={!!game.horse}
        look={game.look}
        onDone={async (score) => {
          const d = await act("work", { job, score });
          if (d?.pay) setPay(d.pay);
          else nav("/life");
        }}
      />
      {busy && <p className="muted">Counting your wages…</p>}
      {err && <p className="lf-err">{err}</p>}
    </div>
  );
}

function Reflection({ items }) {
  const [ayah, setAyah] = useState(null);
  const [hadith, setHadith] = useState(null);
  const a = items.find((x) => x.ayah)?.ayah;
  const h = items.find((x) => x.hadith)?.hadith;
  useEffect(() => {
    if (a) loadAyah(a).then(setAyah).catch(() => setAyah({ ref: `Quran ${a}`, english: "", link: `/quran/${a.split(":")[0]}` }));
  }, [a]);
  useEffect(() => {
    if (h) loadHadith(h).then(setHadith).catch(() => setHadith({ ref: `Sahih al-Bukhari ${h}`, english: "" }));
  }, [h]);
  if (!a && !h) return null;
  return (
    <div className="lf-reflect">
      {ayah && (
        <blockquote>
          {ayah.arabic && <p className="arabic" dir="rtl" lang="ar">{ayah.arabic}</p>}
          {ayah.english && <p>“{ayah.english}”</p>}
          <cite>{ayah.link ? <Link to={ayah.link}>{ayah.ref}</Link> : ayah.ref}{ayah.source ? ` · ${ayah.source}` : ""}</cite>
        </blockquote>
      )}
      {hadith && (
        <blockquote>
          {hadith.english && <p>“{hadith.english.length > 420 ? hadith.english.slice(0, 420) + "…" : hadith.english}”</p>}
          <cite>{hadith.ref}{hadith.source ? ` · ${hadith.source}` : ""}</cite>
        </blockquote>
      )}
    </div>
  );
}

function Journal({ L }) {
  const { game, act, busy, err } = L;
  const T = themeOf(game.setting);
  const [said, setSaid] = useState({});
  const weeks = useMemo(() => {
    const m = new Map();
    for (const j of game.journal) {
      const w = Math.ceil((j.d || 1) / 7);
      if (!m.has(w)) m.set(w, []);
      m.get(w).push(j);
    }
    return [...m.entries()].sort((a, b) => b[0] - a[0]);
  }, [game.journal]);
  const fix = async (id) => {
    const d = await act("fix", { id });
    if (d) setSaid((s) => ({ ...s, [id]: d.text }));
  };
  return (
    <div className="lf-page">
      <div className="lf-work-top">
        <Link to="/life" className="lf-back">← {game.town}</Link>
        <Coins n={game.coins} money={T.money} />
      </div>
      <h1 className="lf-title">📔 {game.hero}&apos;s journal ({game.town})</h1>
      <p className="muted">Every choice you made in {game.town}, week by week, with Quran &amp; Hadith reflections. Private to you.</p>
      <div className="card lf-tawbah">
        <b>🤲 Making it right (Tawbah)</b>
        <p className="small">
          If a past choice troubles your heart, you can go back, admit it and put it right. It costs {T.money}, heals your standing, and stops harm that hasn&apos;t happened yet.
        </p>
      </div>
      {err && <p className="lf-err">{err}</p>}
      {!weeks.length && <p className="card">No choices made yet. Walk to the masjid square to face your first one.</p>}
      {weeks.map(([w, items]) => (
        <section key={w} className="card lf-week">
          <h2>Week {w}</h2>
          {items.map((j) => (
            <div key={j.id} className="lf-entry">
              <p className="lf-entry-head"><b>{j.big ? "⭐ " : ""}{j.title}</b> <small className="muted">day {j.d}</small></p>
              <p className="small">You chose: {j.picked}</p>
              {j.note && <p className="lf-note">{j.note}</p>}
              {said[j.id] ? <p className="lf-fixed">{said[j.id]}</p> : j.fixed ? <p className="lf-fixed">✓ You made this right.</p> : (
                <button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={() => fix(j.id)}>Make this right</button>
              )}
            </div>
          ))}
          <Reflection items={items} />
        </section>
      ))}
      {game.log?.length > 0 && (
        <section className="lf-news">
          <h2>Recent days in {game.town}</h2>
          {game.log.map((e, i) => (
            <div key={i} className={`lf-news-item k-${e.kind}`}>
              <span aria-hidden="true">{EVENT_ICON[e.kind] || "•"}</span>
              <div>
                <b>{e.title}</b> <small className="muted">day {e.d}</small>
                <p>{e.text}</p>
                {e.see && <p className="lf-see small"><b>SEE:</b> on day {e.see.d} you {e.see.past}.</p>}
              </div>
              {!!e.coins && <em className={e.coins < 0 ? "neg" : ""}>{signed(e.coins)}</em>}
            </div>
          ))}
        </section>
      )}
    </div>
  );
}

export default function Life() {
  const L = useLife();
  if (L.game === undefined && !L.lock) return <div className="page-loading" role="status" aria-label="Loading"><span /></div>;
  if (L.loadErr) return <div className="lf-page"><p className="card">{L.loadErr}</p></div>;
  if (L.lock?.needCity || L.lock?.locked) return <PrayerLockGate lock={L.lock} onReady={L.reload} />;
  if (L.game === null) {
    return (
      <Start
        act={L.act}
        busy={L.busy}
        err={L.err}
        city={L.lock?.city || "your city"}
        defaultSetting={L.wantSetting || "punjab"}
        worlds={L.worlds}
      />
    );
  }
  return (
    <Routes>
      <Route index element={<World L={L} ui={{ ChoiceModal, EventCard, Modal }} />} />
      <Route path="work/:job" element={<Work L={L} />} />
      <Route path="journal" element={<Journal L={L} />} />
      <Route path="*" element={<Navigate to="/life" replace />} />
    </Routes>
  );
}
