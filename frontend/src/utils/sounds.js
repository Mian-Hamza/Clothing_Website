// All sound effects are synthesised with the Web Audio API (no audio files needed).

const KEY = "funoon_sound";
let enabled = true;
try {
  enabled = localStorage.getItem(KEY) !== "off";
} catch {
  /* private mode: keep the default */
}
const listeners = new Set();

export const isSoundOn = () => enabled;
export const subscribeSound = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
export const setSoundOn = (on) => {
  enabled = Boolean(on);
  try {
    localStorage.setItem(KEY, enabled ? "on" : "off");
  } catch {
    /* ignore */
  }
  listeners.forEach((fn) => fn());
  if (enabled) playTick(); // small confirmation sound
};

// ---------- audio context ----------
let ctx = null;
let master = null;
let noiseBuf = null;

const create = () => {
  if (ctx) return ctx;
  const AC = typeof window !== "undefined" && (window.AudioContext || window.webkitAudioContext);
  if (!AC) return null;
  try {
    ctx = new AC();
  } catch {
    return null;
  }
  const compressor = ctx.createDynamicsCompressor(); // keeps loud moments from distorting
  master = ctx.createGain();
  master.gain.value = 0.55; // overall volume (0 to 1)
  master.connect(compressor);
  compressor.connect(ctx.destination);
  return ctx;
};

// Returns the context only when it can play right now (so sound never arrives late)
const ready = () => {
  if (!enabled) return null;
  const c = create();
  if (!c) return null;
  if (c.state !== "running") {
    c.resume().catch(() => {});
    return null;
  }
  return c;
};

// Browsers only allow sound after a tap or click. We unlock audio on the first interaction.
const unlock = () => {
  const c = create();
  if (!c || c.state === "running") return;
  c.resume().catch(() => {});
  try {
    // iOS Safari wants one (silent) sound started inside the gesture
    const s = c.createBufferSource();
    s.buffer = c.createBuffer(1, 1, 22050);
    s.connect(c.destination);
    s.start(0);
  } catch {
    /* ignore */
  }
};
if (typeof window !== "undefined") {
  ["pointerdown", "touchend", "keydown", "click"].forEach((ev) =>
    window.addEventListener(ev, unlock, { passive: true })
  );
}

