// /life in 3D: the same village as before (same map, same spots, same rules),
// drawn with three.js in a simple low-poly style. World.jsx still runs the
// game (walking, the pet, goals, choices); this file only draws it.
//
// Map units (the old 2D map, 2700 x 1750) become metres-ish with K:
// map (x, y) -> 3D (x * K, height, y * K). Heights of buildings use HK so
// they stand a little taller than the old flat drawings.
// People never get a face: only a soft light where it would be.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export const K = 0.01;
const HK = 0.016;

/* ---------- light by time of day ---------- */
const SKIES = {
  dawn: { bg: "#f2c29a", sky: "#ffd9b0", ground: "#b88a5a", hemi: 1.3, sun: "#ffb27a", sunI: 2.2, night: false },
  day: { bg: "#a9d8f2", sky: "#e8f4ff", ground: "#c9a26a", hemi: 1.6, sun: "#fff2d8", sunI: 2.8, night: false },
  dusk: { bg: "#e9a274", sky: "#ffc89a", ground: "#9a6a4a", hemi: 1.1, sun: "#ff8a4a", sunI: 1.9, night: false },
  night: { bg: "#101a3c", sky: "#5a6ab0", ground: "#2a1e14", hemi: 0.75, sun: "#9aaaff", sunI: 0.55, night: true },
};

/* ---------- shared materials and helpers ---------- */
const mats = new Map();
function mat(color, opt = {}) {
  const key = color + JSON.stringify(opt);
  if (!mats.has(key)) mats.set(key, new THREE.MeshLambertMaterial({ color, flatShading: true, ...opt }));
  return mats.get(key);
}
const glowMat = (color) => mat(color, { emissive: color, emissiveIntensity: 1 });

function mesh(geo, m, x = 0, y = 0, z = 0, opt = {}) {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  o.castShadow = opt.cast !== false;
  o.receiveShadow = true;
  return o;
}
const box = (w, h, d, m, x, y, z, opt) => mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z, opt);
const cyl = (rt, rb, h, seg, m, x, y, z, opt) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m, x, y, z, opt);
const ball = (r, m, x, y, z, detail = 0, opt) => mesh(new THREE.IcosahedronGeometry(r, detail), m, x, y, z, opt);

let glowTex = null;
function glowTexture() {
  if (glowTex) return glowTex;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, "rgba(255,220,140,1)");
  r.addColorStop(0.35, "rgba(255,200,110,.45)");
  r.addColorStop(1, "rgba(255,190,90,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  glowTex = new THREE.CanvasTexture(c);
  glowTex.colorSpace = THREE.SRGBColorSpace;
  return glowTex;
}
function glow(size, x, y, z, o = 0.8) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending }));
  s.scale.set(size, size, 1);
  s.position.set(x, y, z);
  return s;
}

// A word sign that always faces you (dark text on a cream card, so it reads
// in light and dark mode alike).
function label(text, { h = 0.42, bg = "#fff6e0", fg = "#4a2e12", border = "#b8913e", font = "800 64px Inter, system-ui, sans-serif" } = {}) {
  const c = document.createElement("canvas");
  const g = c.getContext("2d");
  g.font = font;
  const w = Math.ceil(g.measureText(text).width) + 70;
  c.width = w;
  c.height = 104;
  g.font = font;
  g.fillStyle = bg;
  g.strokeStyle = border;
  g.lineWidth = 8;
  const r = 40;
  g.beginPath();
  g.roundRect(4, 4, w - 8, 96, r);
  g.fill();
  g.stroke();
  g.fillStyle = fg;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, w / 2, 56);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  s.scale.set((h * w) / 104, h, 1);
  s.renderOrder = 5;
  return s;
}

// Keep a group's pieces from being merged (they move).
const live = (o) => { o.userData.live = true; return o; };

/* ---------- buildings ---------- */
// x, y = front edge on the map; w = width, d = depth (map units); h = wall height (map units).
function building(S, { h, wall = "#e2c395", trim = "#c9a46e", roof = "#efdcb4", roofKind = "flat", door = "#7a5232", wins = [], winH = 0.34, night, sign }) {
  const g = new THREE.Group();
  const W = S.w * K, D = S.d * K, H = h * HK;
  const cx = S.x * K, fz = S.y * K, cz = fz - D / 2;
  g.add(box(W, H, D, mat(wall), cx, H / 2, cz));
  g.add(box(W + 0.04, 0.12, D + 0.04, mat(trim), cx, 0.06, cz));
  if (roofKind === "flat") {
    g.add(box(W + 0.14, 0.12, D + 0.14, mat(roof), cx, H + 0.06, cz));
    // little crenellations along the top edge
    const n = Math.max(3, Math.floor(W / 0.34));
    for (let i = 0; i < n; i++) g.add(box(0.16, 0.14, 0.16, mat(roof), cx - W / 2 + 0.08 + (i * (W - 0.16)) / (n - 1), H + 0.19, fz + 0.02));
    for (let i = 0; i < n; i++) g.add(box(0.16, 0.14, 0.16, mat(roof), cx - W / 2 + 0.08 + (i * (W - 0.16)) / (n - 1), H + 0.19, fz - D - 0.02));
  } else if (roofKind === "gable") {
    const sh = new THREE.Shape();
    const rh = Math.min(1.1, D * 0.55);
    sh.moveTo(-D / 2 - 0.12, 0);
    sh.lineTo(0, rh);
    sh.lineTo(D / 2 + 0.12, 0);
    sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, { depth: W + 0.2, bevelEnabled: false });
    const r = mesh(geo, mat(roof), cx - W / 2 - 0.1, H, cz);
    r.rotation.y = Math.PI / 2; // the extrusion runs along x, across the front
    g.add(r);
  }
  // door with a round top
  const dw = 0.42, dh = 0.62;
  g.add(box(dw, dh, 0.06, mat(door), cx, dh / 2, fz + 0.02));
  const arch = mesh(new THREE.CylinderGeometry(dw / 2, dw / 2, 0.06, 10, 1, false, Math.PI / 2, Math.PI), mat(door), cx, dh, fz + 0.02);
  arch.rotation.x = Math.PI / 2;
  g.add(arch);
  const wm = night ? glowMat("#ffcf6a") : mat("#4e3626");
  for (const dx of wins) {
    const wy = Math.min(H - 0.3, 0.95);
    g.add(box(0.24, winH, 0.05, wm, cx + dx * K, wy, fz + 0.02, { cast: false }));
  }
  if (night) g.add(glow(W * 1.4, cx, H * 0.55, fz + 0.4, 0.38));
  if (sign) { const s = label(sign, { h: 0.34 }); s.position.set(cx, H - 0.15, fz + 0.2); g.add(s); }
  return g;
}

