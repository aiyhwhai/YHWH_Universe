// Small synthesised sound effects. Off until the player turns sound on, as in
// the classic game; every sound also has a visual cue.
let ctx = null, master = null, on = false, volume = 0.8;
function ensure() {
  if (ctx) return ctx;
  const A = window.AudioContext || window.webkitAudioContext;
  if (!A) return null;
  ctx = new A();
  master = ctx.createGain();
  master.gain.value = volume * 0.35;
  master.connect(ctx.destination);
  return ctx;
}
export function setSound(enabled, vol = volume) {
  on = enabled;
  volume = vol;
  if (on) ensure()?.resume?.();
  if (master) master.gain.value = volume * 0.35;
}
export const soundOn = () => on;

function tone(freq, { at = 0, dur = 0.15, type = "sine", gain = 0.5, slide = 0 } = {}) {
  const c = ctx, t = c.currentTime + at;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.05);
}
function noise({ at = 0, dur = 0.4, gain = 0.3, freq = 800 } = {}) {
  const c = ctx, t = c.currentTime + at;
  const buf = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = buf;
  f.type = "lowpass";
  f.frequency.value = freq;
  g.gain.value = gain;
  s.connect(f).connect(g).connect(master);
  s.start(t);
}
const sounds = {
  jump: () => tone(420, { dur: 0.14, type: "triangle", slide: 1.8, gain: 0.35 }),
  land: () => noise({ dur: 0.12, gain: 0.25, freq: 400 }),
  boing: () => tone(220, { dur: 0.35, type: "sine", slide: 3, gain: 0.45 }),
  whoosh: () => noise({ dur: 0.8, gain: 0.35, freq: 1400 }),
  tuft: () => [660, 880, 1320].forEach((f, i) => tone(f, { at: i * 0.06, dur: 0.18, type: "triangle", gain: 0.3 })),
  coin: () => [988, 1319].forEach((f, i) => tone(f, { at: i * 0.07, dur: 0.2, type: "square", gain: 0.12 })),
  medal: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, { at: i * 0.09, dur: 0.35, type: "triangle", gain: 0.3 })),
  place: () => (tone(180, { dur: 0.12, type: "square", gain: 0.12 }), noise({ dur: 0.1, gain: 0.2, freq: 600 })),
  deny: () => tone(160, { dur: 0.2, type: "sawtooth", gain: 0.12, slide: 0.7 }),
  open: () => tone(560, { dur: 0.12, type: "sine", gain: 0.25, slide: 1.4 }),
  close: () => tone(620, { dur: 0.1, type: "sine", gain: 0.2, slide: 0.7 }),
  launch: () => (noise({ dur: 1.6, gain: 0.5, freq: 900 }), tone(90, { dur: 1.4, type: "sawtooth", gain: 0.15, slide: 3 })),
  crash: () => (noise({ dur: 1.2, gain: 0.7, freq: 500 }), tone(70, { dur: 0.8, type: "square", gain: 0.2, slide: 0.5 })),
  grow: () => [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, { at: i * 0.07, dur: 0.4, type: "sine", gain: 0.25 })),
};
export function sfx(name) {
  if (!on || !ensure() || !sounds[name]) return;
  try {
    sounds[name]();
  } catch {}
}
