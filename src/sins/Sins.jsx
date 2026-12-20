// /sins and /sins/:id: animated made-up stories about the big sins, and
// one-card stories about the small slips, for children. A parent can share
// any of them with a child (family task kind "sin"); it ticks itself when the
// child finishes it (POST /api/sins/done, worker/spaces.js).
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useParams } from "react-router-dom";
import PageHero from "../components/PageHero.jsx";
import SurprisePlayer, { primeAudio } from "../surprise/Player.jsx";
import { MADE_UP, SIN_CHECKS, SIN_GIFT_COUNT, SIN_VIDEOS, SMALL_SINS, findSin, sinOpening } from "./lessons.js";
import { GiftAgain, GiftPopup, SIN_GIFT_IDS, markSinChecked, sinGiftFor, sinGiftLessons, sinsChecked } from "../gifts/Gifts.jsx";
import { useAuth } from "../state/auth.jsx";
import { renderSinShot } from "./Scenes.jsx";
import { useLoad } from "../spaces/bits.jsx";
import { api } from "../compete/api.js";
import { earnEnergy } from "../life/api.js";
import { todayStamp } from "../state/userState.jsx";

const SEEN_KEY = "deenhub_sins_seen";
const seenList = () => { try { return JSON.parse(localStorage.getItem(SEEN_KEY) || "[]"); } catch { return []; } };

async function markDone(id) {
  try {
    const s = new Set(seenList()); s.add(id);
    localStorage.setItem(SEEN_KEY, JSON.stringify([...s]));
  } catch { /* ignore */ }
  try { await api(`/api/sins/done?day=${todayStamp()}`, { id }); } catch { /* offline: the device copy is enough */ }
}

// Parents: share this lesson with one child or all of them.
function ShareBox({ item }) {
  const [fam] = useLoad("/api/family");
  const [child, setChild] = useState(0);
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  if (!fam?.family || fam.family.role !== "parent") return null;
  const kids = fam.members.filter((m) => m.role === "child");
  if (!kids.length) return <p className="small muted sn-share">Add your children on the <Link to="/family">Family page</Link> to share this with them.</p>;
  const share = async (e) => {
    e.preventDefault();
    setBusy(true); setMsg("");
    try {
      await api(`/api/family/task?day=${todayStamp()}`, { kind: "sin", ref: item.id, title: `${item.icon} ${item.title}`, note, child_id: child });
      setMsg(`Shared ✓ ${child ? kids.find((k) => k.id === child)?.name : "Your children"} will see it in their inbox and on the Family page.`);
      setNote("");
    } catch (err) { setMsg(err.message); } finally { setBusy(false); }
  };
  return (
    <form className="card sn-share" onSubmit={share}>
      <b>👪 Share with your child</b>
      <div className="sn-share-row">
        <select value={child} onChange={(e) => setChild(+e.target.value)} aria-label="Who to share with">
          <option value={0}>All my children</option>
          {kids.map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}
        </select>
        <input value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} placeholder="A kind note (optional), e.g. Let's watch this together" />
        <button className="btn btn-primary btn-sm" disabled={busy}>Share</button>
      </div>
      {msg && <p className="small">{msg}</p>}
      <p className="small muted">It ticks itself when they finish it, and you'll get a message. Tip: watch it with them, then use the talk questions.</p>
    </form>
  );
}

function Talk({ item }) {
  if (!item.talk) return null;
  return (
    <div className="card sn-talk">
      <b>💬 Talk about it together</b>
      <ul>{item.talk.map((q) => <li key={q}>{q}</li>)}</ul>
    </div>
  );
}

