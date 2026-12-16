import {
  houseShot,
  simulate,
  targets,
  rack,
  legalSpot,
  holes,
  team,
  suit,
} from "./billiards.js?v=aba7b153f181";
import { makeBoard } from "./baize.js?v=18827000b8e9";
import {
  channel,
  send,
  switchTable,
  lounge,
  frameOf,
  names,
  fresh,
} from "./pool-table.js?v=c893a9358651";
const markup = `<section class="pool">
<div class="clubhead"><b>8</b><div>Moonpool Club<small id="tableCode"></small></div></div>
<div class="poolMode">
<button id="joinSeat">Join table</button><button id="leaveSeat" hidden>Leave seat</button>
<button id="inviteSeat">Invite friend</button><button id="publicTable" hidden>Public table</button>
<button id="soloPool">Play solo</button>
</div>
<input aria-label="Invite link" id="invitation" readonly hidden>
<div class="poolScore"><strong id="mintSeat"></strong><span id="rackNum"></span><strong id="roseSeat"></strong></div>
<canvas id="matchView" tabindex="0" aria-label="Pool table. Click or drag to aim, or use the arrow keys to fine-tune your shot."></canvas>
<p id="umpire" role="status"></p>
<div class="cueBar">
<button id="placeBall" hidden>Move cue</button>
<label>Power <output id="force"></output><input type="range" min="4" max="100" value="94" id="strength"></label>
<label>Side spin <output id="side"></output><input type="range" min="-100" max="100" value="0" id="english"></label>
<button id="hitCue">Shoot</button>
</div>
<details class="house"><summary>How to play</summary>
<p>Tap or drag across the cloth to aim. Use ← and → on the table for fine adjustments. Side spin changes how the cue ball comes off rails. Set power, then shoot.</p>
<p>Pot a ball or send four object balls to rails on the break. An 8 on the break returns to the table. The first legal pot after the break decides solids or stripes. Sink yours to stay on.</p>
<p>Hit your own ball first, then pocket a ball or hit a rail. After a foul, tap Move cue to reposition the white. Clear your group, then tap a pocket to call the 8. An early 8, foul on the 8 when potted or wrong pocket loses the rack.</p>
<p>Two seats per table. Anyone with the link can watch or take a free seat. Stay at the club and shoot within two minutes. Leaving a seat resets the rack. Solo games stay on your device.</p></details>
</section>`;
function score(s, i, label) {
  const group = s.group[i],
    left = s.balls.filter((p, n) => p && suit(n) === group).length;
  return (
    label +
    " · " +
    (group
      ? left
        ? team(group) + " " + left
        : "On the 8"
      : s.n
        ? "Open"
        : i === s.turn
          ? "Break"
          : "Ready")
  );
}
// The Moonpool Club front desk: snooker against the computer, practice,
// trick shots and online snooker, beside the online 8-ball house table.
export function moonpoolHub({ show }) {
  show(
    "moonpool-hub",
    "Moonpool Club",
    `<section class="poolHub">
<p>Two tables under the hollow moon. Pick your game.</p>
<div class="hubTables">
<div class="hubTable snookerCard"><b class="hubBall red"></b><h3>Snooker</h3>
<p>A full-size table in 3D. Take on Bonbon, Kip or Supernova, practise the line-up or try the trick shots for Wool and medals.</p>
<button data-panel="snooker-computer">Play the computer</button>
<div class="hubRow"><button data-panel="snooker-practice">Practice</button><button data-panel="snooker-tricks">Trick shots</button><button data-panel="snooker-friend">Play a friend</button></div></div>
<div class="hubTable poolCard"><b class="hubBall eight">8</b><h3>8-ball</h3>
<p>The house table, online. Sit down at the public table, invite a friend with a link, or warm up against Party Sheep. Anyone can watch.</p>
<button data-panel="moonpool">Go to the 8-ball table</button></div>
</div></section>`,
  );
}
export function playPool({ show, article, modal }) {
  show("moonpool", "Moonpool Club", markup);
  const get = (id) => article.querySelector("#" + id),
    table = get("matchView"),
    draw = makeBoard(table),
    shoot = get("hitCue"),
    power = get("strength"),
    spin = get("english"),
    place = get("placeBall"),
    invite = get("invitation");
  let snapshot = "",
    local = null,
    film,
    task = 0,
    aim,
    placing = false,
    ready = false,
    required = false,
    dirty = true,
    last = "",
    lastPaint,
    waiting = 0,
    tip = "",
    until = 0;
  const alive = () => table.isConnected && modal.open;
  function tell(v) {
    tip = v;
    until = performance.now() + 2400;
  }
  function refresh() {
    if (!alive()) return;
    const t = performance.now(),
      net = local ? null : channel(),
      state = local || net.state;
    const frames = local ? frameOf(film) : net.moving ? net.balls : null;
    const over = state.winner !== null,
      busy = !local && net.busy;
    const seated = local || net.seat !== -1,
      playing = local || net.players.every(Boolean);
    const turn = state.turn === (local ? 0 : net.seat);
    ready =
      !over &&
      !frames &&
      !busy &&
      turn &&
      !!playing &&
      (!!local || !net.offline);
    const id = [
      local ? "solo" : net.room,
      local ? state.n : net.rev,
      !!frames,
      !!ready,
    ].join("/");
    if (last !== id) {
      last = id;
      dirty = true;
      if (!frames && !busy) {
        aim = {
          cue: state.balls[0].slice(),
          angle: 0,
          power: power.value / 100,
          spin: spin.value / 100,
          call: -1,
        };
        if (state.n && !over) {
          const [x, y] = aim.cue;
          const [u, v] =
            state.balls[
              targets(state).sort(
                (a, b) =>
                  Math.hypot(state.balls[a][0] - x, state.balls[a][1] - y) -
                  Math.hypot(state.balls[b][0] - x, state.balls[b][1] - y),
              )[0]
            ];
          aim.angle = Math.atan2(v - y, u - x);
        }
        required = targets(state)[0] === 8;
        placing = false;
      }
    }
    if (local && !turn && !frames && !over) {
      if (!waiting) waiting = t + 830;
      if (t > waiting) {
        strike(houseShot(state));
        return;
      }
    }
    // Skip DOM churn on idle frames. Replay frames only repaint the canvas.
    const visibleKey = [
      id,
      net?.version,
      net?.again?.join(),
      net?.status,
      net?.seconds,
      net?.seat,
      busy,
      placing,
      aim?.call,
      tip,
      t < until,
      power.value,
      spin.value,
    ].join("/");
    const paint = frames ? Math.floor(t / 16) : id;
    if (dirty || lastPaint !== paint) {
      draw(
        frames ? (local ? film.from : net.replay?.from) || state : state,
        frames || state.balls,
        ready ? aim : null,
      );
      dirty = false;
      lastPaint = paint;
    }
    if (visibleKey === snapshot) {
      task = requestAnimationFrame(refresh);
      return;
    }
    snapshot = visibleKey;
    const set = (el, v) => {
      if (el.textContent !== v) el.textContent = v;
    };
    const label = (i) =>
      local
        ? ["You", "Party Sheep"][i]
        : net.players[i]
          ? names[i] + (net.seat === i ? " (you)" : "")
          : "Seat " + (i + 1);
    const win = over && !frames;
    const display = frames
      ? (local ? film.from : net.replay?.from) || state
      : state;
    for (let i = 0; i < 2; i++) {
      const el = get(i ? "roseSeat" : "mintSeat");
      set(
        el,
        local || net.players[i] ? score(display, i, label(i)) : "Open seat",
      );
      el.classList.toggle(
        "serving",
        !!(local || net.players[i]) &&
          i === (win ? state.winner : display.turn),
      );
    }
    set(
      get("rackNum"),
      frames
        ? "In play"
        : win
          ? "Final"
          : "Shot " +
            (state.n + 1) +
            (!local && playing && net.seconds <= 30
              ? " · " + net.seconds + "s"
              : ""),
    );
    set(
      get("tableCode"),
      local
        ? "Practice · vs Party Sheep"
        : (net.room === lounge ? "Public table" : "Table " + net.room) +
            "  ·  " +
            (net.offline ? "Offline" : seated ? "Playing" : "Watching"),
    );
    get("joinSeat").hidden = !!seated || playing;
    get("joinSeat").disabled = busy || !!net?.offline;
    get("leaveSeat").disabled =
      get("inviteSeat").disabled =
      get("publicTable").disabled =
        busy;
    get("leaveSeat").hidden = !!local || !seated;
    get("publicTable").hidden =
      !!local || net.room === lounge || net.seat !== -1;
    get("inviteSeat").hidden = !!local;
    set(
      get("inviteSeat"),
      net?.room === lounge && !seated ? "Invite friend" : "Copy link",
    );
    get("soloPool").hidden = !local && seated;
    set(get("soloPool"), local ? "Back to live" : "Play solo");
    let message = frames
      ? "Balls in motion…"
      : win
        ? label(state.winner) + " wins · " + state.note
        : !playing
          ? seated
            ? "Waiting for a second player · share the link"
            : "Join the live table, invite a friend or play solo."
          : (state.n ? state.note + "  ·  " : "") +
            (turn
              ? placing
                ? "Tap a free spot"
                : required && aim?.call === -1
                  ? "Tap a pocket for the 8"
                  : "Your shot · drag to aim"
              : label(state.turn) + " to shoot");
    if (!local && net.status) message = net.status;
    set(get("umpire"), t < until ? tip : message);
    place.hidden = !ready || !state.hand;
    set(place, placing ? "Aim now" : "Move cue");
    const again = win && seated;
    set(
      shoot,
      again
        ? local
          ? "New rack"
          : net.again[net.seat]
            ? "Requested"
            : "Rematch"
        : busy
          ? "Sending…"
          : "Shoot",
    );
    shoot.disabled = again
      ? !!busy || !!net?.again[net.seat]
      : !ready || placing || (required && aim?.call === -1);
    spin.disabled = power.disabled = !ready;
    set(get("force"), power.value + "%");
    set(
      get("side"),
      spin.value === "0"
        ? "Off"
        : Math.abs(spin.value) + (spin.value < 0 ? " L" : " R"),
    );

    task = requestAnimationFrame(refresh);
  }
  function strike(shot) {
    const from = local;
    if (from) {
      const r = simulate(from, shot, true);
      if (!r) {
        tell("Move the cue ball to an open spot");
        return;
      }
      film = { ...r, from, start: performance.now() };
      local = r.next;
      waiting = 0;
    } else send("strike", shot);
    ready = false;
    power.value = 62;
    spin.value = 0;
    until = 0;
    cancelAnimationFrame(task);
    task = requestAnimationFrame(refresh);
  }
  shoot.onclick = () => {
    if (shoot.disabled) return;
    if ((local || channel().state).winner !== null) {
      if (local) {
        local = rack();
        film = null;
        last = "";
      } else send("again");
    } else if (ready) strike(aim);
  };
  power.oninput = spin.oninput = () => {
    if (ready) {
      aim.power = power.value / 100;
      aim.spin = spin.value / 100;
      dirty = true;
    }
  };
  place.onclick = () => {
    placing = !placing;
    dirty = true;
  };
  function steer(e, start) {
    if (!ready || !aim) return;
    const b = table.getBoundingClientRect(),
      x = ((e.clientX - b.left) / b.width) * 1108 - 54,
      y = ((e.clientY - b.top) / b.height) * 608 - 54;
    if (placing) {
      if (legalSpot((local || channel().state).balls, x, y)) {
        aim.cue = [x, y];
        placing = false;
        dirty = true;
        until = 0;
      } else tell("Choose an open spot on the felt");
      return;
    }
    const hole = holes.findIndex(([u, v]) => Math.hypot(u - x, v - y) < 48);
    if (start && required && hole !== -1) {
      aim.call = hole;
      dirty = true;
      tell("Pocket called · now aim");
      return;
    }
    if (start) table.setPointerCapture(e.pointerId);
    aim.angle = Math.atan2(y - aim.cue[1], x - aim.cue[0]);
    dirty = true;
  }
  table.onpointerdown = (e) => steer(e, true);
  table.onpointermove = (e) => {
    if (table.hasPointerCapture(e.pointerId) && e.buttons) steer(e, false);
  };
  table.onkeydown = (e) => {
    if (!ready || !["ArrowLeft", "ArrowRight"].includes(e.key)) return;
    e.preventDefault();
    e.stopPropagation();
    aim.angle +=
      (e.key === "ArrowLeft" ? -1 : 1) * (e.shiftKey ? 0.015 : 0.002);
    aim.angle = Math.atan2(Math.sin(aim.angle), Math.cos(aim.angle));
    dirty = true;
  };
  get("soloPool").onclick = () => {
    if (!local && channel().seat !== -1) return;
    local = local ? null : rack();
    film = null;
    last = "";
    power.value = 94;
    spin.value = 0;
    waiting = until = 0;
    invite.hidden = true;
  };
  get("joinSeat").onclick = () => send("join");
  get("leaveSeat").onclick = () => send("leave");
  get("publicTable").onclick = () => {
    invite.hidden = true;
    switchTable(lounge);
  };
  get("inviteSeat").onclick = async () => {
    if (local) return;
    const t = channel(),
      create = t.room === lounge && t.seat === -1;
    const room = create ? fresh() : t.room;
    const url = new URL(location.pathname, location.origin);
    url.searchParams.set("pool", room);
    invite.hidden = false;
    invite.value = url.href;
    invite.select();
    const inviteReady = create ? switchTable(room) : Promise.resolve(true);
    try {
      await navigator.clipboard.writeText(url.href);
      tell("Link copied · share with your friend");
    } catch {
      tell("Copy the selected link to share");
    }
    if (!(await inviteReady))
      tell("Couldn’t claim a seat. Check the connection.");
  };
  refresh();
}
