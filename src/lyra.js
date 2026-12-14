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
} from "./models.js?v=4aa1b6a19dae";
import { landmark } from "./habitats.js?v=829213b9be9e";
import { stage } from "./wild-battle.js?v=d3e69d2d3027";
import { cast } from "./rules.js?v=25031d1589b5";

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
} from "./shrine.js?v=3442f14aff87";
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
export function lyra(ctx) {
  const { index, skills, bag, ui, close, tone, earn, save, axes, still } = ctx;
  const scene = stage(),
    cam = new T.OrthographicCamera(-8, 8, 7, -7, 0.1, 95);
  const gear = bag.pilots[index].carry,
    s = expedition(bag.temple, skills, gear);
  const stone = temple(scene);
  const human = group(scene),
    model = sheep(human, cast[index][0], true);
  model.scale.setScalar(0.534);
  model.position.y = 0.53;
  model.carry(gear);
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
      "Tap a gate or walk to it · Find three seals",
      s.charge
        ? "Roll across now · " + s.charge.toFixed(1) + " s"
        : "Light both tiles in 1.6 s · Tap I, then II",
      "Play Blue → Pink → Gold · " + s.played.length + "/3",
      "Clear the orchard · Hold Cast and dodge",
      "Dodge the guardian’s waves · " + (s.enemies[0]?.hp || 0) + " / 18 HP",
    ][s.room];
  };
  const tell = (text, time = 1.4) => {
    note = text;
    noteTime = time;
  };
  ui.innerHTML =
    '<div class="templeBar"><button data-cmd="leave">‹ Exit</button><div><b></b><small></small></div><strong></strong></div><div class="templeTargets"></div><div id="templeTip" role="status"></div><div class="templeControls"><button data-cmd="tool"></button><button data-cmd="roll">Roll</button><button data-cmd="fire">Cast</button></div><div class="templeEnd" hidden></div>';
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
    ui.querySelector(".templeBar b").textContent = chambers[s.room];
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
      "Lyra · " + s.seals.length + " / 3 seals";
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
    if (e === "wrong") tell("The tune restarted. Begin with blue.");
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
      bag.temple.keys = [...s.seals];
      save();
      updateRoom();
      tell("Seal restored! +2 hearts");
      tone(1450);
    }
    if (e === "hit") tone(176);
    if (s.result && !end.hidden) return;
    if (s.result) {
      const won = s.result === "won",
        first = won && !bag.temple.won;
      if (first) {
        bag.temple.won = true;
        earn(120, 60, 3, 3);
      }
      end.hidden = false;
      end.innerHTML =
        "<b>" +
        (won ? "Crown restored!" : "Out of hearts") +
        "</b><p>" +
        (first
          ? "Sun sceptre unlocked · +120 XP · +60 credits"
          : won
            ? "The guardian rests again."
            : "Your seals are safe.") +
        "</p>" +
        (won
          ? '<button data-cmd="gear">Equip your gear</button>'
          : '<button data-cmd="retry">Try again</button>') +
        '<button data-cmd="leave">Return to Lyra</button>';
      tone(won ? 1490 : 180);
    }
  }
  const setText = (el, value) => {
    if (el.textContent !== value) el.textContent = value;
  };
  return {
    key(k) {
      if (k === "escape") return close();
      if (k === " " || k === "e" || k === "shift")
        doAction(k === " " ? "fire" : k === "e" ? "tool" : "roll");
    },
    dispose() {
      scene.traverse((o) => {
        if (o.isInstancedMesh) o.dispose();
      });
      delete ui.dataset.room;
    },
    draw(renderer, dt, t) {
      const [x, z, castHeld] = axes();
      if (x || z) pending = null;
      if ((held || castHeld) && !s.result && s.room !== 2) doAction("fire");
      noteTime = Math.max(0, noteTime - dt);
      const steps = Math.ceil(dt * 90);
      for (let k = 0; k < steps && !s.result; k++) {
        const e = stepShrine(s, dt / steps, x, z);
        if (e) event(e);
      }
      if (!s.goal && pending != null && pending >= 7 && !s.cool) {
        doAction("fire");
        pending = null;
      }
      const aspect = innerWidth / innerHeight;
      const h = Math.max(
        15.96 / aspect,
        12.48 /
          (1 - Math.min(0.49, (innerHeight <= 500 ? 126 : 205) / innerHeight)),
      );
      cam.top = h / 2;
      cam.left = -cam.top * aspect;
      cam.right = -cam.left;
      cam.bottom = -cam.top;
      cam.updateProjectionMatrix();
      cam.position.set(0, 22, 12.4);
      cam.lookAt(0, 0, 0);
      cam.updateMatrixWorld();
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
                  ? s.played.includes(n - 7)
                  : n > 4
                    ? !!(s.tiles & (1 << (n - 5)))
                    : true;
        trace
          .set(p.x, n >= 7 ? 2.36 : n === 4 || n === 2 ? -0.89 : 1.55, p.z)
          .project(cam);
        button.style.left =
          Math.max(
            38,
            Math.min(innerWidth - 38, ((1 + trace.x) * innerWidth) / 2),
          ) + "px";
        button.style.top = ((1 - trace.y) * innerHeight) / 2 + "px";
        button.classList.toggle("lit", lit.visible);
      }
      enemies.forEach((o) => (o.visible = false));
      s.enemies.forEach((e, i) => {
        const o = enemies[e.boss ? 4 : i];
        o.visible = true;
        o.position.set(e.x, 0.84 + 0.11 * Math.sin(t * 4 + i), e.z);
        o.scale.setScalar((e.boss ? 1.85 : 0.87) * (e.hit ? 0.85 : 1));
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
      setText(ui.querySelector(".templeBar strong"), "♥ " + s.hp + "/" + s.max);
      setText(tip, hint());
      setText(roll, s.roll ? s.roll.toFixed(1) : "Roll");
      setText(
        tool,
        s.tool === Infinity
          ? "Used"
          : s.tool
            ? s.tool.toFixed(1)
            : ["Flask", "Flash", "Ward"][gear[1]],
      );
      renderer.render(scene, cam);
    },
  };
}
const good = new T.MeshBasicMaterial({ color: "#fff48a" }),
  bad = new T.MeshBasicMaterial({ color: "#ff336b" });
