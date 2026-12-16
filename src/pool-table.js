import { endpoint } from "./session.js?v=76171fd0082f";
import { rack, simulate } from "./billiards.js?v=aba7b153f181";
// A table is shared by the 3D screen and the match view. Never put a seat key in an invitation.
const hex = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(32)), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
function seatKey() {
  let key;
  try {
    key = sessionStorage.getItem("moonSeat");
  } catch {}
  if (!/^[a-f0-9]{64}$/.test(key)) {
    key = hex();
    try {
      sessionStorage.setItem("moonSeat", key);
    } catch {}
  }
  return key;
}
const param = new URLSearchParams(globalThis.location?.search)
  .get("pool")
  ?.toUpperCase();
export const lounge = "LOUNGE";
export const fresh = () => hex().slice(0, 6).toUpperCase();
export const names = ["Mint", "Rose"];
const empty = (room) => ({
  state: rack(),
  room,
  seat: -1,
  rev: 0,
  players: [false, false],
  again: [false, false],
});
let received = 0;
let table = empty(/^[A-Z0-9]{6}$/.test(param) ? param : lounge),
  film,
  stamp = 0,
  secret,
  serial = 0,
  busy = false,
  next = 0,
  status = "Connecting…",
  offline = false;
const errors = {
  seat: "Waiting for another player",
  turn: "Wait for your turn",
  full: "Both seats are taken",
  stale: "Shot changed · aim again",
  invalid: "Check the cue ball and called pocket",
};
export function frameOf(film) {
  if (!film) return;
  const time = performance.now() - film.start;
  if (time >= film.duration) return;
  return film.frames[
    Math.min(film.frames.length - 1, Math.max(0, Math.floor(time / 20)))
  ];
}
export function channel() {
  const t = performance.now();
  if (t > next && !busy && !document.hidden) send("read");
  const moving = frameOf(film);
  const seconds = Math.max(
    0,
    Math.ceil(
      (table.stamp + 120000 - table.now - (performance.now() - received)) /
        1000,
    ),
  );
  return {
    ...table,
    status,
    offline,
    busy,
    seconds,
    balls: moving || table.state.balls,
    moving: !!moving,
    version: stamp + (moving ? Math.max(1, Math.floor(t / 41)) : 0),
  };
}
export function boardTitle(t) {
  if (t.offline) return "OFFLINE    /    PRACTICE AVAILABLE";
  const count = t.players.filter(Boolean).length;
  const state = t.state;
  return (
    t.room +
    "    /    " +
    (!count
      ? "OPEN TABLE"
      : count === 1
        ? "1 SEAT OPEN"
        : t.moving
          ? "IN PLAY"
          : state.winner !== null
            ? names[state.winner].toUpperCase() + " WINS"
            : names[state.turn].toUpperCase() + " TO SHOOT")
  );
}
export async function send(op, shot) {
  if (busy && op !== "read") return false;
  const id = ++serial;
  if (op !== "read") {
    busy = true;
    status = "";
  }
  next = Infinity;
  const cancel = new AbortController(),
    timeout = setTimeout(() => cancel.abort(), 12500);
  try {
    const res = await fetch(endpoint + "/pool", {
      method: "POST",
      body: JSON.stringify({
        op,
        room: table.room,
        rev: table.rev,
        secret: (secret ??= seatKey()),
        shot,
      }),
      credentials: "omit",
      referrerPolicy: "no-referrer",
      signal: cancel.signal,
    });
    if (!res.ok) throw Error();
    const r = await res.json();
    if (id !== serial) return false;
    if (r.room !== table.room || !r.state?.balls || r.state.balls.length !== 16)
      throw Error();
    const changed = r.rev !== table.rev || r.stamp !== table.stamp;
    if (
      offline ||
      changed ||
      r.seat !== table.seat ||
      r.again.join() !== table.again.join()
    )
      stamp += 10000000;
    if (changed) {
      film = null;
      const replay = r.replay;
      if (replay && r.stamp > r.now) {
        film = simulate(replay.from, replay.shot, true);
        if (film)
          film.start = performance.now() - Math.max(0, r.now - replay.start);
      }
    }
    if (changed || op !== "read" || offline || status === "Connecting…")
      status = errors[r.error] || "";
    received = performance.now();
    table = r;
    offline = false;
    return !r.error;
  } catch {
    if (id === serial) {
      offline = true;
      status = "Connection lost · retrying";
      stamp += 10000000;
    }
    return false;
  } finally {
    clearTimeout(timeout);
    if (id === serial) {
      busy = false;
      next =
        performance.now() +
        (offline ? 3800 : table.players.every(Boolean) ? 900 : 2100);
    }
  }
}
export async function switchTable(room) {
  if (busy) return false;
  if (table.seat >= 0 && !(await send("leave"))) return false;
  serial++;
  table = empty(room);
  film = null;
  stamp += 10000000;
  status = "Connecting…";
  next = 0;
  const url = new URL(location.href);
  url.searchParams.set("pool", room);
  url.hash = "";
  history.replaceState(null, "", url);
  if (room === lounge) return send("read");
  return send("join");
}
