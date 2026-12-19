// Small synthesised sound effects. Off until the player turns sound on, as in
// the classic game; every sound also has a visual cue (J6), listed in `cues`.
import { N_ } from "./strings.js?v=e1ea479dd7dc";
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
  shutter: () => (noise({ dur: 0.07, gain: 0.35, freq: 3200 }), noise({ at: 0.09, dur: 0.06, gain: 0.25, freq: 2200 })),
  grow: () => [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, { at: i * 0.07, dur: 0.4, type: "sine", gain: 0.25 })),
  // The rebuilt games (section E).
  tick: () => tone(660, { dur: 0.12, type: "square", gain: 0.14 }),
  go: () => tone(1320, { dur: 0.35, type: "square", gain: 0.16 }),
  gate: () => [880, 1175].forEach((f, i) => tone(f, { at: i * 0.05, dur: 0.16, type: "triangle", gain: 0.28 })),
  hit: () => (noise({ dur: 0.06, gain: 0.4, freq: 2400 }), tone(300, { dur: 0.08, type: "triangle", gain: 0.3 })),
  miss: () => tone(240, { dur: 0.3, type: "sine", gain: 0.25, slide: 0.6 }),
  win: () => [523, 784, 1047, 1568].forEach((f, i) => tone(f, { at: i * 0.11, dur: 0.4, type: "triangle", gain: 0.3 })),
  // Lowfold: a Golden Bell found, and the bell-ringer's horn. One strike, its overtones fading first.
  bell: () => [1047, 2093, 3136].forEach((f, i) => tone(f, { dur: 0.9 - i * 0.25, type: "sine", gain: 0.3 / (i + 1) })),
};
// J6: what a player who cannot hear sees for each sound. `seen` names the
// picture that already carries the cue; `caption` is also shown as a sound
// caption when Settings turns captions on. tests/fleecefall.test.mjs checks
// that every sound has an entry.
export const cues = Object.freeze({
  jump: { seen: N_("The sheep leaps") },
  land: { seen: N_("The sheep lands") },
  boing: { seen: N_("The sheep bounces high"), caption: N_("Boing") },
  whoosh: { seen: N_("A rush of motion on screen"), caption: N_("Whoosh") },
  tuft: { seen: N_("Sparkles and the Wool counter"), caption: N_("Wool tuft picked up") },
  coin: { seen: N_("The Wool counter counts up"), caption: N_("Wool paid") },
  medal: { seen: N_("A big medal message"), caption: N_("Medal fanfare") },
  place: { seen: N_("The piece drops into place"), caption: N_("Piece placed") },
  deny: { seen: N_("The ghost piece turns red, or a message says why"), caption: N_("Not possible"), warn: true },
  open: { seen: N_("A panel or card opens") },
  close: { seen: N_("The panel closes") },
  launch: { seen: N_("Rocket flame and flight"), caption: N_("Rocket launch") },
  crash: { seen: N_("Smoke and a camera shake"), caption: N_("Crash") },
  shutter: { seen: N_("A white flash, then the photo appears"), caption: N_("Camera shutter") },
  grow: { seen: N_("A ring of sparkles round the rim"), caption: N_("Island grows") },
  tick: { seen: N_("The countdown number"), caption: N_("Countdown beep") },
  go: { seen: N_("Go! on screen"), caption: N_("Start signal") },
  gate: { seen: N_("The gate or ring flashes and the counter goes up"), caption: N_("Gate passed") },
  hit: { seen: N_("The ball changes direction"), caption: N_("Ball struck") },
  miss: { seen: N_("A message says what was missed"), caption: N_("Missed"), warn: true },
  win: { seen: N_("A big message and confetti"), caption: N_("Victory fanfare") },
  bell: { seen: N_("A message names the Golden Bell, or the sheep nearby hop aside"), caption: N_("A bell rings") },
});
export const soundNames = () => Object.keys(sounds);
let onCue = null;
export const setCueHandler = (fn) => (onCue = fn);
export function sfx(name) {
  if (cues[name]?.caption) onCue?.(name, cues[name]);
  if (!on || !ensure() || !sounds[name]) return;
  try {
    sounds[name]();
  } catch {}
}