function house(S, lvl, night) {
  const g = building(S, { h: 80 + lvl * 22, wins: lvl >= 2 ? [-80, -40, 40, 80] : [-80, 80], night });
  const H = (80 + lvl * 22) * HK;
  if (lvl >= 3) g.add(box(0.8, 0.5, 0.6, mat("#e2c395"), S.x * K + 0.8, H + 0.25, S.y * K - S.d * K * 0.6));
  // washing line on the roof
  const z = S.y * K - S.d * K * 0.5;
  g.add(box(0.02, 0.5, 0.02, mat("#7a5232"), S.x * K - 1, H + 0.3, z));
  g.add(box(0.02, 0.5, 0.02, mat("#7a5232"), S.x * K - 0.2, H + 0.3, z));
  ["#c8463c", "#3a6ab0", "#e8c060"].forEach((c, i) => g.add(box(0.18, 0.24, 0.02, mat(c), S.x * K - 0.82 + i * 0.26, H + 0.42, z)));
  return g;
}

function masjid(S, night) {
  const g = building(S, { h: 120, wall: "#f2e6cc", trim: "#d8c49a", roof: "#f8efd8", door: "#2f6f50", wins: [-110, -60, 60, 110], winH: 0.46, night });
  const H = 120 * HK, cx = S.x * K, cz = S.y * K - (S.d * K) / 2;
  const dome = mesh(new THREE.SphereGeometry(0.85, 12, 7, 0, Math.PI * 2, 0, Math.PI / 2), mat("#1d6a4a"), cx, H + 0.12, cz);
  g.add(dome);
  g.add(cyl(0.05, 0.05, 0.4, 5, mat("#e8c060"), cx, H + 1.15, cz));
  g.add(ball(0.08, mat("#e8c060"), cx, H + 1.38, cz));
  // minaret at the front right corner
  const mx = cx + (S.w * K) / 2 + 0.15, mz = S.y * K - 0.3;
  g.add(cyl(0.24, 0.27, 4.4, 8, mat("#f2e6cc"), mx, 2.2, mz));
  g.add(cyl(0.36, 0.36, 0.14, 8, mat("#d8c49a"), mx, 3.4, mz));
  g.add(mesh(new THREE.ConeGeometry(0.3, 0.8, 8), mat("#1d6a4a"), mx, 4.8, mz));
  if (night) g.add(glow(1.6, mx, 3.7, mz, 0.7));
  return g;
}

function stall(S, closed, night) {
  const g = new THREE.Group();
  const cx = S.x * K, fz = S.y * K, W = S.w * K, D = S.d * K;
  for (const [dx, dz] of [[-1, 0], [1, 0], [-1, -1], [1, -1]]) g.add(box(0.08, 1.5, 0.08, mat("#6a4424"), cx + (dx * W) / 2, 0.75, fz + dz * D));
  g.add(box(W, 0.7, 0.5, mat("#8a5a32"), cx, 0.35, fz - 0.2));
  g.add(box(W + 0.06, 0.08, 0.56, mat("#a8743e"), cx, 0.72, fz - 0.2));
  if (!closed) [["#a8441e", -0.7], ["#e0a040", -0.24], ["#3a6ab0", 0.22], ["#c84a3a", 0.66]].forEach(([c, dx]) => g.add(ball(0.14, mat(c), cx + dx, 0.84, fz - 0.2)));
  // striped awning, a little tilted towards you
  const aw = live(new THREE.Group());
  const n = 8;
  for (let i = 0; i < n; i++) aw.add(box((W + 0.3) / n + 0.01, 0.05, D + 0.5, mat(i % 2 ? "#f4efe2" : closed ? "#8a8a8a" : "#c8463c"), cx - (W + 0.3) / 2 + ((i + 0.5) * (W + 0.3)) / n, 0, 0));
  aw.position.set(0, 1.55, fz - D / 2 + 0.1);
  aw.rotation.x = 0.22;
  aw.userData.flap = true;
  g.add(aw);
  if (closed) { const s = label("Closed", { h: 0.36 }); s.position.set(cx, 1.15, fz + 0.3); g.add(s); }
  if (night) g.add(glow(2.4, cx, 1, fz + 0.3, 0.5));
  return g;
}

function oven(S) {
  const g = new THREE.Group();
  const cx = S.x * K, fz = S.y * K, R = (S.w * K) / 2;
  const d = mesh(new THREE.SphereGeometry(R, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat("#c8804a"), cx, 0, fz - R);
  d.scale.y = 1.15;
  g.add(d);
  g.add(box(0.56, 0.5, 0.2, mat("#2a1408"), cx, 0.25, fz - 0.05, { cast: false }));
  const fire = live(ball(0.16, glowMat("#ff9a3a"), cx, 0.16, fz - 0.02, 0, { cast: false }));
  fire.userData.fire = true;
  g.add(fire);
  g.add(glow(1.4, cx, 0.3, fz + 0.15, 0.55));
  g.add(cyl(0.1, 0.12, 0.5, 6, mat("#a8643a"), cx + 0.3, R * 1.1 + 0.1, fz - R));
  const smoke = live(new THREE.Group());
  smoke.userData.smoke = { x: cx + 0.3, y: R * 1.1 + 0.4, z: fz - R };
  for (let i = 0; i < 4; i++) {
    const p = ball(0.15, new THREE.MeshLambertMaterial({ color: "#ece4da", transparent: true, opacity: 0.5, flatShading: true }), 0, 0, 0, 0, { cast: false });
    smoke.add(p);
  }
  g.add(smoke);
  return g;
}

function stable(S) {
  const g = new THREE.Group();
  const cx = S.x * K, fz = S.y * K, W = S.w * K, D = S.d * K;
  for (const [dx, dz] of [[-1, 0], [1, 0], [-1, -1], [1, -1]]) g.add(box(0.1, 1.1, 0.1, mat("#7a5232"), cx + (dx * (W - 0.2)) / 2, 0.55, fz - 0.05 + dz * (D - 0.1)));
  g.add(box(W + 0.2, 0.18, D + 0.2, mat("#d8b860"), cx, 1.16, fz - D / 2));
  g.add(box(W + 0.24, 0.06, D + 0.24, mat("#b8983a"), cx, 1.04, fz - D / 2));
  g.add(box(0.8, 0.34, 0.4, mat("#e8c860"), cx, 0.17, fz - 0.4));
  return g;
}

function mill(S) {
  const g = building(S, { h: 120, wall: "#d8c0a0", roof: "#b8a080", roofKind: "gable" });
  const blades = live(new THREE.Group());
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group();
    arm.add(box(0.2, 1.2, 0.04, mat("#f4efe2"), 0, 0.65, 0));
    arm.rotation.z = (i * Math.PI) / 2;
    blades.add(arm);
  }
  blades.add(cyl(0.12, 0.12, 0.14, 8, mat("#5a3a20"), 0, 0, 0));
  blades.children[blades.children.length - 1].rotation.x = Math.PI / 2;
  blades.position.set(S.x * K, 120 * HK + 0.3, S.y * K + 0.12);
  blades.userData.spin = true;
  g.add(blades);
  return g;
}

