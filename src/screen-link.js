import { endpoint } from "./session.js?v=7d6b0e6ef51c";
// Single-use links. The random key stays in the fragment. Only encrypted session
// descriptions are exchanged through the service. No video or microphone upload.
const hex = (b) =>
  Array.from(b, (v) => v.toString(16).padStart(2, "0")).join("");
const random = () => hex(crypto.getRandomValues(new Uint8Array(32)));
const bytes = (hex) =>
  Uint8Array.from(hex.match(/../g), (n) => parseInt(n, 16));
const sleep = (n) => new Promise((resolve) => setTimeout(resolve, n));
export const screenSupported = () =>
  !!(globalThis.RTCPeerConnection && globalThis.crypto?.subtle);
async function setup(secret) {
  const key = await crypto.subtle.importKey(
    "raw",
    bytes(secret),
    "AES-GCM",
    false,
    ["encrypt", "decrypt"],
  );
  const id = hex(
    new Uint8Array(await crypto.subtle.digest("SHA-256", bytes(secret))),
  );
  async function packet(op, owner, data) {
    const cancel = new AbortController(),
      timer = setTimeout(() => cancel.abort(), 12000);
    try {
      const r = await fetch(endpoint + "/screen", {
        method: "POST",
        body: JSON.stringify({ id, op, owner, data }),
        referrerPolicy: "no-referrer",
        cache: "no-store",
        credentials: "omit",
        signal: cancel.signal,
      });
      if (!r.ok) throw Error(r.status === 410 ? "closed" : "connection");
      return await r.json();
    } finally {
      clearTimeout(timer);
    }
  }
  async function wrap(text) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const cipher = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv },
      key,
      new TextEncoder().encode(text),
    );
    return btoa(String.fromCharCode(...iv, ...new Uint8Array(cipher)));
  }
  async function open(data) {
    const b = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
    return new TextDecoder().decode(
      await crypto.subtle.decrypt(
        { name: "AES-GCM", iv: b.slice(0, 12) },
        key,
        b.slice(12),
      ),
    );
  }
  return { packet, wrap, open };
}
export function screenLink({ source, invite, changed, receive, end }) {
  const hosting = !!source,
    owner = hosting ? random() : undefined,
    secret = hosting ? random() : invite;
  const pc = new RTCPeerConnection({
    iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
  });
  let closed = false,
    timer,
    remove,
    disconnected;
  function close() {
    if (closed) return;
    closed = true;
    clearTimeout(timer);
    clearTimeout(disconnected);
    pc.ontrack = pc.onconnectionstatechange = null;
    pc.close();
    remove?.();
  }
  function fail(note) {
    if (closed) return;
    close();
    end(note);
  }
  function timeout(ms) {
    clearTimeout(timer);
    timer = setTimeout(
      () => fail("The screen link timed out. Create a fresh invitation."),
      ms,
    );
  }
  pc.onconnectionstatechange = () => {
    if (closed) return;
    const state = pc.connectionState;
    clearTimeout(disconnected);
    if (state === "connected") {
      clearTimeout(timer);
      changed(hosting ? "Sharing with one viewer" : "Watching live");
    } else if (state === "disconnected")
      disconnected = setTimeout(() => fail("Viewer connection ended."), 5000);
    else if (state === "failed" || state === "closed")
      fail("The browsers could not stay connected.");
  };
  pc.ontrack = ({ track }) => {
    if (closed || hosting || track.kind !== "video") {
      track.stop();
      return;
    }
    track.onended = () => fail("The host ended the stream.");
    receive(new MediaStream([track]));
  };
  async function local(desc) {
    await pc.setLocalDescription(desc);
    for (
      let i = 0;
      i < 36 && !closed && pc.iceGatheringState !== "complete";
      i++
    )
      await sleep(115);
    if (closed) throw Error();
    if (!pc.localDescription.sdp.includes("a=candidate:"))
      throw Error("no-network");
    return pc.localDescription.sdp;
  }
  async function start() {
    timeout(30000);
    const { packet, wrap, open } = await setup(secret);
    if (closed) return;
    if (hosting) {
      pc.addTransceiver(source.getVideoTracks()[0], {
        direction: "sendonly",
        streams: [source],
        sendEncodings: [{ maxBitrate: 1500000 }],
      });
      const blob = await wrap(await local(await pc.createOffer()));
      if (closed) return;
      await packet("offer", owner, blob);
      remove = () => packet("stop", owner).catch(() => {});
      if (closed) {
        remove();
        return;
      }
      const url = new URL(location.pathname, location.origin);
      url.searchParams.set("pool", "");
      url.hash = "watch=" + secret;
      changed("Waiting for one viewer · link expires in 3 minutes", url.href);
      timeout(180000);
      while (!closed) {
        await sleep(1800);
        if (closed) return;
        const { answer } = await packet("poll", owner);
        if (!answer || closed) continue;
        remove();
        remove = null;
        timeout(22000);
        changed("Connecting to your viewer…");
        await pc.setRemoteDescription({
          type: "answer",
          sdp: await open(answer),
        });
        return;
      }
    } else {
      const { offer } = await packet("read");
      if (closed) return;
      await pc.setRemoteDescription({ type: "offer", sdp: await open(offer) });
      if (pc.getTransceivers().some((t) => t.receiver.track.kind !== "video"))
        throw Error();
      const blob = await wrap(await local(await pc.createAnswer()));
      if (!closed) await packet("answer", undefined, blob);
    }
  }
  start().catch((e) =>
    fail(
      e.message === "no-network"
        ? "No direct connection available. Your tab stays private."
        : e.message === "closed"
          ? "Invite used, cancelled or expired. Ask for a new link."
          : "Couldn’t open a direct connection. Check both networks and try again.",
    ),
  );
  return { close };
}
