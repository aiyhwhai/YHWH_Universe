// Original in-game scores. Each row gives the bass and four upper voices.
// Schedule an entire phrase offline so busy animation frames can't skip beats.
export const stations = [
  {
    name: "Candy Groove",
    dial: "91.3",
    style: "Soul",
    art: "party.webp",
    bpm: 92,
    chords: [
      [41, 57, 60, 64, 67],
      [40, 55, 59, 62, 67],
      [38, 53, 57, 60, 64],
      [43, 55, 59, 64, 69],
      [41, 57, 60, 64, 67],
      [40, 55, 59, 62, 67],
      [45, 55, 60, 64, 71],
      [43, 53, 59, 62, 69],
    ],
    tune: [
      [0, 2, 6, 9, 13],
      [1, 4, 7, 10],
      [2, 6, 9, 11, 14],
      [1, 3, 7, 10, 14],
    ],
    melody: [
      [76, 79, 81, 79, 76],
      [74, 71, 67, 71],
      [69, 72, 76, 74, 72],
      [71, 74, 76, 74, 67],
      [69, 72, 76, 79, 81],
      [83, 79, 76, 74],
      [72, 76, 79, 83, 81],
      [79, 76, 74, 71, 74],
    ],
  },
  {
    name: "Neon Rush",
    dial: "98.7",
    style: "Synthwave",
    art: "album-trampoline.webp",
    bpm: 124,
    chords: [
      [38, 53, 57, 60, 65],
      [34, 53, 58, 62, 65],
      [41, 53, 57, 60, 64],
      [36, 55, 60, 62, 64],
      [38, 53, 57, 60, 65],
      [34, 53, 58, 62, 65],
      [31, 55, 58, 62, 65],
      [33, 52, 57, 61, 64],
    ],
    tune: [
      [0, 3, 6, 10, 14],
      [0, 3, 6, 8, 11],
      [0, 2, 6, 8, 10],
      [0, 3, 6, 11, 14],
    ],
    melody: [
      [69, 74, 77, 76, 74],
      [70, 74, 77, 81, 77],
      [76, 77, 76, 72, 69],
      [72, 76, 79, 76, 72],
      [77, 81, 86, 84, 81],
      [82, 81, 77, 74, 70],
      [74, 77, 79, 82, 79],
      [76, 73, 69, 73, 76],
    ],
  },
  {
    name: "Lunar Drift",
    dial: "106.1",
    style: "Dream pop",
    art: "rocketsheep.webp",
    bpm: 74,
    chords: [
      [37, 53, 56, 60, 63],
      [41, 53, 56, 60, 63],
      [34, 53, 56, 60, 61],
      [32, 51, 55, 58, 63],
      [37, 53, 56, 60, 63],
      [36, 51, 55, 58, 63],
      [34, 53, 56, 60, 61],
      [39, 51, 55, 58, 65],
    ],
    tune: [
      [0, 6, 11],
      [3, 7, 13],
      [2, 8, 12],
      [0, 6, 10],
    ],
    melody: [
      [72, 75, 77],
      [80, 75, 72],
      [70, 68, 65],
      [67, 70, 75],
      [77, 80, 84],
      [82, 79, 75],
      [73, 72, 68],
      [70, 75, 77],
    ],
  },
];

