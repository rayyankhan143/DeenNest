// /life: My Life, the halal life game. Your village, today's choice, work,
// building, your pet, the fair, the journal with the weekly reflection, the
// weekly town board and visits to friends' towns.
// The game runs on the server (worker/life.js); this page draws it.
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, Navigate, Route, Routes, useNavigate, useParams } from "react-router-dom";
import { useTime } from "../anim/clock.js";
import { useAuth } from "../state/auth.jsx";
import { loadAyah, loadHadith } from "../daily/daily.js";
import { api } from "../compete/api.js";
import { BUILDINGS, BUILD_ORDER, CHAPTERS, JOBS, LEGACY_COST, PETS, PET_FOOD, PET_WEAR, SEASONS, buildOpen } from "./rules.js";
import { lifeGet, lifePost } from "./api.js";
import Village from "./Village.jsx";
import World from "./World.jsx";
import ChoiceArt from "./ChoiceArt.jsx";
import { PetPortrait } from "./Pet.jsx";
import FarmGame from "./games/Farm.jsx";
import BakeryGame from "./games/Bakery.jsx";
import MarketGame from "./games/Market.jsx";
import RaceGame from "./games/Race.jsx";

/* ---------- the game state, shared by the pages ---------- */
function useLife() {
  const [game, setGame] = useState(undefined); // undefined = loading, null = no game yet
  const [events, setEvents] = useState([]);
  const [err, setErr] = useState("");
  const [loadErr, setLoadErr] = useState("");
  const [busy, setBusy] = useState(false);
  const { refresh } = useAuth();
  const take = useCallback((d) => {
    if (d.game !== undefined) setGame(d.game);
    if (d.events?.length) setEvents((e) => [...e, ...d.events]);
    if (d.xp) refresh?.();
    return d;
  }, [refresh]);
  useEffect(() => {
    lifeGet().then(take).catch((e) => { setLoadErr(e.message); setGame(null); });
  }, [take]);
  const act = useCallback(async (path, body) => {
    setBusy(true); setErr("");
    try { return take(await lifePost(path, body)); }
    catch (e) { setErr(e.message); return null; }
    finally { setBusy(false); }
  }, [take]);
  return { game, events, setEvents, err, setErr, loadErr, busy, act };
}

const Coins = ({ n }) => <span className={"lf-coins" + (n < 0 ? " neg" : "")}>🪙 {n}</span>;
const signed = (n) => (n > 0 ? `+${n}` : `${n}`);

function Energy({ e }) {
  return (
    <span className="lf-energy" title={`${e.left} of ${e.max} actions left today`}>
      {Array.from({ length: e.max }, (_, i) => <i key={i} className={i < e.left ? "on" : ""} />)}
      <b>⚡ {e.left}</b>
    </span>
  );
}

function TopBar({ game }) {
  const ch = CHAPTERS[game.chapter - 1];
  return (
    <div className="lf-top">
      <div>
        <h1 className="lf-title">{game.town}</h1>
        <p className="lf-sub">{game.hero} · {game.lifeDone ? "Later years" : `${ch.stage}`} · Day {game.g}{game.gen > 1 ? ` · Generation ${game.gen}` : ""}</p>
      </div>
      <div className="lf-top-right">
        <Coins n={game.coins} />
        <Energy e={game.energy} />
      </div>
    </div>
  );
}

/* ---------- popups ---------- */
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

