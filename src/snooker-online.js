// Online snooker client: two seats and any number of spectators per room,
// with the frame held by Live Flock (POST /v1/snooker). Never put a seat key
// in an invitation: the link carries only the room code.
import { endpoint } from "./session.js?v=76171fd0082f";
import { newFrame } from "./snooker.js?v=70fdfeb2012e";

const hex = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(32)), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
function seatKey() {
  let key;
  try {
    key = sessionStorage.getItem("snookerSeat");
  } catch {}
  if (!/^[a-f0-9]{64}$/.test(key)) {
    key = hex();
    try {
      sessionStorage.setItem("snookerSeat", key);
    } catch {}
  }
  return key;
}
export const roomCode = () => hex().slice(0, 6).toUpperCase();
export const validRoom = (code) => /^[A-Z0-9]{6}$/.test(code || "");
export const seatNames = ["Mint", "Rose"];
const errors = {
  seat: "Waiting for a second player",
  turn: "Wait for your turn",
  full: "Both seats are taken · you are watching",
  stale: "The table changed · try again",
  invalid: "That stroke isn't allowed",
  active: "The frame is still on",
};

/**
 * Connect to a room. `onChange(table)` runs whenever the table changes; the
 * table is { room, seat, players, again, frame, rev, replay, status, offline,
 * busy, seconds }.
 */
export function connect(room, onChange) {
  let table = {
      room,
      seat: -1,
      rev: -1,
      players: [false, false],
      again: [false, false],
      frame: newFrame(),
      stamp: 0,
      now: 0,
      replay: null,
    },
    status = "Connecting…",
    offline = false,
    busy = false,
    serial = 0,
    next = 0,
    received = 0,
    closed = false,
    timer = 0;
  const secret = seatKey();
  const view = () => ({
    ...table,
    status,
    offline,
    busy,
    seconds: Math.max(
      0,
      Math.ceil((table.stamp + 120000 - table.now - (performance.now() - received)) / 1000),
    ),
  });
  async function send(op, extra = {}) {
    if (closed || (busy && op !== "read")) return false;
    const id = ++serial;
    if (op !== "read") {
      busy = true;
      status = "";
      onChange(view(), "busy");
    }
    next = Infinity;
    const cancel = new AbortController(),
      timeout = setTimeout(() => cancel.abort(), 12500);
    try {
      const res = await fetch(endpoint + "/snooker", {
        method: "POST",
        body: JSON.stringify({ op, room, rev: table.rev, secret, ...extra }),
        credentials: "omit",
        referrerPolicy: "no-referrer",
        signal: cancel.signal,
      });
      if (!res.ok) throw Error(res.status);
      const r = await res.json();
      if (id !== serial || closed) return false;
      if (r.room !== room || !Array.isArray(r.frame?.balls)) throw Error("reply");
      const changed = r.rev !== table.rev;
      const reason = changed ? "frame" : "seat";
      received = performance.now();
      const was = JSON.stringify([table.seat, table.players, table.again]);
      table = r;
      if (changed || op !== "read" || offline || status === "Connecting…")
        status = errors[r.error] || "";
      offline = false;
      if (changed || was !== JSON.stringify([r.seat, r.players, r.again]) || op !== "read")
        onChange(view(), reason);
      return !r.error;
    } catch {
      if (id === serial && !closed) {
        offline = true;
        status = "Connection lost · retrying";
        onChange(view(), "offline");
      }
      return false;
    } finally {
      clearTimeout(timeout);
      if (id === serial) {
        busy = false;
        next = performance.now() + (offline ? 3800 : table.players.every(Boolean) ? 900 : 2100);
      }
    }
  }
  function tick() {
    if (closed) return;
    // A hidden tab (say while the link is being shared) still checks in now
    // and then, so its seat is kept.
    const due = document.hidden ? Math.max(next, received + 15000) : next;
    if (performance.now() > due && !busy) send("read");
    timer = setTimeout(tick, 250);
  }
  tick();
  return {
    get table() {
      return view();
    },
    join: () => send("join"),
    leave: () => send("leave"),
    strike: (input) => send("strike", { input }),
    decide: (choice) => send("decide", { choice }),
    again: () => send("again"),
    close(leave = true) {
      if (leave && table.seat >= 0) send("leave");
      closed = true;
      clearTimeout(timer);
    },
  };
}