/* ---------- plants and small things ---------- */
function palm(x, y, s, seed, ripe = true) {
  const g = new THREE.Group();
  const X = x * K, Z = y * K, H = 2.3 * s;
  // the trunk in three slightly bent pieces
  let px = X, py = 0;
  const bend = ((seed * 37) % 7) / 7 - 0.5;
  for (let i = 0; i < 3; i++) {
    const seg = cyl(0.08 * s, 0.11 * s, H / 3 + 0.02, 6, mat(i % 2 ? "#8a6038" : "#9a6e40"), px + bend * 0.06, py + H / 6, Z);
    seg.rotation.z = -bend * 0.12;
    g.add(seg);
    px += bend * 0.12;
    py += H / 3;
  }
  const crown = live(new THREE.Group());
  crown.position.set(px, H, Z);
  crown.userData.sway = seed;
  const leaves = ["#3f8a42", "#58a24c"];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + seed;
    const arm = new THREE.Group();
    const f = box(1.05 * s, 0.03, 0.26 * s, mat(leaves[i % 2]), 0.5 * s, 0, 0);
    arm.add(f);
    arm.rotation.set(0, a, -0.45 - (i % 3) * 0.12);
    arm.rotation.order = "YZX";
    crown.add(arm);
  }
  crown.add(ball(0.12 * s, mat("#6a4a2a"), 0, 0, 0));
  if (ripe) [[-0.1, 0.06], [0.1, 0.02], [0, -0.1]].forEach(([dx, dz]) => crown.add(ball(0.07 * s, mat("#a8441e"), dx * s, -0.12 * s, dz * s)));
  g.add(crown);
  return g;
}

function bush(x, y, s = 1, c = "#5a9a4a") {
  const g = new THREE.Group();
  const X = x * K, Z = y * K;
  g.add(ball(0.26 * s, mat(c), X - 0.16 * s, 0.2 * s, Z));
  g.add(ball(0.3 * s, mat(c), X + 0.14 * s, 0.24 * s, Z - 0.05));
  g.add(ball(0.24 * s, mat("#78b85a"), X, 0.4 * s, Z - 0.08));
  return g;
}

function tent(x, y, c) {
  const g = new THREE.Group();
  const X = x * K, Z = y * K;
  const t = mesh(new THREE.ConeGeometry(0.9, 1.5, 4), mat(c), X, 0.75, Z);
  t.rotation.y = Math.PI / 4;
  g.add(t);
  g.add(box(0.36, 0.7, 0.05, mat("#2a1408"), X, 0.35, Z + 0.62, { cast: false }));
  g.add(cyl(0.03, 0.03, 0.5, 4, mat("#5a3a20"), X, 1.7, Z));
  const flag = live(box(0.4, 0.2, 0.02, mat("#e8c060"), X + 0.2, 1.85, Z));
  flag.userData.flag = true;
  g.add(flag);
  return g;
}

function plot(S, text) {
  const g = new THREE.Group();
  const w = Math.min(260, S.w) * K, cx = S.x * K, z = S.y * K - 0.4;
  // stakes and a rope around the lot
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(box(0.06, 0.4, 0.06, mat("#7a5232"), cx + (dx * w) / 2, 0.2, z + dz * 0.45));
  g.add(box(w, 0.03, 0.03, mat("#c9a24a"), cx, 0.32, z + 0.45, { cast: false }));
  g.add(box(w, 0.03, 0.03, mat("#c9a24a"), cx, 0.32, z - 0.45, { cast: false }));
  g.add(box(0.03, 0.03, 0.9, mat("#c9a24a"), cx - w / 2, 0.32, z, { cast: false }));
  g.add(box(0.03, 0.03, 0.9, mat("#c9a24a"), cx + w / 2, 0.32, z, { cast: false }));
  g.add(box(0.5, 0.2, 0.3, mat("#c8a070"), cx - w / 4, 0.1, z));
  const s = label(`＋ ${text}`, { h: 0.36 });
  s.position.set(cx, 0.9, z);
  g.add(s);
  return g;
}

function well(x, y, name) {
  const g = new THREE.Group();
  const X = x * K, Z = y * K;
  g.add(cyl(0.5, 0.52, 0.42, 10, mat("#b8a898"), X, 0.21, Z));
  g.add(cyl(0.38, 0.38, 0.02, 10, mat("#2a5a7a"), X, 0.4, Z, { cast: false }));
  g.add(box(0.08, 0.9, 0.08, mat("#7a5232"), X - 0.45, 0.65, Z));
  g.add(box(0.08, 0.9, 0.08, mat("#7a5232"), X + 0.45, 0.65, Z));
  g.add(box(1, 0.08, 0.08, mat("#7a5232"), X, 1.1, Z));
  const s = label(`Well of ${name}`, { h: 0.3 });
  s.position.set(X, 1.5, Z);
  g.add(s);
  return g;
}

function lamp(x, y, night) {
  const g = new THREE.Group();
  const X = x * K, Z = y * K;
  g.add(cyl(0.05, 0.07, 1.8, 5, mat("#5a3a20"), X, 0.9, Z));
  g.add(box(0.26, 0.3, 0.26, night ? glowMat("#ffd27a") : mat("#e8c060"), X, 1.95, Z));
  g.add(mesh(new THREE.ConeGeometry(0.22, 0.18, 4), mat("#5a3a20"), X, 2.19, Z));
  if (night) g.add(glow(2.6, X, 1.9, Z, 0.9));
  return g;
}

/* ---------- people and pets ---------- */
export const PEOPLE = {
  man: { robe: "#f4efe4", robeD: "#d8cfbe", head: "#f4efe4", band: "#2a2a2a", cloth: "#c8463c" },
  woman: { robe: "#2f6f50", robeD: "#215a40", head: "#2f6f50", band: null, cloth: null },
};
export const FOLK = [
  { robe: "#c9a47a", robeD: "#a8845a", head: "#e8dcc4", band: "#5a3a20" },
  { robe: "#5a4a8a", robeD: "#463870", head: "#5a4a8a" },
  { robe: "#e8e0d0", robeD: "#c8c0b0", head: "#e8e0d0", band: "#2a2a2a" },
  { robe: "#a8443a", robeD: "#8a342a", head: "#a8443a" },
  { robe: "#3a6ab0", robeD: "#2a5090", head: "#dcd0b8", band: "#3a3a3a" },
  { robe: "#8a6a3a", robeD: "#6a502a", head: "#6a502a" },
];
export const ELDER = { robe: "#7a6a5a", robeD: "#5a4a3a", head: "#f4efe4", band: "#2a2a2a" };

function person(look, ghost) {
  const M = (c) => ghost || mat(c);
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const feet = [-0.1, 0.1].map((x) => { const f = box(0.11, 0.07, 0.2, M("#4a3020"), x, 0.035, 0.02, { cast: false }); root.add(f); return f; });
  body.add(cyl(0.17, 0.29, 0.74, 8, M(look.robe), 0, 0.44, 0));
  body.add(cyl(0.295, 0.3, 0.08, 8, M(look.robeD), 0, 0.1, 0, { cast: false }));
  body.add(cyl(0.2, 0.2, 0.06, 8, M(look.robeD), 0, 0.6, 0, { cast: false }));
  const arms = [-1, 1].map((sx) => {
    const a = new THREE.Group();
    a.position.set(sx * 0.24, 0.76, 0);
    a.add(box(0.1, 0.38, 0.1, M(look.robeD), 0, -0.17, 0));
    body.add(a);
    return a;
  });
  body.add(ball(0.17, M(look.head), 0, 0.98, 0, 1));
  if (look.band) { const b = mesh(new THREE.TorusGeometry(0.16, 0.03, 4, 10), M(look.band), 0, 1.04, 0, { cast: false }); b.rotation.x = Math.PI / 2; body.add(b); }
  if (look.cloth) body.add(box(0.36, 0.26, 0.08, M(look.cloth), 0, 0.84, -0.14));
  // no face: only a soft light where it would be
  if (!ghost) body.add(mesh(new THREE.CircleGeometry(0.09, 10), mat("#fff4dc", { emissive: "#fff4dc", emissiveIntensity: 0.5, transparent: true, opacity: 0.8 }), 0, 0.97, 0.16, { cast: false }));
  if (ghost) root.traverse((o) => { if (o.isMesh) o.castShadow = false; });
  return { root, body, arms, feet };
}

