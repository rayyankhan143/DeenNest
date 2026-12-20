// Quiet village sounds made in the browser (Web Audio, no files): a soft
// desert wind, birds by day or crickets at night, and light footsteps.
let ctx = null, master = null, timer = 0;

function noise(c) {
  const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}

export function startSound(night) {
  if (ctx) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  // wind: filtered noise that slowly swells
  const src = ctx.createBufferSource();
  src.buffer = noise(ctx); src.loop = true;
  const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 420;
  const g = ctx.createGain(); g.gain.value = 0.05;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.08;
  const lg = ctx.createGain(); lg.gain.value = 0.03;
  lfo.connect(lg); lg.connect(g.gain);
  src.connect(f); f.connect(g); g.connect(master);
  src.start(); lfo.start();
  // birds or crickets now and then
  const chirp = () => {
    if (!ctx) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator(), og = ctx.createGain();
    o.connect(og); og.connect(master);
    if (night) {
      o.frequency.value = 4200;
      for (let i = 0; i < 6; i++) { og.gain.setValueAtTime(0.012, t + i * 0.07); og.gain.setValueAtTime(0, t + i * 0.07 + 0.035); }
      o.start(t); o.stop(t + 0.5);
    } else {
      const base = 2400 + Math.random() * 1600;
      o.frequency.setValueAtTime(base, t);
      o.frequency.exponentialRampToValueAtTime(base * 1.5, t + 0.08);
      o.frequency.exponentialRampToValueAtTime(base * 0.9, t + 0.16);
      og.gain.setValueAtTime(0, t); og.gain.linearRampToValueAtTime(0.02, t + 0.02); og.gain.linearRampToValueAtTime(0, t + 0.18);
      o.start(t); o.stop(t + 0.2);
    }
    timer = setTimeout(chirp, 1500 + Math.random() * 4000);
  };
  timer = setTimeout(chirp, 800);
}

export function step() {
  if (!ctx) return;
  const t = ctx.currentTime;
  const s = ctx.createBufferSource(); s.buffer = noise(ctx);
  const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 900 + Math.random() * 300;
  const g = ctx.createGain(); g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
  s.connect(f); f.connect(g); g.connect(master);
  s.start(t, Math.random()); s.stop(t + 0.1);
}

export function stopSound() {
  clearTimeout(timer);
  if (ctx) ctx.close().catch(() => {});
  ctx = null; master = null;
}