// ---------- building blocks ----------
const noise = (c) => {
  if (!noiseBuf) {
    noiseBuf = c.createBuffer(1, Math.floor(c.sampleRate * 1.5), c.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return noiseBuf;
};

const panTo = (c, pan) => {
  if (!pan || !c.createStereoPanner) return master;
  const p = c.createStereoPanner();
  p.pan.value = pan;
  p.connect(master);
  return p;
};

// Quick attack, smooth fade to silence (no clicks)
const envelope = (g, t, peak, attack, decay) => {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
};

// A short burst of filtered noise (cracks, whooshes, crumples)
const burst = (c, dest, t, { type = "bandpass", from, to, q = 1, peak, attack = 0.004, decay }) => {
  const src = c.createBufferSource();
  src.buffer = noise(c);
  const f = c.createBiquadFilter();
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(from, t);
  if (to) f.frequency.exponentialRampToValueAtTime(to, t + attack + decay);
  const g = c.createGain();
  envelope(g, t, peak, attack, decay);
  src.connect(f);
  f.connect(g);
  g.connect(dest);
  src.start(t, Math.random() * 0.2, attack + decay + 0.05);
};

// A short musical tone (thumps, chimes, sparkles)
const tone = (c, dest, t, { type = "sine", from, to, peak, attack = 0.005, decay }) => {
  const o = c.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(from, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + attack + decay);
  const g = c.createGain();
  envelope(g, t, peak, attack, decay);
  o.connect(g);
  g.connect(dest);
  o.start(t);
  o.stop(t + attack + decay + 0.05);
};

// ---------- the sounds ----------

// One party popper: crack + thump + streamer shimmer + sparkles
const popperSound = (c, t, { pan = 0, power = 1 } = {}) => {
  const dest = panTo(c, pan);
  burst(c, dest, t, { from: 2600, to: 700, q: 0.9, peak: 0.9 * power, attack: 0.002, decay: 0.12 });
  tone(c, dest, t, { from: 230, to: 60, peak: 0.75 * power, attack: 0.002, decay: 0.1 });
  burst(c, dest, t + 0.02, { type: "highpass", from: 5500, peak: 0.22 * power, attack: 0.02, decay: 0.7 });
  for (let i = 0; i < 6; i++) {
    tone(c, dest, t + 0.1 + Math.random() * 0.6, {
      from: 2400 + Math.random() * 2600, peak: 0.05 * power, attack: 0.003, decay: 0.09,
    });
  }
};

// A bright rising arpeggio (C major)
const chime = (c, t) => {
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((f, i) => {
    const nt = t + i * 0.085;
    const last = i === notes.length - 1;
    tone(c, master, nt, { type: "triangle", from: f, peak: 0.22, attack: 0.008, decay: last ? 0.9 : 0.35 });
    tone(c, master, nt, { type: "sine", from: f * 2, peak: 0.07, attack: 0.008, decay: last ? 0.7 : 0.25 });
  });
};

// Free shipping unlocked. Two poppers at once, a chime, then a second smaller round
// 0.26 seconds later. Call it on the same frame as the confetti so they line up.
export function playCelebration() {
  const c = ready();
  if (!c) return;
  const t = c.currentTime + 0.01;
  popperSound(c, t, { pan: -0.6, power: 0.8 });
  popperSound(c, t, { pan: 0.6, power: 0.8 });
  chime(c, t + 0.14);
  popperSound(c, t + 0.26, { pan: -0.4, power: 0.5 });
  popperSound(c, t + 0.26, { pan: 0.4, power: 0.5 });
}

// Something thrown in the bin: whoosh, paper crumple, then a lid thunk
export function playTrash() {
  const c = ready();
  if (!c) return;
  const t = c.currentTime + 0.005;
  burst(c, master, t, { from: 3800, to: 700, q: 0.7, peak: 0.28, attack: 0.03, decay: 0.2 });
  for (let i = 0; i < 5; i++) {
    burst(c, master, t + 0.05 + i * 0.045 + Math.random() * 0.02, {
      from: 1400 + Math.random() * 3000, q: 2.5, peak: 0.22, attack: 0.002, decay: 0.035,
    });
  }
  const th = t + 0.27;
  tone(c, master, th, { from: 150, to: 52, peak: 0.6, attack: 0.003, decay: 0.16 });
  burst(c, master, th, { type: "lowpass", from: 700, peak: 0.35, attack: 0.002, decay: 0.09 });
}

// Tiny two-note confirmation when sound is switched on
export function playTick() {
  const c = ready();
  if (!c) return;
  const t = c.currentTime + 0.005;
  tone(c, master, t, { from: 880, peak: 0.25, attack: 0.004, decay: 0.12 });
  tone(c, master, t + 0.07, { from: 1320, peak: 0.2, attack: 0.004, decay: 0.15 });
}
// A bell-like note (fundamental plus two soft overtones)
const bell = (c, t, freq, peak) => {
  tone(c, master, t, { type: "sine", from: freq, peak, attack: 0.004, decay: 1.1 });
  tone(c, master, t, { type: "triangle", from: freq * 2, peak: peak * 0.2, attack: 0.003, decay: 0.7 });
  tone(c, master, t, { type: "sine", from: freq * 2.76, peak: peak * 0.25, attack: 0.003, decay: 0.45 });
};

// Order placed. Timed to the tick animation on the order page:
//   0 to 0.55s  soft rising sweep while the circle draws
//   0.9s        the tick lands: a soft thump and a two-note bell ding
//   after that  a few sparkles
// Call it on the same frame the animation starts. If you change the animation timing in
// OrderSuccess.jsx, change the 0.9 below to match.
export function playSuccess() {
  const c = ready();
  if (!c) return;
  const t = c.currentTime + 0.02;

  tone(c, master, t, { type: "sine", from: 300, to: 900, peak: 0.1, attack: 0.25, decay: 0.3 });
  burst(c, master, t, { type: "bandpass", from: 1200, to: 4200, q: 0.8, peak: 0.05, attack: 0.3, decay: 0.25 });

  const hit = t + 0.9;
  tone(c, master, hit, { from: 180, to: 70, peak: 0.28, attack: 0.003, decay: 0.12 });
  bell(c, hit, 880, 0.26);
  bell(c, hit + 0.11, 1318.5, 0.3);

  for (let i = 0; i < 7; i++) {
    tone(c, master, hit + 0.15 + Math.random() * 0.5, {
      from: 2600 + Math.random() * 2800, peak: 0.04, attack: 0.003, decay: 0.1,
    });
  }
}