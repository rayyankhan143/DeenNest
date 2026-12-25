import { Suspense, lazy } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout.jsx";
import Landing from "./pages/Landing.jsx";
import Join from "./pages/Join.jsx";
import { PILLARS, SECTIONS } from "./tabs.js";
import { GuestOnly, RequireAuth } from "./state/auth.jsx";
import { ForgotPage, ResetPage } from "./pages/Password.jsx";

// Pages are downloaded only when someone opens them, so the first load on a
// phone is small (the whole app used to be one 1.4 MB file).
// Landing, log in and the app shell stay in the first download.
function page(load) {
  const Lazy = lazy(load);
  return function Page(props) {
    return (
      <Suspense fallback={<div className="page-loading" role="status" aria-label="Loading"><span /></div>}>
        <Lazy {...props} />
      </Suspense>
    );
  };
}

const loadHome = () => import("./pages/Home.jsx");
const Home = page(loadHome);
// Someone who was logged in last time almost always opens Home: start fetching it now.
try { if (localStorage.getItem("deenhub_me")) loadHome(); } catch { /* ignore */ }
const ComingSoon = page(() => import("./pages/ComingSoon.jsx"));
const Admin = page(() => import("./pages/Admin.jsx"));
const NotFound = page(() => import("./pages/NotFound.jsx"));
const QuranTab = page(() => import("./quran/QuranTab.jsx"));
const Hadith = page(() => import("./hadith/Hadith.jsx"));
const Duas = page(() => import("./worship/Duas.jsx"));
const Sunnah = page(() => import("./worship/Sunnah.jsx"));
const Arena = page(() => import("./compete/Arena.jsx"));
const Certificates = page(() => import("./compete/Certificates.jsx"));
const Rewards = page(() => import("./pages/Rewards.jsx"));
const Pricing = page(() => import("./pages/Pricing.jsx"));
const Prizes = page(() => import("./pages/Prizes.jsx"));
const Help = page(() => import("./desk/Help.jsx"));
const Bookmarks = page(() => import("./pages/Bookmarks.jsx"));
const Community = page(() => import("./community/Community.jsx"));
const Profile = page(() => import("./community/Profile.jsx"));
const Academy = page(() => import("./academy/Academy.jsx"));
const Calendar = page(() => import("./tools/Calendar.jsx"));
const Qibla = page(() => import("./tools/Qibla.jsx"));
const Mosques = page(() => import("./tools/Mosques.jsx"));
const Reminders = page(() => import("./tools/Reminders.jsx"));
const Ramadan = page(() => import("./tools/Ramadan.jsx"));
const Khatm = page(() => import("./tools/Khatm.jsx"));
const Zakat = page(() => import("./tools/Zakat.jsx"));
const Names = page(() => import("./tools/Names.jsx"));
const ToolsHub = page(() => import("./tools/ToolsHub.jsx"));
const Qada = page(() => import("./tools/Qada.jsx"));
const Fasts = page(() => import("./tools/Fasts.jsx"));
const Halal = page(() => import("./tools/Halal.jsx"));
const Stories = page(() => import("./stories/Stories.jsx"));
const SurprisePage = page(() => import("./surprise/Surprise.jsx"));
const Sins = page(() => import("./sins/Sins.jsx"));
const Gifts = page(() => import("./gifts/Gifts.jsx"));
const SinLesson = page(() => import("./sins/Sins.jsx").then((m) => ({ default: m.SinLesson })));
const Section = page(() => import("./pages/Section.jsx"));
const Settings = page(() => import("./pages/Settings.jsx"));
const InstallPage = page(() => import("./install/Install.jsx"));
const Family = page(() => import("./spaces/Family.jsx"));
const Classes = page(() => import("./spaces/Classes.jsx"));
const LivePlay = page(() => import("./spaces/LiveQuiz.jsx"));
const Programs = page(() => import("./spaces/Programs.jsx"));
const Courses = page(() => import("./spaces/Courses.jsx"));
const Life = page(() => import("./life/Life.jsx"));

export default function App() {
  return (
    <Routes>
      {/* Public: visitors see only the landing page and log in / sign up */}
      <Route path="/" element={<GuestOnly><Landing /></GuestOnly>} />
      <Route path="/login" element={<GuestOnly><Join mode="login" /></GuestOnly>} />
      <Route path="/signup" element={<GuestOnly><Join mode="signup" /></GuestOnly>} />
      <Route path="/forgot" element={<GuestOnly><ForgotPage /></GuestOnly>} />
      <Route path="/reset" element={<ResetPage />} />
      {/* Old addresses of the sign-up page */}
      <Route path="/join" element={<Navigate to="/signup" replace />} />
      <Route path="/auth.html" element={<Navigate to="/signup" replace />} />

      {/* The app itself, only after logging in */}
      <Route element={<RequireAuth><Layout /></RequireAuth>}>
        <Route path="/home" element={<Home />} />
        {SECTIONS.filter((s) => !s.direct).map((s) => <Route key={s.path} path={s.path} element={<Section section={s} />} />)}
        <Route path="/settings" element={<Settings />} />
        <Route path="/install" element={<InstallPage />} />
        <Route path="/quran/*" element={<QuranTab />} />
        <Route path="/hadith/*" element={<Hadith />} />
        <Route path="/duas/*" element={<Duas />} />
        <Route path="/sunnah/*" element={<Sunnah />} />
        <Route path="/arena/*" element={<Arena />} />
        <Route path="/certificates" element={<Certificates />} />
        <Route path="/rewards" element={<Rewards />} />
        <Route path="/plan" element={<Pricing />} />
        <Route path="/prizes" element={<Prizes />} />
        <Route path="/help" element={<Help />} />
        <Route path="/bookmarks" element={<Bookmarks />} />
        <Route path="/community/*" element={<Community />} />
        <Route path="/profile/:id" element={<Profile />} />
        <Route path="/academy/*" element={<Academy />} />
        <Route path="/stories/*" element={<Stories />} />
        <Route path="/surprise/:n?" element={<RequireAuth admin><SurprisePage /></RequireAuth>} />
        <Route path="/sins" element={<Sins />} />
        <Route path="/sins/:id" element={<SinLesson />} />
        <Route path="/gifts" element={<RequireAuth admin><Gifts /></RequireAuth>} />
        <Route path="/tools" element={<ToolsHub />} />
        <Route path="/calendar" element={<Calendar />} />
        <Route path="/qibla" element={<Qibla />} />
        <Route path="/mosques" element={<Mosques />} />
        <Route path="/reminders" element={<Reminders />} />
        <Route path="/ramadan" element={<Ramadan />} />
        <Route path="/khatm" element={<Khatm />} />
        <Route path="/zakat" element={<Zakat />} />
        <Route path="/names" element={<Names />} />
        <Route path="/qada" element={<Qada />} />
        <Route path="/fasts" element={<Fasts />} />
        <Route path="/halal" element={<Halal />} />
        <Route path="/family" element={<Family />} />
        <Route path="/classes/*" element={<Classes />} />
        <Route path="/quiz" element={<LivePlay />} />
        <Route path="/quiz/:code" element={<LivePlay />} />
        <Route path="/programs/*" element={<Programs />} />
        <Route path="/courses/*" element={<Courses />} />
        <Route path="/life/*" element={<Life />} />
        {PILLARS.filter((p) => !p.live).map((p) => (
          <Route key={p.path} path={p.path.slice(1) + "/*"} element={<ComingSoon pillar={p} />} />
        ))}
        <Route path="/admin" element={<RequireAuth admin><Admin /></RequireAuth>} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
