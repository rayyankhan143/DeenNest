// /life in 3D: two genuinely distinct 1850s Muslim worlds drawn with three.js:
// 1. Ottoman Anatolia: highland valley surrounded by blue mountains, stone &
//    jutting timber-frame houses with red-tile roofs, lead-domed masjid with
//    pencil minaret, covered stone bazaar, and cypress/poplar groves.
// 2. 1850s Punjab (Old Lahore): flat fertile Five-Rivers plain (zero mountains!)
//    entered through the monumental Lahori Darwaza gate, red-brick & white-marble
//    Badshahi-style Jama Masjid with wudu hauz courtyard, giant Bohar (banyan)
//    tree chabutra, flat-roofed jharokha havelis, Anarkali Bazaar festooned with
//    marigolds & shamiana awnings, open-air bamboo Dhaba Tandoor with charpais,
//    flowing brick-lined Nehr irrigation canal with arched bridge, humped zebu
//    bullocks, mango orchards, date palms, sugarcane, and flying Lahori kites!
//
// People never get a face: only a soft light where it would be.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export const K = 0.01;
const HK = 0.016;

/* ---------- light by time of day (the game's own clock) ---------- */
const SKIES = {
  dawn: { bg: "#e9c3a4", sky: "#ffdcbc", ground: "#8a7a52", hemi: 1.25, sun: "#ffb27a", sunI: 2.0, night: false },
  day: { bg: "#a9d2ee", sky: "#eef6ff", ground: "#9a8a5a", hemi: 1.55, sun: "#fff2d8", sunI: 2.7, night: false },
  dusk: { bg: "#e0a07a", sky: "#ffc89a", ground: "#7a5a3a", hemi: 1.05, sun: "#ff8a4a", sunI: 1.8, night: false },
  night: { bg: "#0f1836", sky: "#5a6ab0", ground: "#24201a", hemi: 0.72, sun: "#9aaaff", sunI: 0.5, night: true },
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
const dome = (r, m, x, y, z, seg = 12) => mesh(new THREE.SphereGeometry(r, seg, Math.max(4, seg / 2), 0, Math.PI * 2, 0, Math.PI / 2), m, x, y, z);

function hipRoof(w, d, h, m, x, y, z) {
  const r = mesh(new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1), m, x, y + h / 2, z);
  r.rotation.y = Math.PI / 4;
  r.scale.set(w, h, d);
  const g = new THREE.Group();
  g.add(r);
  r.rotation.y = 0;
  r.geometry.rotateY(Math.PI / 4);
  return g;
}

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
  g.beginPath();
  g.roundRect(4, 4, w - 8, 96, 40);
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

const live = (o) => { o.userData.live = true; return o; };

/* ---------- Ottoman Anatolia architecture ---------- */
const STONE = "#cfc2a6", STONE2 = "#b9aa8c", LIME = "#f1ead8", TIMBER = "#5a3a24", TILE = "#b5553a", TILE2 = "#9e4630", LEAD = "#8c96a0";

function windowsRow(g, cx, fz, W, y, n, night, h = 0.32) {
  const wm = night ? glowMat("#ffcf6a") : mat("#3e2c20");
  for (let i = 0; i < n; i++) {
    const x = cx - W / 2 + ((i + 0.5) * W) / n;
    g.add(box(0.22, h, 0.05, wm, x, y, fz + 0.02, { cast: false }));
    g.add(box(0.3, 0.05, 0.08, mat(TIMBER), x, y - h / 2 - 0.03, fz + 0.04, { cast: false }));
  }
}
function door(g, cx, fz, color = "#6a4228", dw = 0.42, dh = 0.66) {
  g.add(box(dw, dh, 0.06, mat(color), cx, dh / 2, fz + 0.02));
  const a = mesh(new THREE.CylinderGeometry(dw / 2, dw / 2, 0.06, 10, 1, false, Math.PI / 2, Math.PI), mat(color), cx, dh, fz + 0.02);
  a.rotation.x = Math.PI / 2;
  g.add(a);
}

function townHouse(S, { floors = 2, h = 70, wall = LIME, stone = STONE, roof = TILE, timber = TIMBER, night, sign, wins = 2, chimney = false }) {
  const g = new THREE.Group();
  const W = S.w * K, D = S.d * K;
  const cx = S.x * K, fz = S.y * K, cz = fz - D / 2;
  const H1 = h * HK;
  g.add(box(W, H1, D, mat(stone), cx, H1 / 2, cz));
  door(g, cx, fz);
  if (floors === 1) windowsRow(g, cx, fz, W, H1 * 0.6, wins, night);
  let top = H1;
  if (floors >= 2) {
    const H2 = H1 * 0.85, o = 0.14;
    g.add(box(W + o * 2, 0.08, D + o * 2, mat(timber), cx, H1 + 0.04, cz + 0.02));
    g.add(box(W + o * 2, H2, D + o, mat(wall), cx, H1 + 0.08 + H2 / 2, cz + o / 2));
    const fzz = fz + o + 0.01;
    const n = Math.max(3, Math.round(W / 0.5));
    for (let i = 0; i <= n; i++) g.add(box(0.05, H2, 0.03, mat(timber), cx - W / 2 - o + (i * (W + o * 2)) / n, H1 + 0.08 + H2 / 2, fzz, { cast: false }));
    g.add(box(W + o * 2, 0.05, 0.03, mat(timber), cx, H1 + 0.08 + H2 - 0.03, fzz, { cast: false }));
    windowsRow(g, cx, fzz - 0.02, W, H1 + 0.08 + H2 * 0.5, wins + 1, night, 0.36);
    for (const dx of [-W / 2 + 0.1, W / 2 - 0.1]) { const br = box(0.05, 0.22, 0.2, mat(timber), cx + dx, H1 - 0.1, fz + 0.06); br.rotation.x = -0.6; g.add(br); }
    top = H1 + 0.08 + H2;
    g.add(hipRoof(W + o * 2 + 0.3, D + o + 0.3, Math.min(1, W * 0.32), mat(roof), cx, top, cz + o / 2));
  } else {
    g.add(hipRoof(W + 0.3, D + 0.3, Math.min(0.85, W * 0.34), mat(roof), cx, top, cz));
  }
  if (chimney) g.add(box(0.2, 0.7, 0.2, mat(stone), cx + W * 0.28, top + 0.45, cz - D * 0.15));
  if (night) g.add(glow(W * 1.3, cx, H1 * 0.7, fz + 0.4, 0.32));
  if (sign) { const s = label(sign, { h: 0.32 }); s.position.set(cx, H1 + 0.05, fz + 0.32); g.add(s); }
  return g;
}

function myHouse(S, lvl, night) {
  if (lvl <= 1) {
    const g = townHouse({ ...S, w: S.w * 0.62 }, { floors: 1, h: 64, stone: "#c7b391", wins: 1, night, chimney: true });
    g.add(box(0.5, 0.3, 0.3, mat("#8a5a32"), S.x * K + 1.0, 0.15, S.y * K - 0.2));
    return g;
  }
  if (lvl === 2) return townHouse(S, { floors: 1, h: 76, wins: 3, night, chimney: true });
  const g = townHouse(S, { floors: 2, h: 72, wins: 3, night, chimney: true });
  const cx = S.x * K, fz = S.y * K, W = S.w * K;
  g.add(box(W + 0.4, 0.5, 0.12, mat(STONE2), cx - 0.6, 0.25, fz + 1.4));
  g.add(box(0.12, 0.5, 1.4, mat(STONE2), cx - W / 2 - 0.1, 0.25, fz + 0.7));
  g.add(cyl(0.32, 0.36, 0.3, 8, mat("#e8e2d2"), cx + 0.7, 0.15, fz + 0.8));
  g.add(cyl(0.24, 0.24, 0.02, 8, mat("#4a8ab0"), cx + 0.7, 0.31, fz + 0.8, { cast: false }));
  return g;
}

function masjid(S, night) {
  const g = new THREE.Group();
  const W = S.w * K, D = S.d * K, cx = S.x * K, fz = S.y * K, cz = fz - D / 2 - 0.4;
  const H = 1.9;
  g.add(box(W * 0.78, H, D * 0.8, mat(STONE), cx, H / 2, cz - 0.2));
  g.add(cyl(D * 0.3, D * 0.32, 0.4, 12, mat(STONE2), cx, H + 0.2, cz - 0.2));
  g.add(dome(D * 0.3, mat(LEAD), cx, H + 0.4, cz - 0.2, 14));
  g.add(cyl(0.03, 0.03, 0.45, 5, mat("#d8b860"), cx, H + 0.4 + D * 0.3 + 0.2, cz - 0.2));
  g.add(ball(0.07, mat("#d8b860"), cx, H + 0.4 + D * 0.3 + 0.46, cz - 0.2));
  for (const dx of [-1, 1]) g.add(dome(D * 0.17, mat(LEAD), cx + dx * W * 0.25, H, cz - 0.2, 10));
  const pz = fz - 0.25;
  g.add(box(W * 0.78, 0.12, 0.7, mat(STONE2), cx, H * 0.72, pz));
  for (let i = 0; i < 6; i++) g.add(cyl(0.06, 0.07, H * 0.72, 6, mat("#e8e2d2"), cx - W * 0.36 + (i * W * 0.72) / 5, H * 0.36, pz + 0.28));
  for (let i = 0; i < 5; i++) g.add(dome(0.24, mat(LEAD), cx - W * 0.29 + (i * W * 0.58) / 4, H * 0.78, pz, 8));
  door(g, cx, cz - 0.2 + (D * 0.8) / 2, "#2f5a44", 0.5, 0.9);
  const wm = night ? glowMat("#ffd27a") : mat("#3e2c20");
  for (const dx of [-0.6, -0.3, 0.3, 0.6]) g.add(box(0.16, 0.4, 0.05, wm, cx + dx * W * 0.5, H * 0.8, cz - 0.2 + (D * 0.8) / 2 + 0.01, { cast: false }));
  const mx = cx + W * 0.47, mz = cz - 0.1;
  g.add(box(0.5, 0.6, 0.5, mat(STONE2), mx, 0.3, mz));
  g.add(cyl(0.16, 0.19, 4.8, 10, mat("#ece4d2"), mx, 3.0, mz));
  g.add(cyl(0.3, 0.26, 0.12, 10, mat(STONE2), mx, 4.3, mz));
  g.add(cyl(0.13, 0.15, 0.7, 10, mat("#ece4d2"), mx, 5.75, mz));
  g.add(mesh(new THREE.ConeGeometry(0.17, 1.05, 10), mat(LEAD), mx, 6.6, mz));
  g.add(ball(0.05, mat("#d8b860"), mx, 7.18, mz));
  if (night) { g.add(glow(1.6, mx, 4.4, mz, 0.7)); g.add(glow(W * 1.2, cx, 1, fz + 0.2, 0.35)); }
  return g;
}

function konak(S, night) {
  const g = townHouse(S, { floors: 2, h: 86, wall: "#e9cf9a", stone: STONE, timber: "#6a3420", roof: TILE2, wins: 4, night, chimney: true });
  const cx = S.x * K, fz = S.y * K, W = S.w * K;
  g.add(box(W + 1.4, 0.6, 0.14, mat(STONE2), cx, 0.3, fz + 1.5));
  for (const dx of [-0.5, 0.5]) g.add(box(0.22, 1, 0.22, mat(STONE), cx + dx, 0.5, fz + 1.5));
  const s = label("Konak", { h: 0.3 }); s.position.set(cx, 1.4, fz + 1.55); g.add(s);
  return g;
}

function bazaar(S, night, goods = true) {
  const g = new THREE.Group();
  const W = S.w * K, D = S.d * K, cx = S.x * K, fz = S.y * K, cz = fz - D / 2;
  const H = 1.25;
  g.add(box(W, H, D, mat(STONE), cx, H / 2, cz));
  const n = 6;
  for (let i = 0; i < n; i++) {
    const x = cx - W / 2 + ((i + 0.5) * W) / n;
    g.add(dome(Math.min(0.4, W / n / 2.3), mat(LEAD), x, H, cz, 8));
    g.add(box(W / n - 0.16, 0.8, 0.05, mat("#3a281a"), x, 0.5, fz + 0.02, { cast: false }));
    const aw = box(W / n - 0.06, 0.04, 0.5, mat(["#b8463c", "#e0b050", "#3a6aa0", "#4a8a5a", "#c86a3a", "#8a4a8a"][i % 6]), x, 1.02, fz + 0.24);
    aw.rotation.x = 0.28;
    g.add(aw);
    if (goods) {
      g.add(box(W / n - 0.2, 0.3, 0.3, mat("#8a5a32"), x, 0.15, fz + 0.3));
      [["#c84a3a", -0.15], ["#e0a040", 0], ["#3a6ab0", 0.15]].forEach(([c, dx]) => g.add(box(0.12, 0.1, 0.16, mat(c), x + dx, 0.36, fz + 0.3)));
    }
  }
  if (night) g.add(glow(W, cx, 0.9, fz + 0.5, 0.4));
  return g;
}