function posePerson(p, { x, y, dir, phase, moving }, scale) {
  p.root.position.set(x * K, 0, y * K);
  p.root.scale.setScalar(scale);
  if (dir && (dir.x || dir.y)) {
    const want = Math.atan2(dir.x, dir.y);
    let d = want - p.root.rotation.y;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    p.root.rotation.y += d * 0.25;
  }
  const sw = moving ? Math.sin(phase) : 0;
  p.body.position.y = moving ? Math.abs(Math.cos(phase)) * 0.05 : 0;
  p.arms[0].rotation.x = sw * 0.6;
  p.arms[1].rotation.x = -sw * 0.6;
  p.feet[0].position.z = 0.02 + sw * 0.14;
  p.feet[1].position.z = 0.02 - sw * 0.14;
  p.feet[0].position.y = 0.035 + Math.max(0, sw) * 0.05;
  p.feet[1].position.y = 0.035 + Math.max(0, -sw) * 0.05;
}

function camel() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const c = mat("#c8945a"), d = mat("#a8743e");
  const legs = [[-0.32, 0.14], [-0.32, -0.14], [0.3, 0.14], [0.3, -0.14]].map(([x, z]) => {
    const l = new THREE.Group();
    l.position.set(x, 0.9, z);
    l.add(box(0.1, 0.9, 0.1, d, 0, -0.45, 0));
    root.add(l);
    return l;
  });
  body.add(box(0.9, 0.36, 0.42, c, 0, 1.05, 0));
  body.add(ball(0.26, c, -0.05, 1.3, 0, 0));
  const neck = box(0.14, 0.55, 0.14, c, 0.56, 1.32, 0);
  neck.rotation.z = -0.5;
  body.add(neck);
  body.add(box(0.32, 0.16, 0.16, c, 0.78, 1.58, 0));
  const scarf = box(0.2, 0.06, 0.2, mat("#c8463c"), 0.58, 1.38, 0);
  body.add(scarf);
  root.userData = { legs, body, scarf };
  // make it face +z like people do
  const wrap = new THREE.Group();
  root.rotation.y = -Math.PI / 2;
  wrap.add(root);
  wrap.userData = root.userData;
  wrap.scale.setScalar(0.85);
  return wrap;
}

function cat() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const c = mat("#e8963e"), d = mat("#c87a3a");
  const legs = [[-0.14, 0.07], [-0.14, -0.07], [0.12, 0.07], [0.12, -0.07]].map(([x, z]) => {
    const l = new THREE.Group();
    l.position.set(x, 0.18, z);
    l.add(box(0.06, 0.18, 0.06, d, 0, -0.09, 0));
    root.add(l);
    return l;
  });
  body.add(box(0.42, 0.18, 0.2, c, 0, 0.24, 0));
  body.add(ball(0.13, c, 0.25, 0.4, 0, 0));
  body.add(mesh(new THREE.ConeGeometry(0.05, 0.1, 3), d, 0.25, 0.55, 0.07));
  body.add(mesh(new THREE.ConeGeometry(0.05, 0.1, 3), d, 0.25, 0.55, -0.07));
  const tail = box(0.05, 0.36, 0.05, c, -0.26, 0.42, 0);
  tail.rotation.z = 0.5;
  body.add(tail);
  const scarf = box(0.08, 0.05, 0.2, mat("#c8463c"), 0.2, 0.3, 0);
  body.add(scarf);
  root.userData = { legs, body, scarf, tail };
  root.rotation.y = -Math.PI / 2;
  const wrap = new THREE.Group();
  wrap.add(root);
  wrap.userData = root.userData;
  return wrap;
}

function falcon() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const c = mat("#a8845a"), d = mat("#8a6a44");
  body.add(box(0.36, 0.14, 0.16, c, 0, 0, 0));
  body.add(ball(0.09, c, 0.2, 0.05, 0, 0));
  body.add(mesh(new THREE.ConeGeometry(0.03, 0.08, 4), mat("#e8c060"), 0.3, 0.04, 0));
  body.children[2].rotation.z = -Math.PI / 2;
  const wings = [-1, 1].map((s) => {
    const w = new THREE.Group();
    w.position.set(0, 0.03, s * 0.08);
    w.add(box(0.24, 0.02, 0.4, d, 0, 0, s * 0.2));
    body.add(w);
    return w;
  });
  const scarf = ball(0.04, mat("#c8463c"), 0.14, -0.02, 0, 0);
  body.add(scarf);
  root.userData = { legs: [], body, scarf, wings };
  root.rotation.y = -Math.PI / 2;
  const wrap = new THREE.Group();
  wrap.add(root);
  wrap.userData = root.userData;
  return wrap;
}

