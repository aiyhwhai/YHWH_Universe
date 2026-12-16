// Moonpool Snooker: the hall where the player meets the computer, practises,
// takes on trick shots or plays a friend online. The rules live in snooker.js,
// the physics in snooker-table.js and the computer in snooker-ai.js; this
// module turns them into a game: aiming, the scoreboard, commentary, choices
// after a foul and the results with their Wool and medals.
import { createScene } from "./snooker-scene.js?v=da36ebcd4ca8";
import { sound, isMuted, setMuted } from "./snooker-sound.js?v=53d58215a4e0";
import {
  newFrame,
  nominations,
  ballOn,
  legalCuePlacement,
  redsLeft,
  coloursLeft,
  snookersNeeded,
  pointsRemaining,
  nameOf,
  value,
  isRed,
  SPOTS,
  BROWN,
  TABLE,
  COLOURS,
} from "./snooker.js?v=70fdfeb2012e";
import { aimPath, pocketName, RADIUS } from "./snooker-table.js?v=2f3934bdc286";
import { playStroke, decide, mustNominate } from "./snooker-stroke.js?v=a68a0ae0a4fb";
import { chooseStroke, LEVELS, drawLots } from "./snooker-ai.js?v=908b7ff6782e";
import {
  ROUTINES,
  TRICKS,
  routineFrame,
  trickFrame,
  judge,
  trickTier,
  routineTier,
  matchTier,
} from "./snooker-challenges.js?v=215312b745ec";
import { award, balance, tierOf, WIN_WOOL } from "./moonpool-rewards.js?v=e3934fd38874";
import { connect, roomCode, validRoom, seatNames } from "./snooker-online.js?v=0e9873be800b";

const R = RADIUS;
const medalNames = ["", "Bronze", "Silver", "Gold"];
const SWATCH = {
  16: "#ffd21f",
  17: "#11843f",
  18: "#7a4a22",
  19: "#1d4fd6",
  20: "#ff7fa8",
  21: "#121217",
};
const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const markup = `<section class="snk" data-mode="menu">
<div class="snkStage">
 <canvas id="snkCanvas" tabindex="0" aria-label="Snooker table. Drag to aim, use the arrow keys to fine-tune and Space to shoot."></canvas>
 <div class="snkBoard" aria-live="polite">
  <div class="snkSide" id="snkP0"><b></b><strong>0</strong><small></small></div>
  <div class="snkMid"><span id="snkBreak"></span><small id="snkInfo"></small></div>
  <div class="snkSide" id="snkP1"><b></b><strong>0</strong><small></small></div>
 </div>
 <div class="snkTools">
  <button id="snkMenu" aria-label="Menu">Menu</button>
  <button id="snkView" aria-label="Change camera">Overhead</button>
  <button id="snkGuide" aria-label="Aiming guide">Guide</button>
  <button id="snkSound" aria-label="Sound"></button>
  <button id="snkUndo" hidden>Undo</button>
  <button id="snkRerack" hidden>Re-rack</button>
  <button id="snkConcede" hidden>Concede</button>
 </div>
 <p class="snkCall" id="snkCall" role="status"></p>
 <div class="snkNominate" id="snkNominate" hidden></div>
 <div class="snkCue" id="snkCue">
  <div class="snkSpin" id="snkSpin" role="slider" tabindex="0" aria-label="Cue tip position: drag for spin, double-tap to centre" aria-valuetext="Centre ball"><i></i></div>
  <div class="snkFine"><button id="snkLeft" aria-label="Aim left">◀</button><button id="snkRight" aria-label="Aim right">▶</button></div>
  <label class="snkPower">Power <output id="snkForce">40%</output><input type="range" id="snkPower" min="2" max="100" value="40" aria-label="Power"></label>
  <button id="snkShoot" class="snkShoot">Shoot</button>
 </div>
 <div class="snkCard" id="snkCard" hidden></div>
 <p class="snkWool" id="snkWool" hidden></p>
</div>
</section>`;

/** Describe a stroke for the commentary line. */
export function describe(state, names) {
  const s = state.last;
  if (!s) return "";
  const who = names[s.player],
    them = names[1 - s.player],
    you = who === "You";
  const verb = (one, many) => (you ? many : one);
  if (s.conceded) return `${who} ${verb("concedes", "concede")} the frame`;
  if (s.foul) {
    const why = (s.reasons[0] || "foul").replaceAll("-", " ");
    const miss = s.miss ? " and a miss" : "";
    return `Foul${miss} · ${why} · ${s.penalty} to ${them}`;
  }
  if (s.scored) {
    const balls = s.potted.filter((id) => id !== 0);
    const what = balls.length > 1 ? `${balls.length} reds` : nameOf(balls[0]) || "a ball";
    const free = s.freeBall != null ? " as a free ball" : "";
    return `${who} ${verb("pots", "pot")} ${what}${free} · break ${state.break || s.scored}`;
  }
  return `${who} ${verb("misses", "miss")} · ${them} to play`;
}