function grainStall(x, y) {
  const g = new THREE.Group();
  const X = x * K, Z = y * K;
  for (const [dx, dz] of [[-0.6, 0], [0.6, 0], [-0.6, -0.8], [0.6, -0.8]]) g.add(box(0.07, 1.4, 0.07, mat(TIMBER), X + dx, 0.7, Z + dz));
  g.add(box(1.5, 0.05, 1.1, mat("#e8dcc0"), X, 1.42, Z - 0.4));
  const sacks = [[-0.35, -0.2], [0, -0.3], [0.35, -0.2], [-0.15, 0.05], [0.2, 0.05]];
  sacks.forEach(([dx, dz], i) => { const s = ball(0.2, mat(i % 2 ? "#d8c08a" : "#c8ac72"), X + dx, 0.2, Z + dz, 1); s.scale.y = 1.2; g.add(s); });
  g.add(box(0.5, 0.06, 0.2, mat("#8a6a3a"), X + 0.45, 0.75, Z + 0.25));
  return g;
}

function bakery(S, night) {
  const g = townHouse(S, { floors: 1, h: 74, stone: "#cdb592", wins: 1, night, sign: "Fırın" });
  const cx = S.x * K, fz = S.y * K, W = S.w * K;
  g.add(box(0.26, 0.9, 0.26, mat(STONE2), cx + W * 0.3, 1.9, fz - 0.4));
  const fire = live(ball(0.12, glowMat("#ff9a3a"), cx - W * 0.28, 0.34, fz + 0.08, 0, { cast: false }));
  fire.userData.fire = true;
  g.add(box(0.4, 0.4, 0.06, mat("#2a1408"), cx - W * 0.28, 0.3, fz + 0.03, { cast: false }));
  g.add(fire);
  g.add(glow(1, cx - W * 0.28, 0.38, fz + 0.2, 0.5));
  g.add(box(0.8, 0.06, 0.3, mat("#8a5a32"), cx + 0.55, 0.7, fz + 0.2));
  for (let i = 0; i < 4; i++) { const b = ball(0.08, mat("#d48e3c"), cx + 0.25 + i * 0.2, 0.78, fz + 0.2); b.scale.y = 0.55; g.add(b); }
  const smoke = live(new THREE.Group());
  smoke.userData.smoke = { x: cx + W * 0.3, y: 2.4, z: fz - 0.4 };
  for (let i = 0; i < 4; i++) smoke.add(ball(0.13, new THREE.MeshLambertMaterial({ color: "#ece4da", transparent: true, opacity: 0.5, flatShading: true }), 0, 0, 0, 0, { cast: false }));
  g.add(smoke);
  return g;
}

function smithy(S, night) {
  const g = new THREE.Group();
  const W = S.w * K, D = S.d * K, cx = S.x * K, fz = S.y * K;
  g.add(box(W, 1.2, 0.15, mat(STONE2), cx, 0.6, fz - D));
  for (const dx of [-1, 1]) g.add(box(0.12, 1.5, 0.12, mat(TIMBER), cx + (dx * W) / 2, 0.75, fz));
  g.add(hipRoof(W + 0.3, D + 0.3, 0.5, mat(TILE2), cx, 1.5, fz - D / 2));
  g.add(box(0.7, 0.6, 0.6, mat("#6a5a4a"), cx - 0.4, 0.3, fz - D + 0.4));
  const fire = live(ball(0.14, glowMat("#ff7a2a"), cx - 0.4, 0.68, fz - D + 0.4, 0, { cast: false }));
  fire.userData.fire = true;
  g.add(fire);
  g.add(glow(1.2, cx - 0.4, 0.8, fz - D + 0.6, night ? 0.8 : 0.45));
  g.add(box(0.35, 0.25, 0.18, mat("#3a3a40"), cx + 0.45, 0.5, fz - 0.4));
  g.add(cyl(0.12, 0.16, 0.38, 6, mat("#6a4a2a"), cx + 0.45, 0.19, fz - 0.4));
  return g;
}

function khan(S, night, punjab = false) {
  const g = new THREE.Group();
  const W = S.w * K, D = S.d * K, cx = S.x * K, fz = S.y * K, cz = fz - D / 2;
  const H = 1.9, T = 0.35;
  const wallC = punjab ? BRICK : STONE;
  const trimC = punjab ? MARBLE : STONE2;
  const domeC = punjab ? MARBLE : LEAD;
  g.add(box(W / 2 - 0.55, H, T, mat(wallC), cx - 0.55 - (W / 2 - 0.55) / 2, H / 2, fz - T / 2));
  g.add(box(W / 2 - 0.55, H, T, mat(wallC), cx + 0.55 + (W / 2 - 0.55) / 2, H / 2, fz - T / 2));
  g.add(box(W, H, T, mat(wallC), cx, H / 2, fz - D + T / 2));
  for (const dx of [-1, 1]) g.add(box(T, H, D, mat(wallC), cx + (dx * (W - T)) / 2, H / 2, cz));
  g.add(box(1.5, H + 0.7, T + 0.2, mat(trimC), cx, (H + 0.7) / 2, fz - T / 2));
  g.add(box(0.8, 1.3, T + 0.24, mat("#3a2a1c"), cx, 0.65, fz - T / 2, { cast: false }));
  const a = mesh(new THREE.CylinderGeometry(0.4, 0.4, T + 0.24, 10, 1, false, Math.PI / 2, Math.PI), mat("#3a2a1c"), cx, 1.3, fz - T / 2, { cast: false });
  a.rotation.x = Math.PI / 2;
  g.add(a);
  if (punjab) {
    // Mughal corner chhatri pavilions on the Serai instead of Ottoman lead dome rows
    for (const [dx, dz] of [[-W / 2 + 0.35, fz - 0.35], [W / 2 - 0.35, fz - 0.35], [-W / 2 + 0.35, fz - D + 0.35], [W / 2 - 0.35, fz - D + 0.35]]) {
      g.add(cyl(0.26, 0.28, 0.55, 8, mat(BRICK2), dx + cx, H + 0.27, dz));
      g.add(dome(0.28, mat(MARBLE), dx + cx, H + 0.55, dz, 8));
    }
    g.add(tongaCart(S.x - 165, S.y + 62));
    g.add(tongaCart(S.x + 165, S.y + 62));
  } else {
    for (let i = 0; i < 7; i++) g.add(dome(0.26, mat(domeC), cx - W / 2 + 0.5 + (i * (W - 1)) / 6, H, fz - D + 0.4, 8));
    for (const dx of [-1, 1]) for (let i = 1; i < 4; i++) g.add(dome(0.24, mat(domeC), cx + dx * (W / 2 - 0.4), H, fz - (i * D) / 4, 8));
  }
  g.add(cyl(0.35, 0.38, 0.35, 8, mat(trimC), cx, 0.18, cz));
  [[-1.2, -0.3], [1.1, -0.5], [1.4, -0.2]].forEach(([dx, dz]) => g.add(box(0.36, 0.32, 0.36, mat("#8a5a32"), cx + dx, 0.16, cz + dz)));
  const s = label(punjab ? "GT Road Serai & Tonga Adda" : "Caravanserai", { h: 0.34 }); s.position.set(cx, H + 0.95, fz + 0.1); g.add(s);
  if (night) g.add(glow(2, cx, 1.2, fz + 0.4, 0.6));
  return g;
}

function fountain(x, y) {
  const g = new THREE.Group();
  const X = x * K, Z = y * K;
  g.add(box(1.3, 1.5, 0.7, mat("#ebe5d6"), X, 0.75, Z));
  g.add(box(1.5, 0.12, 0.9, mat(STONE2), X, 1.56, Z));
  g.add(dome(0.45, mat(LEAD), X, 1.62, Z, 10));
  g.add(box(0.55, 0.75, 0.05, mat("#c8bfa8"), X, 0.75, Z + 0.36, { cast: false }));
  g.add(box(1.4, 0.3, 0.55, mat(STONE), X, 0.15, Z + 0.6));
  g.add(box(1.25, 0.02, 0.42, mat("#4a8ab0"), X, 0.31, Z + 0.6, { cast: false }));
  g.add(cyl(0.02, 0.02, 0.2, 4, mat("#c8a050"), X, 0.62, Z + 0.42));
  return g;
}

function mektep(S, night) {
  return townHouse(S, { floors: 1, h: 72, stone: "#d2c4a4", wins: 3, night, sign: "Mektep", roof: TILE });
}

/* ---------- 1850s Punjab / Old Lahore distinct architecture & landmarks ---------- */
const BRICK = "#b4563e", BRICK2 = "#96422e", MARBLE = "#f6f1e6", TEAK = "#5c361e", THATCH = "#cfa252";

function charpai(cx, cz, rot = 0, clothC = "#d8c090") {
  const g = new THREE.Group();
  g.position.set(cx, 0, cz);
  g.rotation.y = rot;
  g.add(box(0.82, 0.06, 0.48, mat(clothC), 0, 0.25, 0));
  g.add(box(0.86, 0.07, 0.05, mat(TEAK), 0, 0.25, -0.24));
  g.add(box(0.86, 0.07, 0.05, mat(TEAK), 0, 0.25, 0.24));
  for (const [dx, dz] of [[-0.38, -0.22], [0.38, -0.22], [-0.38, 0.22], [0.38, 0.22]]) {
    g.add(cyl(0.035, 0.03, 0.28, 5, mat(TEAK), dx, 0.14, dz));
  }
  return g;
}

function punjabHouse(S, { floors = 2, h = 70, brick = BRICK, upper = "#edd9b8", wins = 2, night, sign, jharokha = true }) {
  const g = new THREE.Group();
  const W = S.w * K, D = S.d * K, cx = S.x * K, fz = S.y * K, cz = fz - D / 2;
  const H1 = h * HK;
  g.add(box(W, H1, D, mat(brick), cx, H1 / 2, cz));
  g.add(box(W + 0.06, 0.1, D + 0.06, mat(BRICK2), cx, H1, cz));
  door(g, cx, fz, TEAK, 0.46, 0.72);
  if (floors === 1) windowsRow(g, cx, fz, W, H1 * 0.6, wins, night);
  let top = H1 + 0.05;
  if (floors >= 2) {
    const H2 = H1 * 0.85;
    g.add(box(W, H2, D, mat(upper), cx, top + H2 / 2, cz));
    windowsRow(g, cx, fz, W, top + H2 * 0.52, wins + 1, night, 0.36);
    if (jharokha) {
      const jw = Math.min(0.88, W * 0.44);
      g.add(box(jw, 0.58, 0.3, mat(TEAK), cx, top + H2 * 0.5, fz + 0.15));
      g.add(dome(jw * 0.5, mat(TEAK), cx, top + H2 * 0.5 + 0.29, fz + 0.15, 8));
    }
    top += H2;
  }
  // Flat Punjab terrace roof with terracotta brick jaali parapet
  g.add(box(W + 0.1, 0.1, D + 0.1, mat(BRICK2), cx, top + 0.05, cz));
  const n = Math.max(4, Math.floor(W / 0.32));
  for (let i = 0; i < n; i++) {
    const bx = cx - W / 2 + 0.1 + (i * (W - 0.2)) / Math.max(1, n - 1);
    g.add(box(0.16, 0.18, 0.1, mat(brick), bx, top + 0.18, fz + 0.02));
    g.add(box(0.16, 0.18, 0.1, mat(brick), bx, top + 0.18, fz - D - 0.02));
  }
  if (night) g.add(glow(W * 1.3, cx, H1 * 0.75, fz + 0.4, 0.34));
  if (sign) { const s = label(sign, { h: 0.32 }); s.position.set(cx, H1 + 0.08, fz + 0.34); g.add(s); }
  return g;
}

function myPunjabHouse(S, lvl, night) {
  if (lvl <= 1) {
    // Mud-plastered kacha-brick courtyard ghar with charpai, clay matkas & courtyard wall
    const g = punjabHouse({ ...S, w: S.w * 0.65 }, { floors: 1, h: 64, brick: "#c47c54", wins: 1, night, jharokha: false });
    const cx = S.x * K, fz = S.y * K;
    g.add(charpai(cx + 1.05, fz + 0.22, 0.18, "#e2c892"));
    g.add(ball(0.17, mat("#b85234"), cx - 0.95, 0.17, fz + 0.18, 1));
    g.add(ball(0.13, mat("#c8603e"), cx - 0.7, 0.13, fz + 0.24, 1));
    return g;
  }
  if (lvl === 2) {
    const g = punjabHouse(S, { floors: 1, h: 78, wins: 3, night });
    g.add(charpai(S.x * K + 1.1, S.y * K + 0.32, 0, "#d84838"));
    return g;
  }
  const g = punjabHouse(S, { floors: 2, h: 74, wins: 3, night, jharokha: true });
  const cx = S.x * K, fz = S.y * K, W = S.w * K;
  g.add(box(W + 0.4, 0.5, 0.12, mat(BRICK), cx - 0.6, 0.25, fz + 1.4));
  g.add(cyl(0.32, 0.36, 0.3, 8, mat(MARBLE), cx + 0.7, 0.15, fz + 0.8));
  g.add(cyl(0.24, 0.24, 0.02, 8, mat("#4a9ab8"), cx + 0.7, 0.31, fz + 0.8, { cast: false }));
  return g;
}

