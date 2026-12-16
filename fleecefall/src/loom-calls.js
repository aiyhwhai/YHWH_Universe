// Loomworks voice and view-only screen sharing (G11), peer to peer over
// WebRTC, signalled through the Live Flock server (docs/server/world.md).
//
// The server passes one session description per pair and kind (`loom-signal
// { room, to, kind, sdp }`) and hands each member the ones waiting for them
// in the room heartbeat (`loom-state` → `signals`). It has no channel for ICE
// candidates, so every description is sent once gathering is complete, with
// its candidates inside. It also never says whether a description is an
// offer or an answer: an offer is the side that leaves the DTLS role open
// (a=setup:actpass), as every WebRTC offer does.
//
// Each answer names the offer it answers: its session line (s=, which
// browsers ignore) carries the offer's session id. An answer to an offer that
// has since been replaced is dropped instead of being paired with a
// connection that never made it.
//
// Voice is one audio section and nothing else. Anyone in voice offers to the
// members here; when two offer to each other at once, the member whose pilot
// id sorts higher gives way (WebRTC "perfect negotiation").
//
// A shared screen goes one way only, as the licence decision has it: a live
// picture to watch, never control, and no shared logins. The presenter's
// offer is send-only, each viewer's answer receive-only, with no data
// channel; the server refuses anything else.
//
// Muted members (the safety tools) are never called and never heard. Blocked
// members are not in the room's member list at all.

const SETUP_OPEN = /^a=setup:actpass\r?$/m;
export const isOffer = (sdp) => typeof sdp === "string" && SETUP_OPEN.test(sdp);
/** The pair member who gives way when both offer at once. */
export const politeTo = (me, other) => String(me) > String(other);
const sessionOf = (sdp) => /^o=\S+ (\d+) /m.exec(sdp || "")?.[1] || "";
/** An answer's description, marked with the offer it answers. */
export const answering = (answer, offer) => {
  const id = sessionOf(offer);
  return id ? answer.replace(/^s=.*$/m, "s=" + id) : answer;
};
/** Does this answer belong to our current offer? Unmarked answers are taken as they are. */
export const answers = (answer, offer) => {
  const mark = /^s=(\d+)\r?$/m.exec(answer || "")?.[1];
  return !mark || mark === sessionOf(offer);
};
export const callLimits = Object.freeze({
  // Offer again to a member who has not answered, just before the server drops
  // the signal (it keeps one 30 s). Not sooner: a fresh offer makes any answer
  // already on its way stale.
  reoffer: 25000,
  // The longest we wait for ICE gathering before sending what we have.
  gather: 3500,
  // Room heartbeats while a call or a shared screen is live, and while one is being set up.
  live: 3000,
  setup: 1000,
});

function gathered(pc, ms = callLimits.gather) {
  if (pc.iceGatheringState === "complete") return Promise.resolve();
  return new Promise((done) => {
    const stop = setTimeout(finish, ms);
    function finish() {
      clearTimeout(stop);
      pc.removeEventListener("icegatheringstatechange", check);
      done();
    }
    function check() {
      if (pc.iceGatheringState === "complete") finish();
    }
    pc.addEventListener("icegatheringstatechange", check);
  });
}

/**
 * Calls in one room. `call(op, extra)` is the account call; `onChange()` is
 * told whenever something the room panel shows has changed.
 */
