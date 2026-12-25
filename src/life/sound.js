// Ambient town sounds synthesized in the browser (Web Audio, zero files):
// - Ottoman Anatolia: highland breeze, mountain songbirds / night crickets, cobble steps.
// - Punjab (old Lahore): flowing canal water murmur, koel calls ("ku-ooo!") by day,
//   warm night cicadas, and soft brass tonga-bell chimes when trotting on horseback.
let ctx = null, master = null, timer = 0, curMode = "";

function noise(c) {
  const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}

export function startSound(night, setting = "ottoman") {
  const mode = `${setting}:${night ? "n" : "d"}`;
  if (ctx && curMode === mode) return;
  if (ctx) stopSound();
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  curMode = mode;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.52;
  master.connect(ctx.destination);

  const punjab = setting === "punjab";
  const buf = noise(ctx);

  // Wind or warm plains breeze
  const src = ctx.createBufferSource();
  src.buffer = buf; src.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = "lowpass";
  f.frequency.value = punjab ? 340 : 440;
  const g = ctx.createGain(); g.gain.value = punjab ? 0.035 : 0.05;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.08;
  const lg = ctx.createGain(); lg.gain.value = 0.025;
  lfo.connect(lg); lg.connect(g.gain);
  src.connect(f); f.connect(g); g.connect(master);
  src.start(); lfo.start();

  // Flowing irrigation canal water murmur in Punjab
  if (punjab) {
    const wsrc = ctx.createBufferSource();
    wsrc.buffer = buf; wsrc.loop = true;
    const wf = ctx.createBiquadFilter();
    wf.type = "bandpass"; wf.frequency.value = 680; wf.Q.value = 1.6;
    const wg = ctx.createGain(); wg.gain.value = 0.024;
    const wlfo = ctx.createOscillator(); wlfo.frequency.value = 0.35;
    const wlg = ctx.createGain(); wlg.gain.value = 0.01;
    wlfo.connect(wlg); wlg.connect(wg.gain);
    wsrc.connect(wf); wf.connect(wg); wg.connect(master);
    wsrc.start(); wlfo.start();
  }

  const chirp = () => {
    if (!ctx) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator(), og = ctx.createGain();
    o.connect(og); og.connect(master);
    if (night) {
      o.frequency.value = punjab ? 3600 : 4200;
      const pulses = punjab ? 8 : 6;
      for (let i = 0; i < pulses; i++) {
        og.gain.setValueAtTime(0.011, t + i * 0.06);
        og.gain.setValueAtTime(0, t + i * 0.06 + 0.03);
      }
      o.start(t); o.stop(t + 0.55);
    } else if (punjab) {
      // Punjabi koel / mango-grove call: warm rising "ku-ooo!"
      o.type = "sine";
      const base = 720 + Math.random() * 140;
      o.frequency.setValueAtTime(base, t);
      o.frequency.exponentialRampToValueAtTime(base * 1.36, t + 0.24);
      o.frequency.setValueAtTime(base * 1.06, t + 0.32);
      o.frequency.exponentialRampToValueAtTime(base * 1.48, t + 0.58);
      og.gain.setValueAtTime(0, t);
      og.gain.linearRampToValueAtTime(0.024, t + 0.06);
      og.gain.linearRampToValueAtTime(0.003, t + 0.26);
      og.gain.linearRampToValueAtTime(0.028, t + 0.38);
      og.gain.linearRampToValueAtTime(0, t + 0.64);
      o.start(t); o.stop(t + 0.66);
    } else {
      const base = 2400 + Math.random() * 1600;
      o.frequency.setValueAtTime(base, t);
      o.frequency.exponentialRampToValueAtTime(base * 1.5, t + 0.08);
      o.frequency.exponentialRampToValueAtTime(base * 0.9, t + 0.16);
      og.gain.setValueAtTime(0, t);
      og.gain.linearRampToValueAtTime(0.02, t + 0.02);
      og.gain.linearRampToValueAtTime(0, t + 0.18);
      o.start(t); o.stop(t + 0.2);
    }
    timer = setTimeout(chirp, 1800 + Math.random() * 4200);
  };
  timer = setTimeout(chirp, 700);
}

export function step(punjabBell = false) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const s = ctx.createBufferSource(); s.buffer = noise(ctx);
  const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 820 + Math.random() * 280;
  const g = ctx.createGain(); g.gain.setValueAtTime(0.048, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
  s.connect(f); f.connect(g); g.connect(master);
  s.start(t, Math.random()); s.stop(t + 0.1);
  if (punjabBell) {
    // Soft brass tonga bell jingle
    const b = ctx.createOscillator(), bg = ctx.createGain();
    b.type = "triangle";
    b.frequency.setValueAtTime(1960 + Math.random() * 180, t);
    bg.gain.setValueAtTime(0.015, t);
    bg.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
    b.connect(bg); bg.connect(master);
    b.start(t); b.stop(t + 0.15);
  }
}

export function stopSound() {
  clearTimeout(timer);
  if (ctx) ctx.close().catch(() => {});
  ctx = null; master = null; curMode = "";
}
