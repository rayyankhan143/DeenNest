// A small moving picture for each choice, staged with the Surprise video
// engine (src/surprise/Stage.jsx): a place, a few people of long ago (faces
// only a soft light) and props. Nothing haram is ever drawn: crates stay shut.
import { useTime } from "../anim/clock.js";
import { Defs } from "../surprise/Kit.jsx";
import { renderStage } from "../surprise/Stage.jsx";

const P = (k, x, o = {}) => ({ k, x, s: 0.62, ...o });
const O = (p, x, y, o = {}) => ({ p, x, y, ...o });

export const ART = {
  market: { at: "market", cam: "in", cast: [P("traveller", 520, { go: [[0.3, 700]], arms: "talk" }), P("man", 1040, { flip: true, arms: "hold" })], props: [O("sacks", 860, 820, { s: 0.7 })] },
  well: { at: "oasis", cam: "in", cast: [P("oldkid", 420, { go: [[0.4, 700]], do: [[2.6, "crouch"]] })], props: [O("well", 980, 820, { s: 0.9 }), O("coins", 760, 812, { s: 0.45, n: 4 })] },
  fence: { at: "town", cam: "in", cast: [P("oldkid", 600, { arms: "talk" }), P("oldkid2", 860, { flip: true, arms: "shrug" })], props: [O("wall", 1200, 820, { s: 0.5 })] },
  roof: { at: "town", cam: "out", cast: [P("man", 700, { arms: "point" })], props: [O("sacks", 1000, 820, { s: 0.6, n: 3 })] },
  baskets: { at: "market", cam: "in", cast: [P("man", 560, { arms: "hold" }), P("merchant", 1000, { flip: true, arms: "talk" })], props: [O("sacks", 780, 820, { s: 0.6 }), O("spice", 1240, 820, { s: 0.8 })] },
  lender: { at: "hall", cam: "in", cast: [P("sultan", 980, { flip: true, arms: "give" }), P("man", 640)], props: [O("coins", 820, 700, { s: 0.6 })] },
  oldman: { at: "field", cam: "in", cast: [P("oldman", 980, { flip: true, arms: "talk" }), P("man", 620)], props: [] },
  gossip: { at: "oasis", cam: "in", cast: [P("t1", 520, { arms: "giggle" }), P("t2", 760, { flip: true, arms: "talk" }), P("man", 1000, { flip: true })], props: [O("well", 1260, 820, { s: 0.7 })] },
  storm: { at: "town", sky: "storm", cam: "in", fx: ["rain", "wind"], cast: [P("man", 520, { run: true, go: [[0.4, 900]] }), P("woman", 1160, { flip: true, arms: "cover" })], props: [O("cloud", 0, 0, { track: [[0, 500, 160], [9, 900, 140]], dark: true, rain: true, s: 1.2 })] },
  jar: { at: "hall", cam: "in", cast: [P("oldkid", 600), P("folk", 1100, { flip: true, arms: "dua" })], props: [O("jar", 360, 820, { s: 0.7 })] },
  caravan: { at: "desert", cam: "in", sky: "dusk", cast: [P("merchant", 900, { flip: true, arms: "talk" }), P("man", 600)], props: [O("camel", 1250, 820, { s: 0.9, flip: true }), O("chest", 1100, 820, { s: 0.7 }), O("chest", 1180, 790, { s: 0.6 })] },
  field: { at: "field", cam: "in", cast: [P("merchant", 960, { flip: true, arms: "give" }), P("man", 600)], props: [O("coins", 800, 700, { s: 0.5 })] },
  bakery: { at: "courtyard", cam: "in", cast: [P("man", 640, { arms: "hold" }), P("lady", 980, { flip: true, arms: "talk" })], props: [O("fire", 360, 820, { s: 0.6 }), O("pot", 1240, 820, { s: 0.7 })] },
  desert: { at: "desert", cam: "right", cast: [P("traveller", 400, { go: [[0.3, 760]] })], props: [O("camel", 200, 820, { s: 0.85, go: [[0.3, 600]] })] },
  port: { at: "port", cam: "in", cast: [P("lady2", 640, { arms: "sad" }), P("man", 900, { flip: true })], props: [O("ship", 0, 0, { track: [[0, 300, 620], [12, 500, 620]], s: 0.7 })] },
  hall: { at: "hall", cam: "in", cast: [P("scholar", 820, { arms: "talk" }), P("man", 520), P("guard", 1160, { flip: true })], props: [] },
  school: { at: "courtyard", cam: "in", cast: [P("oldkid", 560, { arms: "talk" }), P("man", 900, { flip: true })], props: [O("book", 720, 700, { s: 0.6 })] },
  house: { at: "hall", cam: "in", cast: [P("oldkid", 600, { arms: "shrug" }), P("oldman", 980, { flip: true, arms: "talk" })], props: [O("lamp", 800, 260)] },
  masjid: { at: "courtyard", cam: "in", cast: [P("oldkid", 600, { arms: "talk" }), P("man", 900, { flip: true })], props: [] },
  village: { at: "town", cam: "in", fx: ["sparkle"], cast: [P("oldkid", 500, { arms: "cheer" }), P("oldgirl", 760, { arms: "cheer" }), P("man", 1040, { flip: true, arms: "give" })], props: [] },
};

export default function ChoiceArt({ art }) {
  const t = useTime(30);
  const shot = { ...(ART[art] || ART.village), est: 14 };
  const [, g] = renderStage(shot, Math.min(t, 13.5));
  return (
    <svg viewBox="0 0 1600 900" className="lf-choice-art" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <Defs />
      {g}
    </svg>
  );
}