// Two quick questions after a video. Both right on one of the 4 videos that
// secretly carry a gift (random per account) unwraps it.
const mix = (arr, seed) => arr.map((a, i) => [a, (i * 7 + seed * 13) % 11]).sort((x, y) => x[1] - y[1]).map((x) => x[0]);
function QuickCheck({ video }) {
  const qs = SIN_CHECKS[video.id] || [];
  const [picked, setPicked] = useState({});
  const [already] = useState(() => sinsChecked().has(video.id));
  const { user } = useAuth();
  const [gift, setGift] = useState(null);
  const [done, setDone] = useState(already);
  const mine = already ? sinGiftFor(video.id, user?.id) : null;
  if (!qs.length) return null;
  const pick = (qi, a) => {
    if (picked[qi] === qs[qi][1][0]) return;
    const next = { ...picked, [qi]: a };
    setPicked(next);
    if (!done && qs.every((q, i) => next[i] === q[1][0])) {
      setDone(true);
      // My Life: a Sins video with its questions answered gives +1 energy (once).
      markDone(video.id).then(() => earnEnergy(`sin:${video.id}`));
      const g = markSinChecked(video.id, user?.id);
      if (g) setGift(g);
    }
  };
  return (
    <div className="card sn-check">
      <b>❓ Two quick questions {done ? "✓" : ""}</b>
      {already && <p className="small muted">You've answered these before. Well done!</p>}
      {qs.map(([q, answers], qi) => (
        <div key={q} className="q">
          <span>{qi + 1}. {q}</span>
          <div className="opts">
            {mix(answers, qi + video.id.length).map((a) => {
              const chosen = picked[qi] === a;
              const cls = chosen ? (a === answers[0] ? "right" : "wrong") : "";
              return <button type="button" key={a} className={cls} onClick={() => pick(qi, a)}>{a}{chosen ? (a === answers[0] ? " ✓" : " ✗ try again") : ""}</button>;
            })}
          </div>
        </div>
      ))}
      {done && !already && !gift && <p className="small">✓ Well done! No gift hidden in this one. Keep going, some videos hide a gift. 🎁</p>}
      {mine && <p className="small">🎁 This video had a gift for you. <GiftAgain id={mine}>Watch it again ▶</GiftAgain></p>}
      {gift && <GiftPopup id={gift} onClose={() => setGift(null)} />}
    </div>
  );
}

// "Some videos hide a gift" strip for the Sins page (never says which).
function GiftProgress() {
  const { user } = useAuth();
  const checked = sinsChecked();
  const got = sinGiftLessons(user?.id).filter((id) => checked.has(id)).length;
  return (
    <p className="gift-strip"><span>🎁</span><span>
      <b>{SIN_GIFT_COUNT} of these videos hide a gift video.</b> Watch to the end and answer the 2 questions to find out if yours has one.
      {got > 0 && <> You found <b>{got} of {SIN_GIFT_IDS.length}</b>.</>}
    </span></p>
  );
}

function VideoLesson({ video }) {
  const [done, setDone] = useState(() => seenList().includes(video.id));
  return (
    <div className="sn-lesson">
      <SurprisePlayer
        key={video.id}
        video={video}
        kicker="Sins lesson"
        intro={`${video.icon} ${video.sin}`}
        opening={sinOpening}
        renderShot={renderSinShot}
        seenKey="deenhub_sins_last"
        note={`${MADE_UP}: the people and events are invented to teach; only the Quran and hadith in it are real.`}
        endNote={<p className="next">{MADE_UP}. Only the Quran and hadith are real.</p>}
        onEnd={() => { setDone(true); markDone(video.id); }}
      />
      {done && <p className="sn-done">✓ Watched. Well done for learning this!</p>}
      {done ? <QuickCheck video={video} /> : <p className="small muted">🎁 Watch to the end, then answer 2 quick questions. Some videos hide a gift.</p>}
      <Talk item={video} />
      <ShareBox item={video} />
    </div>
  );
}

function CardLesson({ item }) {
  const [done, setDone] = useState(seenList().includes(item.id));
  return (
    <div className="sn-lesson">
      <article className="card sn-slide anim-up">
        <span className="sn-tag">{MADE_UP}</span>
        <div className="sn-slide-icon" aria-hidden="true">{item.icon}</div>
        <small className="sn-kicker">{item.sin}</small>
        <h2>{item.title}</h2>
        <p className="sn-story">{item.story}</p>
        <div className="sn-better"><b>✅ What to do instead</b><p>{item.better}</p></div>
        <p className="sn-src"><b>{item.ref}</b> · In short: {item.short}</p>
        <button className="btn btn-primary btn-sm" disabled={done} onClick={() => { setDone(true); markDone(item.id); }}>{done ? "Read ✓" : "I've read it ✓"}</button>
      </article>
      <ShareBox item={item} />
    </div>
  );
}

export function SinLesson() {
  const { id } = useParams();
  const item = findSin(id);
  useEffect(() => { window.scrollTo(0, 0); }, [id]);
  if (!item) return <p>That lesson wasn't found. <Link to="/sins">See all lessons</Link></p>;
  const isVideo = SIN_VIDEOS.includes(item);
  return (
    <section className="sn-page">
      <Link to="/sins" className="sn-back">← All Sins lessons</Link>
      {isVideo ? <VideoLesson video={item} /> : <CardLesson item={item} />}
    </section>
  );
}

export default function Sins() {
  const seen = new Set(seenList());
  const [open, setOpen] = useState(null);
  return (
    <section className="sn-page">
      <PageHero title="Sins" arabic="الذُّنُوب">
        <p>Short, gentle stories that help children understand why some things are wrong, and how to put them right. Parents can share any of them with a child.</p>
      </PageHero>
      <p className="sn-note card">🧡 These are <b>made-up stories written with AI</b>. The people in them are invented; the Quran and hadith in them are real, with their references. Every story ends with saying sorry, fixing it and Allah's forgiveness, so children learn without being scared.</p>

      <h2 className="sec-title">The big ones · animated videos</h2>
      <GiftProgress />
      <div className="sn-grid">
        {SIN_VIDEOS.map((v, i) => (
          <div key={v.id} className="card sn-card anim-up" style={{ "--d": `${i * 30}ms` }}>
            <button type="button" className="sn-thumb" onClick={() => { primeAudio(); setOpen(v); }} aria-label={`Play ${v.title}`}>
              <span aria-hidden="true">{v.icon}</span><i aria-hidden="true">▶</i>
            </button>
            <div>
              <small className="sn-kicker">{v.sin}{seen.has(v.id) ? " · watched ✓" : ""}</small>
              <b>{v.title}</b>
              <Link className="small" to={`/sins/${v.id}`}>{sinsChecked().has(v.id) ? "Questions done ✓ · talk and share →" : "Open, 2 questions, talk and share →"}</Link>
            </div>
          </div>
        ))}
      </div>

      <h2 className="sec-title">Small slips · one card each</h2>
      <div className="sn-grid small">
        {SMALL_SINS.map((s) => (
          <Link key={s.id} to={`/sins/${s.id}`} className="card sn-mini">
            <span aria-hidden="true">{s.icon}</span>
            <span><small className="sn-kicker">{s.sin}{seen.has(s.id) ? " · read ✓" : ""}</small><b>{s.title}</b></span>
          </Link>
        ))}
      </div>

      {open && createPortal(
        <div className="sv-overlay" role="dialog" aria-modal="true" aria-label={open.title} onClick={(e) => e.target === e.currentTarget && setOpen(null)}>
          <SurprisePlayer video={open} autoplay kicker="Sins lesson" opening={sinOpening} renderShot={renderSinShot} seenKey="deenhub_sins_last"
            note={`${MADE_UP}: the people and events are invented; only the Quran and hadith are real.`}
            endNote={<p className="next">{MADE_UP}. <Link to={`/sins/${open.id}`} onClick={() => setOpen(null)} style={{ color: "#f3d58e" }}>Answer 2 quick questions: is there a gift? 🎁 →</Link></p>}
            onEnd={() => markDone(open.id)} onClose={() => setOpen(null)} />
        </div>,
        document.body,
      )}
    </section>
  );
}
