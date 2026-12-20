// Talking to the My Life server (worker/life.js). Every call sends the
// player's own calendar day, so a new day starts at their midnight.
import { api } from "../compete/api.js";
import { todayStamp } from "../state/userState.jsx";

// Admins can preview a season: /life?season=ramadan (the server checks it's an admin).
const seasonParam = () => {
  try { const s = new URLSearchParams(window.location.search).get("season"); return s ? `&season=${encodeURIComponent(s)}` : ""; } catch { return ""; }
};

export const lifeGet = () => api(`/api/life?day=${todayStamp()}${seasonParam()}`);
export const lifePost = (path, body = {}) => api(`/api/life/${path}?day=${todayStamp()}${seasonParam()}`, { ...body, day: todayStamp() });

// +1 energy for a real lesson (a Quran page read fully, a Sins video with its
// questions). Quiet: never shows an error, the lesson itself matters more.
export async function earnEnergy(source) {
  try { return await lifePost("earn", { source }); } catch { return null; }
}

export const lifeMarket = () => api(`/api/life/market?day=${todayStamp()}${seasonParam()}`);