// Badshahi-style Lahori Jama Masjid + Red-Sandstone Sehan Wudu Hauz
function punjabMasjid(S, night) {
  const g = new THREE.Group();
  const W = S.w * K, D = S.d * K, cx = S.x * K, fz = S.y * K, cz = fz - D / 2 - 0.35;
  const H = 1.98;
  g.add(box(W * 0.86, H, D * 0.8, mat(BRICK), cx, H / 2, cz - 0.2));
  // Grand Mughal pishtaq central portal with white marble inlay border
  g.add(box(1.22, H + 0.42, 0.16, mat(MARBLE), cx, (H + 0.42) / 2, cz - 0.2 + (D * 0.8) / 2 + 0.03));
  g.add(box(0.96, H + 0.22, 0.18, mat(BRICK2), cx, (H + 0.22) / 2, cz - 0.2 + (D * 0.8) / 2 + 0.04));
  door(g, cx, cz - 0.2 + (D * 0.8) / 2 + 0.09, "#2a1a12", 0.66, 1.18);
  // Three bulbous white-marble Mughal domes with golden kalash finials
  [[-W * 0.25, 0.46], [0, 0.66], [W * 0.25, 0.46]].forEach(([dx, r]) => {
    g.add(cyl(r * 0.82, r * 0.88, 0.28, 12, mat(MARBLE), cx + dx, H + 0.14, cz - 0.2));
    const dm = ball(r, mat(MARBLE), cx + dx, H + 0.28 + r * 0.72, cz - 0.2, 2);
    dm.scale.y = 1.14;
    g.add(dm);
    g.add(cyl(0.03, 0.03, 0.4, 5, mat("#e0b848"), cx + dx, H + 0.28 + r * 1.6, cz - 0.2));
    g.add(ball(0.06, mat("#e0b848"), cx + dx, H + 0.28 + r * 1.82, cz - 0.2));
  });
  // Four tall octagonal red-sandstone corner minarets crowned with white marble chhatris
  for (const dx of [-W * 0.45, W * 0.45]) {
    for (const dz of [-D * 0.42, D * 0.36]) {
      const mx = cx + dx, mz = cz - 0.2 + dz;
      g.add(cyl(0.17, 0.23, 4.1, 8, mat(BRICK), mx, 2.05, mz));
      g.add(cyl(0.26, 0.23, 0.14, 8, mat(MARBLE), mx, 4.15, mz));
      g.add(dome(0.2, mat(MARBLE), mx, 4.5, mz, 8));
      for (const a of [0, 1.57, 3.14, 4.71]) g.add(cyl(0.02, 0.02, 0.3, 4, mat(MARBLE), mx + Math.cos(a) * 0.15, 4.35, mz + Math.sin(a) * 0.15));
    }
  }
  const s = label("Jama Masjid", { h: 0.3 }); s.position.set(cx, H + 0.65, fz + 0.05); g.add(s);
  if (night) g.add(glow(W * 1.35, cx, 1.2, fz + 0.2, 0.52));
  return g;
}

// Octagonal white-marble ablution pool (hauz) in the Masjid Sehan
function wuduHauz(x, y) {
  const g = new THREE.Group();
  const X = x * K, Z = y * K;
  g.add(cyl(0.95, 1.02, 0.26, 8, mat(MARBLE), X, 0.13, Z));
  g.add(cyl(0.8, 0.8, 0.04, 8, mat("#3896b8"), X, 0.26, Z, { cast: false }));
  g.add(cyl(0.12, 0.16, 0.44, 8, mat(MARBLE), X, 0.28, Z));
  g.add(ball(0.1, mat("#86d8f0"), X, 0.54, Z, 0, { cast: false }));
  return g;
}

// Monumental Walled-City Gate: Lahori Darwaza straddling the western Grand Trunk Road!
function lahoriGate(x, y, night) {
  const g = new THREE.Group();
  const X = x * K, Z = y * K;
  // Twin octagonal Mughal red-brick bastions on north & south of the road (gap = 1.9m in 3D = 190 map units)
  for (const dz of [-1.02, 1.02]) {
    g.add(cyl(0.48, 0.56, 3.0, 8, mat(BRICK), X, 1.5, Z + dz));
    g.add(cyl(0.54, 0.52, 0.16, 8, mat(MARBLE), X, 3.05, Z + dz));
    // Rooftop chhatri kiosk on each bastion
    for (const a of [0.4, 1.97, 3.54, 5.11]) {
      g.add(cyl(0.03, 0.03, 0.45, 5, mat(MARBLE), X + Math.cos(a) * 0.28, 3.35, Z + dz + Math.sin(a) * 0.28));
    }
    g.add(dome(0.34, mat(MARBLE), X, 3.58, Z + dz, 8));
    g.add(cyl(0.02, 0.02, 0.26, 5, mat("#e0b848"), X, 3.98, Z + dz));
  }
  // High overhead arched bridge connecting the two bastions (walkable clearance y = 0..2.15!)
  g.add(box(0.72, 0.92, 1.6, mat(BRICK), X, 2.62, Z));
  g.add(box(0.78, 0.14, 1.7, mat(MARBLE), X, 2.2, Z));
  for (let i = -3; i <= 3; i++) {
    g.add(box(0.14, 0.22, 0.14, mat(BRICK2), X + 0.32, 3.18, Z + i * 0.24));
    g.add(box(0.14, 0.22, 0.14, mat(BRICK2), X - 0.32, 3.18, Z + i * 0.24));
  }
  // Flanking city wall segments running north and south from the gate
  g.add(box(0.34, 2.1, 3.6, mat(BRICK2), X, 1.05, Z - 3.1));
  g.add(box(0.34, 2.1, 2.2, mat(BRICK2), X, 1.05, Z + 2.45));
  const s = label("Lahori Darwaza", { h: 0.34, bg: "#fff4dc", fg: "#6e2416", border: "#b4563e" });
  s.position.set(X + 0.45, 3.45, Z);
  g.add(s);
  if (night) g.add(glow(2.6, X + 0.3, 2.1, Z, 0.7));
  return g;
}

// Giant spreading Bohar (Banyan) Tree with hanging aerial roots & raised brick chabutra in the town center!
function banyanChowk(x, y, night) {
  const g = new THREE.Group();
  const X = x * K, Z = y * K;
  // Raised octagonal red-brick chabutra platform where elders sit
  g.add(cyl(1.18, 1.28, 0.28, 8, mat(BRICK), X, 0.14, Z));
  g.add(cyl(1.06, 1.06, 0.05, 8, mat(MARBLE), X, 0.29, Z));
  // Massive gnarled multi-stem banyan trunk
  g.add(cyl(0.36, 0.52, 1.75, 7, mat("#5e4028"), X, 1.05, Z));
  for (const [dx, dz, tilt] of [[-0.38, 0.2, 0.35], [0.4, -0.18, -0.35], [0.1, 0.38, 0.28], [-0.2, -0.36, -0.3]]) {
    const b = cyl(0.12, 0.18, 1.2, 6, mat("#68482e"), X + dx, 1.45, Z + dz);
    b.rotation.z = tilt;
    g.add(b);
  }
  // Hanging banyan aerial prop-roots reaching from high branches to the chabutra rim!
  for (let i = 0; i < 7; i++) {
    const a = (i * Math.PI * 2) / 7 + 0.3;
    const rx = X + Math.cos(a) * 0.88, rz = Z + Math.sin(a) * 0.82;
    g.add(cyl(0.04, 0.055, 1.65, 5, mat("#745236"), rx, 1.1, rz));
  }
  // Huge lush multi-lobed banyan canopy
  const crown = live(new THREE.Group());
  crown.position.set(X, 2.35, Z);
  crown.userData.sway = x;
  crown.add(ball(1.45, mat("#336e2e"), 0, 0.1, 0, 1));
  crown.add(ball(1.05, mat("#3f7e36"), -0.95, -0.1, 0.35, 1));
  crown.add(ball(1.05, mat("#3a7632"), 0.95, -0.08, -0.25, 1));
  crown.add(ball(0.95, mat("#48883c"), 0.25, 0.22, 0.85, 1));
  crown.add(ball(0.9, mat("#2e6429"), -0.3, 0.15, -0.85, 1));
  g.add(crown);
  // Two charpais & hanging brass lantern at Bohar Chowk
  g.add(charpai(X - 1.45, Z + 0.45, 0.3, "#e4b248"));
  g.add(charpai(X + 1.45, Z + 0.4, -0.25, "#c84434"));
  const s = label("Bohar Chowk", { h: 0.3 }); s.position.set(X, 0.95, Z + 1.18); g.add(s);
  if (night) {
    g.add(box(0.18, 0.24, 0.18, glowMat("#ffd26a"), X + 0.85, 1.65, Z + 0.45, { cast: false }));
    g.add(glow(2.6, X, 1.6, Z + 0.4, 0.75));
  }
  return g;
}

// Anarkali Bazaar: flat-roofed Lahori brick arcade (zero Ottoman lead domes!), jharokhas, shamiana awnings, phulkari cloth & marigold garlands
function punjabBazaar(S, night) {
  const g = new THREE.Group();
  const W = S.w * K, D = S.d * K, cx = S.x * K, fz = S.y * K, cz = fz - D / 2;
  const H1 = 1.25, H2 = 0.85;
  g.add(box(W, H1, D, mat(BRICK), cx, H1 / 2, cz));
  g.add(box(W * 0.96, H2, D * 0.88, mat("#eed8b4"), cx, H1 + H2 / 2, cz - 0.05));
  g.add(box(W + 0.08, 0.12, D + 0.08, mat(BRICK2), cx, H1 + H2 + 0.06, cz));
  const n = 5;
  const awCols = ["#d63c32", "#1e7c54", "#e49c24", "#9e2e56", "#2b6ca3"];
  for (let i = 0; i < n; i++) {
    const x = cx - W / 2 + ((i + 0.5) * W) / n;
    // Upstairs carved wooden jharokha or shuttered window
    if (i % 2 === 1) {
      g.add(box(0.46, 0.46, 0.22, mat(TEAK), x, H1 + H2 * 0.52, fz + 0.06));
      g.add(dome(0.22, mat(TEAK), x, H1 + H2 * 0.52 + 0.23, fz + 0.06, 6));
    } else {
      const wm = night ? glowMat("#ffd06a") : mat(TEAK);
      g.add(box(0.26, 0.36, 0.06, wm, x, H1 + H2 * 0.52, fz + 0.01, { cast: false }));
    }
    // Downstairs open dukan alcove, colourful shamiana awning, marigold toran, brass pots & phulkari rolls
    g.add(box(W / n - 0.16, 0.86, 0.06, mat("#381e12"), x, 0.48, fz + 0.02, { cast: false }));
    const aw = box(W / n - 0.04, 0.05, 0.58, mat(awCols[i % awCols.length]), x, 1.06, fz + 0.28);
    aw.rotation.x = 0.26;
    g.add(aw);
    // Marigold garland spheres along awning edge
    for (const gx of [-0.24, -0.08, 0.08, 0.24]) {
      g.add(ball(0.055, mat(gx > 0 ? "#ffa418" : "#ffd428"), x + gx, 0.96, fz + 0.54, 0, { cast: false }));
    }
    // Wooden takht counter with colorful phulkari cloth bolts & brass degchis
    g.add(box(W / n - 0.18, 0.28, 0.34, mat(TEAK), x, 0.14, fz + 0.32));
    g.add(cyl(0.08, 0.08, 0.26, 6, mat(awCols[(i + 2) % awCols.length]), x - 0.16, 0.35, fz + 0.32));
    g.add(ball(0.11, mat("#dfa836"), x + 0.14, 0.37, fz + 0.32, 1));
  }
  const s = label("Anarkali Bazaar", { h: 0.32 }); s.position.set(cx, H1 + H2 + 0.36, fz + 0.25); g.add(s);
  if (night) g.add(glow(W * 1.15, cx, 1.0, fz + 0.55, 0.48));
  return g;
}

// Open-Air Punjabi Dhaba Tandoor: raised brick chabutra, sloped bamboo chhappar roof, glowing sunken clay tandoor pit, brass degchis & charpais!
function punjabTandoorDhaba(S, night) {
  const g = new THREE.Group();
  const W = S.w * K, D = S.d * K, cx = S.x * K, fz = S.y * K, cz = fz - D / 2;
  // Raised red-brick chabutra terrace
  g.add(box(W, 0.24, D, mat(BRICK), cx, 0.12, cz));
  // Low mud-brick back wall with spice shelves
  g.add(box(W * 0.92, 0.95, 0.16, mat("#c06c48"), cx, 0.24 + 0.47, fz - D + 0.12));
  // 4 bamboo/teak corner pillars holding a sloped golden thatch chhappar roof
  for (const [dx, dz] of [[-W * 0.44, -D * 0.85], [W * 0.44, -D * 0.85], [-W * 0.44, -0.08], [W * 0.44, -0.08]]) {
    g.add(cyl(0.055, 0.065, 1.55, 6, mat(TEAK), cx + dx, 0.24 + 0.77, fz + dz));
  }
  const roof = box(W + 0.28, 0.12, D + 0.34, mat(THATCH), cx, 1.84, cz);
  roof.rotation.x = 0.14;
  g.add(roof);
  // Bamboo rafters across the chhappar
  for (let i = -2; i <= 2; i++) {
    const b = box(0.05, 0.05, D + 0.38, mat("#9e7432"), cx + i * 0.45, 1.9, cz);
    b.rotation.x = 0.14;
    g.add(b);
  }
  // Sunken cylindrical mud-clay Tandoor oven glowing with live fire!
  const tx = cx - W * 0.24, tz = fz - 0.32;
  g.add(cyl(0.36, 0.42, 0.52, 12, mat("#b8643e"), tx, 0.46, tz));
  g.add(cyl(0.26, 0.26, 0.06, 10, mat("#261008"), tx, 0.71, tz, { cast: false }));
  const fire = live(ball(0.16, glowMat("#ff8c2a"), tx, 0.74, tz, 0, { cast: false }));
  fire.userData.fire = true;
  g.add(fire);
  g.add(glow(1.25, tx, 0.85, tz + 0.1, night ? 0.85 : 0.55));
  // Brass degchi cauldrons & stack of hot naans on a wooden takht
  g.add(box(0.88, 0.34, 0.42, mat(TEAK), cx + 0.42, 0.41, fz - 0.36));
  g.add(ball(0.16, mat("#e0aa38"), cx + 0.18, 0.7, fz - 0.36, 1));
  for (let i = 0; i < 4; i++) {
    const nb = ball(0.1, mat("#e6ac4c"), cx + 0.52 + (i % 2) * 0.16, 0.62 + Math.floor(i / 2) * 0.06, fz - 0.36);
    nb.scale.y = 0.3;
    g.add(nb);
  }
  // Rising tandoor smoke
  const smoke = live(new THREE.Group());
  smoke.userData.smoke = { x: tx, y: 1.98, z: tz };
  for (let i = 0; i < 4; i++) smoke.add(ball(0.13, new THREE.MeshLambertMaterial({ color: "#ece4da", transparent: true, opacity: 0.48, flatShading: true }), 0, 0, 0, 0, { cast: false }));
  g.add(smoke);
  // Two roadside dhaba charpais out front
  g.add(charpai(cx - 0.88, fz + 0.38, 0.08, "#e6cb96"));
  g.add(charpai(cx + 0.88, fz + 0.38, -0.08, "#d44634"));
  const s = label("Dhaba Tandoor", { h: 0.32 }); s.position.set(cx, 2.22, fz + 0.1); g.add(s);
  return g;
}