/* ---------- the ground, painted once on a canvas ---------- */
const G0 = { x: -900, y: -700, w: 4500, h: 3300, s: 0.36 };
function groundTexture(L) {
  const c = document.createElement("canvas");
  c.width = Math.round(G0.w * G0.s);
  c.height = Math.round(G0.h * G0.s);
  const g = c.getContext("2d");
  g.scale(G0.s, G0.s);
  g.translate(-G0.x, -G0.y);
  g.fillStyle = "#e3c590";
  g.fillRect(G0.x, G0.y, G0.w, G0.h);
  // soft patches of lighter and darker sand
  let seed = 9;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 70; i++) {
    g.fillStyle = rnd() < 0.5 ? "rgba(214,182,128,.45)" : "rgba(244,224,184,.5)";
    g.beginPath();
    g.ellipse(G0.x + rnd() * G0.w, G0.y + rnd() * G0.h, 120 + rnd() * 260, 60 + rnd() * 120, rnd() * 3, 0, Math.PI * 2);
    g.fill();
  }
  for (let i = 0; i < 1600; i++) {
    g.fillStyle = rnd() < 0.5 ? "#d2b07a" : "#f2dcb0";
    g.fillRect(G0.x + rnd() * G0.w, G0.y + rnd() * G0.h, 5, 5);
  }
  // grass round the oasis
  const P = L.pond;
  g.fillStyle = "#8ab860";
  g.beginPath(); g.ellipse(P.x, P.y, P.rx + 170, P.ry + 110, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#78a850";
  g.beginPath(); g.ellipse(P.x, P.y, P.rx + 70, P.ry + 50, 0, 0, Math.PI * 2); g.fill();
  // paths
  const road = (d, w) => {
    const p = new Path2D(d);
    g.lineCap = "round";
    g.lineJoin = "round";
    g.strokeStyle = "#cdb07a"; g.lineWidth = w + 18; g.stroke(p);
    g.strokeStyle = "#f1dfb6"; g.lineWidth = w; g.stroke(p);
  };
  L.roads.forEach(([d, w]) => road(d, w));
  // the field
  const F = L.field;
  g.fillStyle = "#9a6a38";
  g.beginPath(); g.roundRect(F.x0 - 10, F.y0 - 10, F.x1 - F.x0 + 20, F.y1 - F.y0 + 20, 34); g.fill();
  g.fillStyle = "#a8743e";
  g.beginPath(); g.roundRect(F.x0, F.y0, F.x1 - F.x0, F.y1 - F.y0, 30); g.fill();
  g.strokeStyle = "#8e5e30"; g.lineWidth = 8;
  for (let y = F.y0 + 30; y < F.y1; y += 46) { g.beginPath(); g.moveTo(F.x0 + 20, y); g.lineTo(F.x1 - 20, y); g.stroke(); }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/* ---------- merge the still pieces, to keep phones fast ---------- */
function bake(group) {
  group.updateMatrixWorld(true);
  const byMat = new Map();
  const drop = [];
  group.traverse((o) => {
    if (!o.isMesh || o.material.transparent) return;
    let p = o, isLive = false;
    while (p && p !== group) { if (p.userData.live) { isLive = true; break; } p = p.parent; }
    if (isLive) return;
    let geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    geo.applyMatrix4(o.matrixWorld);
    for (const k of Object.keys(geo.attributes)) if (!["position", "normal", "uv"].includes(k)) geo.deleteAttribute(k);
    if (!geo.attributes.uv) geo.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((geo.attributes.position.count) * 2), 2));
    geo.clearGroups();
    const key = o.material.uuid + (o.castShadow ? "s" : "");
    if (!byMat.has(key)) byMat.set(key, { m: o.material, cast: o.castShadow, geos: [] });
    byMat.get(key).geos.push(geo);
    drop.push(o);
  });
  for (const o of drop) { o.parent.remove(o); o.geometry.dispose(); }
  for (const { m, cast, geos } of byMat.values()) {
    const merged = mergeGeometries(geos, false);
    geos.forEach((x) => x.dispose());
    if (!merged) continue;
    const mm = new THREE.Mesh(merged, m);
    mm.castShadow = cast;
    mm.receiveShadow = true;
    group.add(mm);
  }
}

function disposeTree(o) {
  o.traverse((x) => {
    if (x.geometry) x.geometry.dispose();
    if (x.isSprite) { x.material.map?.dispose(); x.material.dispose(); }
    else if (x.material && x.material.transparent && !x.material.userData?.shared) x.material.dispose?.();
  });
}

