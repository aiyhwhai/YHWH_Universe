import { audioBridge } from "./voice-bridge.js?v=52a7a66e8a45";
import { hex } from "./room.js?v=7fd780b40d31";
// Audio only. The smaller pilot ID offers so simultaneous joins cannot
// generate competing offers. A fresh key invalidates every previous call.
const keyOK = (s) => typeof s === "string" && /^[a-f0-9]{16}$/.test(s);
export function voiceRoom(net, peers, update) {
  const lines = new Map(),
    quiet = new Set();
  let bridge,
    stream,
    session,
    busy = false,
    error = "",
    generation = 0,
    ended = false;
  const available = !!(
    navigator.mediaDevices?.getUserMedia && window.RTCPeerConnection
  );
  const stop = (s) => s?.getTracks().forEach((t) => t.stop());
  function close(id) {
    const line = lines.get(id);
    if (!line) return;
    lines.delete(id);
    line.pc.ontrack = line.pc.onconnectionstatechange = null;
    line.gain?.disconnect();
    line.pc.close();
    line.audio.pause();
    line.audio.srcObject = null;
    line.audio.remove();
  }
  function leave(reason = "") {
    if (!busy && !session) return;
    generation++;
    stop(stream);
    bridge?.dispose();
    bridge = null;
    for (const id of lines.keys()) close(id);
    stream = session = null;
    busy = false;
    ended = true;
    error = reason;
    update();
    net.wake();
  }
  async function join() {
    if (
      !available ||
      session ||
      busy ||
      net.status !== "online" ||
      document.hidden
    )
      return;
    const ticket = ++generation;
    busy = true;
    error = "";
    update();
    try {
      if (window.AudioWorkletNode && crypto.subtle)
        bridge = audioBridge(net, lines, quiet, update);
    } catch {}
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        video: false,
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      if (ticket !== generation || net.status !== "online" || document.hidden) {
        stop(s);
        return;
      }
      stream = s;
      const track = s.getAudioTracks()[0];
      track.onended = () => {
        if (generation === ticket) leave("Microphone disconnected.");
      };
      session = { key: hex(8), muted: false };
      ended = false;
      bridge?.prepare(s, session).catch(() => {});
      net.wake();
    } catch (e) {
      if (ticket === generation) {
        stop(stream);
        bridge?.dispose();
        bridge = null;
      }
      if (ticket === generation)
        error =
          e.name === "NotAllowedError"
            ? "Microphone blocked. Check site permissions."
            : "No microphone available. You can still type.";
    } finally {
      if (ticket === generation) {
        busy = false;
        update();
      }
    }
  }
  function toggle() {
    if (!session) return;
    session.muted = !session.muted;
    bridge?.capture();
    stream.getAudioTracks().forEach((t) => (t.enabled = !session.muted));
    net.wake();
    update();
  }
  const players = () => peers().filter((p) => keyOK(p.voice?.key));
  function play(line) {
    line.audio
      .play()
      .then(() => {
        line.blocked = false;
        update();
      })
      .catch(() => {
        line.blocked = true;
        update();
      });
  }
  async function call(p, offer) {
    const id = p.id,
      key = p.voice.key,
      call = offer?.call || hex(8);
    const pc = new RTCPeerConnection({
      iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
    });
    const audio = document.createElement("audio");
    audio.muted = quiet.has(id);
    audio.dataset.pilot = id;
    audio.autoplay = true;
    document.body.append(audio);
    const line = { pc, audio, key, call, start: Date.now() };
    lines.set(id, line);
    const valid = () => lines.get(id) === line;
    pc.onconnectionstatechange = () => {
      if (valid()) {
        bridge?.adjust(line, id);
        update();
      }
    };
    pc.ontrack = ({ track }) => {
      if (!valid() || track.kind !== "audio") return;
      audio.srcObject = new MediaStream([track]);
      play(line);
    };
    pc.addTrack(stream.getAudioTracks()[0], stream);
    if (offer) await pc.setRemoteDescription({ type: "offer", sdp: offer.sdp });
    if (!valid()) return;
    await pc.setLocalDescription(
      await (offer ? pc.createAnswer() : pc.createOffer()),
    );
    // One bounded description per side contains the ICE candidates. Stop
    // waiting if a mobile network blocks the public address lookup.
    if (pc.iceGatheringState !== "complete")
      await new Promise((resolve) => {
        const finish = () => {
          clearTimeout(timer);
          pc.onicegatheringstatechange = null;
          resolve();
        };
        const timer = setTimeout(finish, 2600);
        pc.onicegatheringstatechange = () => {
          if (pc.iceGatheringState === "complete") finish();
        };
      });
    if (!valid()) return;
    const sdp = pc.localDescription.sdp;
    if (sdp.length > 8192) throw Error();
    line.packet = { to: id, key, call, sdp };
    net.wake();
  }
  function receive(result, state) {
    if (state.endVoice) ended = false;
    if (!session || session.key !== state.voice?.key) return;
    const pool = players();
    for (const [id, line] of lines) {
      if (!pool.some((p) => p.id === id && p.voice.key === line.key)) {
        close(id);
        continue;
      }
      if (result.sent && state.signal === line.packet) line.packet = null;
    }
    for (const p of pool) {
      const offerer = net.id < p.id;
      const msg = result.signals?.find(
        (m) =>
          m.from === p.id &&
          m.key === p.voice.key &&
          keyOK(m.call) &&
          typeof m.sdp === "string" &&
          m.sdp.length <= 8192 &&
          /^m=audio /m.test(m.sdp) &&
          (m.sdp.match(/^m=/gm) || []).length === 1,
      );
      let line = lines.get(p.id);
      if (line) {
        bridge?.receive(p, line);
        if (
          offerer &&
          msg &&
          line.call === msg.call &&
          !line.answered &&
          line.pc.signalingState === "have-local-offer"
        ) {
          line.answered = true;
          line.pc
            .setRemoteDescription({ type: "answer", sdp: msg.sdp })
            .catch(() => {
              line.failed = true;
              update();
            });
        }
        if (!offerer && msg && msg.call !== line.call) close(p.id);
        else if (
          offerer &&
          !line.relayed &&
          line.pc.connectionState !== "connected" &&
          Date.now() - line.start > 21000
        )
          close(p.id);
        else continue;
      }
      if (offerer || msg)
        call(p, offerer ? null : msg).catch(() => {
          const l = lines.get(p.id);
          if (l) l.failed = true;
          update();
        });
    }
  }
  function write(s) {
    if (!session) {
      if (ended) s.endVoice = true;
      return;
    }
    s.voice = { ...session };
    bridge?.write(s);
    for (const l of lines.values())
      if (l.packet) {
        s.signal = l.packet;
        break;
      }
  }
  function status(id) {
    const l = lines.get(id);
    if (!session) return "In voice";
    if (l?.pc.connectionState === "connected") return "Connected";
    if (l?.relayed) return "Connected · Relay";
    return l && (l.failed || Date.now() - l.start > 13500)
      ? "Retrying"
      : "Connecting";
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) leave();
  });
  window.addEventListener("pagehide", () => leave());
  return {
    write,
    receive,
    join,
    leave,
    toggle,
    status,
    players,
    available,
    quiet,
    silence(id) {
      if (quiet.has(id)) quiet.delete(id);
      else quiet.add(id);
      const l = lines.get(id);
      if (l) {
        l.audio.muted = quiet.has(id);
        bridge?.adjust(l, id);
      }
      update();
    },
    forget: close,
    allowSound() {
      for (const line of lines.values()) if (line.blocked) play(line);
    },
    get blocked() {
      return Array.from(lines.values()).some((l) => l.blocked);
    },
    get session() {
      return session;
    },
    get busy() {
      return busy;
    },
    get error() {
      return error;
    },
  };
}
