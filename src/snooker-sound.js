// Moonpool table sounds, made on the fly so they need no audio files:
// cue strike, ball contacts, cushion thuds and the pocket drop.
let context = null,
  muted = false;
try {
  muted = localStorage.getItem("moonpool.mute") === "1";
} catch {}

export const isMuted = () => muted;
export function setMuted(on) {
  muted = !!on;
  try {
    localStorage.setItem("moonpool.mute", muted ? "1" : "0");
  } catch {}
}

function audio() {
  if (muted) return null;
  try {
    context ??= new (globalThis.AudioContext || globalThis.webkitAudioContext)();
    if (context.state === "suspended") context.resume();
    return context;
  } catch {
    return null;
  }
}

// A short filtered click: `pitch` in Hz, `level` 0 to 1, `length` in seconds.
function click(pitch, level, length, q = 8, noise = 0.35) {
  const a = audio();
  if (!a || level <= 0.01) return;
  const t = a.currentTime,
    gain = a.createGain();
  gain.gain.setValueAtTime(Math.min(0.9, level) * 0.5, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  gain.connect(a.destination);
  const tone = a.createOscillator();
  tone.type = "sine";
  tone.frequency.setValueAtTime(pitch, t);
  tone.frequency.exponentialRampToValueAtTime(pitch * 0.7, t + length);
  tone.connect(gain);
  tone.start(t);
  tone.stop(t + length);
  if (noise) {
    const frames = Math.ceil(a.sampleRate * Math.min(0.06, length)),
      buffer = a.createBuffer(1, frames, a.sampleRate),
      data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
    const src = a.createBufferSource(),
      band = a.createBiquadFilter(),
      g2 = a.createGain();
    band.type = "bandpass";
    band.frequency.value = pitch * 2.2;
    band.Q.value = q;
    g2.gain.value = noise * level;
    src.buffer = buffer;
    src.connect(band).connect(g2).connect(gain);
    src.start(t);
  }
}

export const sound = {
  cue: (power) => click(900, 0.25 + power * 0.6, 0.07, 3, 0.8),
  ball: (speed) => click(2300, Math.min(1, speed / 2200), 0.05, 12, 0.5),
  cushion: (speed) => click(160, Math.min(0.8, speed / 2600), 0.13, 2, 0.4),
  pot: () => {
    click(240, 0.55, 0.18, 2, 0.6);
    setTimeout(() => click(120, 0.35, 0.25, 1, 0.3), 120);
  },
  chime: () => {
    click(880, 0.35, 0.35, 20, 0);
    setTimeout(() => click(1320, 0.3, 0.45, 20, 0), 110);
  },
};