// Cotton & Grain Mandi: fluffy white cotton bales, golden sarson sacks & tall hanging brass balance scale (tarazu)
function punjabMandi(x, y) {
  const g = new THREE.Group();
  const X = x * K, Z = y * K;
  g.add(box(1.75, 0.18, 1.15, mat(BRICK), X, 0.09, Z - 0.35));
  for (const [dx, dz] of [[-0.76, 0.14], [0.76, 0.14], [-0.76, -0.82], [0.76, -0.82]]) {
    g.add(cyl(0.045, 0.05, 1.48, 5, mat(TEAK), X + dx, 0.82, Z + dz));
  }
  g.add(box(1.82, 0.08, 1.22, mat(THATCH), X, 1.56, Z - 0.35));
  // Fluffy white Kapas cotton bales tied with jute + golden sarson sacks
  [[-0.45, -0.45, "#fcfaf2"], [-0.1, -0.5, "#ffffff"], [0.28, -0.42, "#e8be42"], [-0.28, -0.1, "#fcfaf2"], [0.12, -0.12, "#d8a84e"]].forEach(([dx, dz, col]) => {
    const b = ball(0.22, mat(col), X + dx, 0.35, Z + dz, 1);
    b.scale.set(1.15, 0.95, 0.95);
    g.add(b);
  });
  // Tall brass Mandi balance beam scale (tarazu)
  g.add(cyl(0.035, 0.045, 1.15, 5, mat(TEAK), X + 0.62, 0.72, Z + 0.08));
  g.add(box(0.56, 0.04, 0.04, mat("#e2b03c"), X + 0.62, 1.26, Z + 0.08));
  for (const sx of [-0.24, 0.24]) {
    g.add(cyl(0.01, 0.01, 0.34, 4, mat("#c89830"), X + 0.62 + sx, 1.08, Z + 0.08));
    g.add(cyl(0.11, 0.08, 0.04, 8, mat("#e2b03c"), X + 0.62 + sx, 0.9, Z + 0.08));
  }
  const s = label("Kapas & Grain Mandi", { h: 0.28 }); s.position.set(X, 1.88, Z + 0.12); g.add(s);
  return g;
}

// Open-air bamboo & thatch Lohar Forge with clay furnace & wooden tonga wheels
function punjabLohar(S, night) {
  const g = new THREE.Group();
  const W = S.w * K, D = S.d * K, cx = S.x * K, fz = S.y * K, cz = fz - D / 2;
  for (const [dx, dz] of [[-W * 0.44, -D + 0.1], [W * 0.44, -D + 0.1], [-W * 0.44, -0.05], [W * 0.44, -0.05]]) {
    g.add(cyl(0.05, 0.06, 1.5, 5, mat(TEAK), cx + dx, 0.75, fz + dz));
  }
  const roof = box(W + 0.25, 0.1, D + 0.25, mat(THATCH), cx, 1.52, cz);
  roof.rotation.x = 0.12;
  g.add(roof);
  // Mud-clay bhatti hearth + glowing coals
  g.add(cyl(0.38, 0.46, 0.48, 8, mat("#9e6242"), cx - 0.42, 0.24, fz - D + 0.45));
  const fire = live(ball(0.15, glowMat("#ff7a24"), cx - 0.42, 0.55, fz - D + 0.45, 0, { cast: false }));
  fire.userData.fire = true;
  g.add(fire);
  g.add(glow(1.2, cx - 0.42, 0.7, fz - D + 0.6, night ? 0.85 : 0.48));
  // Iron anvil + spare spoked wooden tonga wheel leaning on post
  g.add(box(0.36, 0.24, 0.18, mat("#36383e"), cx + 0.25, 0.42, fz - 0.45));
  g.add(cyl(0.14, 0.17, 0.3, 6, mat(TEAK), cx + 0.25, 0.15, fz - 0.45));
  const wh = mesh(new THREE.TorusGeometry(0.32, 0.04, 5, 10), mat("#8c2e20"), cx + W * 0.42, 0.34, fz - 0.2);
  wh.rotation.y = 0.5;
  g.add(wh);
  return g;
}

// Pillared Brick Verandah Maktab with open arched colonnade & woven chatai mats
function punjabMaktab(S, night) {
  const g = new THREE.Group();
  const W = S.w * K, D = S.d * K, cx = S.x * K, fz = S.y * K;
  const H = 1.22;
  g.add(box(W, 0.2, D + 0.35, mat(BRICK2), cx, 0.1, fz - D / 2 + 0.12));
  // Inner classroom wall set back behind a deep shaded verandah
  g.add(box(W * 0.94, H, D * 0.54, mat(BRICK), cx, 0.2 + H / 2, fz - D * 0.72));
  windowsRow(g, cx, fz - D * 0.45, W * 0.86, 0.2 + H * 0.55, 3, night);
  // 5 white-trimmed brick verandah pillars along the front + flat jaali roof
  for (let i = 0; i < 5; i++) {
    const px = cx - W * 0.42 + (i * W * 0.84) / 4;
    g.add(box(0.13, H, 0.13, mat(MARBLE), px, 0.2 + H / 2, fz + 0.1));
  }
  g.add(box(W + 0.12, 0.14, D + 0.36, mat(BRICK), cx, 0.2 + H + 0.07, fz - D / 2 + 0.12));
  // Woven golden reed mats (chatai) & small wooden Quran rehal stands on the verandah
  for (const dx of [-0.62, 0, 0.62]) {
    g.add(box(0.46, 0.02, 0.34, mat("#e2c278"), cx + dx, 0.21, fz - 0.16, { cast: false }));
    g.add(box(0.14, 0.1, 0.1, mat(TEAK), cx + dx, 0.26, fz - 0.22));
  }
  const s = label("Verandah Maktab", { h: 0.3 }); s.position.set(cx, 0.2 + H + 0.38, fz + 0.22); g.add(s);
  if (night) g.add(glow(W * 1.2, cx, 0.9, fz + 0.25, 0.45));
  return g;
}

function punjabHaveli(S, night) {
  const g = punjabHouse(S, { floors: 2, h: 90, brick: BRICK, upper: "#f5e3c2", wins: 4, night, jharokha: true });
  const cx = S.x * K, fz = S.y * K, W = S.w * K;
  // Walled Mughal Charbagh garden forecourt with chhatri corner turrets & central marble fountain!
  g.add(box(W + 1.4, 0.55, 0.14, mat(BRICK2), cx, 0.27, fz + 1.55));
  for (const dx of [-0.6, 0.6]) {
    g.add(box(0.24, 1.15, 0.24, mat(BRICK), cx + dx, 0.57, fz + 1.55));
    g.add(dome(0.18, mat(MARBLE), cx + dx, 1.15, fz + 1.55, 8));
  }
  g.add(cyl(0.32, 0.36, 0.26, 8, mat(MARBLE), cx, 0.13, fz + 0.85));
  g.add(cyl(0.24, 0.24, 0.03, 8, mat("#3c96b8"), cx, 0.27, fz + 0.85, { cast: false }));
  const s = label("Bari Haveli & Bagh", { h: 0.32 }); s.position.set(cx, 1.52, fz + 1.6); g.add(s);
  return g;
}

// 3D South Asian Humped Zebu Bullock (Bail) with prominent shoulder hump, dewlap & curved horns!
function zebuBullock(color = "#efe6d4", hornC = "#46382c") {
  const g = new THREE.Group();
  const c = mat(color), d = mat(hornC);
  for (const [lx, lz] of [[-0.32, 0.13], [-0.32, -0.13], [0.32, 0.13], [0.32, -0.13]]) {
    g.add(box(0.1, 0.56, 0.1, c, lx, 0.28, lz));
    g.add(box(0.11, 0.07, 0.11, d, lx, 0.035, lz));
  }
  g.add(box(0.95, 0.44, 0.44, c, 0, 0.72, 0));
  // Characteristic Punjabi Zebu hump (kohan) above the shoulders!
  g.add(ball(0.21, c, 0.26, 1.02, 0, 1));
  // Head & curved horns
  g.add(box(0.32, 0.26, 0.26, c, 0.58, 0.82, 0));
  for (const hz of [-0.13, 0.13]) {
    const hn = cyl(0.02, 0.045, 0.3, 5, d, 0.58, 1.06, hz * 1.35);
    hn.rotation.x = hz > 0 ? 0.38 : -0.38;
    g.add(hn);
  }
  // Brass neck collar
  g.add(box(0.08, 0.36, 0.34, mat("#d83c2e"), 0.42, 0.76, 0));
  return g;
}

// Persian-Wheel Well (Khooh) with wooden harat wheel, clay water pots & patient Zebu Bullock!
function punjabKhooh(x, y) {
  const g = new THREE.Group();
  const X = x * K, Z = y * K;
  g.add(cyl(0.74, 0.8, 0.56, 12, mat(BRICK), X, 0.28, Z));
  g.add(cyl(0.58, 0.58, 0.04, 12, mat("#3a8cb4"), X, 0.54, Z, { cast: false }));
  for (const dx of [-0.68, 0.68]) g.add(box(0.1, 1.4, 0.1, mat(TEAK), X + dx, 0.92, Z));
  g.add(box(1.54, 0.1, 0.1, mat(TEAK), X, 1.58, Z));
  const wheel = mesh(new THREE.TorusGeometry(0.4, 0.045, 5, 12), mat(TEAK), X, 1.26, Z);
  g.add(wheel);
  // Clay tind water pots around the wheel + brick water trough
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    g.add(ball(0.075, mat("#b85838"), X + Math.cos(a) * 0.4, 1.26 + Math.sin(a) * 0.4, Z + 0.06, 0));
  }
  g.add(box(0.95, 0.24, 0.36, mat(BRICK2), X - 0.95, 0.12, Z + 0.2));
  g.add(box(0.82, 0.03, 0.24, mat("#4aa0c4"), X - 0.95, 0.25, Z + 0.2, { cast: false }));
  // Humped Zebu Bullock standing beside the drive beam!
  const ox = zebuBullock("#f2ead8");
  ox.position.set(X + 1.18, 0, Z - 0.15);
  ox.rotation.y = -0.6;
  g.add(ox);
  const s = label("Persian-Wheel Khooh", { h: 0.28 }); s.position.set(X, 1.88, Z + 0.1); g.add(s);
  return g;
}

// 3D Brick-Lined Punjab Irrigation Canal (Nehr) + Arched Mughal Brick Footbridge + Warabandi Sluice Gate!
function punjabCanal(canalX, bridgeY, fieldY) {
  const g = new THREE.Group();
  const X = canalX * K, BZ = bridgeY * K, FZ = fieldY * K;
  // Raised brick embankments lining the canal north and south of the bridge
  for (const dx of [-0.46, 0.46]) {
    g.add(box(0.14, 0.22, 11.2, mat(BRICK), X + dx, 0.11, BZ - 6.2));
    g.add(box(0.14, 0.22, 5.2, mat(BRICK), X + dx, 0.11, BZ + 3.2));
  }
  // Arched red-brick Mughal canal bridge at bridgeY (walkable across!)
  g.add(box(1.36, 0.18, 1.15, mat("#c68666"), X, 0.12, BZ));
  for (const dz of [-0.56, 0.56]) {
    g.add(box(1.4, 0.48, 0.12, mat(BRICK), X, 0.34, BZ + dz));
    g.add(box(1.44, 0.08, 0.16, mat(MARBLE), X, 0.6, BZ + dz));
    for (const px of [-0.66, 0, 0.66]) g.add(box(0.16, 0.64, 0.16, mat(BRICK2), X + px, 0.38, BZ + dz));
  }
  // Wooden warabandi irrigation sluice gate feeding water into the player's sarson/cotton plot!
  g.add(box(0.14, 0.85, 0.68, mat(TEAK), X - 0.48, 0.42, FZ));
  const wh = mesh(new THREE.TorusGeometry(0.16, 0.03, 5, 10), mat("#d8a038"), X - 0.48, 0.92, FZ);
  wh.rotation.y = Math.PI / 2;
  g.add(wh);
  const s = label("Lahore Nehr (Canal)", { h: 0.28, bg: "#e8f7fc", fg: "#1e526e", border: "#3a8cb0" });
  s.position.set(X, 1.05, BZ - 0.65);
  g.add(s);
  return g;
}

