// Talking to the My Life server (worker/life.js and worker/lifePrayer.js).
// Every game call sends the player's own calendar day, so a new day starts at
// their midnight.
import { api } from "../compete/api.js";
import { todayStamp } from "../state/userState.jsx";

export const lifeGet = () => api(`/api/life?day=${todayStamp()}`);
export const lifePost = (path, body = {}) => api(`/api/life/${path}?day=${todayStamp()}`, { ...body, day: todayStamp() });

export const lifeCityGet = () => api("/api/life/city");
export const lifeCitySet = (body) => api("/api/life/city", body);

// Strength back for a real lesson (a Quran page read fully, a Sins video with
// its questions). Quiet: never shows an error, the lesson itself matters more.
export async function earnEnergy(source) {
  try { return await lifePost("earn", { source }); } catch { return null; }
}