/* ---------- the whole thing ---------- */
export function createVillage(el, L) {
  const renderer = new THREE.WebGLRenderer({ antialias: (window.devicePixelRatio || 1) < 2, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  el.appendChild(renderer.domElement);
  if (import.meta.env?.DEV) window.__lifeInfo = renderer.info;
  renderer.domElement.className = "wd-canvas";

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.5, 120);
  const hemi = new THREE.HemisphereLight("#fff", "#c9a26a", 1.5);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight("#fff", 2.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  const sc = sun.shadow.camera;
  sc.left = -15; sc.right = 15; sc.top = 15; sc.bottom = -15; sc.near = 1; sc.far = 60;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);
  const lantern = new THREE.PointLight("#ffcf80", 0, 7, 1.6);
  scene.add(lantern);

  // the ground and the desert around it
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(G0.w * K, G0.h * K), new THREE.MeshLambertMaterial({ map: groundTexture(L) }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.set((G0.x + G0.w / 2) * K, 0, (G0.y + G0.h / 2) * K);
  ground.receiveShadow = true;
  scene.add(ground);
  const dunes = new THREE.Group();
  const duneM = [mat("#e0b878"), mat("#d6a866"), mat("#e8c48a")];
  let ds = 3;
  const dr = () => { ds = (ds * 16807) % 2147483647; return ds / 2147483647; };
  const ring = [];
  for (let x = -600; x <= 3300; x += 380) { ring.push([x, -80 - dr() * 200, 1]); ring.push([x, 2050 + dr() * 250, 0.45]); }
  for (let y = 200; y <= 1900; y += 380) { ring.push([-320 - dr() * 200, y, 1]); ring.push([3000 + dr() * 200, y, 1]); }
  for (const [x, y, hk] of ring) {
    const d = mesh(new THREE.IcosahedronGeometry(1, 1), duneM[Math.floor(dr() * 3)], x * K, -0.2, y * K, { cast: false });
    d.scale.set(2.6 + dr() * 2.4, (1 + dr() * 1.6) * hk, 2.2 + dr() * 2);
    d.rotation.y = dr() * 3;
    dunes.add(d);
  }
  bake(dunes);
  scene.add(dunes);

  // the pond (always there)
  const P = L.pond;
  const water = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.06, 28), new THREE.MeshLambertMaterial({ color: "#3a8ab4", emissive: "#1a4a6a", emissiveIntensity: 0.4 }));
  water.scale.set(P.rx * K, 1, P.ry * K);
  water.position.set(P.x * K, 0.03, P.y * K);
  water.receiveShadow = true;
  scene.add(water);
  const shine = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.02, 24), new THREE.MeshLambertMaterial({ color: "#7ac4e4", transparent: true, opacity: 0.55 }));
  shine.scale.set((P.rx - 60) * K, 1, (P.ry - 40) * K);
  shine.position.set((P.x - 30) * K, 0.07, (P.y - 20) * K);
  scene.add(shine);
  const ripples = [];
  for (let i = 0; i < 5; i++) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(1, 0.03, 3, 20), new THREE.MeshBasicMaterial({ color: "#e0f4fc", transparent: true, opacity: 0.5 }));
    r.rotation.x = Math.PI / 2;
    r.userData.c = [P.x + Math.cos(i * 2.1) * 120, P.y + Math.sin(i * 1.7) * 50];
    scene.add(r);
    ripples.push(r);
  }
  const stones = new THREE.Group();
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    const s = mesh(new THREE.DodecahedronGeometry(0.16 + (i % 3) * 0.04), mat(i % 2 ? "#c8b89a" : "#a89878"), (P.x + Math.cos(a) * (P.rx + 8)) * K, 0.04, (P.y + Math.sin(a) * (P.ry + 8)) * K);
    s.scale.y = 0.5;
    stones.add(s);
  }
  bake(stones);
  scene.add(stones);

  /* the parts that change when you build */
  let town = null;
  let townKey = "";
  const animated = { flaps: [], fires: [], smokes: [], spins: [], sways: [], flags: [] };
  function setLayout(T) {
    const key = JSON.stringify(T);
    if (key === townKey) return;
    townKey = key;
    if (town) { scene.remove(town); disposeTree(town); }
    town = new THREE.Group();
    const { S, b, night } = T;
    town.add(house(S.house, b.house || 1, night));
    if (b.masjid) town.add(masjid(S.masjid, night));
    if (b.stall) town.add(stall(S.stall, T.closed, night));
    if (b.oven) town.add(oven(S.oven));
    if (b.stable) town.add(stable(S.stable));
    if (b.school) town.add(building(S.school, { h: 110, wall: "#e8d2a8", roof: "#c87a4a", roofKind: "gable", door: "#3a6ab0", wins: [-100, -56, 56, 100], night, sign: "School" }));
    if (b.library) town.add(building(S.library, { h: 120, wall: "#d8c0a0", roof: "#6a4a8a", roofKind: "gable", door: "#4a3070", wins: [-80, -40, 40, 80], winH: 0.5, night, sign: "Library" }));
    if (b.madrasa) {
      const m = building(S.madrasa, { h: 130, wall: "#f0e0c0", roof: "#f0e0c0", door: "#2a1a10", wins: [-90, 90], night, sign: "Madrasa" });
      m.add(mesh(new THREE.SphereGeometry(0.6, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat("#2a7a8a"), S.madrasa.x * K, 130 * HK + 0.12, (S.madrasa.y - S.madrasa.d / 2) * K));
      town.add(m);
    }
    if (b.inn) town.add(building(S.inn, { h: 110, wall: "#e0bc8a", roof: "#b85a3a", roofKind: "gable", wins: [-120, -70, 70, 120], night, sign: "Inn" }));
    if (b.mill) town.add(mill(S.mill));
    if (b.orchard > 0) for (let i = 0; i < b.orchard * 3; i++) town.add(bush(S.orchard.x - 130 + i * 30, S.orchard.y - 40 + (i % 2) * 40, 1.5, "#4a8a3a"));
    if (b.channel > 0) {
      const curve = new THREE.CubicBezierCurve3(
        new THREE.Vector3((P.x - P.rx + 20) * K, 0.02, (P.y + 40) * K), new THREE.Vector3(1000 * K, 0.02, 1000 * K),
        new THREE.Vector3(800 * K, 0.02, 980 * K), new THREE.Vector3(L.field.x1 * K, 0.02, (L.field.y0 + 160) * K));
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 30, 0.16, 5), new THREE.MeshLambertMaterial({ color: "#3a8ab0", emissive: "#1a4a6a", emissiveIntensity: 0.4 }));
      tube.scale.y = 0.4;
      tube.receiveShadow = true;
      town.add(tube);
    }
    for (const lot of T.lots) town.add(plot(S[lot.k], lot.label));
    // the palm field and the oasis palms
    const F = L.field;
    for (let i = 0; i < Math.min(10, b.palms || 0); i++) town.add(palm(F.x0 + 50 + (i % 4) * 110 + (Math.floor(i / 4) % 2) * 50, F.y0 + 80 + Math.floor(i / 4) * 140, 0.85, i));
    [[-230, -40], [240, -30], [60, -150], [-120, 120]].forEach(([dx, dy], i) => town.add(palm(P.x + dx * 1.08, P.y + dy * 1.15, 1, i + 30, false)));
    // homes of the families who moved in, a row along the top
    for (let i = 0; i < Math.min(16, 6 + (b.homes || 0)); i++) {
      const hx = 260 + i * 150 + (i % 2) * 20, hy = 300 + (i % 3) * 16;
      if (Math.abs(hx - S.masjid.x) < 230 || Math.abs(hx - S.madrasa.x) < 180) continue;
      town.add(building({ x: hx, y: hy, w: 110, d: 80 }, { h: 70 + (i % 3) * 10, wall: ["#d8b688", "#e2c49a", "#cfa878"][i % 3], wins: [], night }));
    }
    // bushes and rocks
    let rs = 77;
    const r = () => { rs = (rs * 16807) % 2147483647; return rs / 2147483647; };
    for (let i = 0; i < 30; i++) {
      const bx = 120 + r() * 2460, by = 260 + r() * 1430, sz = 0.6 + r() * 0.5, c = r() < 0.5 ? "#6a9a4a" : "#8aa85a";
      if (T.free(bx, by) && !(bx > F.x0 - 40 && bx < F.x1 + 40 && by > F.y0 && by < F.y1 + 40)) town.add(bush(bx, by, sz, c));
    }
    if (T.fair) { town.add(tent(L.fair.x - 120, L.fair.y - 80, "#c8463c")); town.add(tent(L.fair.x + 120, L.fair.y - 60, "#3a6ab0")); }
    L.lamps.forEach(([lx, ly]) => town.add(lamp(lx, ly, night)));
    // the caravan camp: camels loaded with bags, crates and a shade
    const C = L.caravan;
    if (C) {
      const cx = C.x * K, cz = C.y * K;
      for (const [dx, dz] of [[-0.9, -0.7], [0.9, -0.7], [-0.9, 0.3], [0.9, 0.3]]) town.add(box(0.08, 1.5, 0.08, mat("#6a4424"), cx + dx, 0.75, cz + dz));
      town.add(box(2, 0.06, 1.2, mat("#e8dcc0"), cx, 1.52, cz - 0.2));
      [["#a8743e", -0.5, 0], ["#8a5a32", -0.1, 0.1], ["#c8a070", 0.35, -0.1]].forEach(([c, dx, dz], i) => town.add(box(0.36, 0.3 + i * 0.05, 0.36, mat(c), cx + dx, 0.16, cz - 0.4 + dz)));
      [["#3a6ab0", 0.7], ["#c8463c", 0.95]].forEach(([c, dx]) => town.add(ball(0.17, mat(c), cx + dx, 0.17, cz - 0.5)));
      const cam = camel();
      cam.position.set(cx - 1.7, 0, cz - 0.1);
      cam.rotation.y = Math.PI / 2.4;
      cam.userData.scarf.visible = false;
      cam.traverse((o) => { if (o.isMesh) o.castShadow = true; });
      cam.add(box(0.5, 0.3, 0.7, mat("#c8463c"), 0, 1.2, 0));
      town.add(cam);
      const cl = label("🐪 Caravan", { h: 0.38 }); cl.position.set(cx, 2, cz - 0.2); town.add(cl);
    }
    // the towns board
    const B = L.board;
    town.add(box(0.1, 1.2, 0.1, mat("#7a5232"), B.x * K - 0.6, 0.6, B.y * K));
    town.add(box(0.1, 1.2, 0.1, mat("#7a5232"), B.x * K + 0.6, 0.6, B.y * K));
    town.add(box(1.6, 0.7, 0.08, mat("#a8743e"), B.x * K, 1.3, B.y * K));
    const bl = label("🏆 Towns", { h: 0.38 }); bl.position.set(B.x * K, 1.32, B.y * K + 0.12); town.add(bl);
    // the gate to friends' towns
    const Gt = L.gate;
    for (const dx of [-0.65, 0.65]) town.add(box(0.3, 2.2, 0.3, mat("#c9a46e"), Gt.x * K + dx, 1.1, Gt.y * K));
    const arch = mesh(new THREE.TorusGeometry(0.65, 0.14, 5, 12, Math.PI), mat("#c9a46e"), Gt.x * K, 2.2, Gt.y * K);
    town.add(arch);
    // family wells from earlier lives
    (T.legacy || []).forEach((name, i) => town.add(well([880, 1720, 1300, 600, 2000][i % 5], [1000, 1000, 1080, 780, 860][i % 5], name)));
    // Ramadan and Eid lanterns
    if (T.season === "ramadan" || T.season === "eid") {
      for (let i = 0; i < 14; i++) {
        const lx = 500 + i * 140, ly = 600 + Math.sin(i) * 30;
        const c = T.season === "eid" ? ["#c84a3a", "#e8c060", "#3a8a5a"][i % 3] : "#e8a040";
        town.add(box(0.2, 0.28, 0.2, glowMat(c), lx * K, 2.1, ly * K, { cast: false }));
        if (night) town.add(glow(1.2, lx * K, 2.1, ly * K, 0.7));
      }
    }
    bake(town);
    animated.flaps = []; animated.fires = []; animated.smokes = []; animated.spins = []; animated.sways = []; animated.flags = [];
    town.traverse((o) => {
      const u = o.userData;
      if (u.flap) animated.flaps.push(o);
      if (u.fire) animated.fires.push(o);
      if (u.smoke) animated.smokes.push(o);
      if (u.spin) animated.spins.push(o);
      if (u.sway !== undefined) animated.sways.push(o);
      if (u.flag) animated.flags.push(o);
    });
    scene.add(town);
  }

  /* things that move */
  // shows you faintly only where a building stands in front of you
  // (drawn after the town but before you, so your own body never hides it)
  const ghostM = new THREE.MeshBasicMaterial({ color: "#fff6dc", opacity: 0.42, depthWrite: false, depthFunc: THREE.GreaterDepth, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  let me = null, ghost = null, meLook = "";
  const folk = FOLK.concat(FOLK).slice(0, 10).map((l) => { const p = person(l); scene.add(p.root); return p; });
  const elder = person(ELDER);
  scene.add(elder.root);
  const bang = label("!", { h: 0.5, bg: "#f6c443", fg: "#5a3a10", border: "#8a5a10" });
  scene.add(bang);
  let pet = null, petKind = "";
  // the ring under what you can use, and an arrow to the next goal
  const nearRing = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.72, 24), new THREE.MeshBasicMaterial({ color: "#ffd25a", transparent: true, opacity: 0.85, depthWrite: false }));
  nearRing.rotation.x = -Math.PI / 2;
  scene.add(nearRing);
  const arrowShape = new THREE.Shape();
  arrowShape.moveTo(0.4, 0); arrowShape.lineTo(-0.3, 0.3); arrowShape.lineTo(-0.12, 0); arrowShape.lineTo(-0.3, -0.3); arrowShape.closePath();
  const arrow = new THREE.Mesh(new THREE.ShapeGeometry(arrowShape), new THREE.MeshBasicMaterial({ color: "#ffd25a", transparent: true, opacity: 0.95, depthWrite: false, side: THREE.DoubleSide }));
  arrow.rotation.x = -Math.PI / 2;
  const arrowWrap = new THREE.Group();
  arrowWrap.add(arrow);
  scene.add(arrowWrap);
  const puffs = Array.from({ length: 8 }, () => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.12, 0), new THREE.MeshLambertMaterial({ color: "#f2dcb0", transparent: true, opacity: 0.6 })); scene.add(m); return m; });
  const birds = Array.from({ length: 3 }, () => {
    const g = new THREE.Group();
    const wm = mat("#3a2a1a");
    const l = new THREE.Group(), r = new THREE.Group();
    l.add(box(0.35, 0.02, 0.1, wm, -0.17, 0, 0, { cast: true }));
    r.add(box(0.35, 0.02, 0.1, wm, 0.17, 0, 0, { cast: true }));
    g.add(l, r);
    g.userData = { l, r };
    scene.add(g);
    return g;
  });

  let sky = SKIES.day;
  function setSky(name) {
    sky = SKIES[name] || SKIES.day;
    scene.background = new THREE.Color(sky.bg);
    scene.fog = new THREE.Fog(sky.bg, 26, 60);
    hemi.color.set(sky.sky);
    hemi.groundColor.set(sky.ground);
    hemi.intensity = sky.hemi;
    sun.color.set(sky.sun);
    sun.intensity = sky.sunI;
    lantern.intensity = sky.night ? 6 : 0;
  }

  // camera: from behind and above, the same view as the old map, a bit tilted.
  // The player can turn it (drag), tilt it (drag up/down) and zoom (pinch or wheel).
  const look = new THREE.Vector3();
  const TILT = (54 * Math.PI) / 180;
  const view = { yaw: 0, wantYaw: 0, tilt: TILT, wantTilt: TILT, zoom: 1 };
  const orbit = (dx, dy) => {
    view.wantYaw -= dx * 0.008;
    view.wantTilt = Math.min((78 * Math.PI) / 180, Math.max((30 * Math.PI) / 180, view.wantTilt + dy * 0.005));
  };
  const zoomBy = (f) => { view.zoom = Math.min(1.7, Math.max(0.55, view.zoom * f)); };
  const resetView = () => { view.wantYaw = Math.round(view.yaw / (Math.PI * 2)) * Math.PI * 2; view.wantTilt = TILT; view.zoom = 1; };
  const viewYaw = () => view.yaw;
  const viewMoved = () => Math.abs(view.wantYaw - Math.round(view.wantYaw / (Math.PI * 2)) * Math.PI * 2) > 0.05 || Math.abs(view.wantTilt - TILT) > 0.05 || Math.abs(view.zoom - 1) > 0.05;
  let camReady = false;
  let W = 1, H = 1;
  function resize() {
    W = el.clientWidth || 1; H = el.clientHeight || 1;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
  }
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(el);

  function frame(s) {
    const t = s.t;
    // you
    const lookKey = s.look;
    if (lookKey !== meLook) {
      if (me) { scene.remove(me.root); scene.remove(ghost.root); }
      const lk = PEOPLE[lookKey] || PEOPLE.man;
      me = person(lk); ghost = person(lk, ghostM);
      me.root.traverse((o) => { o.renderOrder = 2; });
      ghost.root.traverse((o) => { o.renderOrder = 1; });
      scene.add(me.root, ghost.root);
      meLook = lookKey;
    }
    posePerson(me, s.me, 1.15);
    posePerson(ghost, s.me, 1.15);
    ghost.root.rotation.y = me.root.rotation.y;
    // villagers
    folk.forEach((p, i) => {
      const f = s.folk[i];
      p.root.visible = !!f;
      if (f) posePerson(p, f, f.kid ? 0.75 : 1.05);
    });
    elder.root.visible = !!s.elder;
    bang.visible = !!s.elder;
    if (s.elder) {
      posePerson(elder, { x: L.square.x, y: L.square.y, dir: { x: s.me.x - L.square.x, y: s.me.y - L.square.y }, moving: false, phase: 0 }, 1.1);
      bang.position.set(L.square.x * K, 1.9 + Math.sin(t * 4) * 0.08, L.square.y * K);
    }
    // the pet
    if (s.petKind !== petKind) {
      if (pet) scene.remove(pet);
      pet = s.petKind === "cat" ? cat() : s.petKind === "falcon" ? falcon() : camel();
      scene.add(pet);
      petKind = s.petKind;
    }
    const pu = pet.userData;
    pu.scarf.visible = !!s.wear;
    if (s.wear) pu.scarf.material = mat(s.wear);
    if (petKind === "falcon") {
      const a = t * 1.6;
      pet.position.set((s.pet.x + Math.cos(a) * 60) * K, 1.6 + Math.sin(a * 2) * 0.15, (s.pet.y + Math.sin(a) * 40) * K);
      pet.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a) * 0.66);
      pu.wings.forEach((w, i) => { w.rotation.x = (i ? 1 : -1) * Math.sin(t * 9) * 0.6; });
    } else {
      pet.position.set(s.pet.x * K, 0, s.pet.y * K);
      if (s.pet.moving) {
        const want = Math.atan2(s.pet.dir.x, s.pet.dir.y);
        let d = want - pet.rotation.y;
        while (d > Math.PI) d -= Math.PI * 2;
        while (d < -Math.PI) d += Math.PI * 2;
        pet.rotation.y += d * 0.2;
      }
      const sw = s.pet.moving ? Math.sin(s.pet.phase * 1.2) : 0;
      pu.legs.forEach((l, i) => { l.rotation.z = (i % 2 ? sw : -sw) * 0.5; });
      pu.body.position.y = s.pet.moving ? Math.abs(Math.cos(s.pet.phase * 1.2)) * 0.03 : Math.sin(t * 2) * 0.01;
      if (pu.tail) pu.tail.rotation.z = 0.5 + Math.sin(t * 3) * 0.2;
    }
    // ring under the thing you can use
    nearRing.visible = !!s.near;
    if (s.near) { nearRing.position.set(s.near.x * K, 0.04, s.near.y * K); const k = 1 + Math.sin(t * 5) * 0.08; nearRing.scale.set(k, k, k); }
    // arrow to the next goal
    arrowWrap.visible = !!s.goal;
    if (s.goal) {
      const a = Math.atan2(s.goal.y - s.me.y, s.goal.x - s.me.x);
      const r = 1.05 + Math.sin(t * 5) * 0.08;
      arrowWrap.position.set(s.me.x * K + Math.cos(a) * r, 0.05, s.me.y * K + Math.sin(a) * r);
      arrowWrap.rotation.y = -a;
    }
    // footstep dust
    puffs.forEach((m, i) => {
      const p = s.puffs[s.puffs.length - 1 - i];
      m.visible = !!p;
      if (p) { const k = (t - p.t) / 0.7; m.position.set(p.x * K, 0.08 + k * 0.2, p.y * K); m.scale.setScalar(0.6 + k * 1.6); m.material.opacity = 0.55 * (1 - k); }
    });
    // birds high above (day only)
    birds.forEach((g, i) => {
      g.visible = !sky.night;
      const k = (t * 0.03 + i * 0.33) % 1;
      g.position.set(s.me.x * K - 14 + k * 28, 5 + i * 0.6, s.me.y * K - 6 + i * 2.5 + Math.sin(t + i) * 0.6);
      const f = Math.sin(t * 8 + i) * 0.5;
      g.userData.l.rotation.z = f; g.userData.r.rotation.z = -f;
    });
    // little animations of the town
    animated.flaps.forEach((o) => { o.rotation.x = 0.22 + Math.sin(t * 2.4) * 0.03; });
    animated.fires.forEach((o) => { o.scale.setScalar(0.85 + Math.sin(t * 9) * 0.15); });
    animated.smokes.forEach((o) => {
      const c = o.userData.smoke;
      o.children.forEach((m, i) => { const k = (t * 0.4 + i / 4) % 1; m.position.set(c.x + Math.sin(k * 6 + i) * 0.18, c.y + k * 1.6, c.z); m.scale.setScalar(0.6 + k * 1.8); m.material.opacity = 0.5 * (1 - k); });
    });
    animated.spins.forEach((o) => { o.rotation.z = -t * 0.9; });
    animated.sways.forEach((o) => { o.rotation.z = Math.sin(t * 0.9 + o.userData.sway * 1.3) * 0.05; o.rotation.x = Math.cos(t * 0.7 + o.userData.sway) * 0.04; });
    animated.flags.forEach((o) => { o.rotation.y = Math.sin(t * 3 + o.position.x) * 0.3; });
    ripples.forEach((r, i) => {
      const k = (t * 0.25 + i / 5) % 1;
      r.position.set(r.userData.c[0] * K, 0.08, r.userData.c[1] * K);
      r.scale.set(0.1 + k * 0.5, 0.05 + k * 0.2, 1);
      r.material.opacity = 0.6 * (1 - k);
    });
    // camera follows you
    const tx = Math.min(24, Math.max(3, s.me.x * K)), tz = Math.min(17, Math.max(4.5, s.me.y * K));
    if (!camReady) { look.set(tx, 0.6, tz); camReady = true; }
    look.x += (tx - look.x) * Math.min(1, s.dt * 4);
    look.z += (tz - look.z) * Math.min(1, s.dt * 4);
    // see about 17 units across, more on a tall screen
    const aspect = W / H;
    const dist = Math.min(22, Math.max(11, 8.5 / (Math.tan((20 * Math.PI) / 180) * aspect))) * view.zoom;
    // ease towards where the player turned the view
    view.yaw += (view.wantYaw - view.yaw) * Math.min(1, s.dt * 10);
    view.tilt += (view.wantTilt - view.tilt) * Math.min(1, s.dt * 10);
    const flat = dist * Math.cos(view.tilt);
    camera.position.set(look.x + Math.sin(view.yaw) * flat, look.y + dist * Math.sin(view.tilt), look.z + Math.cos(view.yaw) * flat);
    camera.lookAt(look);
    sun.position.set(look.x - 9, 18, look.z + 5);
    sun.target.position.copy(look);
    lantern.position.set(s.me.x * K, 2, s.me.y * K + 0.6);
    renderer.render(scene, camera);
  }

  const v = new THREE.Vector3();
  // map point -> screen pixels (for words and bubbles drawn over the game)
  function project(x, y, h = 0) {
    v.set(x * K, h, y * K).project(camera);
    return { x: ((v.x + 1) / 2) * W, y: ((1 - v.y) / 2) * H, on: v.z < 1 && Math.abs(v.x) < 1.2 && Math.abs(v.y) < 1.2 };
  }
  const ray = new THREE.Raycaster();
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const hit = new THREE.Vector3();
  // screen pixels -> map point on the ground
  function toMap(px, py) {
    const r = el.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((px - r.left) / r.width) * 2 - 1, -((py - r.top) / r.height) * 2 + 1), camera);
    if (!ray.ray.intersectPlane(plane, hit)) return null;
    return { x: hit.x / K, y: hit.z / K };
  }

  function dispose() {
    ro.disconnect();
    if (town) disposeTree(town);
    scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    ground.material.map?.dispose();
    renderer.dispose();
    renderer.domElement.remove();
  }

  return { setLayout, setSky, frame, project, toMap, dispose, orbit, zoomBy, resetView, viewYaw, viewMoved };
}