function tongaCart(x, y) {
  const g = new THREE.Group();
  const X = x * K, Z = y * K;
  for (const dz of [-0.46, 0.46]) {
    const w = mesh(new THREE.TorusGeometry(0.38, 0.045, 5, 12), mat("#8c2a1e"), X, 0.4, Z + dz);
    g.add(w);
    g.add(cyl(0.06, 0.06, 0.1, 6, mat("#e0aa38"), X, 0.4, Z + dz));
  }
  g.add(box(0.95, 0.28, 0.82, mat("#9e3422"), X, 0.55, Z));
  g.add(box(0.88, 0.18, 0.76, mat("#efc048"), X, 0.74, Z));
  for (const [dx, dz] of [[-0.38, -0.34], [0.38, -0.34], [-0.38, 0.34], [0.38, 0.34]]) g.add(cyl(0.025, 0.025, 0.85, 5, mat(TEAK), X + dx, 1.15, Z + dz));
  g.add(box(1.05, 0.08, 0.9, mat("#f5ebd2"), X, 1.58, Z));
  g.add(box(1.08, 0.06, 0.92, mat("#c83e2b"), X, 1.52, Z));
  for (const dz of [-0.26, 0.26]) g.add(box(0.9, 0.05, 0.05, mat(TEAK), X + 0.85, 0.58, Z + dz));
  const h = horse("#8a4e28");
  h.position.set(X + 1.35, 0, Z);
  h.rotation.y = Math.PI / 2;
  h.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  g.add(h);
  return g;
}

/* ---------- distinct Ottoman vs Punjab flora ---------- */
function poplar(x, y, s = 1) {
  const g = new THREE.Group();
  g.add(cyl(0.05 * s, 0.07 * s, 0.6 * s, 5, mat("#7a5a3a"), x * K, 0.3 * s, y * K));
  const c = live(mesh(new THREE.CylinderGeometry(0.06 * s, 0.32 * s, 2.6 * s, 7), mat("#6a9a48"), x * K, 1.8 * s, y * K));
  c.userData.sway = x;
  g.add(c);
  return g;
}
function cypress(x, y, s = 1) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.ConeGeometry(0.28 * s, 2.4 * s, 7), mat("#2f5a3a"), x * K, 1.3 * s, y * K));
  g.add(cyl(0.04 * s, 0.05 * s, 0.3 * s, 5, mat("#6a4a2a"), x * K, 0.15 * s, y * K));
  return g;
}
function plane(x, y, s = 1) {
  const g = new THREE.Group();
  g.add(cyl(0.12 * s, 0.18 * s, 1.4 * s, 6, mat("#8a7a62"), x * K, 0.7 * s, y * K));
  const crown = live(new THREE.Group());
  crown.position.set(x * K, 1.8 * s, y * K);
  crown.userData.sway = y;
  crown.add(ball(0.8 * s, mat("#5f9442"), 0, 0, 0, 1));
  crown.add(ball(0.55 * s, mat("#76a852"), 0.45 * s, 0.25 * s, 0.1, 1));
  crown.add(ball(0.5 * s, mat("#5a8a3e"), -0.45 * s, 0.1, -0.2, 1));
  g.add(crown);
  return g;
}

// Punjabi Mango Tree (Aam da boota): lush dark-emerald dome dotted with golden-orange mangoes!
function mangoTree(x, y, s = 1) {
  const g = new THREE.Group();
  g.add(cyl(0.13 * s, 0.2 * s, 1.25 * s, 6, mat("#5e3e24"), x * K, 0.62 * s, y * K));
  const crown = live(new THREE.Group());
  crown.position.set(x * K, 1.72 * s, y * K);
  crown.userData.sway = x + y;
  crown.add(ball(0.92 * s, mat("#2e6e2c"), 0, 0, 0, 1));
  crown.add(ball(0.65 * s, mat("#3b7e34"), 0.48 * s, 0.12 * s, 0.2 * s, 1));
  crown.add(ball(0.62 * s, mat("#357430"), -0.46 * s, 0.08 * s, -0.18 * s, 1));
  // Golden ripe mangoes hanging around the canopy
  for (let i = 0; i < 7; i++) {
    const a = (i * Math.PI * 2) / 7;
    const m = ball(0.085 * s, mat("#ffb01e"), Math.cos(a) * 0.76 * s, -0.16 * s + (i % 2) * 0.22 * s, Math.sin(a) * 0.72 * s, 0, { cast: false });
    m.scale.y = 1.3;
    crown.add(m);
  }
  g.add(crown);
  return g;
}

// Punjabi Date / Khajoor Palm: tall gently-leaning trunk with 7 radiating palm fronds!
function palmTree(x, y, s = 1) {
  const g = new THREE.Group();
  const X = x * K, Z = y * K;
  for (let i = 0; i < 5; i++) {
    g.add(cyl((0.13 - i * 0.012) * s, (0.15 - i * 0.012) * s, 0.56 * s, 6, mat(i % 2 ? "#7a5838" : "#6a4a2e"), X + i * 0.03 * s, (0.28 + i * 0.52) * s, Z));
  }
  const top = live(new THREE.Group());
  top.position.set(X + 0.14 * s, 2.68 * s, Z);
  top.userData.sway = x;
  for (let i = 0; i < 7; i++) {
    const f = new THREE.Group();
    f.rotation.y = (i * Math.PI * 2) / 7;
    const leaf = box(0.95 * s, 0.04 * s, 0.22 * s, mat(i % 2 ? "#4a8e38" : "#3d7c2e"), 0.46 * s, -0.06 * s, 0);
    leaf.rotation.z = -0.34;
    f.add(leaf);
    top.add(f);
  }
  // Golden date clusters beneath fronds
  top.add(ball(0.11 * s, mat("#dfa028"), 0.12 * s, -0.16 * s, 0.1 * s, 0, { cast: false }));
  top.add(ball(0.11 * s, mat("#dfa028"), -0.12 * s, -0.16 * s, -0.1 * s, 0, { cast: false }));
  g.add(top);
  return g;
}

// Punjabi Sugarcane Clump (Ganna): tall swaying green stalks with leafy tops beside the canal
function sugarcaneClump(x, y, s = 1) {
  const g = live(new THREE.Group());
  g.position.set(x * K, 0, y * K);
  g.userData.sway = y;
  const offsets = [[-0.22, -0.16], [0, -0.2], [0.22, -0.12], [-0.15, 0.12], [0.14, 0.16], [0, 0]];
  offsets.forEach(([dx, dz], i) => {
    const h = (1.15 + (i % 3) * 0.18) * s;
    g.add(cyl(0.03, 0.038, h, 5, mat(i % 2 ? "#6aa842" : "#7cb84c"), dx * s, h / 2, dz * s));
    const leaf = mesh(new THREE.ConeGeometry(0.16 * s, 0.42 * s, 4), mat("#4d8c34"), dx * s, h + 0.14 * s, dz * s);
    g.add(leaf);
  });
  return g;
}

function bush(x, y, s = 1, c = "#6a9a4a") {
  const g = new THREE.Group();
  const X = x * K, Z = y * K;
  g.add(ball(0.24 * s, mat(c), X - 0.14 * s, 0.18 * s, Z));
  g.add(ball(0.28 * s, mat(c), X + 0.12 * s, 0.22 * s, Z - 0.05));
  return g;
}
function lamp(x, y, night, punjab = false) {
  const g = new THREE.Group();
  const X = x * K, Z = y * K;
  g.add(cyl(0.04, 0.06, 1.8, 5, mat(punjab ? "#6a3a22" : "#3a3a3a"), X, 0.9, Z));
  g.add(box(0.22, 0.28, 0.22, night ? glowMat("#ffd27a") : mat("#d8c070"), X, 1.95, Z));
  if (punjab) g.add(dome(0.16, mat("#b4563e"), X, 2.1, Z, 6));
  else g.add(mesh(new THREE.ConeGeometry(0.19, 0.2, 6), mat("#3a3a3a"), X, 2.18, Z));
  if (night) g.add(glow(2.4, X, 1.9, Z, 0.9));
  return g;
}

/* ---------- crop beds ---------- */
const CROP_COLOR = {
  wheat:    { green: "#7aa84a", ripe: "#e0b84a" },
  chickpea: { green: "#6a9a4a", ripe: "#c8b070" },
  onion:    { green: "#5a9a4a", ripe: "#9a6aa0" },
};
const PUNJAB_CROP_COLOR = {
  wheat:    { green: "#7aa84a", ripe: "#e6be44" },
  chickpea: { green: "#4e8e46", ripe: "#f7f5ee" },
  onion:    { green: "#68a644", ripe: "#f2c818" },
};
function bed(B, i, n, crop, stage, punjab = false) {
  const g = new THREE.Group();
  const w = (B.x1 - B.x0) / n;
  const x0 = (B.x0 + i * w + 14) * K, x1 = (B.x0 + (i + 1) * w - 14) * K;
  const z0 = (B.y0 + 10) * K, z1 = (B.y1 - 10) * K;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, W = x1 - x0, D = z1 - z0;
  g.add(box(W, 0.1, D, mat(stage === "spoiled" ? "#6a5440" : "#7a5434"), cx, 0.05, cz, { cast: false }));
  for (let r = 0; r < 4; r++) g.add(box(W - 0.1, 0.05, 0.08, mat("#5e3e26"), cx, 0.12, z0 + ((r + 0.5) * D) / 4, { cast: false }));
  if (!crop || stage === "empty") return g;
  const palette = punjab ? PUNJAB_CROP_COLOR : CROP_COLOR;
  const C = palette[crop] || CROP_COLOR.wheat;
  const h = stage === "sprout" ? 0.15 : stage === "growing" ? 0.42 : stage === "spoiled" ? 0.12 : 0.6;
  const col = stage === "ripe" ? C.ripe : stage === "late" ? "#a8884a" : stage === "spoiled" ? "#5a4a34" : C.green;
  for (let r = 0; r < 4; r++) {
    for (let k = 0; k < 6; k++) {
      const x = x0 + 0.12 + (k * (W - 0.24)) / 5, z = z0 + ((r + 0.5) * D) / 4;
      if (crop === "wheat" || stage === "sprout") g.add(mesh(new THREE.ConeGeometry(0.06 + h * 0.08, h, 4), mat(col), x, 0.1 + h / 2, z));
      else { const b = ball(0.06 + h * 0.18, mat(col), x, 0.12 + h * 0.2, z); b.scale.y = 0.8; g.add(b); }
    }
  }
  return g;
}

