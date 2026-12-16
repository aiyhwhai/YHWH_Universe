import { piece } from "./atelier.js?v=04dc00b1f09e";
import {
  T,
  mesh,
  group,
  ball,
  cyl,
  ring,
  star,
  box,
  batch,
} from "./models.js?v=0f7d92e42103";
import { plant } from "./festival-islands.js?v=2c626d23d138";
import { barrel, lineAt, popWindow } from "./freestyle.js?v=eef320b34891";
import { boardwalk } from "./boardwalk.js?v=231b2b49e419";
import {
  gameAt,
  notes,
  pitch,
  riding,
  stepEvent,
  waveTiming,
} from "./festival.js?v=853baad2ba69";
import { charm } from "./charms.js?v=77fbe68f92ee";
const TAU = Math.PI * 2;
function arena(root, bloom) {
  const arch = group(root);
  for (const x of [-1, 1])
    piece(
      arch,
      bloom ? "Chorus" : "SundialMask",
      4.58 * x,
      bloom ? 0 : 1,
      -4.75,
      bloom ? 1.14 : 1.28,
    );
  const ground = bloom ? "#46307f" : "#37184f";
  cyl(arch, ground, 0, -0.5, 0, 6.53, 1, 6.73);
  for (const r of [2.4, 4.76, 6.11, 6.46])
    ring(
      arch,
      bloom ? "!#ed99ff" : "!#ff9748",
      0,
      0.008,
      0,
      r,
      r > 6 ? 0.065 : 0.024,
    ).rotation.x = Math.PI / 2;
  for (let j = 0; j < 20; j++) {
    const a = group(arch);
    a.rotation.y = (j * TAU) / 20;
    box(
      a,
      bloom ? "#774ab9" : "#75245e",
      0,
      0.012,
      5.4,
      0.64,
      0.018,
      0.65,
    ).rotation.y = Math.PI / 4;
    if (j > 6 && j < 14) {
      const flower = plant(
        a,
        bloom ? "bloom" : "pulse",
        j,
        0.78 + 0.35 * Math.abs(Math.sin(j * 533)),
      );
      flower.position.z = 9 + Math.cos(j * 2.7);
      flower.rotation.y = Math.PI;
    }
    ball(a, bloom ? "#d281ff" : "#e34e53", 0, -1.47, 6.7, 1.49, 1.27, 1.1);
  }
  batch(arch);
  const dot = ball(root, "#231744", 0, 0.09, 0, 0.64, 0.06, 0.43);
  const token = group(root);
  star(token, 0, 0, 0, 0.65);
  ring(token, "!#fff69c", 0, 0, 0, 0.97, 0.05);
  token.visible = !bloom;
  const pads = bloom
    ? notes.map((color, i) => {
        const a = group(
          root,
          (i - 1.5) * 2.65,
          0,
          i === 1 || i === 2 ? 0.86 : -0.6,
        );
        cyl(a, color, 0, 0.11, 0, 1.22, 0.29);
        ring(a, "!" + color, 0, 0.24, 0, 1.16, 0.086).rotation.x = Math.PI / 2;
        const bulb = group(a, 0, 1.44, -2.62);
        ball(bulb, color, 0, 0, 0, 0.76);
        ring(bulb, "!" + color, 0, 0, 0, 0.83, 0.04);
        for (let j = 0; j <= i; j++)
          ball(bulb, "!#fff7dd", (j - i * 0.5) * 0.32, 0, 0.76, 0.109);
        const beam = group(a);
        for (let j = 0; j < 6; j++) {
          const g = group(beam);
          g.rotation.y = (j * TAU) / 6;
          star(g, 0, 0.84, 1, 0.28, "!#ffe882").rotation.y = (-j * TAU) / 6;
        }
        return { bulb, beam };
      })
    : [];
  const waves = bloom
    ? []
    : [0, 1, 2].map(() => {
        const g = group(root);
        for (let j = 0; j < 2; j++) {
          // Constant thickness even as the ring travels.
          const band = mesh(
            g,
            new T.RingGeometry(0.94, 1, 80),
            new T.MeshBasicMaterial({
              color: j ? "#fff0c1" : "#ff346c",
              side: T.DoubleSide,
            }),
          );
          band.rotation.x = -Math.PI / 2;
          band.position.y = j ? 0.15 : 0.12;
        }
        return g;
      });
  return (s, walker, player, camera, t) => {
    pads.forEach(({ bulb, beam }, i) => {
      const on = s.beat === i && s.glow > 0;
      bulb.scale.setScalar(on ? 1.38 : 0.78);
      bulb.position.y = on ? 2.16 : 1.55 + 0.07 * Math.sin(t * 2 + i);
      beam.visible = on;
    });
    waves.forEach((g, i) => {
      const wave = s.waves[i];
      g.visible = !!wave;
      if (!wave) return;
      g.position.set(wave.x, 0, wave.z);
      g.children.forEach((band, j) => {
        const r = wave.r + 0.24;
        const width = j ? 0.078 : 0.48;
        const a = band.geometry.attributes.position;
        for (let n = 0; n < 81; n++)
          a.setXYZ(
            n,
            Math.cos((n * TAU) / 80) * Math.max(0, 1 - width / r),
            Math.sin((n * TAU) / 80) * Math.max(0, 1 - width / r),
            0,
          );
        a.needsUpdate = true;
        band.scale.setScalar(r);
      });
    });
    if (!bloom) {
      token.position.set(s.star.x, 1 + 0.17 * Math.sin(t * 4), s.star.z);
      token.rotation.y = Math.sin(t * 3) * 0.48;
    }
    dot.position.set(s.x, bloom ? 0.31 : 0.074, s.z);
    // Ring timing cue: the ground marker swells when a ring is a step away.
    if (!bloom) {
      const soon = waveTiming(s);
      dot.scale.setScalar(
        s.y === 0 && soon < 0.45 ? 1.55 + 0.15 * Math.sin(t * 30) : 1,
      );
    }
    walker.position.set(s.x, s.y + (bloom ? 0.3 : 0.06), s.z);
    player.position.y = 0.595;
    player.rotation.set(0, bloom ? 0 : Math.atan2(s.vx, s.vz), 0);
    player.animate(t, s.y > 0, s.steps);
    const d = Math.max(
      1,
      (bloom ? 5.9 : 7.25) /
        (Math.tan((camera.fov * Math.PI) / 360) * camera.aspect),
    );
    camera.position.set(0, bloom ? 6 : 14, bloom ? 10.7 : 10);
    camera.position.setLength(Math.max(camera.position.length(), d + 2.55));
    camera.lookAt(0, bloom ? 1.17 : 0.32, 0);
  };
}
export function eventView(scene, camera, walker, hud, tone) {
  const roots = new Map();
  let active,
    note = -1,
    stage,
    goal,
    life,
    hint,
    bar,
    stat,
    keys,
    points,
    meter,
    hot,
    ribbon,
    power,
    coach,
    popBar,
    popFill,
    balanceBar,
    needle,
    coachLine,
    pips;
  const say = (el, text) => {
    if (el.textContent !== text) el.textContent = text;
  };
  function toggle(s) {
    for (const v of roots.values()) v.root.visible = false;
    hud.hidden = !s;
    note = -1;
    active = s;
    const game = hud.parentElement;
    if (!s) {
      delete game.dataset.event;
      hud.replaceChildren();
      return;
    }
    const e = gameAt(s.mode);
    game.dataset.event = e.id;
    if (!roots.has(e.id)) {
      const root = group(scene);
      const draw = riding(e.id)
        ? boardwalk(root, e.id === "surf")
        : arena(root, e.id === "bloom");
      roots.set(e.id, { root, draw });
    }
    stage = roots.get(e.id);
    stage.root.visible = true;
    hud.style.setProperty("--shine", e.color);
    hud.innerHTML = `<div class="raceBar">${charm(e.icon)}<span><small>${e.levels[s.stage]}</small><b></b></span><i></i><strong></strong><div><em></em></div></div><div class="racePrompt" role="status"></div>
   ${e.id === "bloom" ? `<div class="phrasePips" aria-label="Phrase progress"></div><div class="petals">${notes.map((c, i) => `<button data-note="${i}" style="--note:${c}">${i + 1}</button>`).join("")}</div>` : ""}`;
    if (riding(e.id)) {
      hud.insertAdjacentHTML(
        "beforeend",
        `<div class="rideScore"><small>${s.practice ? "Practice" : s.freestyle ? "Freestyle" : "Style"}</small><b></b><span></span><div><em></em></div><small class="driveLabel"></small></div><div class="moveCall" role="status"></div>
<div class="rideCoach"><div class="popBar" title="Pop timing"><small>${e.id === "surf" ? "Lip" : "Kicker"}</small><i><u></u></i></div><div class="railBalance" hidden title="Rail balance"><small>Balance</small><i><u></u></i></div><p class="coachLine" role="status"></p></div>`,
      );
      coach = hud.querySelector(".rideCoach");
      popBar = hud.querySelector(".popBar");
      popFill = hud.querySelector(".popBar u");
      balanceBar = hud.querySelector(".railBalance");
      needle = hud.querySelector(".railBalance u");
      coachLine = hud.querySelector(".coachLine");
      points = hud.querySelector(".rideScore b");
      meter = hud.querySelector(".rideScore em");
      hot = hud.querySelector(".rideScore span");
      ribbon = hud.querySelector(".moveCall");
      power = hud.querySelector(".driveLabel");
    }
    goal = hud.querySelector("b");
    life = hud.querySelector("strong");
    bar = hud.querySelector("em");
    stat = hud.querySelector("i");
    hint = hud.querySelector(".racePrompt");
    keys = [...hud.querySelectorAll("[data-note]")];
    pips = hud.querySelector(".phrasePips");
    for (const btn of keys) btn.onclick = () => press(Number(btn.dataset.note));
  }
  function press(n) {
    if (active?.mode === "bloom" && !active.listen) note = n;
  }
  function frame(s, player, dt, t, u, v, jump, boost, still, grab, spin) {
    const before = s.moves,
      hadSurge = s.surge;
    const parts = Math.max(1, Math.ceil(dt * 120));
    for (let j = 0; j < parts; j++) {
      const cue = stepEvent(s, dt / parts, {
        u,
        v,
        jump: jump && j === 0,
        boost,
        grab,
        spin,
        note,
      });
      note = -1;
      if (cue === "finish") return true;
      if (cue === "note") tone(pitch[s.beat], (s.beat - 1.5) * 0.37);
      else if (cue)
        tone({ ready: 750, gain: 990, hurt: 157, land: 610, jump: 430 }[cue]);
    }
    if (s.moves > before) tone(440 * 2 ** ((s.mult * 2) / 12), s.x / 8);
    if (!hadSurge && s.surge) tone(1240);
    const fov = camera.aspect < 0.7 ? 73 : 57;
    if (!riding(s.mode) && camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    stage.draw(s, walker, player, camera, t, still);
    const e = gameAt(s.mode),
      board = riding(s.mode);
    say(
      goal,
      s.freestyle
        ? "Goal " + s.styleGoal
        : e.label + " " + s.score + " / " + s.goal,
    );
    if (board) {
      say(points, s.style.toLocaleString("en-US"));
      say(hot, "×" + s.mult);
      hot.style.setProperty("--link", Math.ceil((s.link / 3.1) * 100) + "%");
      meter.style.transform =
        "scaleX(" + (s.surge ? s.surge / 2 : s.drive) + ")";
      say(
        power,
        s.surge
          ? "Boost!"
          : s.drive >= 1
            ? s.mode === "snow"
              ? "Tuck · Boost"
              : "Pump · Boost"
            : "Boost",
      );
      say(ribbon, s.show ? s.highlight : "");
      ribbon.classList.toggle("lost", !!s.slide || !!s.recover);
      // Timing coach: the bar fills as the lip or kicker nears and turns gold
      // in the perfect window. On a rail it gives way to the balance needle.
      const pop = popWindow(s);
      popBar.hidden = !pop || !!s.rail;
      if (pop) {
        popFill.style.transform = "scaleX(" + pop.value.toFixed(3) + ")";
        popBar.classList.toggle("ready", pop.ready);
      }
      balanceBar.hidden = !s.rail;
      if (s.rail) {
        needle.style.left = (50 + 46 * Math.max(-1, Math.min(1, s.tilt))).toFixed(1) + "%";
        balanceBar.classList.toggle("tipping", Math.abs(s.tilt) > 0.6);
      }
      const line = s.landingShow
        ? s.landing
        : s.timingShow
          ? s.timing
          : s.practice && s.rail
            ? "Steer against the lean"
            : "";
      say(coachLine, line);
      coachLine.className =
        "coachLine " +
        (/^(Perfect|Stomped|Clean)/.test(line)
          ? "good"
          : /^(Late|Heavy|Lost|Early|Flat|Wobbly)/.test(line)
            ? "fix"
            : "");
      coach.dataset.practice = s.practice ? "yes" : "no";
    }
    say(life, "♥ " + s.life);
    say(
      stat,
      board
        ? Math.round(s.speed * 3.6) + " km/h"
        : s.limit
          ? Math.ceil(s.limit - s.time) + "s"
          : s.listen
            ? "Watch"
            : "Play",
    );
    const pct =
      s.mode === "surf"
        ? s.balance / 100
        : board
          ? s.d / s.end
          : s.score / s.goal;
    bar.style.transform = "scaleX(" + Math.min(1, pct) + ")";
    bar.style.background = s.balance < 37 ? "#ff636d" : "";
    for (let i = 0; i < keys.length; i++) {
      const on = s.beat === i && s.glow > 0;
      if (keys[i].classList.contains("lit") !== on)
        keys[i].classList.toggle("lit", on);
      if (keys[i].disabled !== s.listen) keys[i].disabled = s.listen;
    }
    if (pips) {
      // Filled and hollow pips show the place in the phrase without colour.
      const n = s.listen ? s.next : s.index;
      say(
        pips,
        s.phrase.map((_, i) => (i < n ? "●" : "○")).join(" "),
      );
      pips.dataset.state = s.listen ? "watch" : "play";
    }
    const soon = waveTiming(s);
    let msg = "";
    if (s.delay)
      msg =
        s.mode === "bloom"
          ? "Watch the petals"
          : s.mode === "snow"
            ? s.freestyle
              ? "Kicker ahead · Spin in the air"
              : "Blue gates · Jump red bars"
            : s.mode === "surf"
              ? s.freestyle
                ? "Carve the wave · Jump & spin"
                : "Follow the mint trail"
              : "Jump the pink rings";
    else if (s.inv > 0.5)
      msg =
        s.mode === "bloom"
          ? s.miss
            ? "Note " + (s.miss.at + 1) + " was " + (s.miss.want + 1) + " · Listen again"
            : "Listen again"
          : "Heart lost";
    else if (s.mode === "pulse" && s.y === 0 && soon < 0.45) msg = "JUMP!";
    else if (s.mode === "pulse" && s.y === 0 && soon < 0.95) msg = "Ring coming…";
    else if (s.mode === "bloom")
      msg = s.listen
        ? s.flash
          ? "Great echo!"
          : s.glow
            ? "Note " + (s.beat + 1)
            : "Watch…"
        : "Your turn · " + s.index + "/" + s.phrase.length;
    else if (
      board &&
      s.lines[s.next]?.hazard &&
      s.lines[s.next].d - s.d < s.speed * 0.7
    )
      msg = "Jump!";
    else if (s.balance < 38) msg = "Follow the mint trail";
    else if (board && s.air > 0)
      msg = s.spinning
        ? s.rot
          ? "720"
          : s.barrelRoll
            ? "Roll"
            : s.backflip
              ? "Backflip"
              : s.flip
                ? "Front flip"
                : "Spin"
        : s.hand
          ? "Release to land"
          : s.rot
            ? "Spot the landing"
            : s.vy > 1
              ? "Spin · Grab"
              : "";
    else if (s.rail)
      msg = s.railMove + (s.switchCount ? " · Pop!" : " · Spin to switch");
    else if (
      s.mode === "snow" &&
      s.rails.some((r) => s.d > r.d - 10 && s.d < r.end - 5)
    )
      msg = "Hold Grab to grind";
    else if (s.mode === "surf" && barrel(s.d, s.stage) > 0.55)
      msg = s.tube
        ? "Tube · " + s.barrelTime.toFixed(1) + "s"
        : "Hold Grab on the trail";
    else if (s.mode === "surf" && s.x - lineAt("surf", s.d, s.stage) < -1.35)
      msg = "Lip · Spin to cut off";
    else if (
      s.mode === "snow" &&
      s.ramps.some((r) => r.d > s.d && r.d - s.d < 12)
    )
      msg = "Ride the striped ramp";
    else if (s.flash && s.combo > 1) msg = "×" + s.combo + " streak!";

    say(hint, msg);
    return false;
  }
  return { toggle, press, frame };
}
