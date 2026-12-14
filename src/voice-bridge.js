// A fallback for networks without a usable ICE path. Each short voice frame
// has a new content key, wrapped separately for every intended listener.
// No audio files, persistent credentials or stored conversation keys.
const encode = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)));
const decode = (s) => Uint8Array.from(atob(s), (x) => x.charCodeAt(0));
const curve = { name: "ECDH", namedCurve: "P-256" };
const cipher = { name: "AES-GCM", length: 256 };
const iv = new Uint8Array(12);
export function speech(data) {
  const pcm = new Float32Array(data.length);
  for (let i = 0; i < pcm.length; i++) {
    const n = data[i] - 128;
    pcm[i] =
      (Math.sign(n) * Math.expm1((Math.log(256) * Math.abs(n)) / 127)) / 255;
  }
  return pcm;
}
export function audioBridge(net, lines, quiet, update) {
  const ctx = new AudioContext(),
    keys = new Map(),
    output = [];
  const api = crypto.subtle;
  let session,
    pub,
    pair,
    node,
    source,
    active = false,
    count = 0,
    closed = false;
  const resumed = ctx.resume();
  const setup = Promise.all([
    api.generateKey(curve, false, ["deriveKey"]),
    ctx.audioWorklet.addModule(
      new URL("./microphone.js?v=ad3786758ab2", import.meta.url),
    ),
    resumed,
  ]);
  setup.catch(() => {});
  async function prepare(stream, key) {
    const [identity] = await setup;
    if (closed) return;
    pair = identity;
    pub = encode(await api.exportKey("raw", pair.publicKey));
    if (closed) return;
    session = key;
    node = new AudioWorkletNode(ctx, "voice-capture", {
      channelCount: 1,
      channelCountMode: "explicit",
    });
    node.port.onmessage = (e) => produce(e.data).catch(() => {});
    source = ctx.createMediaStreamSource(stream);
    source.connect(node).connect(ctx.destination);
    net.wake();
  }
  function shared(key) {
    if (!keys.has(key)) {
      if (keys.size > 32) keys.clear();
      keys.set(
        key,
        api
          .importKey("raw", decode(key), curve, false, [])
          .then((publicKey) =>
            api.deriveKey(
              { name: "ECDH", public: publicKey },
              pair.privateKey,
              cipher,
              false,
              ["encrypt", "decrypt"],
            ),
          ),
      );
    }
    return keys.get(key);
  }
  const recipients = () =>
    Array.from(lines.entries()).filter(
      ([, l]) =>
        l.pub &&
        l.pc.connectionState !== "connected" &&
        Date.now() - l.start > 4000,
    );
  function capture() {
    const next = !!(node && !closed && !session.muted && recipients().length);
    if (active === next) return;
    active = next;
    node.port.postMessage(active);
    if (!active) output.length = 0;
  }
  async function produce(bytes) {
    if (!active || closed || session.muted) return;
    const n = ++count,
      raw = crypto.getRandomValues(new Uint8Array(32));
    // The zero nonce is used exactly once with this random one-time frame key.
    const key = await api.importKey("raw", raw, cipher, false, ["encrypt"]);
    const body = encode(await api.encrypt({ name: "AES-GCM", iv }, key, bytes));
    const envelopes = await Promise.all(
      recipients().map(async ([id, l]) => {
        try {
          const nonce = crypto.getRandomValues(new Uint8Array(12));
          const sealed = await api.encrypt(
            { name: "AES-GCM", iv: nonce },
            await shared(l.pub),
            raw,
          );
          if (lines.get(id) === l)
            return [id, encode([...nonce, ...new Uint8Array(sealed)])];
        } catch {}
      }),
    );
    if (!active || closed || session.muted || !envelopes.some(Boolean)) return;
    output.push({
      at: performance.now(),
      frame: { n, body, keys: envelopes.filter(Boolean) },
    });
    if (output.length > 3) output.shift();
    net.wake();
  }
  async function play(id, l, chunk) {
    if (closed || !l.pub || lines.get(id) !== l) return;
    const wrap = decode(chunk.key);
    const raw = await api.decrypt(
      { name: "AES-GCM", iv: wrap.slice(0, 12) },
      await shared(l.pub),
      wrap.slice(12),
    );
    const key = await api.importKey("raw", raw, cipher, false, ["decrypt"]);
    const bytes = await api.decrypt(
      { name: "AES-GCM", iv },
      key,
      decode(chunk.body),
    );
    if (
      closed ||
      lines.get(id) !== l ||
      l.pc.connectionState === "connected" ||
      quiet.has(id) ||
      l.muted ||
      bytes.byteLength !== 2048
    )
      return;
    const pcm = speech(new Uint8Array(bytes)),
      sound = ctx.createBufferSource();
    sound.buffer = ctx.createBuffer(1, pcm.length, 8000);
    sound.buffer.copyToChannel(pcm, 0);
    if (!l.gain) {
      l.gain = ctx.createGain();
      l.gain.connect(ctx.destination);
    }
    sound.connect(l.gain);
    if (!l.next || l.next < ctx.currentTime) l.next = ctx.currentTime + 0.18;
    if (l.next > ctx.currentTime + 1.15) return;
    sound.start(l.next);
    l.next += sound.buffer.duration;
    if (!l.relayed) {
      l.relayed = true;
      update();
    }
  }
  function receive(p, l) {
    if (!session) return;
    l.pub = p.voice.pub;
    l.muted = p.voice.muted;
    adjust(l, p.id);
    if (l.muted || !l.pub || !Array.isArray(p.speech)) return;
    for (const chunk of p.speech) {
      if (!Number.isInteger(chunk.n) || chunk.n <= (l.last || 0)) continue;
      l.last = chunk.n;
      if (quiet.has(p.id) || l.pc.connectionState === "connected") continue;
      l.queue = (l.queue || Promise.resolve())
        .then(() => play(p.id, l, chunk))
        .catch(() => {});
    }
  }
  function adjust(l, id) {
    if (l?.gain)
      l.gain.gain.value =
        quiet.has(id) || l.muted || l.pc.connectionState === "connected"
          ? 0
          : 1;
  }
  function write(s) {
    if (!session) return;
    s.voice.pub = pub;
    capture();
    if (active) {
      const recent = output
        .filter((m) => performance.now() - m.at < 940)
        .map((m) => m.frame);
      if (recent.length) s.speech = recent;
    }
  }
  return {
    write,
    prepare,
    receive,
    adjust,
    capture,
    dispose() {
      closed = true;
      source?.disconnect();
      node?.disconnect();
      keys.clear();
      ctx.close().catch(() => {});
    },
  };
}