/* ---------- people and horses ---------- */
export const PEOPLE_LOOK = {
  man: { robe: "#3e5a8a", robeD: "#2e4670", head: "#e8d8bc", hat: "fez", cloth: "#c8a060" },
  woman: { robe: "#7a3a4a", robeD: "#5e2a38", head: "#7a3a4a", hat: "scarf" },
  muhtar: { robe: "#4a3a5a", robeD: "#382a46", head: "#e8d8bc", hat: "turban" },
  imam: { robe: "#e8e2d2", robeD: "#c8c0b0", head: "#e8d8bc", hat: "turban" },
  baker: { robe: "#e8dcc4", robeD: "#c8b89a", head: "#e8d8bc", hat: "fez" },
  cloth: { robe: "#2f6a5a", robeD: "#235246", head: "#e8d8bc", hat: "fez" },
  grain: { robe: "#8a6a3a", robeD: "#6a502a", head: "#e8d8bc", hat: "fez" },
  khanci: { robe: "#6a4a3a", robeD: "#523a2c", head: "#e8d8bc", hat: "turban" },
  horse: { robe: "#5a4a3a", robeD: "#463a2c", head: "#e8d8bc", hat: "fez" },
  smith: { robe: "#4a4a4a", robeD: "#363636", head: "#e8d8bc", hat: "fez", cloth: "#6a4a2a" },
  teacher: { robe: "#3a4a6a", robeD: "#2a3854", head: "#e8d8bc", hat: "turban" },
  midwife: { robe: "#3a6a5a", robeD: "#2a5246", head: "#3a6a5a", hat: "scarf" },
  widow: { robe: "#4a4a5a", robeD: "#3a3a48", head: "#4a4a5a", hat: "scarf" },
  farmer: { robe: "#8a7a5a", robeD: "#6a5e44", head: "#e8d8bc", hat: "fez" },
  rival: { robe: "#6a2a2a", robeD: "#521e1e", head: "#e8d8bc", hat: "fez", cloth: "#d8b050" },
  spouseW: { robe: "#2f6a7a", robeD: "#245460", head: "#2f6a7a", hat: "scarf" },
  spouseM: { robe: "#5a4a2a", robeD: "#463a20", head: "#e8d8bc", hat: "fez" },
};
export const PUNJAB_LOOK = {
  man: { robe: "#f2ead8", robeD: "#5c3c24", head: "#d8b892", hat: "pagri", hatC: "#e8a838", cloth: "#7a4a2a" },
  woman: { robe: "#1f6f50", robeD: "#c88a2e", head: "#c88a2e", hat: "scarf" },
  muhtar: { robe: "#f5efe0", robeD: "#7a5228", head: "#d8b892", hat: "pagri", hatC: "#ffffff", cloth: "#c89a38" },
  imam: { robe: "#f4f0e6", robeD: "#d8d0c0", head: "#d8b892", hat: "turban" },
  baker: { robe: "#e4ceb0", robeD: "#b89a72", head: "#d8b892", hat: "pagri", hatC: "#c85a38" },
  cloth: { robe: "#2a6254", robeD: "#1e4a3e", head: "#d8b892", hat: "pagri", hatC: "#e8c058" },
  grain: { robe: "#d8c49e", robeD: "#8a6838", head: "#d8b892", hat: "pagri", hatC: "#f0e6d0" },
  khanci: { robe: "#6e4e36", robeD: "#4e3624", head: "#d8b892", hat: "pagri", hatC: "#b84430" },
  horse: { robe: "#5a4632", robeD: "#3e3022", head: "#d8b892", hat: "pagri", hatC: "#d8942e" },
  smith: { robe: "#524840", robeD: "#38302a", head: "#d8b892", hat: "pagri", hatC: "#8a5a36", cloth: "#5a3a20" },
  teacher: { robe: "#e8e4d8", robeD: "#4a5c74", head: "#d8b892", hat: "turban" },
  midwife: { robe: "#8a3648", robeD: "#682636", head: "#d8a038", hat: "scarf" },
  widow: { robe: "#4e5668", robeD: "#38404e", head: "#4e5668", hat: "scarf" },
  farmer: { robe: "#dfd2b4", robeD: "#8c744c", head: "#d8b892", hat: "pagri", hatC: "#5a8e46" },
  rival: { robe: "#74262a", robeD: "#52181c", head: "#d8b892", hat: "pagri", hatC: "#e8b840", cloth: "#e8b840" },
  spouseW: { robe: "#a8384b", robeD: "#d89e36", head: "#a8384b", hat: "scarf" },
  spouseM: { robe: "#efe6d0", robeD: "#3a5a46", head: "#d8b892", hat: "pagri", hatC: "#2f6f50" },
};
export const FOLK = [
  { robe: "#c9a47a", robeD: "#a8845a", head: "#e8d8bc", hat: "fez" },
  { robe: "#5a4a8a", robeD: "#463870", head: "#5a4a8a", hat: "scarf" },
  { robe: "#e8e0d0", robeD: "#c8c0b0", head: "#e8d8bc", hat: "turban" },
  { robe: "#a8443a", robeD: "#8a342a", head: "#a8443a", hat: "scarf" },
  { robe: "#3a6ab0", robeD: "#2a5090", head: "#e8d8bc", hat: "fez" },
  { robe: "#6a7a4a", robeD: "#4e5a36", head: "#6a7a4a", hat: "scarf" },
];
export const PUNJAB_FOLK = [
  { robe: "#f2ead8", robeD: "#8a5a32", head: "#d8b892", hat: "pagri", hatC: "#e8a838" },
  { robe: "#2a7a5a", robeD: "#d8a438", head: "#2a7a5a", hat: "scarf" },
  { robe: "#efe4cc", robeD: "#3a5a78", head: "#d8b892", hat: "pagri", hatC: "#c84632" },
  { robe: "#b84452", robeD: "#8a2e3a", head: "#e0b040", hat: "scarf" },
  { robe: "#e2d4b8", robeD: "#5a6e3e", head: "#d8b892", hat: "pagri", hatC: "#f4efe4" },
  { robe: "#6a4a84", robeD: "#4e3464", head: "#6a4a84", hat: "scarf" },
];

function person(look, ghost) {
  const M = (c) => ghost || mat(c);
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const feet = [-0.1, 0.1].map((x) => { const f = box(0.11, 0.07, 0.2, M("#3a2618"), x, 0.035, 0.02, { cast: false }); root.add(f); return f; });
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
  if (look.hat === "fez") body.add(cyl(0.1, 0.13, 0.17, 8, M("#b8282a"), 0, 1.16, 0));
  else if (look.hat === "pagri") {
    const hc = look.hatC || "#e8a838";
    const t = ball(0.19, M(hc), 0, 1.11, 0, 1); t.scale.y = 0.68; body.add(t);
    body.add(mesh(new THREE.ConeGeometry(0.08, 0.18, 5), M(hc), 0, 1.27, 0.05));
  }
  else if (look.hat === "turban") { const t = ball(0.17, M("#f4efe4"), 0, 1.1, 0, 1); t.scale.y = 0.6; body.add(t); }
  else if (look.hat === "scarf") body.add(cyl(0.19, 0.28, 0.32, 8, M(look.robeD), 0, 0.86, -0.02));
  if (look.cloth) body.add(box(0.36, 0.12, 0.3, M(look.cloth), 0, 0.5, 0.02));
  if (!ghost) body.add(mesh(new THREE.CircleGeometry(0.09, 10), mat("#fff4dc", { emissive: "#fff4dc", emissiveIntensity: 0.5, transparent: true, opacity: 0.8 }), 0, 0.97, 0.16, { cast: false }));
  if (ghost) root.traverse((o) => { if (o.isMesh) o.castShadow = false; });
  return { root, body, arms, feet };
}

function turnTo(obj, dir, k = 0.25) {
  if (!dir || !(dir.x || dir.y)) return;
  const want = Math.atan2(dir.x, dir.y);
  let d = want - obj.rotation.y;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  obj.rotation.y += d * k;
}
function posePerson(p, { x, y, dir, phase, moving }, scale, lift = 0) {
  p.root.position.set(x * K, lift, y * K);
  p.root.scale.setScalar(scale);
  turnTo(p.root, dir);
  const sw = moving && !lift ? Math.sin(phase) : 0;
  p.body.position.y = moving ? Math.abs(Math.cos(phase)) * 0.05 : 0;
  p.arms[0].rotation.x = sw * 0.6;
  p.arms[1].rotation.x = -sw * 0.6;
  p.feet.forEach((f) => { f.visible = !lift; });
  p.feet[0].position.z = 0.02 + sw * 0.14;
  p.feet[1].position.z = 0.02 - sw * 0.14;
  p.feet[0].position.y = 0.035 + Math.max(0, sw) * 0.05;
  p.feet[1].position.y = 0.035 + Math.max(0, -sw) * 0.05;
}

function horse(color = "#7a4a2a") {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const c = mat(color), d = mat("#3a2418");
  const legs = [[-0.36, 0.13], [-0.36, -0.13], [0.34, 0.13], [0.34, -0.13]].map(([x, z]) => {
    const l = new THREE.Group();
    l.position.set(x, 0.72, z);
    l.add(box(0.1, 0.72, 0.1, c, 0, -0.36, 0));
    l.add(box(0.12, 0.08, 0.12, d, 0, -0.7, 0));
    root.add(l);
    return l;
  });
  body.add(box(1.0, 0.38, 0.38, c, 0, 0.9, 0));
  const neck = box(0.18, 0.55, 0.2, c, 0.55, 1.18, 0);
  neck.rotation.z = -0.55;
  body.add(neck);
  const head = box(0.38, 0.17, 0.18, c, 0.8, 1.42, 0);
  head.rotation.z = -0.35;
  body.add(head);
  const mane = box(0.06, 0.5, 0.06, d, 0.5, 1.28, 0);
  mane.rotation.z = -0.55;
  body.add(mane);
  const tail = box(0.07, 0.5, 0.07, d, -0.55, 0.78, 0);
  tail.rotation.z = 0.35;
  body.add(tail);
  const saddle = box(0.34, 0.07, 0.42, mat("#8a2a2a"), 0, 1.12, 0);
  body.add(saddle);
  root.userData = { legs, body, tail, saddle };
  root.rotation.y = -Math.PI / 2;
  const wrap = new THREE.Group();
  wrap.add(root);
  wrap.userData = root.userData;
  return wrap;
}