const EVENT_ICON = { result: "📜", good: "🌤️", bad: "🌧️", chapter: "📖", start: "🌱", legacy: "💧", fix: "🤲", fair: "🏁", work: "🧺", build: "🔨", choice: "✍️", pet: "🎀" };
function EventCard({ ev, onNext, left }) {
  return (
    <Modal onClose={onNext}>
      <div className={`lf-event k-${ev.kind}`}>
        <p className="lf-event-icon" aria-hidden="true">{EVENT_ICON[ev.kind] || "✨"}</p>
        <h2>{ev.title}</h2>
        <p className="lf-event-text">{ev.text}</p>
        {!!ev.coins && <p className={"lf-event-coins" + (ev.coins < 0 ? " neg" : "")}>{signed(ev.coins)} coins</p>}
        {ev.see && (
          <div className="lf-see">
            <b>SEE:</b> this happened because on day {ev.see.g} you {ev.see.past}.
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
        {choice.big && <p className="lf-tag">⭐ Big Decision</p>}
        {choice.season && <p className="lf-tag season">🌙 Season</p>}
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
        <p className="small muted">There's no score for this. Choose what you would really do.</p>
      </div>
    </Modal>
  );
}

/* ---------- start a new life ---------- */
function Start({ act, busy, err }) {
  const [town, setTown] = useState("");
  const [look, setLook] = useState("man");
  const [pet, setPet] = useState("camel");
  const [petName, setPetName] = useState("");
  const t = useTime(30);
  return (
    <div className="lf-start card">
      <div className="lf-start-art">
        <Village town={{ town: town || "Your village", b: { palms: 3, house: 1 }, pop: 6, look, pet: { kind: pet, name: petName || "Pet", joy: 80, wear: "none" } }} />
      </div>
      <h1>My Life</h1>
      <p className="lf-lead">Grow up in a small oasis village. Work, build, look after your pet, and face real choices. Some wrong choices pay well today. What you choose comes back to you, sometimes days later.</p>
      <ul className="lf-rules">
        <li>⚡ 3 actions a day, +1 for each real lesson you finish in DeenNest (up to +3).</li>
        <li>🏘️ Your village is visible to friends and family. Your choices never are.</li>
        <li>📖 4 chapters of a life. Then your child carries on, in your village.</li>
      </ul>
      <form className="lf-start-form" onSubmit={(e) => { e.preventDefault(); act("start", { town, look, pet, pet_name: petName }); }}>
        <label>Name your village<input value={town} onChange={(e) => setTown(e.target.value)} maxLength={24} placeholder="e.g. Wadi Noor" required /></label>
        <fieldset><legend>You are</legend>
          {[["man", "A boy"], ["woman", "A girl"]].map(([k, l]) => <button key={k} type="button" className={"lf-pick" + (look === k ? " on" : "")} onClick={() => setLook(k)}>{l}</button>)}
        </fieldset>
        <fieldset><legend>Your pet</legend>
          {Object.entries(PETS).map(([k, p]) => <button key={k} type="button" className={"lf-pick" + (pet === k ? " on" : "")} onClick={() => setPet(k)}>{p.emoji} {p.label}</button>)}
        </fieldset>
        <label>Your pet's name<input value={petName} onChange={(e) => setPetName(e.target.value)} maxLength={16} placeholder="e.g. Qamar" required /></label>
        {err && <p className="lf-err">{err}</p>}
        <button type="submit" className="btn btn-primary lf-big" disabled={busy}>Begin my life</button>
      </form>
      <span hidden>{t}</span>
    </div>
  );
}

/* ---------- panels on the town page ---------- */
function BuildPanel({ game, act, busy, focus, onClose }) {
  const list = focus ? [focus] : BUILD_ORDER.filter((k) => buildOpen(BUILDINGS[k], game.chapter, game.gen));
  return (
    <Modal onClose={onClose} wide={!focus}>
      <h2>🔨 {focus ? BUILDINGS[focus].label : "Build"}</h2>
      <p className="small muted">Building takes a day's work (1 energy) and coins. Your village grows with what you build.</p>
      <div className="lf-build-list">
        {list.map((k) => {
          const d = BUILDINGS[k];
          const lvl = game.b[k] || 0;
          const max = lvl >= d.max;
          const cost = max ? 0 : d.cost(lvl);
          const can = !max && game.coins >= cost && game.energy.left > 0;
          return (
            <div key={k} className={"lf-build" + (focus === k ? " focus" : "") + (max ? " done" : "")}>
              <span className="lf-build-emoji" aria-hidden="true">{d.emoji}</span>
              <span className="lf-build-text"><b>{d.label}{d.max > 1 ? ` (${lvl}/${d.max})` : ""}</b><small>{d.blurb}{d.district ? ` · ${d.district}` : ""}</small></span>
              {max ? <span className="lf-built">Built ✓</span> : <button type="button" className="btn btn-primary btn-sm" disabled={!can || busy} onClick={() => act("build", { what: k })}>🪙 {cost}</button>}
            </div>
          );
        })}
      </div>
      {game.energy.left === 0 && <p className="lf-err">No energy left today.</p>}
    </Modal>
  );
}

function PetPanel({ game, act, busy, onClose }) {
  const t = useTime(30);
  const p = game.pet;
  const fed = p.fed === game.day;
  return (
    <Modal onClose={onClose}>
      <div className="lf-pet">
        <PetPortrait pet={p} t={t} />
        <h2>{p.name} the {PETS[p.kind].label.toLowerCase()}</h2>
        <div className="lf-joy"><span style={{ width: `${p.joy ?? 70}%` }} /></div>
        <p className="small muted">{(p.joy ?? 70) >= 70 ? `${p.name} is very happy.` : (p.joy ?? 70) >= 30 ? `${p.name} is doing fine.` : `${p.name} is hungry and sad.`} A happy pet runs faster at the fair.</p>
        <button type="button" className="btn btn-primary" disabled={fed || busy || game.coins < PET_FOOD} onClick={() => act("pet", { do: "feed" })}>{fed ? "Fed today ✓" : `Feed (${PET_FOOD} 🪙)`}</button>
        <h3>Wear</h3>
        <div className="lf-wear">
          {Object.entries(PET_WEAR).map(([k, w]) => {
            const owned = game.wear.includes(k);
            return (
              <button key={k} type="button" className={"lf-pick" + (p.wear === k ? " on" : "")} disabled={busy || (!owned && game.coins < w.cost)} onClick={() => act("pet", { do: "wear", wear: k })}>
                {w.color && <i style={{ background: w.color }} />}{w.label}{!owned && w.cost ? ` · ${w.cost} 🪙` : ""}
              </button>
            );
          })}
        </div>
      </div>
    </Modal>
  );
}

function LegacyCard({ game, act, busy, err }) {
  const [child, setChild] = useState("");
  return (
    <section className="card lf-legacy">
      <h2>💧 The family well</h2>
      <p>{game.hero}'s life story is complete. The last thing left: build a well for the whole village. Every drop anyone drinks from it is sadaqah jariyah, charity that keeps giving after you're gone.</p>
      <p className="small muted">It costs {LEGACY_COST} coins. Then your child carries on in {game.town}, with half of what's left, your buildings and your family's good name.</p>
      <form onSubmit={(e) => { e.preventDefault(); act("legacy", { child }); }} className="lf-row">
        <input value={child} onChange={(e) => setChild(e.target.value)} placeholder="Your child's name" maxLength={20} required />
        <button type="submit" className="btn btn-primary" disabled={busy || game.coins < LEGACY_COST}>Build the well ({LEGACY_COST} 🪙)</button>
      </form>
      {err && <p className="lf-err">{err}</p>}
    </section>
  );
}

/* ---------- the town page ---------- */
function Town({ L }) {
  const { game, events, setEvents, act, busy, err, setErr } = L;
  const [panel, setPanel] = useState(null);
  const [choiceOpen, setChoiceOpen] = useState(false);
  const [after, setAfter] = useState(null);
  const nav = useNavigate();
  const ev = events[0];
  const nextEvent = () => setEvents((e) => e.slice(1));
  const ch = CHAPTERS[game.chapter - 1];
  const showable = events.filter((e) => e.kind !== "work" && e.kind !== "build" && e.kind !== "pet");
  useEffect(() => { if (ev && !showable.includes(ev)) nextEvent(); });
  const pick = async (i) => {
    const d = await act("choose", { id: game.choice.id, option: i });
    if (d) { setChoiceOpen(false); setAfter(true); setEvents((e) => e.filter((x) => x.kind !== "choice")); }
  };
  const work = (job) => { if (game.energy.left <= 0) { setErr("No energy left today. Finish a lesson in DeenNest for more, or come back tomorrow."); return; } nav(`/life/work/${job}`); };
  return (
    <div className="lf-page">
      <Link to="/life" className="btn btn-primary lf-walk-back">🚶 Back to walking around</Link>
      <TopBar game={game} />
      <div className="lf-village-wrap">
        <Village town={game} mine chapter={game.chapter} onLot={(k) => setPanel({ build: k })} />
        {game.season && <span className="lf-season">{SEASONS[game.season].emoji} {SEASONS[game.season].label}</span>}
      </div>
      <p className="lf-mood">{game.mood.lines.join(" ")}</p>

      {game.choice && (
        <button type="button" className={"lf-today card" + (game.choice.big ? " big" : "")} onClick={() => setChoiceOpen(true)}>
          <span className="lf-today-knock" aria-hidden="true">{game.choice.big ? "⭐" : game.choice.season ? "🌙" : "🚪"}</span>
          <span><b>{game.choice.big ? "A Big Decision is waiting" : "Something happened today"}</b><small>{game.choice.title}</small></span>
          <span className="lf-today-go">Open</span>
        </button>
      )}
      {!game.choice && !game.lifeDone && <p className="lf-done-today">✓ Today's choice is made. A new one comes tomorrow.</p>}
      {game.lifeDone && <LegacyCard game={game} act={act} busy={busy} err={err} />}

      <section className="lf-actions">
        <h2>Today</h2>
        <div className="lf-action-grid">
          {game.jobs.map((j) => (
            <button key={j} type="button" className="lf-action" onClick={() => work(j)}>
              <span aria-hidden="true">{JOBS[j].emoji}</span><b>{JOBS[j].label} shift</b><small>{JOBS[j].blurb}</small><em>1 ⚡</em>
            </button>
          ))}
          <button type="button" className="lf-action" onClick={() => setPanel({ build: null })}><span aria-hidden="true">🔨</span><b>Build</b><small>Grow your village</small><em>1 ⚡</em></button>
          <button type="button" className="lf-action" onClick={() => setPanel({ pet: true })}><span aria-hidden="true">{PETS[game.pet.kind].emoji}</span><b>{game.pet.name}</b><small>Feed and dress your pet</small><em>free</em></button>
          {game.fair && <button type="button" className="lf-action fair" onClick={() => (game.energy.left > 0 ? nav("/life/fair") : setErr("No energy left for the race today."))}><span aria-hidden="true">🏁</span><b>The fair is on!</b><small>Race {game.pet.name} for a prize</small><em>1 ⚡</em></button>}
        </div>
        {err && !panel && <p className="lf-err">{err}</p>}
        <details className="lf-energy-help">
          <summary>⚡ How do I get more energy?</summary>
          <p>Each day you get 3 actions. Every real lesson you finish in DeenNest today adds 1 more, up to 3 extra ({game.energy.earned} so far today):</p>
          <ul>
            <li><Link to="/academy">Pass an Academy lesson</Link></li>
            <li><Link to="/quran">Read a Quran page properly</Link> (on screen for 40 seconds, read to its end)</li>
            <li><Link to="/sins">Watch a Sins video and answer its questions</Link></li>
          </ul>
          <p className="small muted">Salah and dhikr never give energy. They are worship, not a game.</p>
        </details>
      </section>

      <section className="lf-chapter card">
        <h2>📖 {game.lifeDone ? "A life complete" : `Chapter ${game.chapter}: ${ch.title}`}</h2>
        <p className="small muted">{game.lifeDone ? "Build the family well to begin the next generation." : ch.blurb}</p>
        <div className="lf-progress"><span style={{ width: `${(game.choicesMade / game.choicesTotal) * 100}%` }} /></div>
        <p className="small">{game.choicesMade} of {game.choicesTotal} choices · +30 XP when the chapter ends</p>
      </section>

      <nav className="lf-links">
        <Link to="/life/journal" className="lf-link">📔 Journal & reflection</Link>
        <Link to="/life/board" className="lf-link">🏆 This week's towns</Link>
        <Link to="/life/friends" className="lf-link">🧭 Visit friends' towns</Link>
      </nav>

      <section className="lf-news">
        <h2>Village news</h2>
        {game.log.map((e, i) => (
          <div key={i} className={`lf-news-item k-${e.kind}`}>
            <span aria-hidden="true">{EVENT_ICON[e.kind] || "•"}</span>
            <div><b>{e.title}</b> <small className="muted">day {e.g}</small><p>{e.text}</p>{e.see && <p className="lf-see small"><b>SEE:</b> on day {e.see.g} you {e.see.past}.</p>}</div>
            {!!e.coins && <em className={e.coins < 0 ? "neg" : ""}>{signed(e.coins)}</em>}
          </div>
        ))}
      </section>

      {ev && showable.includes(ev) && !choiceOpen && <EventCard ev={ev} left={showable.length - 1} onNext={nextEvent} />}
      {choiceOpen && game.choice && <ChoiceModal choice={game.choice} busy={busy} onPick={pick} onClose={() => setChoiceOpen(false)} />}
      {after && !ev && (
        <Modal onClose={() => setAfter(null)}>
          <div className="lf-event">
            <p className="lf-event-icon" aria-hidden="true">✍️</p>
            <h2>Your choice is made</h2>
            <p className="lf-event-text">Life goes on. What comes of it, you'll see.</p>
            <button type="button" className="btn btn-primary" onClick={() => setAfter(null)}>OK</button>
          </div>
        </Modal>
      )}
      {panel?.build !== undefined && <BuildPanel game={game} act={async (...a) => { const d = await act(...a); if (d) setPanel(null); }} busy={busy} focus={panel.build} onClose={() => { setPanel(null); setErr(""); }} />}
      {panel?.pet && <PetPanel game={game} act={act} busy={busy} onClose={() => { setPanel(null); setErr(""); }} />}
      {panel && err && <div className="lf-toast">{err}</div>}
    </div>
  );
}

/* ---------- work and the fair ---------- */
const GAMES = { farmer: FarmGame, baker: BakeryGame, merchant: MarketGame };
function Work({ L }) {
  const { job } = useParams();
  const { game, act, busy, err } = L;
  const [pay, setPay] = useState(null);
  const nav = useNavigate();
  const Game = GAMES[job];
  if (!Game || !game.jobs.includes(job)) return <p className="card">That trade isn't open yet. <Link to="/life">Back to the village</Link></p>;
  if (pay) {
    return (
      <div className="lf-page">
        <section className="card lf-pay">
          <h2>{JOBS[job].emoji} Shift done!</h2>
          <ul>{pay.parts.map(([k, v]) => <li key={k}><span>{k}</span><b>+{v}</b></li>)}</ul>
          {pay.closed && <p className="lf-err">Your stall is closed for a few days: you earned less.</p>}
          <p className="lf-pay-total">You earned <Coins n={pay.total} /></p>
          <p className="small muted">Your good name in the village changes what people pay you.</p>
          <div className="lf-row"><Link className="btn btn-primary" to="/life">Back to the village</Link>{game.energy.left > 0 && <button type="button" className="btn btn-ghost" onClick={() => setPay(null)}>Another shift ({game.energy.left} ⚡ left)</button>}</div>
        </section>
      </div>
    );
  }
  return (
    <div className="lf-page lf-work">
      <div className="lf-work-top"><Link to="/life" className="lf-back">← Village</Link><Energy e={game.energy} /></div>
      {game.energy.left <= 0 ? <p className="card">No energy left today. <Link to="/life">Back to the village</Link></p>
        : <Game key={pay ? 1 : 0} look={game.look} onDone={async (score) => { const d = await act("work", { job, score }); if (d) setPay(d.pay); else nav("/life"); }} />}
      {busy && <p className="muted">Counting your pay…</p>}
      {err && <p className="lf-err">{err}</p>}
    </div>
  );
}

function Fair({ L }) {
  const { game, act, err } = L;
  const [res, setRes] = useState(null);
  if (res) {
    return (
      <div className="lf-page"><section className="card lf-pay">
        <h2>🏁 The fair</h2>
        <p className="lf-pay-total">{["🥇 1st place!", "🥈 2nd place!", "🥉 3rd place!", "4th place"][res.place - 1]}</p>
        <p>Prize: <Coins n={res.prize} /></p>
        <Link className="btn btn-primary" to="/life">Back to the village</Link>
      </section></div>
    );
  }
  if (!game.fair) return <p className="card">The fair comes every 7th day. <Link to="/life">Back to the village</Link></p>;
  return (
    <div className="lf-page lf-work">
      <div className="lf-work-top"><Link to="/life" className="lf-back">← Village</Link><Energy e={game.energy} /></div>
      <RaceGame pet={game.pet} onDone={async (place) => { const d = await act("race", { place }); if (d) setRes(d); }} />
      {err && <p className="lf-err">{err}</p>}
    </div>
  );
}

/* ---------- journal and weekly reflection ---------- */
function Reflection({ items }) {
  const [ayah, setAyah] = useState(null);
  const [hadith, setHadith] = useState(null);
  const a = items.find((x) => x.ayah)?.ayah;
  const h = items.find((x) => x.hadith)?.hadith;
  useEffect(() => { if (a) loadAyah(a).then(setAyah).catch(() => setAyah({ ref: `Quran ${a}`, english: "", link: `/quran/${a.split(":")[0]}` })); }, [a]);
  useEffect(() => { if (h) loadHadith(h).then(setHadith).catch(() => setHadith({ ref: `Sahih al-Bukhari ${h}`, english: "" })); }, [h]);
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
  const [said, setSaid] = useState({});
  const weeks = useMemo(() => {
    const m = new Map();
    for (const j of game.journal) { const w = Math.ceil(j.g / 7); if (!m.has(w)) m.set(w, []); m.get(w).push(j); }
    return [...m.entries()].sort((a, b) => b[0] - a[0]);
  }, [game.journal]);
  const fix = async (id) => { const d = await act("fix", { id }); if (d) setSaid((s) => ({ ...s, [id]: d.text })); };
  return (
    <div className="lf-page">
      <div className="lf-work-top"><Link to="/life" className="lf-back">← Village</Link><Coins n={game.coins} /></div>
      <h1 className="lf-title">📔 {game.hero}'s journal</h1>
      <p className="muted">Every choice you made in this life, week by week, with something to think about. Nobody else can ever see this page.</p>
      <div className="card lf-tawbah">
        <b>🤲 Making it right</b>
        <p className="small">If something you did doesn't sit right with you, you can go back, admit it and fix it. It costs coins, like it would in real life, and any harm that hasn't happened yet is stopped. Allah loves those who turn back to Him.</p>
      </div>
      {err && <p className="lf-err">{err}</p>}
      {!weeks.length && <p className="card">No choices yet. Your first one is waiting in the village.</p>}
      {weeks.map(([w, items]) => (
        <section key={w} className="card lf-week">
          <h2>Week {w}{Math.ceil(game.g / 7) > w ? " · reflection" : " · this week"}</h2>
          {items.map((j) => (
            <div key={j.id} className="lf-entry">
              <p className="lf-entry-head"><b>{j.big ? "⭐ " : j.season ? "🌙 " : ""}{j.title}</b> <small className="muted">day {j.g}</small></p>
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
    </div>
  );
}

/* ---------- other towns ---------- */
function Board() {
  const [scope, setScope] = useState("friends");
  const [d, setD] = useState(null);
  useEffect(() => { setD(null); api(`/api/life/board?scope=${scope}`).then(setD).catch(() => setD({ rows: [] })); }, [scope]);
  return (
    <div className="lf-page">
      <div className="lf-work-top"><Link to="/life" className="lf-back">← Village</Link></div>
      <h1 className="lf-title">🏆 This week's towns</h1>
      <p className="muted">Ranked by how much each village grew since Monday: new buildings and new families. Never coins, never choices.</p>
      <div className="lf-tabs">
        {[["friends", "Friends & family"], ["all", "Everyone"]].map(([k, l]) => <button key={k} type="button" className={"lf-pick" + (scope === k ? " on" : "")} onClick={() => setScope(k)}>{l}</button>)}
      </div>
      {!d ? <p className="muted">Loading…</p> : !d.rows.length ? <p className="card">No towns here yet. Invite a friend to play!</p> : (
        <ol className="lf-board">
          {d.rows.map((r, i) => (
            <li key={r.id} className={r.me ? "me" : ""}>
              <span className="lf-rank">{i + 1}</span>
              <span className="lf-board-name"><b>{r.town}</b><small>{r.name}</small></span>
              <span className="lf-gain">+{r.gained}</span>
              {scope === "friends" && !r.me && <Link to={`/life/visit/${r.id}`} className="btn btn-ghost btn-sm">Visit</Link>}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function Friends() {
  const [d, setD] = useState(null);
  useEffect(() => { api("/api/life/neighbours").then(setD).catch(() => setD({ towns: [] })); }, []);
  return (
    <div className="lf-page">
      <div className="lf-work-top"><Link to="/life" className="lf-back">← Village</Link></div>
      <h1 className="lf-title">🧭 Friends' towns</h1>
      <p className="muted">The villages of your friends and family. You'll see their buildings, people and pets. Choices always stay private.</p>
      {!d ? <p className="muted">Loading…</p> : !d.towns.length ? <p className="card">None of your friends or family has a village yet. <Link to="/community/friends">Find friends</Link></p> : (
        <div className="lf-friend-list">
          {d.towns.map((t) => <Link key={t.id} to={`/life/visit/${t.id}`} className="card lf-friend"><b>{t.town}</b><small>{t.name} · growth {t.growth}</small></Link>)}
        </div>
      )}
    </div>
  );
}

function Visit() {
  const { id } = useParams();
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");
  useEffect(() => { api(`/api/life/town?id=${encodeURIComponent(id)}`).then(setD).catch((e) => setErr(e.message)); }, [id]);
  if (err) return <div className="lf-page"><p className="card">{err} <Link to="/life">Back</Link></p></div>;
  if (!d) return <div className="lf-page"><p className="muted">Walking over…</p></div>;
  return (
    <div className="lf-page">
      <div className="lf-work-top"><Link to="/life/friends" className="lf-back">← Friends' towns</Link></div>
      <h1 className="lf-title">{d.town}</h1>
      <p className="lf-sub">{d.owner}'s village · {d.hero}{d.gen > 1 ? ` · generation ${d.gen}` : ""} · growth {d.growth}{d.ribbons ? ` · 🎀 ${d.ribbons}` : ""}</p>
      <div className="lf-village-wrap"><Village town={d} /></div>
      <p className="lf-mood">{d.mood.lines.join(" ")}</p>
      {d.legacy?.length > 0 && <p className="small">💧 Family wells: {d.legacy.map((w) => `the Well of ${w.name}`).join(", ")}</p>}
    </div>
  );
}

/* ---------- the page ---------- */
export default function Life() {
  const L = useLife();
  if (L.game === undefined) return <div className="page-loading" role="status" aria-label="Loading"><span /></div>;
  if (L.game === null) return L.loadErr ? <p className="card">{L.loadErr}</p> : <Start act={L.act} busy={L.busy} err={L.err} />;
  return (
    <Routes>
      <Route index element={<World L={L} ui={{ ChoiceModal, EventCard, BuildPanel, PetPanel, Modal, LegacyCard }} />} />
      <Route path="menu" element={<Navigate to="/life" replace />} />
      <Route path="work/:job" element={<Work L={L} />} />
      <Route path="fair" element={<Fair L={L} />} />
      <Route path="journal" element={<Journal L={L} />} />
      <Route path="board" element={<Board />} />
      <Route path="friends" element={<Friends />} />
      <Route path="visit/:id" element={<Visit />} />
    </Routes>
  );
}