export function playSnooker({ show, article, modal, start = {} }) {
  show("snooker", "Moonpool Snooker", markup);
  const root = article.querySelector(".snk");
  const $ = (id) => root.querySelector("#" + id);
  const canvas = $("snkCanvas"),
    card = $("snkCard"),
    call = $("snkCall"),
    power = $("snkPower"),
    shootBtn = $("snkShoot"),
    spinPad = $("snkSpin"),
    nominate = $("snkNominate");
  let scene;
  try {
    scene = createScene(canvas);
  } catch (e) {
    root.dataset.mode = "nogl";
    card.hidden = false;
    card.innerHTML = `<h3>3D is unavailable</h3><p>This browser could not start WebGL, which the snooker hall needs. The 8-ball table works everywhere.</p><button data-panel="moonpool">Play 8-ball</button>`;
    return;
  }

  // ------------------------------------------------------------ state
  let game = null,
    phase = "menu",
    aim = { angle: 0, power: 0.4, side: 0, top: 0, cue: null, nominated: null },
    guide = "full",
    online = null,
    tableSeen = -1,
    pending = null,
    tipTimer = 0;
  const history = [];
  const human = () => !!game && (game.kind === "practice" || game.kind === "trick" || game.humans[game.frame.turn]);

  function tell(text, ms = 3200) {
    call.textContent = text;
    call.classList.add("fresh");
    clearTimeout(tipTimer);
    tipTimer = setTimeout(() => call.classList.remove("fresh"), ms);
  }

  // ------------------------------------------------------------ scoreboard
  function board() {
    if (!game) {
      root.querySelector(".snkBoard").hidden = true;
      return;
    }
    root.querySelector(".snkBoard").hidden = false;
    const f = game.frame,
      solo = game.kind === "practice" || game.kind === "trick";
    for (const i of [0, 1]) {
      const el = $("snkP" + i);
      el.hidden = solo && i === 1;
      el.querySelector("b").textContent = game.names[i];
      el.querySelector("strong").textContent = f.scores[i];
      const need = !solo && !f.over ? snookersNeeded(f, i) : 0;
      el.querySelector("small").textContent = need
        ? `Needs ${need} snooker${need > 1 ? "s" : ""}`
        : f.highBreak[i]
          ? `High break ${f.highBreak[i]}`
          : "";
      el.classList.toggle("turn", !f.over && f.turn === i && !solo);
    }
    const reds = redsLeft(f).length;
    $("snkBreak").textContent = f.over
      ? "Frame over"
      : f.break
        ? `Break ${f.break}`
        : game.kind === "trick"
          ? game.trick.name
          : solo
            ? (game.routine?.name ?? "Practice")
            : `${pointsRemaining(f)} left`;
    const on = f.awaiting
      ? "Re-spotted black"
      : f.freeBall
        ? "Free ball"
        : f.phase === "red"
          ? "Red on"
          : f.phase === "colour"
            ? "Colour on"
            : nameOf(ballOn(f)[0]).replace(/^./, (c) => c.toUpperCase()) + " on";
    $("snkInfo").textContent = f.over ? "" : `${on} · ${reds} red${reds === 1 ? "" : "s"}`;
    $("snkWool").hidden = true;
  }

  // ------------------------------------------------------------ aiming
  function defaultCue(f) {
    const [bx, by] = SPOTS[BROWN];
    const tries = [
      aim.cue,
      [bx - 60, by + 120],
      [bx, by + 160],
      [bx - 120, by - 100],
      [bx - 2 * R - 4, by],
      [bx - 200, by],
    ];
    for (let a = 0; a <= 180; a += 10) {
      const t = (a * Math.PI) / 180;
      tries.push([bx - TABLE.dRadius * 0.9 * Math.sin(t), by - TABLE.dRadius * 0.9 * Math.cos(t)]);
    }
    return tries.find((p) => p && legalCuePlacement(f, p[0], p[1])) ?? [bx - 100, by];
  }
  function cuePos() {
    const f = game.frame;
    return f.inHand ? aim.cue : f.balls[0];
  }
  function aimAtNearest() {
    const f = game.frame,
      cue = cuePos(),
      on = nominations(f).filter((id) => f.balls[id]);
    if (!on.length || !cue) return;
    if (f.strokes === 0 && f.phase === "red" && redsLeft(f).length === 15) {
      // Break-off: aim for the side of the pack.
      const top = Math.max(...redsLeft(f).map((id) => f.balls[id][1]));
      const back = Math.min(...redsLeft(f).map((id) => f.balls[id][0]));
      aim.angle = Math.atan2(top + 4 - cue[1], back + 60 - cue[0]);
      aim.side = 0.35;
      aim.top = 0;
      aim.power = 0.55;
      power.value = 55;
      return;
    }
    const near = on
      .map((id) => [id, Math.hypot(f.balls[id][0] - cue[0], f.balls[id][1] - cue[1])])
      .sort((a, b) => a[1] - b[1])[0][0];
    aim.angle = Math.atan2(f.balls[near][1] - cue[1], f.balls[near][0] - cue[0]);
  }
  function autoNominate() {
    const f = game.frame;
    if (!mustNominate(f) && !f.freeBall) {
      aim.nominated = null;
      return;
    }
    const list = nominations(f);
    const balls = f.balls.slice();
    balls[0] = cuePos();
    const hit = aimPath(balls, aim.angle, cuePos()).hit;
    if (list.includes(hit)) {
      // With a free ball, aiming at a ball not on plays it as the free ball.
      aim.nominated = f.freeBall && ballOn(f).includes(hit) ? null : hit;
      if (mustNominate(f)) aim.nominated = hit;
    } else if (mustNominate(f) && !list.includes(aim.nominated)) aim.nominated = null;
  }
  function renderAim() {
    if (phase !== "aim" || !game) {
      scene.setAim(null, game?.frame);
      return;
    }
    autoNominate();
    const f = game.frame;
    scene.setAim(
      {
        cue: cuePos(),
        angle: aim.angle,
        power: aim.power,
        side: aim.side,
        top: aim.top,
        guide: game.kind === "online" && guide === "full" ? "short" : guide,
        legal: f.freeBall ? nominations(f) : mustNominate(f) ? nominations(f) : ballOn(f),
        nominated: aim.nominated,
        inHand: f.inHand,
      },
      f,
    );
    nominateBar();
    shootBtn.disabled = mustNominate(f) && aim.nominated == null;
    const dot = spinPad.querySelector("i");
    dot.style.left = 50 + aim.side * 38 + "%";
    dot.style.top = 50 - aim.top * 38 + "%";
    spinPad.setAttribute(
      "aria-valuetext",
      !aim.side && !aim.top
        ? "Centre ball"
        : `${aim.top > 0.1 ? "Top" : aim.top < -0.1 ? "Screw" : "Stun"}${aim.side ? ` with ${aim.side > 0 ? "right" : "left"} side` : ""}`,
    );
    $("snkForce").textContent = Math.round(aim.power * 100) + "%";
  }
  function nominateBar() {
    const f = game?.frame;
    const show = phase === "aim" && f && mustNominate(f);
    nominate.hidden = !show;
    if (!show) return;
    const list = nominations(f).filter((id) => !isRed(id));
    const key = list.join() + "/" + aim.nominated;
    if (nominate.dataset.key === key) return;
    nominate.dataset.key = key;
    nominate.innerHTML =
      `<span>Nominate</span>` +
      list
        .map(
          (id) =>
            `<button data-ball="${id}" aria-pressed="${aim.nominated === id}" style="--ball:${SWATCH[id]}" aria-label="${nameOf(id)}">${value(id)}</button>`,
        )
        .join("");
  }
  nominate.onclick = (e) => {
    const b = e.target.closest("[data-ball]");
    if (!b || phase !== "aim") return;
    const id = +b.dataset.ball,
      f = game.frame,
      cue = cuePos();
    aim.nominated = id;
    aim.angle = Math.atan2(f.balls[id][1] - cue[1], f.balls[id][0] - cue[0]);
    renderAim();
  };

  function toAim() {
    phase = "aim";
    root.dataset.mode = "aim";
    const f = game.frame;
    if (f.inHand && !(aim.cue && legalCuePlacement(f, ...aim.cue))) aim.cue = defaultCue(f);
    aimAtNearest();
    board();
    renderAim();
    canvas.focus({ preventScroll: true });
  }

  // ------------------------------------------------------------ strokes
  function shoot() {
    if (phase !== "aim" || shootBtn.disabled) return;
    const f = game.frame;
    const input = {
      angle: aim.angle,
      power: aim.power,
      side: aim.side,
      top: aim.top,
      nominated: aim.nominated,
    };
    if (f.inHand) input.cue = aim.cue;
    if (game.kind === "online") {
      phase = "wait";
      root.dataset.mode = "wait";
      scene.setAim(null, f);
      tell("Playing…");
      online.strike(input).then((ok) => {
        if (!ok && phase === "wait") toAim();
      });
      return;
    }
    const played = playStroke(f, input, true);
    if (!played) {
      tell(f.inHand ? "Place the cue ball in the D, clear of the other balls" : "Choose a ball to nominate first");
      return;
    }
    run(played, () => settle(played));
  }

  // Animate the cue then the balls.
  function run(played, done) {
    phase = "roll";
    root.dataset.mode = "roll";
    nominate.hidden = true;
    const { from, result, shot } = played;
    const cueAt = from.balls[0];
    let t = 0;
    const back = shot.power;
    const swing = () => {
      t += 1;
      const k = Math.min(1, t / 7);
      scene.setAim(
        {
          cue: cueAt,
          angle: shot.angle,
          power: back * (1 - k),
          side: shot.side,
          top: shot.top,
          guide: "off",
          stroke: -0.02 * k,
        },
        from,
      );
      if (k < 1) requestAnimationFrame(swing);
      else {
        sound.cue(shot.power);
        scene.replay(from.balls, result, {
          onEvent(kind, a, b, speed) {
            if (kind === "ball") sound.ball(speed);
            else if (kind === "cushion") sound.cushion(speed);
            else if (kind === "pot") sound.pot();
          },
          done,
        });
      }
    };
    swing();
  }

  function settle(played) {
    if (!alive()) return;
    history.push(game.frame);
    if (history.length > 60) history.shift();
    game.frame = played.next;
    scene.setBalls(game.frame.balls, game.frame);
    tell(describe(game.frame, game.names), 4200);
    board();
    if (game.kind === "trick") return trickDone(played);
    if (game.kind === "practice") return practiceDone(played);
    advance();
  }

  // ------------------------------------------------------------ flow
  function advance() {
    if (!alive() || !game) return;
    const f = game.frame;
    board();
    if (f.over) return frameOver();
    if (f.awaiting === "respot-choice") {
      if (game.kind === "computer" && !game.drawn) {
        game.drawn = true;
        const winner = drawLots();
        game.frame = { ...f, turn: winner };
        tell(`Level scores! The black is re-spotted and ${game.names[winner]} wins the draw.`, 5000);
      }
      const g = game.frame;
      if (game.kind !== "computer" || game.humans[g.turn])
        return choices(
          `The scores are level, so the black is re-spotted. You won the draw: who plays first, with the cue ball in hand?`,
          [
            ["first", "I'll play first"],
            ["second", `${game.names[1 - g.turn]} plays first`],
          ],
        );
      game.frame = decide(g, "first", g.turn);
      return advance();
    }
    if (!human()) return computerTurn();
    if (f.afterFoul && game.kind !== "practice") {
      const opts = [["play", "Play from here"], ["putback", "Put them back in"]];
      if (f.afterFoul.miss) opts.push(["replace", "Replace the balls"]);
      const free = f.freeBall ? " You have a free ball: aim at any ball to nominate it." : "";
      return choices(
        `${game.names[f.afterFoul.offender]} fouled${f.afterFoul.miss ? " and missed" : ""}. ${f.afterFoul.penalty} points to you.${free}`,
        opts,
      );
    }
    toAim();
  }

  function choices(text, options) {
    phase = "card";
    root.dataset.mode = "card";
    scene.setAim(null, game.frame);
    card.hidden = false;
    card.innerHTML =
      `<p>${esc(text)}</p><div class="snkRow">` +
      options.map(([k, label]) => `<button data-choice="${k}">${esc(label)}</button>`).join("") +
      "</div>";
    card.querySelector("button")?.focus();
  }
  function choose(k) {
    card.hidden = true;
    if (k === "play") return toAim();
    if (game.kind === "online") {
      phase = "wait";
      online.decide(k);
      return;
    }
    const next = decide(game.frame, k, game.frame.turn);
    if (!next) return toAim();
    history.push(game.frame);
    game.frame = next;
    scene.setBalls(next.balls, next);
    if (k === "replace") tell("The balls go back. Play it again.");
    if (k === "putback") tell(`${game.names[next.turn]} plays again from there.`);
    advance();
  }

  async function computerTurn() {
    phase = "think";
    root.dataset.mode = "think";
    scene.setAim(null, game.frame);
    const who = game.names[game.frame.turn];
    tell(`${who} is thinking…`, 60000);
    const f = game.frame,
      token = game;
    const t0 = performance.now();
    const pick = await chooseStroke(f, game.level, {
      pause: () => new Promise((r) => setTimeout(r, 0)),
    });
    if (!alive() || game !== token || game.frame !== f) return;
    // Take a moment over it, like a player would.
    await new Promise((r) => setTimeout(r, Math.max(0, 650 - (performance.now() - t0))));
    if (!alive() || game !== token) return;
    if (pick.kind === "choice") {
      const next = decide(f, pick.choice, f.turn);
      game.frame = next ?? f;
      tell(
        pick.choice === "putback"
          ? `${who} puts you back in`
          : pick.choice === "replace"
            ? `${who} asks for the balls to be replaced`
            : `${who} will play first`,
      );
      scene.setBalls(game.frame.balls, game.frame);
      return setTimeout(advance, 900);
    }
    const played = playStroke(f, pick.input, true);
    if (!played) {
      // Should not happen; play a safe roll-up rather than stall.
      game.frame = decide(f, "concede", f.turn) ?? f;
      return advance();
    }
    // Show the cue lining up before the stroke.
    scene.setAim(
      {
        cue: played.from.balls[0],
        angle: pick.input.angle,
        power: pick.input.power,
        side: pick.input.side,
        top: pick.input.top,
        guide: "off",
      },
      played.from,
    );
    tell(pick.kind === "safety" ? `${who} plays safe` : `${who} goes for the ${nameOf(pick.plan?.id) || "pot"}`);
    await new Promise((r) => setTimeout(r, 750));
    if (!alive() || game !== token) return;
    run(played, () => settle(played));
  }

  function frameOver() {
    phase = "card";
    root.dataset.mode = "card";
    scene.setAim(null, game.frame);
    const f = game.frame;
    if (game.kind === "online") return onlineOver();
    const won = f.winner === 0;
    const tier = matchTier(won, f.highBreak[0]);
    let prize = "";
    if (won && game.kind === "computer") {
      const got = award(`snooker/${game.level.id}`, {
        tier,
        score: f.highBreak[0],
        bonus: WIN_WOOL[game.level.id],
      });
      prize = reward(got, tier);
      sound.chime();
    }
    card.hidden = false;
    card.innerHTML = `<h3>${won ? "You win the frame!" : `${esc(game.names[f.winner])} wins the frame`}</h3>
<p class="snkFinal">${f.scores[0]} – ${f.scores[1]}</p>
<p>High breaks: you ${f.highBreak[0]} · ${esc(game.names[1])} ${f.highBreak[1]}</p>${prize}
<div class="snkRow"><button data-act="rematch">Rematch</button><button data-act="levels">Change opponent</button><button data-act="home">Menu</button></div>`;
    card.querySelector("button").focus();
  }

  function reward(got, tier) {
    if (!got) return tier ? `<p class="snkMedal">${medalNames[tier]} standard · progress could not be saved on this device</p>` : "";
    const parts = [];
    if (got.improved) parts.push(`<b class="medal t${got.tier}">${medalNames[got.tier]} medal</b>`);
    if (got.wool) parts.push(`+${got.wool} Wool`);
    const wool = $("snkWool");
    wool.hidden = false;
    wool.textContent = `Wool ${got.balance}`;
    return parts.length ? `<p class="snkMedal">${parts.join(" · ")}</p>` : "";
  }

  // ------------------------------------------------------------ practice
  function practiceDone(played) {
    const f = game.frame,
      r = game.routine;
    const cleared = f.over || (!redsLeft(f).length && !coloursLeft(f).length);
    if (r.tiers && (cleared || f.turn !== 0 || f.awaiting)) {
      // The visit is over: score the routine.
      const score = f.scores[0];
      const tier = routineTier(r, score);
      const got = tier ? award(`snooker-practice/${r.id}`, { tier, score }) : null;
      if (tier) sound.chime();
      phase = "card";
      root.dataset.mode = "card";
      scene.setAim(null, f);
      card.hidden = false;
      const goal = r.tiers.map((t, i) => `${medalNames[i + 1]} ${t}`).join(" · ");
      card.innerHTML = `<h3>${score >= r.tiers[2] ? "A total clearance!" : `Break of ${score}`}</h3>
<p>${goal}</p>${reward(got, tier)}
<div class="snkRow"><button data-act="again">Try again</button><button data-act="practice">Other routines</button><button data-act="home">Menu</button></div>`;
      card.querySelector("button").focus();
      return;
    }
    if (cleared) {
      tell(`Table cleared! Best break ${Math.max(...f.highBreak)}.`, 6000);
      return setTimeout(() => startPractice(r), 1800);
    }
    // Free table: every stroke is yours, whoever the rules say is next.
    game.frame = { ...f, turn: 0, afterFoul: null };
    toAim();
  }

  // ------------------------------------------------------------ tricks
  function trickDone(played) {
    const t = game.trick;
    const verdict = judge(t, played);
    phase = "card";
    root.dataset.mode = "card";
    scene.setAim(null, game.frame);
    card.hidden = false;
    let prize = "";
    if (verdict.done) {
      const tier = trickTier(game.attempt);
      const got = tier ? award(`trick-shots/${t.id}`, { tier }) : null;
      prize = reward(got, tier);
      sound.chime();
    }
    const next = TRICKS[TRICKS.indexOf(t) + 1];
    card.innerHTML = verdict.done
      ? `<h3>Made it!</h3><p>${esc(t.name)} on attempt ${game.attempt}.</p>${prize}
<div class="snkRow">${next ? `<button data-trick="${next.id}">Next: ${esc(next.name)}</button>` : ""}<button data-act="retry">Again</button><button data-act="tricks">All trick shots</button></div>`
      : `<h3>${esc(verdict.reason)}</h3><p>${esc(t.tip)}</p>
<div class="snkRow"><button data-act="retry">Try again</button><button data-act="tricks">All trick shots</button></div>`;
    card.querySelector("button").focus();
  }

  // ------------------------------------------------------------ menus
  function menu(kind = "home") {
    closeOnline();
    game = null;
    phase = "menu";
    root.dataset.mode = "menu";
    board();
    nominate.hidden = true;
    scene.setBalls(newFrame().balls, newFrame());
    scene.setAim(null);
    card.hidden = false;
    const wool = balance();
    const woolLine = wool == null ? "" : `<p class="snkPurse">Wool ${wool}</p>`;
    if (kind === "home") {
      card.innerHTML = `<h3>Moonpool Snooker</h3>${woolLine}
<div class="snkTiles">
 <button data-act="levels"><b>Play the computer</b><small>Three opponents, from first steps to century breaks</small></button>
 <button data-act="practice"><b>Practice</b><small>Free table, the line-up and the colours</small></button>
 <button data-act="tricks"><b>Trick shots</b><small>${TRICKS.filter((t) => tierOf("trick-shots/" + t.id)).length} of ${TRICKS.length} made</small></button>
 <button data-act="friend"><b>Play a friend</b><small>Online, with a link to share. Others can watch</small></button>
</div>
<details class="snkHelp"><summary>How to play</summary>
<p>Drag on the table to aim. In the player view, drag sideways to turn; tap a ball to aim straight at it. Use ◀ ▶ or the arrow keys to fine-tune and Space to shoot.</p>
<p>Set the power, then touch the cue ball pad to strike it off centre: low for screw, high for top spin, left or right for side. With the cue ball in hand, drag it anywhere in the D.</p>
<p>Pot a red, then nominate and pot a colour, until the reds are gone; then the colours in order. Hitting the wrong ball first, missing everything or going in-off is a foul worth at least four points to your opponent.</p></details>`;
    } else if (kind === "levels") {
      card.innerHTML = `<h3>Choose your opponent</h3><div class="snkTiles">${LEVELS.map(
        (l) =>
          `<button data-level="${l.id}"><b>${l.name} · ${l.title}</b><small>${l.blurb}</small><em>${medalNames[tierOf("snooker/" + l.id)] || "No medal yet"}</em></button>`,
      ).join("")}</div><div class="snkRow"><button data-act="home">Back</button></div>`;
    } else if (kind === "practice") {
      card.innerHTML = `<h3>Practice</h3><div class="snkTiles">${ROUTINES.map(
        (r) =>
          `<button data-routine="${r.id}"><b>${r.name}</b><small>${r.brief}</small>${r.tiers ? `<em>${medalNames[tierOf("snooker-practice/" + r.id)] || "Bronze " + r.tiers[0] + " · Silver " + r.tiers[1] + " · Gold " + r.tiers[2]}</em>` : ""}</button>`,
      ).join("")}</div><div class="snkRow"><button data-act="home">Back</button></div>`;
    } else if (kind === "tricks") {
      card.innerHTML = `<h3>Trick shots</h3><p>Gold on the first attempt, silver on the second, bronze on the third.</p><div class="snkTiles tricks">${TRICKS.map(
        (t, i) =>
          `<button data-trick="${t.id}"><b>${i + 1}. ${t.name}</b><small>${t.brief}</small><em class="medal t${tierOf("trick-shots/" + t.id)}">${medalNames[tierOf("trick-shots/" + t.id)] || "Not made yet"}</em></button>`,
      ).join("")}</div><div class="snkRow"><button data-act="home">Back</button></div>`;
    } else if (kind === "friend") {
      card.innerHTML = `<h3>Play a friend</h3><p>Start a table and send the link. The first two people to sit down play; anyone else with the link can watch.</p>
<div class="snkRow"><button data-act="host">Start a table</button></div>
<form class="snkJoin" data-act="join"><label>Have a code? <input name="code" maxlength="6" autocomplete="off" placeholder="ABC123" aria-label="Table code"></label><button>Join</button></form>
<div class="snkRow"><button data-act="home">Back</button></div>`;
    }
    card.querySelector("button")?.focus({ preventScroll: true });
  }

  function newGame(kind, extra) {
    closeOnline();
    history.length = 0;
    card.hidden = true;
    aim = { ...aim, side: 0, top: 0, cue: null, nominated: null };
    game = { kind, humans: [true, true], names: ["You", "You"], ...extra };
    $("snkUndo").hidden = !(kind === "practice" || kind === "trick");
    $("snkRerack").hidden = kind !== "practice";
    $("snkConcede").hidden = kind !== "computer" && kind !== "online";
    scene.setBalls(game.frame.balls, game.frame);
    board();
  }
  function startComputer(level, first = 0) {
    newGame("computer", {
      level,
      frame: newFrame({ first }),
      humans: [true, false],
      names: ["You", level.name],
      first,
    });
    tell(first ? `${level.name} breaks off` : "You break off. The cue ball is in hand: place it in the D.", 5000);
    advance();
  }
  function startPractice(routine) {
    newGame("practice", { routine, frame: routineFrame(routine) });
    tell(routine.brief, 6000);
    advance();
  }
  function startTrick(trick, attempt = 1) {
    newGame("trick", { trick, attempt, frame: trickFrame(trick) });
    tell(`${trick.name}: ${trick.brief}`, 7000);
    advance();
  }

  card.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b || !card.contains(b)) return;
    if (b.dataset.choice) return choose(b.dataset.choice);
    if (b.dataset.level) return startComputer(LEVELS.find((l) => l.id === b.dataset.level));
    if (b.dataset.routine) return startPractice(ROUTINES.find((r) => r.id === b.dataset.routine));
    if (b.dataset.trick) return startTrick(TRICKS.find((t) => t.id === b.dataset.trick));
    const act = b.dataset.act;
    if (act === "rematch") return startComputer(game.level, 1 - (game.first ?? 0));
    if (act === "again") return startPractice(game.routine);
    if (act === "retry") return startTrick(game.trick, game.attempt + 1);
    if (act === "host") return startOnline(roomCode());
    if (act === "copy") return copyLink();
    if (act === "sit") return online?.join();
    if (act === "stand") return online?.leave();
    if (act === "rematchOnline") return online?.again();
    if (["home", "levels", "practice", "tricks", "friend"].includes(act)) return menu(act);
  });
  card.addEventListener("submit", (e) => {
    e.preventDefault();
    const code = String(new FormData(e.target).get("code") || "").trim().toUpperCase();
    if (validRoom(code)) startOnline(code);
    else tell("A table code is six letters and numbers");
  });

  // ------------------------------------------------------------ online
  function closeOnline() {
    online?.close(false);
    online = null;
    tableSeen = -1;
    pending = null;
  }
  function inviteURL(room) {
    const url = new URL(location.pathname, location.origin);
    url.searchParams.set("snooker", room);
    return url.href;
  }
  async function copyLink() {
    const url = inviteURL(game.room);
    try {
      await navigator.clipboard.writeText(url);
      tell("Link copied · send it to your friend");
    } catch {
      tell(url, 9000);
    }
  }
  function startOnline(room) {
    newGame("online", { room, frame: newFrame(), humans: [false, false], names: [...seatNames] });
    const url = new URL(location.href);
    url.searchParams.set("snooker", room);
    url.searchParams.delete("pool");
    history.length = 0;
    try {
      globalThis.history.replaceState(null, "", url);
    } catch {}
    tell("Connecting to the table…");
    online = connect(room, update);
    online.join();
    lobby();
  }
  function lobby() {
    const t = online.table;
    if (t.players.every(Boolean) && phase !== "menu") return;
    phase = "card";
    root.dataset.mode = "card";
    card.hidden = false;
    const seated = t.seat >= 0;
    card.innerHTML = `<h3>Table ${esc(t.room)}</h3>
<p>${t.offline ? "Can't reach the table. Retrying…" : seated ? "You have a seat. Waiting for your friend to join." : t.players.every(Boolean) ? "Both seats are taken. You are watching." : "A seat is free."}</p>
<p class="snkLink"><input readonly value="${esc(inviteURL(t.room))}" aria-label="Invitation link"></p>
<div class="snkRow"><button data-act="copy">Copy link</button>${seated ? "" : `<button data-act="sit">Take a seat</button>`}<button data-act="home">Leave</button></div>`;
  }
  function update(t, reason) {
    if (!alive() || game?.kind !== "online") return;
    game.room = t.room;
    const names = seatNames.map((n, i) => n + (t.seat === i ? " (you)" : ""));
    game.names = names;
    game.humans = [t.seat === 0, t.seat === 1];
    if (t.status) tell(t.status);
    if (!t.players.every(Boolean)) {
      if (t.rev !== tableSeen) {
        tableSeen = t.rev;
        game.frame = t.frame;
        scene.setBalls(t.frame.balls, t.frame);
      }
      board();
      return lobby();
    }
    if (t.rev === tableSeen && reason !== "seat") return;
    if (phase === "roll") {
      pending = t;
      return;
    }
    present(t);
  }
  function present(t) {
    const fresh = t.rev !== tableSeen;
    tableSeen = t.rev;
    card.hidden = true;
    if (fresh && t.replay && t.replay.from) {
      const played = playStroke(t.replay.from, t.replay.input, true);
      if (played) {
        const late = Math.max(0, t.now - t.replay.start) / 1000;
        game.frame = t.replay.from;
        run(played, () => {
          game.frame = t.frame;
          scene.setBalls(t.frame.balls, t.frame);
          tell(describe(t.frame, game.names), 4200);
          const next = pending;
          pending = null;
          if (next && next.rev !== tableSeen) present(next);
          else onlineTurn();
        });
        if (late > 1.5) scene.skip();
        return;
      }
    }
    game.frame = t.frame;
    scene.setBalls(t.frame.balls, t.frame);
    onlineTurn();
  }
  function onlineTurn() {
    const t = online.table;
    board();
    if (game.frame.over) return onlineOver();
    if (human()) advance();
    else {
      phase = "wait";
      root.dataset.mode = "wait";
      scene.setAim(null, game.frame);
      const watching = t.seat < 0;
      tell(watching ? `Watching · ${game.names[game.frame.turn]} to play` : `${game.names[game.frame.turn]} to play`, 60000);
    }
  }
  function onlineOver() {
    const f = game.frame,
      t = online.table;
    phase = "card";
    root.dataset.mode = "card";
    card.hidden = false;
    const mine = t.seat >= 0;
    card.innerHTML = `<h3>${esc(game.names[f.winner])} wins the frame</h3>
<p class="snkFinal">${f.scores[0]} – ${f.scores[1]}</p>
<p>High breaks: ${esc(game.names[0])} ${f.highBreak[0]} · ${esc(game.names[1])} ${f.highBreak[1]}</p>
<div class="snkRow">${mine ? `<button data-act="rematchOnline" ${t.again[t.seat] ? "disabled" : ""}>${t.again[t.seat] ? "Waiting for rematch…" : "Rematch"}</button>` : ""}<button data-act="home">Leave</button></div>`;
  }

  // ------------------------------------------------------------ input
  let drag = null;
  canvas.addEventListener("pointerdown", (e) => {
    if (phase !== "aim") return;
    const p = scene.pick(e.clientX, e.clientY);
    const f = game.frame;
    canvas.setPointerCapture(e.pointerId);
    if (f.inHand && p) {
      const cue = aim.cue;
      const near = Math.hypot(p[0] - cue[0], p[1] - cue[1]) < 4 * R;
      const inD = Math.hypot(p[0] - SPOTS[BROWN][0], p[1] - SPOTS[BROWN][1]) <= TABLE.dRadius && p[0] <= TABLE.baulk;
      if (near || (inD && scene.view === "overhead")) {
        drag = { kind: "cue" };
        moveCue(p);
        return;
      }
    }
    if (scene.view === "overhead" && p) {
      drag = { kind: "point" };
      pointAt(p);
    } else drag = { kind: "turn", x: e.clientX, y: e.clientY, angle: aim.angle, moved: false, p };
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!drag || phase !== "aim" || !canvas.hasPointerCapture(e.pointerId)) return;
    const p = scene.pick(e.clientX, e.clientY);
    if (drag.kind === "cue") return p && moveCue(p);
    if (drag.kind === "point") return p && pointAt(p);
    const dx = e.clientX - drag.x;
    if (Math.abs(dx) > 4) drag.moved = true;
    const fine = e.shiftKey ? 0.25 : 1;
    aim.angle = drag.angle - (dx / Math.max(320, canvas.clientWidth)) * 1.6 * fine;
    renderAim();
  });
  const release = (e) => {
    if (!drag) return;
    if (drag.kind === "turn" && !drag.moved && drag.p) {
      // Tap a ball to aim straight at it.
      const f = game.frame,
        p = drag.p;
      let best = null;
      f.balls.forEach((b, id) => {
        if (!b || id === 0) return;
        const d = Math.hypot(b[0] - p[0], b[1] - p[1]);
        if (d < 3 * R && (!best || d < best[1])) best = [id, d];
      });
      if (best) pointAt(f.balls[best[0]]);
    }
    drag = null;
    try {
      canvas.releasePointerCapture(e.pointerId);
    } catch {}
  };
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", release);
  function pointAt(p) {
    const cue = cuePos();
    if (Math.hypot(p[0] - cue[0], p[1] - cue[1]) < 2) return;
    aim.angle = Math.atan2(p[1] - cue[1], p[0] - cue[0]);
    renderAim();
  }
  function moveCue(p) {
    const f = game.frame;
    let [x, y] = p;
    // Keep the ball inside the D.
    const [bx, by] = SPOTS[BROWN],
      d = Math.hypot(x - bx, y - by),
      lim = TABLE.dRadius - 0.5;
    if (d > lim) {
      x = bx + ((x - bx) / d) * lim;
      y = by + ((y - by) / d) * lim;
    }
    x = Math.min(x, TABLE.baulk);
    if (legalCuePlacement(f, x, y)) {
      const old = aim.cue;
      aim.cue = [x, y];
      // Keep pointing at the same place.
      if (old) {
        const far = [old[0] + Math.cos(aim.angle) * 1500, old[1] + Math.sin(aim.angle) * 1500];
        aim.angle = Math.atan2(far[1] - y, far[0] - x);
      }
      renderAim();
    }
  }
  function nudge(dir, fine) {
    if (phase !== "aim") return;
    aim.angle += dir * (fine ? 0.0006 : 0.004);
    renderAim();
  }
  let hold = 0;
  for (const [id, dir] of [
    ["snkLeft", -1],
    ["snkRight", 1],
  ]) {
    const b = $(id);
    b.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      nudge(dir, true);
      let n = 0;
      clearInterval(hold);
      hold = setInterval(() => nudge(dir, ++n < 12), 70);
    });
    for (const end of ["pointerup", "pointerleave", "pointercancel"])
      b.addEventListener(end, () => clearInterval(hold));
    b.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        nudge(dir, true);
      }
    });
  }
  root.addEventListener("keydown", (e) => {
    if (e.target.closest("input, form") && e.key !== "Escape") return;
    if (phase === "roll" && (e.key === " " || e.key === "Enter")) {
      e.preventDefault();
      scene.skip();
      return;
    }
    if (phase !== "aim") return;
    const k = e.key;
    if (k === "ArrowLeft" || k === "ArrowRight") nudge(k === "ArrowLeft" ? -1 : 1, e.shiftKey);
    else if (k === "ArrowUp" || k === "ArrowDown") {
      aim.power = Math.min(1, Math.max(0.02, aim.power + (k === "ArrowUp" ? 0.02 : -0.02)));
      power.value = Math.round(aim.power * 100);
      renderAim();
    } else if (k === " " || k === "Enter") {
      if (e.target.closest("button") && e.target !== shootBtn) return;
      shoot();
    } else if (k === "v" || k === "V") $("snkView").click();
    else if (k === "g" || k === "G") $("snkGuide").click();
    else return;
    e.preventDefault();
    e.stopPropagation();
  });
  power.addEventListener("input", () => {
    aim.power = power.value / 100;
    renderAim();
  });
  shootBtn.onclick = shoot;
  function spinFrom(e) {
    const b = spinPad.getBoundingClientRect();
    let x = ((e.clientX - b.left) / b.width) * 2 - 1,
      y = -(((e.clientY - b.top) / b.height) * 2 - 1);
    const d = Math.hypot(x, y);
    if (d > 0.84) {
      x *= 0.84 / d;
      y *= 0.84 / d;
    }
    aim.side = Math.round((x / 0.84) * 100) / 100;
    aim.top = Math.round((y / 0.84) * 100) / 100;
    const len = Math.hypot(aim.side, aim.top);
    if (len > 1) {
      aim.side /= len;
      aim.top /= len;
    }
    renderAim();
  }
  let lastTap = 0;
  spinPad.addEventListener("pointerdown", (e) => {
    if (phase !== "aim") return;
    spinPad.setPointerCapture(e.pointerId);
    if (performance.now() - lastTap < 300) {
      aim.side = aim.top = 0;
      renderAim();
    } else spinFrom(e);
    lastTap = performance.now();
  });
  spinPad.addEventListener("pointermove", (e) => {
    if (spinPad.hasPointerCapture(e.pointerId) && e.buttons) spinFrom(e);
  });
  spinPad.addEventListener("keydown", (e) => {
    const step = 0.1,
      map = { ArrowUp: [0, step], ArrowDown: [0, -step], ArrowLeft: [-step, 0], ArrowRight: [step, 0] };
    if (e.key === "0" || e.key === "Home") {
      aim.side = aim.top = 0;
    } else if (map[e.key]) {
      aim.side = Math.max(-1, Math.min(1, aim.side + map[e.key][0]));
      aim.top = Math.max(-1, Math.min(1, aim.top + map[e.key][1]));
      const len = Math.hypot(aim.side, aim.top);
      if (len > 1) {
        aim.side /= len;
        aim.top /= len;
      }
    } else return;
    e.preventDefault();
    e.stopPropagation();
    renderAim();
  });

  const viewBtn = $("snkView"),
    guideBtn = $("snkGuide"),
    soundBtn = $("snkSound");
  viewBtn.onclick = () => {
    const next = scene.view === "overhead" ? "player" : "overhead";
    scene.setView(next);
    viewBtn.textContent = next === "overhead" ? "Player view" : "Overhead";
    renderAim();
  };
  guideBtn.onclick = () => {
    guide = guide === "full" ? "short" : guide === "short" ? "off" : "full";
    guideBtn.textContent = "Guide: " + guide;
    renderAim();
  };
  guideBtn.textContent = "Guide: full";
  const soundLabel = () => (soundBtn.textContent = isMuted() ? "Sound off" : "Sound on");
  soundLabel();
  soundBtn.onclick = () => {
    setMuted(!isMuted());
    soundLabel();
  };
  $("snkMenu").onclick = () => {
    if (game?.kind === "online" && online?.table.seat >= 0) online.leave();
    menu("home");
  };
  $("snkUndo").onclick = () => {
    if (phase !== "aim" && phase !== "card") return;
    if (game?.kind === "trick") return startTrick(game.trick, game.attempt);
    const prev = history.pop();
    if (!prev) return tell("Nothing to undo");
    card.hidden = true;
    game.frame = prev;
    scene.setBalls(prev.balls, prev);
    tell("Stroke undone");
    toAim();
  };
  $("snkRerack").onclick = () => {
    if (game?.kind === "practice") startPractice(game.routine);
  };
  $("snkConcede").onclick = () => {
    if (!game || game.frame.over || phase === "roll") return;
    if (game.kind === "online") {
      if (online.table.seat === game.frame.turn) online.decide("concede");
      else tell("You can concede on your turn");
      return;
    }
    game.frame = decide(game.frame, "concede", 0) ?? game.frame;
    advance();
  };

  // ------------------------------------------------------------ lifetime
  function alive() {
    return root.isConnected && modal.open;
  }
  const watchdog = setInterval(() => {
    if (alive()) {
      if (game?.kind === "online" && phase === "aim" && online) {
        const left = online.table.seconds;
        if (left <= 30) call.textContent = `Your shot · ${left}s left`;
      }
      return;
    }
    clearInterval(watchdog);
    closeOnline();
    scene.dispose();
  }, 600);

  if (start.room && validRoom(start.room)) startOnline(start.room);
  else if (start.level) startComputer(LEVELS.find((l) => l.id === start.level) ?? LEVELS[0]);
  else if (start.trick) startTrick(TRICKS.find((t) => t.id === start.trick) ?? TRICKS[0]);
  else if (start.practice) startPractice(ROUTINES.find((r) => r.id === start.practice) ?? ROUTINES[0]);
  else menu(start.menu || "home");

  // For browser tests and the console: window.moonpoolSnooker.
  const api = {
    get state() {
      return { phase, game, aim, view: scene.view };
    },
    shoot,
    aimAt: pointAt,
    setAim(next) {
      Object.assign(aim, next);
      power.value = Math.round(aim.power * 100);
      renderAim();
    },
    skip: () => scene.skip(),
  };
  globalThis.moonpoolSnooker = api;
  return api;
}