/* ---------- the ground, painted for each world's exact geography ---------- */
const G0 = { x: -900, y: -700, w: 4500, h: 3300, s: 0.36 };
function groundTexture(L, punjab = false) {
  const c = document.createElement("canvas");
  c.width = Math.round(G0.w * G0.s);
  c.height = Math.round(G0.h * G0.s);
  const g = c.getContext("2d");
  g.scale(G0.s, G0.s);
  g.translate(-G0.x, -G0.y);
  g.fillStyle = punjab ? "#7fa44c" : "#a9a56a";
  g.fillRect(G0.x, G0.y, G0.w, G0.h);
  let seed = 9;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 80; i++) {
    g.fillStyle = rnd() < 0.5 ? "rgba(96,144,62,.45)" : (punjab ? "rgba(186,202,86,.45)" : "rgba(196,178,118,.45)");
    g.beginPath();
    g.ellipse(G0.x + rnd() * G0.w, G0.y + rnd() * G0.h, 120 + rnd() * 260, 60 + rnd() * 120, rnd() * 3, 0, Math.PI * 2);
    g.fill();
  }
  // Surrounding outer farmland
  const fields = punjab
    ? [
        [-720, 120, 740, 480, "#efc928", false],
        [-720, 920, 740, 560, "#569444", true],
        [2620, 140, 880, 520, "#efc928", false],
        [2620, 740, 880, 460, "#569444", true],
        [2620, 1340, 880, 480, "#efc928", false],
        [200, 1780, 1100, 420, "#efc928", false],
        [1520, 1800, 1100, 400, "#569444", true],
      ]
    : [
        [-600, 200, 520, 380, "#d9bb62", false],
        [-600, 700, 520, 420, "#a8b45a", false],
        [2950, 200, 600, 420, "#d9bb62", false],
        [2950, 760, 600, 380, "#c9a85a", false],
        [200, 1820, 900, 380, "#d9bb62", false],
        [1500, 1850, 900, 360, "#a8b45a", false],
      ];
  for (const [x, y, w, h, col, cotton] of fields) {
    g.fillStyle = col;
    g.fillRect(x, y, w, h);
    g.strokeStyle = "rgba(90,74,32,.32)";
    g.lineWidth = 6;
    for (let k = y + 30; k < y + h; k += 40) {
      g.beginPath(); g.moveTo(x + 10, k); g.lineTo(x + w - 10, k); g.stroke();
      if (cotton) {
        g.fillStyle = "#f9f7f0";
        for (let cx = x + 28; cx < x + w - 20; cx += 42) { g.beginPath(); g.arc(cx, k, 7, 0, Math.PI * 2); g.fill(); }
      }
    }
  }
  for (let i = 0; i < 1600; i++) {
    g.fillStyle = rnd() < 0.5 ? "#7a8a48" : "#c4bc84";
    g.fillRect(G0.x + rnd() * G0.w, G0.y + rnd() * G0.h, 5, 5);
  }

  // Masjid courtyard / town square
  const Q = L.square;
  g.fillStyle = punjab ? "#bc5e44" : "#c9bc9a";
  g.beginPath(); g.roundRect(Q.x - 280, Q.y - 190, 560, 340, 32); g.fill();
  g.strokeStyle = punjab ? "rgba(248,242,228,.48)" : "rgba(140,120,90,.4)";
  g.lineWidth = 3;
  for (let x = Q.x - 260; x < Q.x + 270; x += 44) { g.beginPath(); g.moveTo(x, Q.y - 185); g.lineTo(x, Q.y + 145); g.stroke(); }
  if (punjab) {
    for (let y = Q.y - 170; y < Q.y + 145; y += 44) { g.beginPath(); g.moveTo(Q.x - 275, y); g.lineTo(Q.x + 275, y); g.stroke(); }
  }

  // Punjab-only Mughal Charbagh 4-parterre garden at Bari Haveli + circular brick Bohar Chowk!
  if (punjab && L.landmarks) {
    // Bohar Chowk brick circle
    const B = L.landmarks.banyan;
    if (B) {
      g.fillStyle = "#c27858";
      g.beginPath(); g.arc(B.x, B.y + 20, 200, 0, Math.PI * 2); g.fill();
      g.strokeStyle = "#8e422c"; g.lineWidth = 6; g.stroke();
    }
    // Bari Haveli 4-quadrant Mughal Charbagh garden
    g.fillStyle = "#c47c5c";
    g.beginPath(); g.roundRect(2045, 825, 330, 165, 16); g.fill();
    g.fillStyle = "#3f8c3c";
    for (const [gx, gy] of [[2062, 840], [2222, 840], [2062, 915], [2222, 915]]) {
      g.fillRect(gx, gy, 136, 60);
    }
    g.strokeStyle = "#52a8c8"; g.lineWidth = 10;
    g.beginPath(); g.moveTo(2210, 835); g.lineTo(2210, 982); g.moveTo(2055, 908); g.lineTo(2365, 908); g.stroke();
  }

  // Cobbled roads (Ottoman) vs Lahori brick-on-edge kharanja streets (Punjab)
  const road = (d, w) => {
    const p = new Path2D(d);
    g.lineCap = "round";
    g.lineJoin = "round";
    g.strokeStyle = punjab ? "#884630" : "#8f8462"; g.lineWidth = w + 16; g.stroke(p);
    g.strokeStyle = punjab ? "#c67e5e" : "#c2b593"; g.lineWidth = w; g.stroke(p);
    g.setLineDash([6, 22]);
    g.strokeStyle = "rgba(110,74,56,.45)"; g.lineWidth = w * 0.7; g.stroke(p);
    g.setLineDash([]);
  };
  L.roads.forEach(([d, w]) => road(d, w));

  // Crop plot soil
  const F = L.field;
  g.fillStyle = "#6e5236";
  g.beginPath(); g.roundRect(F.x0 - 14, F.y0 - 14, F.x1 - F.x0 + 28, F.y1 - F.y0 + 28, 20); g.fill();

  if (punjab && L.landmarks?.canalX) {
    // Straight brick-lined Punjab Irrigation Canal (Nehr) on the east + side khal channel feeding the plot!
    const cx = L.landmarks.canalX;
    const fy = (F.y0 + F.y1) / 2;
    // Side irrigation watercourse (khal) from canal into your plot
    g.strokeStyle = "#8e442e"; g.lineWidth = 26;
    g.beginPath(); g.moveTo(cx, fy); g.lineTo(F.x1 + 8, fy); g.stroke();
    g.strokeStyle = "#489ec2"; g.lineWidth = 14;
    g.beginPath(); g.moveTo(cx, fy); g.lineTo(F.x1 + 8, fy); g.stroke();
    // Main Lahore Nehr canal
    g.fillStyle = "#8e442e";
    g.fillRect(cx - 52, -700, 104, 3300);
    g.fillStyle = "#368cb2";
    g.fillRect(cx - 38, -700, 76, 3300);
    g.strokeStyle = "rgba(170,228,248,.65)";
    g.lineWidth = 5;
    g.setLineDash([42, 34]);
    for (const dx of [-16, 14]) {
      g.beginPath(); g.moveTo(cx + dx, -680); g.lineTo(cx + dx, 2550); g.stroke();
    }
    g.setLineDash([]);
    // Ravi River tributary glistening far to the south
    g.strokeStyle = "#3b82a6"; g.lineWidth = 96;
    g.beginPath(); g.moveTo(-900, 1710); g.bezierCurveTo(600, 1650, 1600, 1770, 3600, 1690); g.stroke();
  } else {
    g.strokeStyle = "#4c86a8"; g.lineWidth = 74; g.lineCap = "round";
    g.beginPath(); g.moveTo(-900, 1680); g.bezierCurveTo(600, 1600, 1600, 1760, 3600, 1660); g.stroke();
    g.strokeStyle = "#8ab8d0"; g.lineWidth = 32;
    g.beginPath(); g.moveTo(-900, 1676); g.bezierCurveTo(600, 1596, 1600, 1756, 3600, 1656); g.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/* ---------- merge still pieces to keep phones at 60fps ---------- */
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
    if (!geo.attributes.uv) geo.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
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

/* ---------- the whole 3D world ---------- */
export function createVillage(el, initialMap) {
  const renderer = new THREE.WebGLRenderer({ antialias: (window.devicePixelRatio || 1) < 2, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  el.appendChild(renderer.domElement);
  renderer.domElement.className = "wd-canvas";

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.5, 140);
  const hemi = new THREE.HemisphereLight("#fff", "#9a8a5a", 1.5);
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

  let groundKey = "";
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(G0.w * K, G0.h * K), new THREE.MeshLambertMaterial({ map: groundTexture(initialMap, false) }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.set((G0.x + G0.w / 2) * K, 0, (G0.y + G0.h / 2) * K);
  ground.receiveShadow = true;
  scene.add(ground);

  // 1) Ottoman Anatolia horizon: rolling foothills & snow/slate mountain peaks
  const hills = new THREE.Group();
  const hillM = [mat("#8a9a5a"), mat("#7a8a4e"), mat("#9aa466")];
  let ds = 3;
  const dr = () => { ds = (ds * 16807) % 2147483647; return ds / 2147483647; };
  const ring = [];
  for (let x = -700; x <= 3400; x += 420) { ring.push([x, -300 - dr() * 200, 1]); ring.push([x, 2350 + dr() * 250, 0.6]); }
  for (let y = 0; y <= 2100; y += 420) { ring.push([-700 - dr() * 200, y, 1]); ring.push([3550 + dr() * 200, y, 1]); }
  for (const [x, y, hk] of ring) {
    const d = mesh(new THREE.IcosahedronGeometry(1, 1), hillM[Math.floor(dr() * 3)], x * K, -0.3, y * K, { cast: false });
    d.scale.set(3 + dr() * 2.6, (1.2 + dr() * 1.8) * hk, 2.6 + dr() * 2);
    d.rotation.y = dr() * 3;
    hills.add(d);
  }
  for (let i = 0; i < 9; i++) {
    const m = mesh(new THREE.ConeGeometry(6 + dr() * 4, 7 + dr() * 5, 6), mat(i % 2 ? "#7a8aa8" : "#8a9ab4"), (-600 + i * 520) * K, 2.5, -2200 * K, { cast: false });
    hills.add(m);
  }
  bake(hills);
  scene.add(hills);

  // 2) Punjab (Old Lahore) horizon: flat fertile Five-Rivers alluvial plain (zero mountains!),
  // distant mango groves, palm clusters & distant Mughal dome silhouettes on the flat skyline!
  const plains = new THREE.Group();
  const grovePts = [
    [-450, -320], [180, -380], [820, -350], [1480, -400], [2120, -340], [2850, -320],
    [3180, 320], [3220, 960], [3160, 1540], [-520, 420], [-560, 1180], [650, 2240], [1950, 2260],
  ];
  grovePts.forEach(([gx, gy], idx) => {
    const X = gx * K, Z = gy * K;
    plains.add(cyl(0.14, 0.2, 1.3, 5, mat("#5e3e24"), X, 0.65, Z, { cast: false }));
    plains.add(ball(1.15 + (idx % 3) * 0.25, mat(idx % 2 ? "#357430" : "#448638"), X, 1.75, Z, 1, { cast: false }));
    if (idx % 2 === 0) {
      plains.add(cyl(0.1, 0.14, 2.6, 5, mat("#6e4e30"), X + 1.5, 1.3, Z + 0.4, { cast: false }));
      plains.add(ball(0.65, mat("#4c8e3a"), X + 1.5, 2.7, Z + 0.4, 1, { cast: false }));
    }
  });
  // Distant Lahore Fort / Mughal tomb dome silhouette on the northern horizon
  plains.add(box(4.2, 1.6, 1.6, mat("#b66a52"), 13.5, 0.8, -6.2, { cast: false }));
  plains.add(dome(1.05, mat("#efe8da"), 13.5, 1.6, -6.2, 10));
  for (const dx of [-2.2, 2.2]) plains.add(cyl(0.16, 0.2, 3.2, 6, mat("#b66a52"), 13.5 + dx, 1.6, -6.2, { cast: false }));
  bake(plains);
  plains.visible = false;
  scene.add(plains);

  /* buildings, crops, trees & landmarks */
  let town = null;
  let townKey = "";
  const animated = { fires: [], smokes: [], sways: [] };

  function setLayout(T) {
    const key = JSON.stringify(T);
    if (key === townKey) return;
    townKey = key;
    const punjab = T.setting === "punjab";
    const L = T.map || initialMap;

    // Toggle Anatolian mountains vs flat Punjab alluvial plains!
    hills.visible = !punjab;
    plains.visible = punjab;

    const gKey = `${punjab ? "punjab" : "ottoman"}:${JSON.stringify(L.roads)}:${JSON.stringify(L.field)}`;
    if (gKey !== groundKey) {
      groundKey = gKey;
      ground.material.map?.dispose();
      ground.material.map = groundTexture(L, punjab);
      ground.material.needsUpdate = true;
    }

    if (town) { scene.remove(town); disposeTree(town); }
    town = new THREE.Group();
    const { S, night } = T;

    town.add(punjab ? myPunjabHouse(S.house, T.house || 1, night) : myHouse(S.house, T.house || 1, night));
    town.add(punjab ? punjabMasjid(S.masjid, night) : masjid(S.masjid, night));
    town.add(punjab ? punjabHaveli(S.konak, night) : konak(S.konak, night));
    town.add(punjab ? punjabBazaar(S.bazaar, night) : bazaar(S.bazaar, night));
    town.add(punjab ? punjabMandi(S.grain.x, S.grain.y) : grainStall(S.grain.x, S.grain.y));
    town.add(punjab ? punjabTandoorDhaba(S.bakery, night) : bakery(S.bakery, night));
    town.add(punjab ? punjabLohar(S.smithy, night) : smithy(S.smithy, night));
    town.add(khan(S.khan, night, punjab));
    town.add(punjab ? punjabMaktab(S.mektep, night) : mektep(S.mektep, night));
    town.add(punjab ? punjabKhooh(S.fountain.x, S.fountain.y) : fountain(S.fountain.x, S.fountain.y));
    town.add(punjab ? punjabHouse(S.neighbour, { floors: 1, h: 66, brick: "#be6c4a", wins: 1, night, jharokha: false }) : townHouse(S.neighbour, { floors: 1, h: 66, stone: "#c4b090", wins: 1, night }));
    town.add(punjab ? punjabHouse(S.widow, { floors: 1, h: 62, brick: "#ae5e42", wins: 1, night, jharokha: false }) : townHouse(S.widow, { floors: 1, h: 62, stone: "#bfae8e", wins: 1, night }));

    // Unique Old Lahore landmarks: Lahori Darwaza city gate, Bohar Banyan Chowk, Wudu Hauz, Brick Nehr Canal & Bridge, and Zebu Bullock!
    if (punjab && L.landmarks) {
      if (L.landmarks.gate) town.add(lahoriGate(L.landmarks.gate.x, L.landmarks.gate.y, night));
      if (L.landmarks.banyan) town.add(banyanChowk(L.landmarks.banyan.x, L.landmarks.banyan.y, night));
      if (L.landmarks.hauz) town.add(wuduHauz(L.landmarks.hauz.x, L.landmarks.hauz.y));
      if (L.landmarks.canalX) town.add(punjabCanal(L.landmarks.canalX, L.landmarks.bridgeY, (L.field.y0 + L.field.y1) / 2));
      const farmOx = zebuBullock("#e8dec8");
      farmOx.position.set((S.neighbour.x + 125) * K, 0, (S.neighbour.y + 35) * K);
      farmOx.rotation.y = 2.2;
      town.add(farmOx);
    }

    // Horse paddock
    const Hp = S.horses;
    const hx = Hp.x * K, hz = Hp.y * K;
    for (let i = 0; i < 6; i++) town.add(box(0.06, 0.6, 0.06, mat(TIMBER), hx - 1.2 + i * 0.48, 0.3, hz + 0.8));
    town.add(box(2.5, 0.05, 0.05, mat(TIMBER), hx, 0.5, hz + 0.8, { cast: false }));
    town.add(box(2.5, 0.05, 0.05, mat(TIMBER), hx, 0.3, hz + 0.8, { cast: false }));
    [["#7a4a2a", -0.6, 0.4], ["#f0ece2", 0.7, -0.1], ["#3a2a22", 0, -0.7]].forEach(([c, dx, dz], i) => {
      const h = horse(c);
      h.position.set(hx + dx, 0, hz + dz);
      h.rotation.y = i * 1.7;
      h.userData.saddle.visible = false;
      h.traverse((o) => { if (o.isMesh) o.castShadow = true; });
      town.add(h);
    });

    const row = L.houses || [];
    row.forEach(([x, y, w, fl, c], i) => {
      if (punjab) town.add(punjabHouse({ x, y, w, d: 110 }, { floors: fl, h: 62 + (i % 3) * 6, brick: [BRICK, "#be6448", "#a84e36"][i % 3], upper: c || "#f0dec0", wins: 1, night, jharokha: fl >= 2 }));
      else town.add(townHouse({ x, y, w, d: 110 }, { floors: fl, h: 62 + (i % 3) * 6, wall: c || LIME, stone: [STONE, "#c4b494", "#d0c2a0"][i % 3], wins: 1, night }));
    });

    const beds = T.beds || [];
    beds.forEach((b, i) => town.add(bed(L.field, i, Math.max(beds.length, 2), b.crop, b.stage, punjab)));
    const F = L.field;
    if (punjab) {
      // Low mud-bund irrigation ridges (watts) around your canal-fed Punjabi field
      const fw = (F.x1 - F.x0 + 24) * K, fd = (F.y1 - F.y0 + 24) * K;
      const fcx = ((F.x0 + F.x1) / 2) * K, fcz = ((F.y0 + F.y1) / 2) * K;
      town.add(box(fw, 0.14, 0.12, mat("#8a623c"), fcx, 0.07, (F.y1 + 14) * K));
      town.add(box(fw, 0.14, 0.12, mat("#8a623c"), fcx, 0.07, (F.y0 - 14) * K));
      town.add(box(0.12, 0.14, fd, mat("#8a623c"), (F.x0 - 14) * K, 0.07, fcz));
    } else {
      for (let x = F.x0 - 10; x <= F.x1 + 10; x += 60) { town.add(box(0.05, 0.42, 0.05, mat(TIMBER), x * K, 0.21, (F.y1 + 16) * K)); town.add(box(0.05, 0.42, 0.05, mat(TIMBER), x * K, 0.21, (F.y0 - 16) * K)); }
      town.add(box((F.x1 - F.x0 + 20) * K, 0.04, 0.04, mat(TIMBER), ((F.x0 + F.x1) / 2) * K, 0.34, (F.y1 + 16) * K, { cast: false }));
    }

    (L.trees || []).forEach(([k, x, y, s]) => {
      if (k === "m") town.add(mangoTree(x, y, s));
      else if (k === "palm") town.add(palmTree(x, y, s));
      else if (k === "cane") town.add(sugarcaneClump(x, y, s));
      else if (k === "p") town.add(poplar(x, y, s));
      else if (k === "c") town.add(cypress(x, y, s));
      else if (k === "b") town.add(bush(x, y, s));
      else town.add(plane(x, y, s));
    });

    (L.lamps || []).forEach(([lx, ly]) => town.add(lamp(lx, ly, night, punjab)));

    if (T.season === "ramadan" || T.season === "eid") {
      for (let i = 0; i < 12; i++) {
        const lx = L.square.x - 260 + i * 48, ly = L.square.y - 150 + Math.sin(i) * 20;
        const c = T.season === "eid" ? ["#c84a3a", "#e8c060", "#3a8a5a"][i % 3] : "#e8a040";
        town.add(box(0.18, 0.26, 0.18, glowMat(c), lx * K, 2.3, ly * K, { cast: false }));
        if (night) town.add(glow(1.1, lx * K, 2.3, ly * K, 0.7));
      }
    }

    bake(town);
    animated.fires = []; animated.smokes = []; animated.sways = [];
    town.traverse((o) => {
      const u = o.userData;
      if (u.fire) animated.fires.push(o);
      if (u.smoke) animated.smokes.push(o);
      if (u.sway !== undefined) animated.sways.push(o);
    });
    scene.add(town);
  }

  /* moving actors, birds & flying Lahori kites! */
  const ghostM = new THREE.MeshBasicMaterial({ color: "#fff6dc", opacity: 0.42, depthWrite: false, depthFunc: THREE.GreaterDepth, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  let me = null, ghost = null, meLook = "";
  let folkSetting = "";
  let folk = [];
  const rebuildFolk = (setting) => {
    folk.forEach((p) => scene.remove(p.root));
    const src = setting === "punjab" ? PUNJAB_FOLK : FOLK;
    folk = src.concat(src).slice(0, 10).map((l) => { const p = person(l); scene.add(p.root); return p; });
    folkSetting = setting;
  };
  rebuildFolk("ottoman");

  const npcs = new Map();
  const bangs = new Map();
  const getNpc = (id, lookKey, setting) => {
    const k = `${setting}:${id}`;
    if (!npcs.has(k)) {
      const map = setting === "punjab" ? PUNJAB_LOOK : PEOPLE_LOOK;
      const p = person(map[lookKey] || (setting === "punjab" ? PUNJAB_FOLK[0] : FOLK[0]));
      scene.add(p.root);
      npcs.set(k, p);
    }
    return npcs.get(k);
  };
  const getBang = (id, text) => {
    const k = `${id}:${text}`;
    if (!bangs.has(k)) { const b = label(text, { h: 0.5, bg: "#f6c443", fg: "#5a3a10", border: "#8a5a10" }); scene.add(b); bangs.set(k, b); }
    return bangs.get(k);
  };
  let myHorse = null;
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
  const puffs = Array.from({ length: 8 }, () => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.12, 0), new THREE.MeshLambertMaterial({ color: "#d8ccaa", transparent: true, opacity: 0.6 })); scene.add(m); return m; });

  const birds = Array.from({ length: 4 }, () => {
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

  // Colourful diamond Lahori Kites (Patang) dancing over the rooftops of Old Lahore!
  const KITE_ANCHORS = [
    [14.5, 4.6, "#e63c32", "#ffd248"],
    [16.8, 4.9, "#1f8c5c", "#fff5dc"],
    [19.8, 5.1, "#f0a422", "#a82448"],
    [9.2,  7.6, "#2c7ab8", "#ffd248"],
    [21.8, 7.8, "#b82c58", "#fff0c8"],
    [18.2, 11.2, "#e86428", "#ffe066"],
  ];
  const kites = KITE_ANCHORS.map(([ax, az, c1, c2]) => {
    const g = new THREE.Group();
    const diamond = box(0.38, 0.38, 0.02, mat(c1, { emissive: c1, emissiveIntensity: 0.25 }), 0, 0, 0, { cast: false });
    diamond.rotation.z = Math.PI / 4;
    const trim = box(0.18, 0.18, 0.025, mat(c2), 0, 0, 0, { cast: false });
    trim.rotation.z = Math.PI / 4;
    const tail = mesh(new THREE.ConeGeometry(0.09, 0.2, 3), mat(c2), 0, -0.32, 0, { cast: false });
    g.add(diamond, trim, tail);
    g.userData = { ax, az };
    g.visible = false;
    scene.add(g);
    return g;
  });

  let sky = SKIES.day;
  function setSky(name) {
    sky = SKIES[name] || SKIES.day;
    scene.background = new THREE.Color(sky.bg);
    scene.fog = new THREE.Fog(sky.bg, 28, 70);
    hemi.color.set(sky.sky);
    hemi.groundColor.set(sky.ground);
    hemi.intensity = sky.hemi;
    sun.color.set(sky.sun);
    sun.intensity = sky.sunI;
    lantern.intensity = sky.night ? 6 : 0;
  }

  const look = new THREE.Vector3();
  const TILT = (54 * Math.PI) / 180;
  const view = { yaw: 0, wantYaw: 0, tilt: TILT, wantTilt: TILT, zoom: 1 };
  const orbit = (dx, dy) => {
    view.wantYaw -= dx * 0.008;
    view.wantTilt = Math.min((78 * Math.PI) / 180, Math.max((28 * Math.PI) / 180, view.wantTilt + dy * 0.005));
  };
  const zoomBy = (f) => { view.zoom = Math.min(1.8, Math.max(0.5, view.zoom * f)); };
  const resetView = () => { view.wantYaw = Math.round(view.yaw / (Math.PI * 2)) * Math.PI * 2; view.wantTilt = TILT; view.zoom = 1; };
  const viewYaw = () => view.yaw;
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
    const setting = s.setting || "ottoman";
    const punjab = setting === "punjab";
    if (setting !== folkSetting) rebuildFolk(setting);
    const heroKey = `${setting}:${s.look}`;
    if (heroKey !== meLook) {
      if (me) { scene.remove(me.root); scene.remove(ghost.root); }
      const map = punjab ? PUNJAB_LOOK : PEOPLE_LOOK;
      const lk = map[s.look] || map.man;
      me = person(lk); ghost = person(lk, ghostM);
      me.root.traverse((o) => { o.renderOrder = 2; });
      ghost.root.traverse((o) => { o.renderOrder = 1; });
      scene.add(me.root, ghost.root);
      meLook = heroKey;
    }
    if (s.horse && !myHorse) { myHorse = horse("#6a3e22"); scene.add(myHorse); }
    if (myHorse) myHorse.visible = !!s.horse;
    const riding = !!(s.horse && s.riding);
    posePerson(me, s.me, 1.15, riding ? 0.82 : 0);
    posePerson(ghost, s.me, 1.15, riding ? 0.82 : 0);
    ghost.root.rotation.y = me.root.rotation.y;
    if (myHorse && s.horse) {
      const hp = riding ? s.me : s.horseAt;
      myHorse.position.set(hp.x * K, 0, hp.y * K);
      if (riding) myHorse.rotation.y = me.root.rotation.y;
      const sw = riding && s.me.moving ? Math.sin(s.me.phase * 1.1) : 0;
      myHorse.userData.legs.forEach((l, i) => { l.rotation.z = (i % 2 ? sw : -sw) * 0.5; });
      myHorse.userData.tail.rotation.z = 0.35 + Math.sin(t * 2.5) * 0.12;
    }
    folk.forEach((p, i) => {
      const f = s.folk[i];
      p.root.visible = !!f;
      if (f) posePerson(p, f, f.kid ? 0.72 : 1.05);
    });
    const seen = new Set();
    for (const n of s.npcs || []) {
      const k = `${setting}:${n.id}`;
      const p = getNpc(n.id, n.look, setting);
      seen.add(k);
      p.root.visible = true;
      posePerson(p, { x: n.x, y: n.y, dir: n.face ? { x: s.me.x - n.x, y: s.me.y - n.y } : n.dir || { x: 0, y: 1 }, moving: !!n.moving, phase: n.phase || 0 }, n.kid ? 0.7 : 1.08);
    }
    for (const [id, p] of npcs) if (!seen.has(id)) p.root.visible = false;
    const bseen = new Set();
    for (const n of s.npcs || []) {
      if (!n.bang) continue;
      const b = getBang(n.id, n.bang);
      bseen.add(b);
      b.visible = true;
      b.position.set(n.x * K, 1.95 + Math.sin(t * 4 + n.x) * 0.08, n.y * K);
    }
    for (const b of bangs.values()) if (!bseen.has(b)) b.visible = false;

    nearRing.visible = !!s.near;
    if (s.near) { nearRing.position.set(s.near.x * K, 0.04, s.near.y * K); const k = 1 + Math.sin(t * 5) * 0.08; nearRing.scale.set(k, k, k); }

    arrowWrap.visible = !!s.goal;
    if (s.goal) {
      const a = Math.atan2(s.goal.y - s.me.y, s.goal.x - s.me.x);
      const r = 1.05 + Math.sin(t * 5) * 0.08;
      arrowWrap.position.set(s.me.x * K + Math.cos(a) * r, 0.05, s.me.y * K + Math.sin(a) * r);
      arrowWrap.rotation.y = -a;
    }

    puffs.forEach((m, i) => {
      const p = s.puffs[s.puffs.length - 1 - i];
      m.visible = !!p;
      if (p) { const k = (t - p.t) / 0.7; m.position.set(p.x * K, 0.08 + k * 0.2, p.y * K); m.scale.setScalar(0.6 + k * 1.6); m.material.opacity = 0.55 * (1 - k); }
    });

    birds.forEach((g, i) => {
      g.visible = !sky.night;
      const k = (t * 0.03 + i * 0.25) % 1;
      g.position.set(s.me.x * K - 14 + k * 28, 5 + i * 0.6, s.me.y * K - 6 + i * 2.5 + Math.sin(t + i) * 0.6);
      const f = Math.sin(t * 8 + i) * 0.5;
      g.userData.l.rotation.z = f; g.userData.r.rotation.z = -f;
    });

    // Flying Lahori kites (patang) over Old Lahore rooftops during daytime!
    kites.forEach((kt, i) => {
      kt.visible = punjab && !sky.night;
      if (!kt.visible) return;
      const { ax, az } = kt.userData;
      kt.position.set(
        ax + Math.sin(t * 1.3 + i * 1.7) * 0.65,
        4.4 + (i % 3) * 0.55 + Math.cos(t * 1.8 + i) * 0.28,
        az + Math.cos(t * 1.1 + i * 2.1) * 0.45
      );
      kt.rotation.z = Math.sin(t * 2.1 + i) * 0.32;
      kt.rotation.y = view.yaw;
    });

    animated.fires.forEach((o) => { o.scale.setScalar(0.85 + Math.sin(t * 9) * 0.15); });
    animated.smokes.forEach((o) => {
      const c = o.userData.smoke;
      o.children.forEach((m, i) => { const k = (t * 0.4 + i / 4) % 1; m.position.set(c.x + Math.sin(k * 6 + i) * 0.18, c.y + k * 1.6, c.z); m.scale.setScalar(0.6 + k * 1.8); m.material.opacity = 0.5 * (1 - k); });
    });
    animated.sways.forEach((o) => { o.rotation.z = Math.sin(t * 0.9 + o.userData.sway * 0.013) * 0.04; o.rotation.x = Math.cos(t * 0.7 + o.userData.sway * 0.011) * 0.03; });

    const tx = Math.min(25, Math.max(2.5, s.me.x * K)), tz = Math.min(16.5, Math.max(4.5, s.me.y * K));
    if (!camReady) { look.set(tx, 0.6, tz); camReady = true; }
    look.x += (tx - look.x) * Math.min(1, s.dt * 4);
    look.z += (tz - look.z) * Math.min(1, s.dt * 4);
    const aspect = W / H;
    const dist = Math.min(22, Math.max(11, 8.5 / (Math.tan((20 * Math.PI) / 180) * aspect))) * view.zoom;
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
  function project(x, y, h = 0) {
    v.set(x * K, h, y * K).project(camera);
    return { x: ((v.x + 1) / 2) * W, y: ((1 - v.y) / 2) * H, on: v.z < 1 && Math.abs(v.x) < 1.2 && Math.abs(v.y) < 1.2 };
  }
  const ray = new THREE.Raycaster();
  const plane0 = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const hit = new THREE.Vector3();
  function toMap(px, py) {
    const r = el.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((px - r.left) / r.width) * 2 - 1, -((py - r.top) / r.height) * 2 + 1), camera);
    if (!ray.ray.intersectPlane(plane0, hit)) return null;
    return { x: hit.x / K, y: hit.z / K };
  }

  function dispose() {
    ro.disconnect();
    if (town) disposeTree(town);
    scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.isSprite) { o.material.map?.dispose(); o.material.dispose(); } });
    ground.material.map?.dispose();
    renderer.dispose();
    renderer.domElement.remove();
  }

  return { setLayout, setSky, frame, project, toMap, dispose, orbit, zoomBy, resetView, viewYaw };
}
