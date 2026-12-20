// +1 XP for each page of the Madinah mushaf (604 pages) read, once a day.
// A page counts after its ayat have been on screen for 30 seconds in total,
// with the app in front, so scrolling past quickly earns nothing.
import { useEffect, useRef } from "react";
import { useXp } from "../state/xp.jsx";
import { QURAN_PAGE_MS } from "../life/rules.js";
import { earnEnergy } from "../life/api.js";
import { todayStamp } from "../state/userState.jsx";

const NEED_MS = 30000;

// My Life energy (src/life/): a page counts once it has been on screen for
// QURAN_PAGE_MS and its last ayah has been scrolled into view, once per page
// per day. Remembered for the day in sessionStorage.
const ENERGY_KEY = "deenhub_life_pages";
function energyPages() {
  try { const d = JSON.parse(sessionStorage.getItem(ENERGY_KEY) || "{}"); return d.day === todayStamp() ? new Set(d.pages) : new Set(); } catch { return new Set(); }
}
function saveEnergyPages(set) {
  try { sessionStorage.setItem(ENERGY_KEY, JSON.stringify({ day: todayStamp(), pages: [...set] })); } catch { /* ignore */ }
}

export function useQuranPageXp(verses) {
  const xp = useXp();
  const xpRef = useRef(xp);
  xpRef.current = xp;
  const time = useRef(new Map()); // page -> ms seen today
  const lastClaim = useRef(0); // the server takes one page per 15 s

  useEffect(() => {
    if (!verses.length || typeof IntersectionObserver === "undefined") return;
    const visible = new Map(); // element -> page
    // the last ayah of each page shown here: seeing it means the page was read to its end
    const lastOf = new Map();
    document.querySelectorAll(".q-ayah[data-page]").forEach((el) => lastOf.set(Number(el.dataset.page), el));
    const ended = new Set();
    const earned = energyPages();
    let lastEarn = 0;
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        const page = Number(e.target.dataset.page);
        if (!page) continue;
        if (e.isIntersecting && e.intersectionRatio >= 0.4) {
          visible.set(e.target, page);
          if (lastOf.get(page) === e.target) ended.add(page);
        } else visible.delete(e.target);
      }
    }, { threshold: [0, 0.4, 1] });
    document.querySelectorAll(".q-ayah[data-page]").forEach((el) => io.observe(el));

    let last = Date.now();
    const tick = setInterval(() => {
      const now = Date.now();
      const dt = Math.min(now - last, 2000);
      last = now;
      if (document.hidden) return;
      const pages = new Set(visible.values());
      for (const p of pages) {
        const t = (time.current.get(p) || 0) + dt;
        time.current.set(p, t);
        const action = `quran:${p}`;
        if (t >= NEED_MS && !xpRef.current.has(action) && now - lastClaim.current > 16000) {
          lastClaim.current = now;
          xpRef.current.claim(action);
        }
        if (t >= QURAN_PAGE_MS && ended.has(p) && !earned.has(p) && now - lastEarn > 31000) {
          lastEarn = now;
          earned.add(p);
          saveEnergyPages(earned);
          earnEnergy(`quran:${p}`);
        }
      }
    }, 1000);
    return () => { clearInterval(tick); io.disconnect(); };
  }, [verses]);
}
