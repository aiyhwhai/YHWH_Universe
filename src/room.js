import { validHeat } from "./heats.js?v=ce3a48fb6c3e";
import { cast } from "./rules.js?v=102ef7895264";
// The private capability exists only in this tab. The relay publishes a short
// digest as a display ID. Voice is a separate, opt-in peer connection.
import {
  endpoint,
  account,
  request,
  onAccountChange,
} from "./session.js?v=7d6b0e6ef51c";
export { endpoint };
export const hex = (n) =>
  Array.from(crypto.getRandomValues(new Uint8Array(n)), (x) =>
    x.toString(16).padStart(2, "0"),
  ).join("");
const validID = (id) => typeof id === "string" && /^[0-9a-f]{24}$/.test(id);
const inside = (n, lo, hi) => Number.isFinite(n) && n >= lo && n <= hi;
export function validGuest(p) {
  return (
    !!p &&
    validID(p.id) &&
    (p.heat === undefined || validHeat(p.heat)) &&
    (p.pilot === undefined || validID(p.pilot)) &&
    (p.help === undefined ||
      (Number.isInteger(p.help) && inside(p.help, 0, 11))) &&
    (p.gear === undefined ||
      (Array.isArray(p.gear) &&
        p.gear.length === 2 &&
        p.gear.every(
          (k, j) => Number.isInteger(k) && inside(k, 0, j ? 4 : 5),
        ))) &&
    Number.isSafeInteger(p.seq) &&
    p.seq > 0 &&
    inside(p.age, 0, 11500) &&
    [p.p, p.zone, p.pose, p.trail].every(Number.isInteger) &&
    inside(p.p, 0, cast.length - 1) &&
    inside(p.zone, 0, 4) &&
    inside(p.pose, 0, 4) &&
    inside(p.trail, 0, 2) &&
    inside(p.x, -345, 345) &&
    inside(p.z, -345, 345) &&
    inside(p.y, -5, 150) &&
    inside(p.yaw, -3.15, 3.15) &&
    inside(p.lean, -1.7, 1.7)
  );
}
export const alias = (p) =>
  validID(p.pilot)
    ? "✓ " + alias({ id: p.pilot })
    : [
        "Nova",
        "Frost",
        "Berry",
        "Sunny",
        "Cosmo",
        "Luna",
        "Mochi",
        "Orbit",
        "Spark",
        "Peach",
        "Jelly",
        "Puff",
        "Clover",
        "Skye",
        "Honey",
        "Peppy",
      ][parseInt(p.id[0], 16)] +
      " " +
      p.id.slice(-3).toUpperCase();
export function createRoom(read, receive) {
  const room = {
    id: "",
    number: 0,
    peers: [],
    status: "offline",
    start,
    stop,
    wake,
  };
  let token,
    seq = 0,
    generation = 0,
    lastSeen = 0,
    lastReply = 0,
    flight = 0,
    timer,
    failed = 0,
    lastSent = 0;
  const post = (state, ticket, signal) =>
    fetch(endpoint, {
      method: "POST",
      body: JSON.stringify({ token, seq: ticket, state }),
      credentials: "omit",
      referrerPolicy: "no-referrer",
      cache: "no-store",
      keepalive: !state,
      signal,
    });
  let unbind, linked, retryLink;
  async function bind(profile) {
    clearTimeout(retryLink);
    if (!profile) {
      delete room.pilot;
      linked = null;
      return;
    }
    if (!token || linked === profile.pilot) return;
    const secret = token;
    try {
      const confirmed = await request("attach", { guestToken: secret });
      if (secret === token && confirmed.pilot === account()?.pilot) {
        room.pilot = linked = confirmed.pilot;
        wake();
      }
    } catch {
      if (token === secret && profile === account())
        retryLink = setTimeout(() => bind(profile), 15000);
    }
  }
  function start() {
    if (token) return;
    token = hex(32);
    unbind = onAccountChange(bind);
    bind(account());
    lastReply = seq = lastSeen = lastSent = failed = 0;
    room.status = "connecting";
    receive(room);
    send();
  }
  function stop() {
    delete room.offer;
    generation++;
    clearTimeout(timer);
    if (token) post(null, ++seq).catch(() => {});
    token = null;
    unbind?.();
    bind(null);
    flight = 0;
    Object.assign(room, { id: "", number: 0, status: "offline", peers: [] });
    receive(room);
  }
  function plan(ms) {
    clearTimeout(timer);
    if (token) timer = setTimeout(send, ms);
  }
  function wake() {
    if (token) plan(Math.max(0, lastSent + 145 - Date.now()));
  }
  async function send() {
    if (!token) return;
    const now = Date.now();
    if (lastSeen && now - lastSeen > 11500) {
      room.peers = [];
      room.status = "reconnecting";
      lastSeen = 0;
      receive(room);
    }
    if (flight >= 2 || (!room.id && flight)) return plan(260);
    const state = read();
    if (!state) return stop();
    room.comms?.write(state);
    const viewing = room.viewing;
    if (viewing) {
      state.screen = viewing.packet();
      if (viewing.portable) {
        state.listening = true;
        if (state.screen.action === "tune") state.screen = {};
      }
    }
    const ticket = ++seq,
      id = generation,
      abort = new AbortController();
    const timeout = setTimeout(() => abort.abort(), 17000);
    flight++;
    lastSent = now;
    plan(
      failed
        ? Math.min(9000, 700 * 2 ** failed)
        : state.speech
          ? 204
          : viewing
            ? 750
            : state.link ||
                (state.heat &&
                  room.peers.some((p) => p.heat?.[4] === state.heat[4]))
              ? 175
              : !room.peers.length
                ? 1550
                : state.pose || room.peers.some((p) => p.pose)
                  ? 187
                  : 425,
    );
    try {
      const response = await post(state, ticket, abort.signal);
      if (!response.ok) throw Error();
      const result = await response.json();
      if (
        !validID(result.id) ||
        !Number.isInteger(result.room) ||
        !Array.isArray(result.peers)
      )
        throw Error();
      if (id !== generation || ticket <= lastReply) return;
      failed = 0;
      lastReply = ticket;
      lastSeen = Date.now();
      const fresh = !room.id || (!room.peers.length && result.peers.length);
      Object.assign(room, {
        id: result.id,
        number: result.room,
        peers: result.peers.filter(validGuest).slice(0, 11),
        status: "online",
      });
      room.comms?.receive(result, state);
      if (viewing && viewing === room.viewing && result.screen)
        viewing.receive(result.screen);
      receive(room);
      if (fresh) wake();
    } catch {
      if (id === generation && ticket > lastReply) {
        failed++;
        if (!lastSeen || Date.now() - lastSeen > 5500) {
          room.status = "reconnecting";
          receive(room);
        }
        plan(Math.min(9000, 700 * 2 ** Math.min(4, failed)));
      }
    } finally {
      clearTimeout(timeout);
      if (id === generation) flight--;
    }
  }
  return room;
}
