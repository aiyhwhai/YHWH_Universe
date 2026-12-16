import { piece } from "./atelier.js?v=04dc00b1f09e";
import { lyraTip } from "./activity-coach.js?v=773c25ba4054";
import { teamRun } from "./team.js?v=88e972b83d72";
import { pads, chimes } from "./shrine.js?v=bf27c7ea00c2";
import {
  realms,
  remember,
  checkpoint,
  unlocked,
} from "./campaign.js?v=f7ef59c5cd2b";
import { viewport } from "./music.js?v=a063d3f50b45";
import {
  T,
  box,
  ball,
  cyl,
  mesh,
  star,
  ring,
  group,
  sheep,
  batch,
  white,
  gold,
} from "./models.js?v=0f7d92e42103";
import { landmark } from "./habitats.js?v=b35bfec147c7";
import { stage } from "./wild-battle.js?v=3552da570d46";
import { cast } from "./rules.js?v=b2eb0fcd8fb8";

import {
  chambers,
  doors,
  back,
  runes,
  stones,
  expedition,
  enterRoom,
  use,
  stepShrine,
} from "./shrine.js?v=bf27c7ea00c2";
const mint = "!#65ffe8",
  ink = "#30234c",
  rose = "#ff567c";
function temple(scene) {
  const g = group(scene);
  box(g, "#2c2257", 0, -1.47, 0, 14.2, 2.4, 12.33);
  box(g, "#49dddc", 0, -0.39, 0, 14.6, 0.24, 12.6);
  box(g, ink, 0, -0.21, 0, 14.26, 0.24, 12.13);
  const stone = new T.MeshStandardMaterial({
    color: "#588b9c",
    roughness: 0.71,
  });
  for (let i = -6; i <= 6; i++)
    for (let j = -5; j <= 5; j++) {
      const path = Math.abs(i) < 2 || Math.abs(j) < 2;
      box(
        g,
        path ? stone : (i + j) % 3 ? "#367184" : "#365c7c",
        i,
        -0.09,
        j,
        0.981,
        0.18,
        0.981,
      );
      if (
        Math.abs(i) > 2 &&
        Math.abs(j) > 2 &&
        Math.cos(i * 13 + j * 64) > 0.32
      ) {
        for (let k = 0; k < 4; k++)
          ball(
            g,
            ["#3fbd90", "#ff82ab", "#8ce0b1", gold][k],
            i + 0.28 * Math.sin(k * 2),
            0.092,
            j + 0.21 * Math.cos(k * 2),
            0.125,
            0.194,
            0.095,
          ).rotation.x = 0.64;
      }
    }
  for (const r of [2.26, 2.48, 4.96])
    ring(g, r > 3 ? "#74e6d5" : gold, 0, 0.015, 0, r, 0.028).rotation.x =
      Math.PI / 2;
  for (let side of [-1, 1]) {
    for (let end of [-1, 1]) {
      box(g, "#3d4974", side * 4.24, 0.19, end * 5.56, 5.25, 0.62, 0.44);
      box(g, stone, side * 4.24, 0.56, end * 5.56, 5.25, 0.145, 0.54);
      box(g, "#3d4974", side * 6.53, 0.2, end * 3.48, 0.46, 0.64, 4.19);
      box(g, stone, side * 6.53, 0.56, end * 3.48, 0.54, 0.145, 4.19);
      for (let i = 0; i < 5; i++) {
        const x = side * (7.68 + Math.sin(i) * 0.54),
          z = end * (1.9 + i * 1.78);
        ball(g, "#3a3969", x, -1.43, z, 1.56, 1.48, 1.67);
        landmark(g, i % 2 ? "bud" : "moon", x, z, 0.56 + i * 0.13);
      }
      for (const [x, z] of [
        [6.5, 1.43],
        [1.44, 5.51],
        [6.5, 5.54],
      ]) {
        const p = group(g, side * x, 0, end * z);
        box(p, "#4f5487", 0, 0.66, 0, 0.59, 1.3, 0.59);
        for (let y of [0.19, 1.28]) box(p, gold, 0, y, 0, 0.76, 0.14, 0.76);
        ball(p, mint, 0, 1.62, 0, 0.246, 0.406, 0.246);
      }
    }
  }
  for (let i = 0; i < 22; i++) {
    let a = i * 2.4;
    ball(
      g,
      i % 2 ? "#7162be" : "#b9a3fb",
      10 * Math.sin(a),
      -2.24,
      10 * Math.cos(a),
      2.4,
      1.63,
      2.35,
    );
  }
  batch(g);
  return stone;
}
function sentinel(root, boss) {
  const g = group(root);
  if (piece(g, "SundialMask")) {
    if (boss) piece(g, "CometPin", 0, 0.93, 0.193, 0.426, "metal");
    return g;
  }
  ball(g, ink, 0, 0, 0, 0.715, 0.69, 0.65);
  for (let s of [-1, 1]) {
    ball(g, "!#fffcad", s * 0.206, 0.344, 0.46, 0.085, 0.16, 0.098).rotation.x =
      -0.5;
    ball(
      g,
      boss ? "#734bdb" : "#8c68f3",
      s * 0.58,
      0.078,
      0.025,
      0.239,
      0.23,
      0.54,
    );
    ball(g, gold, s * 0.44, 0.348, 0.12, 0.19, 0.268, 0.17);
    if (boss) {
      ball(g, rose, s * 0.8, 0, 0.26, 0.23, 0.4, 0.19);
      star(g, s * 0.85, 0.35, 0.3, 0.239);
    }
  }
  ring(g, boss ? gold : rose, 0, 0.068, 0, 0.72, 0.066).rotation.x =
    Math.PI / 2;
  star(g, 0, 0.721, 0, boss ? 0.45 : 0.249, boss ? rose : gold).rotation.x =
    -0.84;
  batch(g);
  return g;
}
// Distinct silhouettes read from above, even with reduced motion enabled.
const shard = new T.OctahedronGeometry(0.45);
function regalia(root, level) {
  const g = group(root);
  for (const side of [-1, 1]) {
    if (level === 0) {
      cyl(g, gold, 0.3 * side, 0.71, -0.25, 0.04, 0.5, 0.16);
      ball(g, mint, 0.3 * side, 1, -0.25, 0.085);
    }
    if (level === 1) {
      for (let j = 0; j < 4; j++) {
        const a = mesh(
          g,
          shard,
          j % 2 ? "!#ffcb36" : "#f34417",
          side * (0.4 + j * 0.22),
          0.38 + j * 0.065,
          -0.34,
        );
        a.scale.set(0.32, 1.48 - 0.2 * j, 0.67);
        a.rotation.x = -0.58;
        a.rotation.z = -side * (0.17 + 0.12 * j);
      }
    }
    if (level === 2) {
      for (let j = 0; j < 5; j++) {
        const a = mesh(
          g,
          shard,
          j % 2 ? "!#b9ffff" : "#51caff",
          side * (1.02 - 0.055 * j),
          0.18,
          j * 0.27 - 0.65,
        );
        a.scale.set(1.82 - 0.22 * j, 0.36, 0.29);
        a.rotation.y = side * (0.74 - 0.31 * j);
      }
    }
    if (level === 3) {
      ring(g, "!#fc79d9", 0, 0, 0, 1.22, 0.034).rotation.x =
        Math.PI / 2 + side * 0.44;
      for (let n = 0; n < 3; n++)
        star(
          g,
          side * (1.25 - n * 0.18),
          0.17,
          -0.28 - n * 0.34,
          0.16,
          "!#fff49a",
        ).rotation.x = -1;
    }
  }
  batch(g);
  return g;
}
export function lyra(ctx) {
  const { index, skills, bag, ui, close, tone, earn, save, axes, still } = ctx;
  const scene = stage(),
    cam = new T.OrthographicCamera(-8, 8, 7, -7, 0.1, 95);
  const { session } = ctx,
    guest = session?.guest;
  const level = guest ? 0 : bag.temple.selected;
  const gear = bag.pilots[index].carry;
  const s = expedition(
    session ? { keys: [] } : checkpoint(bag.temple, level),
    skills,
    gear,
    level,
    session?.peer.gear,
  );
  const coop = session
    ? teamRun(s, session, event, () => doAction("retry"))
    : null;
  const partner = group(scene);
  let ally;
  if (session) {
    ally = sheep(partner, cast[session.peer.p][0], true);
    ally.carry(session.peer.gear);
    ally.scale.setScalar(0.534);
    ally.position.y = 0.53;
    ring(partner, "!#ffbb41", 0, 0.125, 0, 0.68, 0.054).rotation.x =
      Math.PI / 2;
  }
  const chapterProps = realms.map((r, j) => {
    const cluster = group(scene);
    if (j) {
      for (const side of [-1, 1])
        for (let n = 0; n < 9; n++) {
          const a = (n - 4) * 1.13;
          const h = 0.55 + 0.19 * Math.sin(n * 2.7);
          if (j === 1) {
            cyl(cluster, "#a63874", side * 6.92, h * 0.5, a, 0.25, h, 0.36);
            ball(cluster, "!#ffac51", side * 6.92, h, a, 0.225);
          } else if (j === 2) {
            const gem = mesh(cluster, shard, "!#80f4ff", side * 6.94, h, a);
            gem.scale.y = 1.96;
          } else star(cluster, side * 6.91, h, a, 0.31, "!#ff76ed");
        }
      batch(cluster);
    }
    return cluster;
  });
  const stone = temple(scene);
  const human = group(scene),
    model = sheep(human, cast[index][0], true);
  model.scale.setScalar(0.534);
  model.position.y = 0.53;
  model.carry(gear);
  if (session)
    ring(human, "!#80fff6", 0, 0.125, 0, 0.68, 0.054).rotation.x = Math.PI / 2;
  const ward = ball(
    human,
    new T.MeshBasicMaterial({
      color: "#9cfff3",
      opacity: 0.23,
      transparent: true,
      depthWrite: false,
    }),
    0,
    0.63,
    0,
    0.91,
  );
  ball(
    human,
    new T.MeshBasicMaterial({
      color: "#1e214c",
      opacity: 0.51,
      transparent: true,
    }),
    0,
    0.082,
    0,
    0.579,
    0.055,
    0.424,
  );
  const shell = ball(
    scene,
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
      color: "#ffaf2b",
    }),
    0,
    1,
    -2.5,
    1.91,
  );
  const enemies = Array.from({ length: 5 }, (_, i) => sentinel(scene, i === 4));
  const crowns = realms.map((_, i) => regalia(enemies[4], i));
  const shots = [];
  const magic = group(scene),
    hints = group(scene);
  const seal = star(magic, 0, 0.835, 0, 0.86, "!#ffe86c");
  const highlight = ring(magic, mint, 0, 0.112, 0, 1.03, 0.075);
  highlight.rotation.x = Math.PI / 2;
  const padSet = [...doors, back, ...stones, ...runes].map((p, i) => {
    const g = group(hints, p.x, 0, p.z);
    cyl(g, ink, 0, 0.068, 0, 0.89, 0.108);
    const r = ring(
      g,
      i < 5 ? gold : i < 7 ? mint : p.color,
      0,
      0.152,
      0,
      0.77,
      0.081,
    );
    r.rotation.x = Math.PI / 2;
    if (i > 6) {
      const o = mesh(g, new T.OctahedronGeometry(0.514), p.color, 0, 0.81, 0);
      o.scale.y = 1.44;
    }
    const lit = star(g, 0, i > 6 ? 1.67 : 0.267, 0, 0.358, mint);
    lit.rotation.x = -1;
    return { p, g, lit };
  });
  const trace = new T.Vector3();
  let note = "",
    noteTime = 0,
    held = false,
    actions = [],
    pending = null;
  const hint = () => {
    if (s.shield) return "Tap or step on the glowing tile to break the shield";
    if (noteTime > 0) return note;
    if (s.seals.includes(s.room)) return "Seal restored · Take the south gate";
    return [
      session ? "Shared hearts · Either pilot can lead" : realms[s.level].hint,
      s.charge
        ? "Roll across now · " + s.charge.toFixed(1) + " s"
        : "Light both tiles in " +
          realms[s.level].timer +
          " s · Tap I, then II",
      realms[s.level].song.map((n) => runes[n].name).join(" → ") +
        " · " +
        s.played.length +
        "/" +
        realms[s.level].song.length,
      "Hold Cast · Roll into a star to reflect it",
      "Dodge the waves · " +
        (s.enemies[0]?.hp || 0) +
        " / " +
        (s.enemies[0]?.max || 18) +
        " HP",
    ][s.room];
  };
  const tell = (text, time = 1.4) => {
    note = text;
    noteTime = time;
  };
  ui.innerHTML =
    '<div class="templeBar"><button data-cmd="leave">‹ Exit</button><div><b></b><small></small></div><strong></strong></div><div class="templeTargets"></div><div id="templeTip" role="status"></div><div class="templeControls"><button data-cmd="tool"></button><button data-cmd="nova">Nova</button><button data-cmd="roll">Roll</button><button data-cmd="fire">Cast</button></div><div class="templeEnd" hidden></div>';
  const pins = ui.querySelector(".templeTargets"),
    tip = ui.querySelector("#templeTip"),
    tool = ui.querySelector("[data-cmd=tool]"),
    roll = ui.querySelector("[data-cmd=roll]"),
    end = ui.querySelector(".templeEnd");
  function updateRoom(phase = false) {
    stone.color.set(
      ["#588b9c", "#418cae", "#9269b4", "#548f76", "#85527a"][s.room],
    );
    ui.dataset.room = s.room;
    ui.dataset.chapter = s.level;
    const stage = realms[s.level];
    if (s.level) stone.color.set(stage.color).multiplyScalar(0.62);
    if (!s.result) end.hidden = true;
    chapterProps.forEach((g, i) => {
      g.visible = crowns[i].visible = i === s.level;
    });
    [...pads(s), ...chimes(s)].forEach((p, i) => {
      const tile = padSet[i + 5];
      tile.p = p;
      tile.g.position.set(p.x, 0, p.z);
    });
    ui.querySelector(".templeBar b").textContent =
      s.room === 4 ? stage.boss : s.room ? chambers[s.room] : stage.name;
    for (const a of padSet) a.g.visible = false;
    actions = s.room ? [4] : [0, 1, 2, 3];
    if (!s.seals.includes(s.room)) {
      if (s.room === 1) actions.push(5, 6);
      if (s.room === 2) actions.push(7, 8, 9);
    }
    if (s.shield) actions.push(4 + s.shield);
    pins.replaceChildren();
    for (const n of actions) {
      const a = padSet[n];
      a.g.visible = true;
      const btn = document.createElement("button");
      btn.dataset.tile = n;
      btn.textContent = a.p.name || (n === 5 ? "I" : "II");
      if (s.shield && n > 4) btn.textContent = "Break " + btn.textContent;
      if (n === 3)
        btn.textContent =
          s.seals.length === 3 ? "Crown" : "Crown · " + s.seals.length + "/3";
      if (n < 3 && s.seals.includes(n + 1)) btn.textContent += " ✓";
      btn.style.borderColor = a.p.color || "#ffe39f";
      a.button = btn;
      pins.append(btn);
    }
    hosted();
    if (!phase) held = false;
    pending = null;
  }
  function hosted() {
    ui.querySelector(".templeBar small").textContent =
      (session ? session.name : "Lyra " + (s.level + 1) + "/4") +
      " · " +
      s.seals.length +
      "/3 seals";
  }
  function doAction(which) {
    if (which === "leave") {
      close();
      return;
    }
    if (which === "gear") {
      close("carry");
      return;
    }
    if (which === "next") {
      close("shrine");
      return;
    }
    if (guest) {
      coop.send(which);
      return;
    }
    if (which === "retry") {
      s.result = "";
      s.hp = s.max;
      enterRoom(s, 0);
      end.hidden = true;
      updateRoom();
      return;
    }
    const e = use(s, which);
    if (!e) return;
    if (e === "wrong")
      tell(
        "The tune restarted. Begin with " +
          runes[realms[s.level].song[0]].name +
          ".",
      );
    if (e === "near") tell("Move near a chime or tap its name.");
    tone(
      e.startsWith("bell")
        ? [690, 860, 550][+e.at(-1)]
        : e === "roll"
          ? 340
          : e === "tool"
            ? 1060
            : 585,
    );
  }
  function target(n) {
    const p = padSet[n]?.p;
    if (!p || s.result) return;
    if (guest) {
      coop.send("target", n);
      return;
    }
    pending = n;
    s.goal = { x: p.x, z: p.z };
    if (s.room === 1 && s.tiles && n >= 5 && n <= 6) {
      const dir = Math.atan2(p.x - s.x, p.z - s.z);
      s.dx = Math.sin(dir);
      s.dz = Math.cos(dir);
      doAction("roll");
    }
  }
  ui.onpointerdown = (e) => {
    const a = e.target.closest("[data-cmd=fire]");
    if (!a) return;
    held = true;
    a.setPointerCapture(e.pointerId);
    a.onlostpointercapture = () => (held = false);
    doAction("fire");
  };
  ui.onclick = (e) => {
    const c = e.target.closest("button");
    if (!c) return;
    if (c.dataset.tile !== undefined) target(+c.dataset.tile);
    else if (c.dataset.cmd !== "fire" || e.detail === 0)
      doAction(c.dataset.cmd);
  };
  updateRoom();
  function event(e) {
    if (e === "room") {
      updateRoom();
      tone(860);
      noteTime = 0;
    }
    if (e === "shield" || e === "open") {
      updateRoom(true);
      tone(s.shield ? 300 : 1150);
    }
    if (e === "locked") tell("Restore all three seals first");
    if (e === "seal") {
      remember(bag.temple, s.level, s.seals);
      save();
      updateRoom();
      tell("Seal restored! +2 hearts");
      tone(1450);
    }
    if (e === "counter") {
      tone(1230);
      tell("Star return! · Nova recharges faster");
    }
    if (e === "hit") tone(176);
    if (s.result && !end.hidden) return;
    if (s.result) {
      const won = s.result === "won",
        first = won && remember(bag.temple, s.level, s.seals, true);
      if (first) {
        if (s.level === 2) bag.blades[2] = Math.max(1, bag.blades[2]);
        earn(120, 60, 3, 3);
      }
      end.hidden = false;
      end.innerHTML =
        "<b>" +
        (won ? "Crown restored!" : "Out of hearts") +
        "</b><p>" +
        (first
          ? realms[s.level].reward + " unlocked · +120 XP · +60 credits"
          : won
            ? unlocked(bag.temple, s.level)
              ? "The guardian rests again."
              : "You helped your partner win! Clear earlier chapters to unlock this reward."
            : "Your seals are safe. " + lyraTip(s)) +
        "</p>" +
        (won
          ? '<button data-cmd="gear">Equip your gear</button><button data-cmd="next">Chapters</button>'
          : '<button data-cmd="retry">Try again</button>') +
        '<button data-cmd="leave">Return to Lyra</button>';
      tone(won ? 1490 : 180);
    }
  }
  const setText = (el, value) => {
    if (el.textContent !== value) el.textContent = value;
  };
  return {
    finished: () => s.result === "won",
    key(k) {
      if (k === "q") return doAction("nova");
      if (k === "escape") return close();
      if (k === " " || k === "e" || k === "shift")
        doAction(k === " " ? "fire" : k === "e" ? "tool" : "roll");
    },
    dispose() {
      scene.traverse((o) => {
        if (o.isInstancedMesh) o.dispose();
      });
      delete ui.dataset.room;
      delete ui.dataset.chapter;
    },
    draw(renderer, dt, t) {
      const [x, z, castHeld] = axes();
      coop?.step(x, z, held || castHeld);
      if (guest) s.played = realms[s.level].song.slice(0, s.notes || 0);
      if (x || z) pending = null;
      if (!guest && (held || castHeld) && !s.result && s.room !== 2)
        doAction("fire");
      noteTime = Math.max(0, noteTime - dt);
      const steps = Math.ceil(dt * 90);
      for (let k = 0; !guest && k < steps && !s.result; k++) {
        const e = stepShrine(s, dt / steps, x, z);
        if (e) event(e);
      }
      coop?.write();
      if (!s.goal && pending != null && pending >= 7 && !s.cool) {
        doAction("fire");
        pending = null;
      }
      const aspect = viewport.width / viewport.height;
      const h = Math.max(
        15.96 / aspect,
        12.48 /
          (1 -
            Math.min(
              0.49,
              (viewport.height <= 500 ? 126 : 205) / viewport.height,
            )),
      );
      cam.top = h / 2;
      cam.left = -cam.top * aspect;
      cam.right = -cam.left;
      cam.bottom = -cam.top;
      cam.updateProjectionMatrix();
      cam.position.set(0, 22, 12.4);
      cam.lookAt(0, 0, 0);
      cam.updateMatrixWorld();
      if (session) {
        const p = s.partner;
        const follow = still ? 1 : 1 - Math.exp(-dt * 17);
        partner.position.x += (p.x - partner.position.x) * follow;
        partner.position.z += (p.z - partner.position.z) * follow;
        ally.rotation.y = Math.atan2(p.dx, p.dz);
        ally.rotation.x = p.dash && !still ? (Math.PI * 2 * p.dash) / 0.215 : 0;
        ally.animate(t, p.cool > 0.24, p.stride);
      }
      human.position.set(s.x, 0, s.z);
      model.rotation.y = Math.atan2(s.dx, s.dz);
      model.rotation.x = s.dash && !still ? (Math.PI * 2 * s.dash) / 0.215 : 0;
      model.animate(t, s.cool > 0.24, s.stride);
      shell.visible = !!s.shield;
      shell.material.opacity = 0.35 + 0.095 * Math.sin(5 * t);
      ward.visible = s.immune > 0;
      magic.visible = s.seals.includes(s.room);
      seal.rotation.y = t * 1.9;
      for (const n of actions) {
        const { p, lit, button } = padSet[n];
        lit.visible =
          s.shield && n > 4
            ? true
            : n === 3
              ? s.seals.length === 3
              : n < 3
                ? s.seals.includes(n + 1)
                : n >= 7
                  ? s.played.at(-1) === n - 7
                  : n > 4
                    ? !!(s.tiles & (1 << (n - 5)))
                    : true;
        trace
          .set(p.x, n >= 7 ? 2.36 : n === 4 || n === 2 ? -0.89 : 1.55, p.z)
          .project(cam);
        button.style.left =
          Math.max(
            38,
            Math.min(viewport.width - 38, ((1 + trace.x) * viewport.width) / 2),
          ) + "px";
        button.style.top = ((1 - trace.y) * viewport.height) / 2 + "px";
        button.classList.toggle("lit", lit.visible);
      }
      enemies.forEach((o) => (o.visible = false));
      s.enemies.forEach((e, i) => {
        const o = enemies[e.boss ? 4 : i];
        o.visible = true;
        o.position.set(e.x, 0.84 + 0.11 * Math.sin(t * 4 + i), e.z);
        o.scale.setScalar(
          (e.boss ? 1.85 : e.max > 6 ? 1.22 : 0.87) * (e.hit ? 0.85 : 1),
        );
        o.rotation.y = 0.34 * Math.sin(t * 1.6 + i);
      });
      shots.forEach((o) => (o.visible = false));
      s.shots.forEach((a, i) => {
        const o = (shots[i] ??= star(scene, 0, 0, 0, 0.29));
        o.visible = true;
        o.position.set(a.x, 0.83, a.z);
        o.rotation.set(-1, t * 3, t);
        o.material = a.bad ? bad : good;
      });
      setText(
        ui.querySelector(".templeBar strong"),
        "♥ " + s.hp + "/" + s.max,
      );
      setText(tip, hint());
      setText(
        ui.querySelector("[data-cmd=nova]"),
        s.nova ? s.nova.toFixed(1) : "Nova",
      );
      setText(roll, s.roll ? s.roll.toFixed(1) : "Roll");
      setText(
        tool,
        s.tool === Infinity
          ? "Used"
          : s.tool
            ? s.tool.toFixed(1)
            : ["Flask", "Flash", "Ward", "Heal", "Time"][gear[1]],
      );
      renderer.render(scene, cam);
    },
  };
}
const good = new T.MeshBasicMaterial({ color: "#fff48a" }),
  bad = new T.MeshBasicMaterial({ color: "#ff336b" });
