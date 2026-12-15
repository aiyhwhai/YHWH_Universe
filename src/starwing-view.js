import { piece } from "./atelier.js?v=0c1a8618bd7a";
import {
  T,
  group,
  ball,
  cyl,
  mesh,
  star,
  ring,
  box,
  batch,
} from "./models.js?v=cbe06fb81e70";
import {
  courses,
  flyStep,
  gateX,
  ghostPosition,
} from "./starwing.js?v=68db5bf9b1f2";

function hoop(root, spec) {
  const frame = group(root),
    rim = group(frame);
  for (const side of [-1, 1]) {
    const pin = piece(rim, "CometPin", side * 3.9, 0, 0, 0.912, "metal");
    if (pin) pin.rotation.z = (-side * Math.PI) / 2;
  }
  ring(rim, "#392064", 0, 0, 0, 3.16, 0.41);
  ring(rim, "!" + spec.hue, 0, 0, 0.26, 2.95, 0.16);
  ring(rim, "!#fff8cd", 0, 0, 0.38, 3.21, 0.06);
  ring(rim, "#fc9e3b", 0, 0, -0.27, 3.28, 0.2);
  for (let i = 0; i < 24; i++) {
    const tick = group(rim);
    tick.rotation.z = (i * Math.PI) / 12;
    box(
      tick,
      i % 3 ? "!#ffe5f8" : "!#fff574",
      0,
      3.4,
      0.285,
      0.38,
      i % 3 ? 0.14 : 0.41,
      0.23,
    );
    if (i % 6 === 0) {
      ball(tick, spec.band, 0, 3.65, 0, 0.79, 0.64, 0.41);
      star(tick, 0, 3.76, 0.46, 0.54);
    }
  }
  batch(rim);
  const prize = group(frame);
  star(prize, 0, 0, 0, 0.75);
  ring(prize, "!#fff4aa", 0, 0, 0.06, 1.08, 0.044);
  return { frame, rim, prize };
}
function island(root, i, stage) {
  const p = group(root),
    spec = courses[stage];
  const color = spec.accent,
    g = group(p);
  if (stage === 2) {
    const rock = new T.IcosahedronGeometry(1, 1);
    for (let j = 0; j < 7; j++) {
      const m = mesh(
        g,
        rock,
        j % 2 ? "#551447" : "#ad4160",
        2 * Math.sin(j),
        j * 1.27,
        0,
      );
      m.scale.set(3.35, 4.35, 3.68);
      m.rotation.set(j, j * 0.6, j * 0.42);
    }
    for (let j = 0; j < 3; j++)
      ring(g, "!#ff9743", 0, 1.5 + j * 3, 0, 4.6, 0.18).rotation.x = 1.33;
    cyl(g, "#ff6a41", 0, 11, 0, 2.38, 1.45, 3.84);
    for (let j = 0; j < 5; j++)
      ball(
        g,
        "!#ffcc7b",
        Math.cos(j * 2.67) * 2,
        12 + j * 1.38,
        0,
        0.6,
        0.91,
        0.61,
      );
  } else {
    cyl(g, spec.band, 0, -1.45, 0, 5, 7, 1.1);
    cyl(g, color, 0, 2.23, 0, 5.25, 0.78, 5);
    for (let j = 0; j < 14; j++) {
      const a = (j * Math.PI) / 7;
      ball(
        g,
        j % 2 ? "#fff0fe" : "#e4daff",
        Math.cos(a) * 4.2,
        2.57,
        Math.sin(a) * 4.2,
        1.58,
        1.26,
        1.59,
      );
    }
    for (let j = -1; j < 2; j++) {
      const h = 7 + Math.sin(j * 3.4 + i) * 3.2;
      if (stage === 1) {
        const shape = group(g, j * 2.25, 2.3, 0);
        shape.rotation.z = -j * 0.29;
        cyl(
          shape,
          j ? "#3ab5ef" : "#a8feff",
          0,
          h * 0.62,
          0,
          1.12,
          h * 1.28,
          1.72,
        );
        cyl(shape, "#e8ffff", 0, h * 1.28 + 2, 0, 0.02, 4, 1.15);
      } else {
        cyl(g, "#fcdaac", j * 2.13, h * 0.5 + 2, 0, 0.28, h);
        const pop = group(g, j * 2.13, h + 2, 0);
        pop.rotation.y = j * 0.44 + i * 0.28;
        ball(pop, j ? color : "#ff578c", 0, 0, 0, 2.18, 2.18, 0.74);
        for (let k = 1; k <= 3; k++)
          ring(
            pop,
            k % 2 ? "#fff6b8" : "#ff529c",
            0,
            0,
            0.62 - 0.06 * k,
            k * 0.52,
            0.183,
          );
        star(pop, 0, 0, 0.83, 0.44);
      }
    }
  }
  batch(g);
  return p;
}
// Keep the active pilot near the origin. Recycle a short world section even on long courses.
function scenery(root, index) {
  const islands = Array.from({ length: 10 }, (_, i) => island(root, i, index));
  const clouds = group(root);
  for (let i = 0; i < 115; i++) {
    const x = (i % 2 ? -1 : 1) * (9 + Math.abs(Math.cos(i * 23)) * 44),
      z = -Math.abs(Math.sin(i * 37)) * 104;
    ball(
      clouds,
      i % 2 ? courses[index].sky : courses[index].band,
      x,
      -15 - Math.sin(i * 44) * 3,
      z,
      9,
      5,
      8,
    );
  }
  batch(clouds);
  const gates = Array.from({ length: 5 }, () => hoop(root, courses[index]));
  const beads = group(root);
  const lights = Array.from({ length: 18 }, () =>
    ball(beads, "!#fff2a6", 0, 0, 0, 0.125),
  );
  const dust = new T.BufferGeometry();
  const coords = new Float32Array(360 * 3);
  for (let i = 0; i < coords.length; i += 3) {
    coords[i] = 22 * Math.sin(91 * i);
    coords[i + 1] = Math.cos(6.99 * i) * 17;
    coords[i + 2] = -(i % 90);
  }
  dust.setAttribute("position", new T.BufferAttribute(coords, 3));
  const motes = new T.Points(
    dust,
    new T.PointsMaterial({ color: courses[index].hue, size: 0.125 }),
  );
  root.add(motes);
  return (s, t, still) => {
    islands.forEach((g, i) => {
      const remaining = (i * 17 + 1700 - s.d) % 170;
      g.position.set(
        (i % 2 ? -1 : 1) * (19 + 3 * Math.sin(7 * i)),
        -9 + 3 * Math.sin(i * 4.6 + t * 0.36),
        17 - remaining,
      );
      g.rotation.y = i * 1.698 + t * 0.16;
      g.rotation.z = Math.sin(i * 17) * 0.18;
    });
    clouds.position.z = (s.d % 35) * 0.56;
    motes.position.z = s.d % 45;
    gates.forEach(({ frame, rim, prize }, i) => {
      const g = s.gates[s.next + i - 1];
      frame.visible = !!g && s.d - g.d < 4;
      if (!frame.visible) return;
      frame.position.set(gateX(g, s.time), g.y, s.d - g.d);
      rim.rotation.z = t * (i === 1 ? 0.37 : 0.11);
      prize.visible = i > 0;
      prize.rotation.y = 0.62 * Math.sin(t * 3);
      const k = still ? 1 : 1 + 0.08 * Math.sin(t * 5);
      prize.scale.setScalar(i === 1 ? k : 0.85);
    });
    lights.forEach((p, i) => {
      const j = s.next + Math.floor(i / 6),
        a = s.gates[j - 1],
        b = s.gates[j];
      const f = ((i % 6) + 1) / 7;
      if (!b) {
        p.visible = false;
        return;
      }
      const z = s.d - ((a?.d || 0) * (1 - f) + b.d * f);
      p.visible = z < -1.6;
      if (!p.visible) return;
      p.position.set(
        (a ? gateX(a, s.time) : 0) * (1 - f) + gateX(b, s.time) * f,
        (a?.y || 0) * (1 - f) + b.y * f,
        z,
      );
    });
  };
}
function echo(root) {
  const path = group(root);
  const glow = new T.MeshBasicMaterial({
    transparent: true,
    opacity: 0.46,
    depthWrite: false,
    color: "#7bfff5",
  });
  ring(path, glow, 0, 0, 0, 0.79, 0.072);
  for (let i = -1; i < 2; i += 2)
    box(path, glow, i * 0.49, 0, 0, 0.96, 0.2, 0.3).rotation.z = i * 0.45;
  star(path, 0, 0.81, 0.1, 0.23, glow);
  return path;
}
export function wingView(scene, camera, walker, hud, tone) {
  const roots = new Map(),
    ghost = echo(scene);
  let current,
    clock,
    score,
    record,
    info,
    cells,
    power,
    pace,
    guidance,
    dot,
    distance;
  ghost.visible = false;
  function toggle(s) {
    if (current) current.root.visible = false;
    ghost.visible = false;
    hud.hidden = !s;
    if (!s) {
      hud.replaceChildren();
      return;
    }
    const c = courses[s.stage];
    if (!roots.has(s.stage)) {
      const root = group(scene);
      roots.set(s.stage, { root, paint: scenery(root, s.stage) });
    }
    current = roots.get(s.stage);
    current.root.visible = true;
    hud.style.setProperty("--accent", c.hue);
    hud.innerHTML = `<div class="wingMeter"><span><small>${c.name}</small><b></b></span><strong></strong><span><em></em><i></i></span><div class="wingDots">${s.gates.map(() => "<i></i>").join("")}</div></div><div class="wingGuide"><div class="wingAim" aria-hidden="true"><i></i></div><div><div class="wingHint" role="status"></div><small></small></div></div><div class="wingBoost"><i></i></div>`;
    guidance = hud.querySelector(".wingAim");
    dot = guidance.firstElementChild;
    distance = hud.querySelector(".wingGuide small");
    clock = hud.querySelector("strong");
    score = hud.querySelector("b");
    record = hud.querySelector("em");
    info = hud.querySelector(".wingHint");
    cells = hud.querySelectorAll(".wingDots i");
    power = hud.querySelector(".wingBoost i");
    pace = hud.querySelector("span i");
  }
  function frame(s, p, dt, t, u, v, boost, brake, still, trail) {
    const steps = Math.max(1, Math.ceil(dt * 120));
    for (let i = 0; i < steps; i++) {
      const cue = flyStep(s, dt / steps, { u, v, boost, brake });
      if (cue === "finish") return true;
      if (cue) {
        cells[s.next - 1].className = cue;
        tone(cue === "perfect" ? 1280 : cue === "hit" ? 870 : 170, s.x / 12);
      }
    }
    const bank = s.vx / 9.4;
    walker.position.set(s.x, s.y, 0);
    p.position.y = 0.2;
    p.scale.setScalar(0.68);
    p.rotation.set(
      0.58 - s.vy * 0.035,
      Math.PI - bank * 0.39,
      -bank * 0.68,
      "YXZ",
    );
    p.fly(t, s.burst ? 1.82 : 1.04, -bank * 0.53, trail);
    current.paint(s, t, still);
    const ghostPos = s.ghost ? ghostPosition(s.ghost, s.time) : null;
    const delta = ghostPos ? ghostPos.d - s.d : 0;
    ghost.visible = !!ghostPos && delta > 1.3 && delta < 82;
    if (ghost.visible) ghost.position.set(ghostPos.x, ghostPos.y, -delta);
    const fov =
      (camera.aspect < 0.82 ? 72 : 56) +
      (still ? 0 : Math.min(7, s.speed * 0.21));
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    const dist = camera.aspect < 0.8 ? 10.3 : 7.8;
    camera.position.set(s.x * 0.95, s.y + 2.42, dist);
    camera.lookAt(s.x * 0.9, s.y + 0.54, -17);
    if (!still) camera.rotateZ(-0.083 * bank);
    function say(el, text) {
      if (el.textContent !== text) el.textContent = text;
    }
    say(clock, (s.time + s.penalty).toFixed(1) + "s");
    say(score, s.score + "/" + s.gates.length + " gates");
    say(pace, Math.round(s.speed * 3.6) + " km/h");
    say(
      record,
      ghostPos
        ? Math.abs(Math.round(delta)) + "m " + (delta > 0 ? "back" : "ahead")
        : s.next === 0
          ? "Goal · " + s.goal
          : "×" + s.combo + " streak",
    );
    const txt = s.delay
      ? "Ready · " + Math.ceil(s.delay)
      : s.flash
        ? s.score === s.goal && s.last !== "miss"
          ? "Goal reached!"
          : { miss: "Miss · +2s", perfect: "Bullseye!", hit: "Gate clear" }[
              s.last
            ]
        : s.next === 0
          ? "Steer through the stars"
          : s.burst
            ? "Jet boost"
            : s.next === s.gates.length - 1
              ? "Final gate"
              : "";
    const gate = s.gates[s.next];
    const x = gateX(gate, s.time) - s.x,
      y = s.y - gate.y;
    const err = Math.hypot(x, y);
    const scale = Math.min(9 / s.reach, 15 / Math.max(0.01, err));
    guidance.classList.toggle("onCourse", err < s.reach);
    dot.style.transform = `translate(${x * scale}px,${y * scale}px)`;
    say(distance, `Gate ${s.next + 1} · ${Math.ceil(gate.d - s.d)} m`);
    say(info, txt);
    power.style.transform = "scaleX(" + s.charge + ")";
    return false;
  }
  return { toggle, frame };
}