export async function renderSong(index) {
  const score = stations[index],
    rush = index === 1,
    dream = index === 2;
  const beat = 60 / score.bpm,
    tick = beat / 4,
    bars = 16,
    rate = 24000;
  const frames = Math.round(bars * 16 * tick * rate);
  // Fold the final note tails back into the opening for a seamless loop.
  const ctx = new OfflineAudioContext(2, frames + rate * 3, rate);
  const out = ctx.createGain(),
    echo = ctx.createDelay(),
    send = ctx.createGain();
  out.connect(ctx.destination);
  echo.delayTime.value = beat * 0.75;
  send.gain.value = dream ? 0.32 : 0.17;
  echo.connect(send).connect(out);
  const buses = [-0.36, 0, 0.36].map((pan) => {
    const bus = ctx.createStereoPanner();
    bus.pan.value = pan;
    bus.connect(out);
    if (pan) bus.connect(echo);
    return bus;
  });
  const noise = ctx.createBuffer(1, rate, rate),
    samples = noise.getChannelData(0);
  for (let i = 0; i < rate; i++) samples[i] = Math.random() * 2 - 1;
  function voice(t, vol, life, attack, side, gen) {
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(0, t);
    amp.gain.linearRampToValueAtTime(vol, t + attack);
    amp.gain.exponentialRampToValueAtTime(0.00001, t + life);
    gen.connect(amp).connect(buses[side]);
    gen.start(t);
    gen.stop(t + life);
  }
  function note(t, midi, vol, life, side = 1, type = "sine", attack = 0.009) {
    const gen = ctx.createOscillator();
    gen.type = type;
    gen.frequency.value = 440 * 2 ** ((midi - 69) / 12);
    voice(t, vol, life, attack, side, gen);
  }
  function drum(t, kick) {
    const gen = ctx.createOscillator();
    gen.frequency.setValueAtTime(kick ? 151 : 244, t);
    gen.frequency.exponentialRampToValueAtTime(kick ? 46 : 158, t + 0.088);
    voice(t, kick ? 0.51 : 0.115, kick ? 0.48 : 0.24, 0.003, 1, gen);
  }
  function hiss(t, snare, accent) {
    const gen = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      amp = ctx.createGain();
    gen.buffer = noise;
    filter.type = "highpass";
    filter.frequency.value = snare ? 1400 : 6800;
    const len = snare ? 0.28 : accent ? 0.17 : 0.082;
    amp.gain.setValueAtTime(snare ? 0.19 : accent ? 0.077 : 0.047, t);
    amp.gain.exponentialRampToValueAtTime(0.00001, t + len);
    gen
      .connect(filter)
      .connect(amp)
      .connect(buses[snare ? 1 : 2]);
    gen.start(t, (t * 0.271) % 0.5);
    gen.stop(t + len);
  }
  for (let b = 0; b < bars; b++) {
    const j = b % 8,
      [bass, ...chord] = score.chords[j],
      start = b * 16 * tick;
    const at = (n) =>
      start + tick * (n + (index === 0 && n % 4 === 2 ? 0.29 : 0));
    const breakdown = b === 8 || b === 9;
    for (const n of dream
      ? [0, 10]
      : rush
        ? [0, 4, 8, 12]
        : j % 2
          ? [0, 7, 10]
          : [0, 6, 11])
      if (!breakdown) drum(at(n), true);
    for (const n of dream ? [8] : [4, 12])
      if (!breakdown) {
        drum(at(n), false);
        hiss(at(n), true);
      }
    if (!breakdown)
      for (let n = 0; n < 16; n += dream ? 4 : 2)
        hiss(at(n), false, n % 4 === 2);
    if (b % 4 === 3) for (let n of [13, 15]) hiss(at(n), false, false);
    for (const n of rush ? [2, 6, 10, 14] : dream ? [0, 9] : [0, 6, 10, 14]) {
      const key = bass + (n === 14 ? 7 : n === 10 ? 12 : 0);
      note(at(n), key, 0.245, dream ? 2.36 : rush ? 0.68 : 0.96);
      note(at(n), key + 12, 0.055, 0.42, 1, "triangle");
    }
    chord.forEach((key, k) => {
      for (const n of dream ? [0] : rush ? [0, 8] : [0, 7, 12]) {
        const t = at(n) + 0.013 * k,
          side = k % 2 ? 0 : 2;
        note(
          t,
          key,
          0.075,
          dream ? 2.9 : rush ? 1.13 : 1.55,
          side,
          rush ? "triangle" : "sine",
          dream ? 0.21 : 0.023,
        );
        note(t, key + 12, 0.026, 0.55, side);
      }
      if (b >= 8 && !breakdown)
        note(at(k * 4 + 2), key + 12, 0.053, 1.04, k % 2 ? 2 : 0, "triangle");
    });
    const times = score.tune[j % 4];
    times.forEach((n, k) => {
      if (breakdown && k % 2) return;
      const key = score.melody[j][k],
        t = at(n),
        life = dream ? 2.08 : rush ? 0.81 : 1.17;
      note(
        t,
        key,
        0.114,
        life,
        k % 2 ? 0 : 2,
        rush ? "triangle" : "sine",
        0.018,
      );
      note(t, key + 12, 0.032, 0.29, 1);
      if (b >= 12) note(t, key - 12, 0.043, life, 1, "triangle");
    });
  }
  const buffer = await ctx.startRendering();
  for (let c = 0; c < 2; c++) {
    const data = buffer.getChannelData(c);
    for (let i = 0; i < frames; i++)
      data[i] = 0.94 * Math.tanh(1.46 * (data[i] + (data[i + frames] || 0)));
  }
  return { buffer, seconds: frames / rate };
}