export function createCalls({ room, me, call, onChange = () => {}, media = globalThis.navigator?.mediaDevices, RTC = globalThis.RTCPeerConnection, now = () => Date.now() }) {
  let ice = null, iceUntil = 0;
  let members = [], presenter = null, muted = new Set();
  const seen = new Set();
  const voice = { on: false, stream: null, mic: true, peers: new Map(), calling: new Map(), error: "" };
  const screen = { stream: null, viewers: new Map(), view: null, viewStream: null, from: null, error: "" };
  let busy = 0, closed = false;
  // All call work runs one step at a time: two descriptions being made on one
  // connection at once would send the wrong one. Heartbeats that arrive while
  // work is waiting collapse into the latest.
  let queue = Promise.resolve();
  const serial = (fn) => {
    const r = queue.then(fn);
    queue = r.catch(() => {});
    return r;
  };
  let latest = null, waiting = false;
  function queueUpdate(state) {
    latest = state;
    if (waiting) return queue;
    waiting = true;
    return serial(async () => {
      waiting = false;
      const s = latest;
      latest = null;
      await update(s);
    });
  }
  const changed = () => !closed && onChange();

  async function iceServers() {
    if (ice && now() < iceUntil) return ice;
    const r = await call("loom-ice", { room });
    ice = r.status === 200 && Array.isArray(r.body?.iceServers) ? r.body.iceServers : [{ urls: ["stun:stun.cloudflare.com:3478"] }];
    iceUntil = now() + Math.max(60, Math.min(+r.body?.ttl || 300, 4 * 3600) - 60) * 1000;
    return ice;
  }
  async function signal(to, kind, pc, offer) {
    await gathered(pc);
    let sdp = pc.localDescription?.sdp;
    if (!sdp || closed) return false;
    if (offer) sdp = answering(sdp, offer);
    const r = await call("loom-signal", { room, to, kind, sdp });
    return r.status === 200;
  }
  const work = async (fn) => {
    busy++;
    try {
      return await fn();
    } catch {
      return null;
    } finally {
      busy--;
      changed();
    }
  };

  // ---- Voice ------------------------------------------------------------------
  // Every attempt gets a connection of its own: offers are sent whole (no
  // trickled candidates), so there is nothing to renegotiate, and a stale
  // offer or answer can never leave a connection half changed.
  async function voicePeer(pilot) {
    dropVoicePeer(pilot);
    const pc = new RTC({ iceServers: await iceServers() });
    const p = { pc, audio: null, offered: now() };
    voice.peers.set(pilot, p);
    pc.ontrack = (e) => {
      if (!p.audio) {
        p.audio = document.createElement("audio");
        p.audio.autoplay = true;
        p.audio.dataset.pilot = pilot;
        p.audio.hidden = true;
        document.body.append(p.audio);
      }
      p.audio.srcObject = e.streams[0] || new MediaStream([e.track]);
      p.audio.muted = muted.has(pilot);
      p.audio.play?.().catch(() => {});
    };
    pc.onconnectionstatechange = () => changed();
    return p;
  }
  function dropVoicePeer(pilot) {
    const p = voice.peers.get(pilot);
    if (!p) return;
    p.pc.close();
    p.audio?.remove();
    voice.peers.delete(pilot);
  }
  async function offerVoice(pilot) {
    const p = await voicePeer(pilot);
    // One audio section, sending our microphone and receiving theirs.
    p.pc.addTransceiver(voice.stream.getAudioTracks()[0], { direction: "sendrecv" });
    await p.pc.setLocalDescription(await p.pc.createOffer());
    await signal(pilot, "voice", p.pc);
  }
  async function voiceSignal(from, sdp) {
    if (!voice.on) {
      // Someone in voice is calling: show it, answer once the player joins.
      if (isOffer(sdp)) voice.calling.set(from, { at: now(), sdp });
      return;
    }
    const old = voice.peers.get(from);
    if (isOffer(sdp)) {
      // Both called at once: the higher pilot id keeps its own offer.
      if (old?.pc.signalingState === "have-local-offer" && !politeTo(me, from)) return;
      const p = await voicePeer(from);
      await p.pc.setRemoteDescription({ type: "offer", sdp });
      // Answer on the offer's own audio section, with our microphone in it.
      for (const t of p.pc.getTransceivers()) {
        t.direction = "sendrecv";
        await t.sender.replaceTrack(voice.stream?.getAudioTracks()[0] || null);
      }
      await p.pc.setLocalDescription(await p.pc.createAnswer());
      p.offered = now();
      await signal(from, "voice", p.pc, sdp);
    } else if (old?.pc.signalingState === "have-local-offer" && answers(sdp, old.pc.localDescription?.sdp)) {
      try {
        await old.pc.setRemoteDescription({ type: "answer", sdp });
      } catch {
        dropVoicePeer(from); // not an answer to this offer: call again
      }
    }
  }
  async function joinVoice() {
    if (voice.on) return true;
    voice.error = "";
    try {
      voice.stream = await media.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false });
    } catch (e) {
      voice.error = e?.name === "NotAllowedError" ? "mic-denied" : "mic-missing";
      changed();
      return false;
    }
    voice.on = true;
    voice.mic = true;
    // Answer whoever is already calling, then call everyone else here.
    const waiting = [...voice.calling];
    voice.calling.clear();
    changed();
    for (const [from, c] of waiting) if (!muted.has(from)) await work(() => voiceSignal(from, c.sdp));
    await work(() => upkeep());
    return true;
  }
  function leaveVoice() {
    voice.on = false;
    for (const [, p] of voice.peers) {
      p.pc.close();
      p.audio?.remove();
    }
    voice.peers.clear();
    voice.stream?.getTracks().forEach((t) => t.stop());
    voice.stream = null;
    changed();
  }
  function setMic(on) {
    voice.mic = !!on;
    voice.stream?.getAudioTracks().forEach((t) => (t.enabled = voice.mic));
    changed();
  }

  // ---- Screen -----------------------------------------------------------------
  async function present() {
    if (screen.stream) return true;
    screen.error = "";
    if (!media?.getDisplayMedia) {
      screen.error = "no-screen";
      changed();
      return false;
    }
    let stream;
    try {
      stream = await media.getDisplayMedia({ video: { frameRate: { ideal: 15, max: 30 } }, audio: false });
    } catch {
      return false; // the player cancelled the picker
    }
    // The rest waits its turn with the room's other call work.
    return serial(() => presentWith(stream));
  }
  async function presentWith(stream) {
    const r = await call("loom-present", { room, on: true });
    if (r.status !== 200) {
      stream.getTracks().forEach((t) => t.stop());
      screen.error = r.body?.error === "presenter" ? "taken" : "failed";
      changed();
      return false;
    }
    screen.stream = stream;
    presenter = me;
    // The browser's own "Stop sharing" ends it too.
    stream.getVideoTracks()[0]?.addEventListener("ended", () => serial(() => stopPresenting()));
    changed();
    await work(() => upkeep());
    return true;
  }
  async function stopPresenting(tell = true) {
    if (!screen.stream) return;
    screen.stream.getTracks().forEach((t) => t.stop());
    screen.stream = null;
    for (const [, v] of screen.viewers) v.pc.close();
    screen.viewers.clear();
    if (presenter === me) presenter = null;
    changed();
    if (tell) await call("loom-present", { room, on: false });
  }
  async function offerScreen(pilot) {
    screen.viewers.get(pilot)?.pc.close();
    const pc = new RTC({ iceServers: await iceServers() });
    const v = { pc, offered: now(), state: "calling" };
    screen.viewers.set(pilot, v);
    for (const track of screen.stream.getTracks()) pc.addTransceiver(track, { direction: "sendonly", streams: [screen.stream] });
    pc.onconnectionstatechange = () => {
      v.state = pc.connectionState;
      changed();
    };
    await pc.setLocalDescription(await pc.createOffer());
    await signal(pilot, "screen", pc);
  }
  async function screenSignal(from, sdp) {
    if (isOffer(sdp)) {
      // Only the room's presenter may show a screen; the server checks it too.
      if (from !== presenter || from === me) return;
      closeView();
      const pc = new RTC({ iceServers: await iceServers() });
      screen.view = pc;
      screen.from = from;
      pc.ontrack = (e) => {
        screen.viewStream = e.streams[0] || new MediaStream([e.track]);
        changed();
      };
      pc.onconnectionstatechange = () => changed();
      await pc.setRemoteDescription({ type: "offer", sdp });
      // Receive only: nothing of ours goes back to the presenter.
      for (const t of pc.getTransceivers()) t.direction = "recvonly";
      await pc.setLocalDescription(await pc.createAnswer());
      await signal(from, "screen", pc, sdp);
    } else {
      const v = screen.viewers.get(from);
      if (v?.pc.signalingState === "have-local-offer" && answers(sdp, v.pc.localDescription?.sdp)) await v.pc.setRemoteDescription({ type: "answer", sdp });
    }
  }
  function closeView() {
    screen.view?.close();
    screen.view = null;
    screen.viewStream = null;
    screen.from = null;
  }

  // ---- Every heartbeat ----------------------------------------------------------
  async function upkeep() {
    const here = members.filter((m) => m.here && m.pilot !== me && !muted.has(m.pilot)).map((m) => m.pilot);
    if (voice.on) {
      for (const [pilot, p] of voice.peers)
        if (!here.includes(pilot)) {
          p.pc.close();
          p.audio?.remove();
          voice.peers.delete(pilot);
        }
      for (const pilot of here) {
        const p = voice.peers.get(pilot);
        const live = p && ["connected", "connecting"].includes(p.pc.connectionState);
        if (!live && (!p || now() - p.offered > callLimits.reoffer)) await offerVoice(pilot);
      }
    }
    if (screen.stream) {
      for (const [pilot, v] of screen.viewers)
        if (!here.includes(pilot)) {
          v.pc.close();
          screen.viewers.delete(pilot);
        }
      for (const pilot of here) {
        const v = screen.viewers.get(pilot);
        const live = v && ["connected", "connecting"].includes(v.pc.connectionState);
        if (!live && (!v || now() - v.offered > callLimits.reoffer)) await offerScreen(pilot);
      }
    }
  }

  /** Feed one `loom-state` answer in. */
  async function update(state) {
    if (closed || !state) return;
    members = Array.isArray(state.members) ? state.members : [];
    muted = new Set(members.filter((m) => m.muted).map((m) => m.pilot));
    for (const [pilot, p] of voice.peers) if (p.audio) p.audio.muted = muted.has(pilot);
    const was = presenter;
    presenter = typeof state.presenter === "string" ? state.presenter : null;
    // Lost the screen (silent too long, or taken over after a drop).
    if (screen.stream && presenter !== me) await stopPresenting(false);
    if (screen.view && presenter !== screen.from) closeView();
    // Calls waiting for us, oldest first, each once.
    const signals = (Array.isArray(state.signals) ? state.signals : []).slice().sort((a, b) => a.at - b.at);
    for (const s of signals) {
      const key = `${s.sender}|${s.kind}|${s.at}`;
      if (seen.has(key) || typeof s.sdp !== "string") continue;
      seen.add(key);
      if (muted.has(s.sender)) continue;
      await work(() => (s.kind === "voice" ? voiceSignal(s.sender, s.sdp) : s.kind === "screen" ? screenSignal(s.sender, s.sdp) : null));
    }
    for (const [pilot, c] of voice.calling) if (now() - c.at > 30000 || !members.some((m) => m.pilot === pilot && m.here)) voice.calling.delete(pilot);
    await work(() => upkeep());
    if (was !== presenter) changed();
  }

  /** How soon the room should send its next heartbeat. */
  function pace() {
    const settingUp = busy > 0 || [...voice.peers.values(), ...screen.viewers.values()].some((p) => !["connected"].includes(p.pc.connectionState)) || (screen.view && screen.view.connectionState !== "connected");
    if (settingUp && (voice.on || screen.stream || screen.view)) return callLimits.setup;
    if (voice.on || screen.stream || presenter || voice.calling.size) return callLimits.live;
    return null; // the room's own pace
  }

  function close() {
    leaveVoice();
    stopPresenting();
    closeView();
    closed = true;
  }

  return {
    update: queueUpdate,
    pace,
    joinVoice: () => serial(joinVoice),
    leaveVoice: () => serial(leaveVoice),
    setMic,
    present,
    stopPresenting: () => serial(() => stopPresenting()),
    close,
    get voice() {
      return {
        on: voice.on,
        mic: voice.mic,
        error: voice.error,
        calling: [...voice.calling.keys()],
        peers: [...voice.peers].map(([pilot, p]) => ({ pilot, state: p.pc.connectionState, })),
      };
    },
    get screen() {
      return {
        presenting: !!screen.stream,
        presenter,
        error: screen.error,
        viewers: [...screen.viewers].map(([pilot, v]) => ({ pilot, state: v.pc.connectionState })),
        stream: screen.viewStream,
        localStream: screen.stream,
        watching: screen.view ? screen.view.connectionState : null,
      };
    },
    canShare: () => !!media?.getDisplayMedia,
    canTalk: () => !!media?.getUserMedia && !!RTC,
  };
}
