// The crash-landing opening (C2) and the first-minute tutorial (C3).
// The opening lasts about 13 seconds and can be skipped at any moment; the
// tutorial teaches move, jump and jetpack with icons, not paragraphs.
import { T, make } from "./models.js?v=90a554a841dc";
import { $, esc, teach, toast, setGoal, t as tr } from "./ui.js?v=68d3ff24f807";
import { keyName } from "./input.js?v=897a46e08da7";
import { features } from "./data.js?v=87249088d959";

const bez = (a, b, c, d, t) => {
  const u = 1 - t;
  return a.clone().multiplyScalar(u * u * u).addScaledVector(b, 3 * u * u * t).addScaledVector(c, 3 * u * t * t).addScaledVector(d, t * t * t);
};
const smooth = (t) => t * t * (3 - 2 * t);

export function playOpening(ctx) {
  const { engine, world, player, fx, sfx, reducedMotion } = ctx;
  return new Promise((resolve) => {
    const cam = engine.camera;
    const crashed = world.nodes.rocket;
    crashed.visible = false;
    player.root.visible = false;
    const flyer = make("ff.rocket", { paint: ctx.save.rocket.paint });
    flyer.userData.rig.flame.visible = true;
    engine.scene.add(flyer);
    const end = new T.Vector3(features.crash.x, 0.6, features.crash.z);
    const P = [new T.Vector3(-110, 70, -150), new T.Vector3(70, 60, -90), new T.Vector3(46, 22, 22), end];
    const up = new T.Vector3(0, 1, 0);
    $("#cinema").hidden = false;
    const cap = $("#caption");
    const lines = [
      [0.2, tr("Far out in the Fleece Belt…")],
      [4.2, tr("…one small rocket ran out of luck.")],
      [9.6, tr("Welcome home, pilot.")],
    ];
    let t = 0, done = false, crashedYet = false, popped = false, shake = 0;
    const camStart = new T.Vector3();
    const stop = engine.tick(step);
    const skip = () => finish();
    $("#skip").onclick = skip;
    $("#skip").focus({ preventScroll: true });
    ctx.onSkip = skip;

    function step(dt) {
      if (done) return;
      t += dt;
      fx.update(dt);
      for (const [at, text] of lines) if (t >= at && cap.dataset.at !== String(at)) (cap.dataset.at = String(at)), (cap.textContent = text);
      const fly = Math.min(1, t / 9);
      if (t < 9) {
        // Ease in so the final dive is fast.
        const k = fly < 0.55 ? fly * 0.75 : 0.4125 + (fly - 0.55) * 1.3055;
        const p = bez(P[0], P[1], P[2], P[3], Math.min(1, k));
        const ahead = bez(P[0], P[1], P[2], P[3], Math.min(1, k + 0.01));
        flyer.position.copy(p);
        const dir = ahead.sub(p).normalize();
        if (dir.lengthSq() > 0) flyer.quaternion.setFromUnitVectors(up, dir);
        // Sputter: the engine coughs after four seconds.
        const cough = t > 4 && Math.sin(t * 11) > 0.3;
        flyer.userData.rig.flame.visible = !cough;
        if (!reducedMotion) flyer.rotateY(dt * 4);
        const tail = flyer.localToWorld(new T.Vector3(0, -0.6, 0));
        fx.emit(tail, cough ? { color: "#5b4f6e", v: [0, 1, 0], spread: 1.2, life: 1.6, size: 1.4, grow: 2 } : { color: "#ffb347", v: [0, 0, 0], spread: 1, life: 0.6, size: 0.9, glow: true });
      }
      // Cameras: a wide shot in space, then the island, then the crash site.
      if (t < 4) {
        cam.position.set(-34, 48, 30);
        cam.lookAt(flyer.position);
      } else if (t < 9) {
        const k = smooth((t - 4) / 5);
        cam.position.set(28 - k * 14, 14 - k * 6, 30 - k * 14);
        cam.lookAt(flyer.position.clone().lerp(end, 0.35 + k * 0.4));
      } else {
        const k = smooth(Math.min(1, (t - 9) / 4.5));
        const from = new T.Vector3(10, 6, 12), to = ctx.gameCamera();
        cam.position.copy(from.lerp(to.pos, k));
        cam.lookAt(new T.Vector3(end.x, 0.8, end.z).lerp(to.look, k));
      }
      if (t >= 9 && !crashedYet) {
        crashedYet = true;
        engine.scene.remove(flyer);
        crashed.visible = true;
        sfx("crash");
        shake = reducedMotion ? 0 : 0.6;
        for (let i = 0; i < 40; i++)
          fx.emit(end, { color: i % 3 ? "#c9b49a" : "#ffb347", v: [0, 3, 0], spread: 7, life: 1.4, size: 1.1, grow: 1.6, glow: !(i % 3), gravity: 3 });
      }
      if (t >= 10 && !popped) {
        popped = true;
        player.root.visible = true;
        player.place(end.x, 2.2, end.z, features.spawn.yaw);
        player.vel.set(features.spawn.x - end.x, 6, features.spawn.z - end.z);
        player.vel.x *= 0.9;
        player.vel.z *= 0.9;
        sfx("jump");
      }
      if (popped) player.update(dt, { move: { x: 0, y: 0 }, jump: false, jumpPressed: false }, 0, { reducedMotion, fx });
      if (shake > 0) {
        cam.position.x += (Math.random() - 0.5) * shake;
        cam.position.y += (Math.random() - 0.5) * shake;
        shake = Math.max(0, shake - dt * 0.9);
      }
      if (t >= 13.6) finish();
    }
    function finish() {
      if (done) return;
      done = true;
      stop();
      ctx.onSkip = null;
      engine.scene.remove(flyer);
      crashed.visible = true;
      player.root.visible = true;
      if (!popped) player.place(features.spawn.x, 0, features.spawn.z, features.spawn.yaw);
      $("#cinema").hidden = true;
      cap.textContent = "";
      delete cap.dataset.at;
      resolve();
    }
  });
}

// Tutorial steps. Each names its target and how it is taught on each device.
// Keyboard lessons show the player's own keys (J4); k(action) is one keycap.
const steps = [
  {
    id: "move",
    target: () => features.tufts[0],
    near: 1.4,
    lesson: {
      keyboard: (k) => `<span class="keys">${k("forward")}${k("left")}${k("back")}${k("right")}</span> ${tr("Walk to the Wool")}`,
      touch: () => tr("Drag on the left to walk"),
      gamepad: () => `<kbd>L</kbd> ${tr("Walk to the Wool")}`,
    },
  },
  {
    id: "jump",
    target: () => features.tufts[1],
    near: 1.5,
    lesson: {
      keyboard: (k) => `${k("jump")} ${tr("Jump onto the rock")}`,
      touch: () => `<kbd>${tr("Jump")}</kbd> ${tr("Jump onto the rock")}`,
      gamepad: () => `<kbd>A</kbd> ${tr("Jump onto the rock")}`,
    },
  },
  {
    id: "jet",
    target: () => features.tufts[2],
    near: 1.6,
    lesson: {
      keyboard: (k) => tr("Jump, then hold {key} to fly", { key: k("jump") }),
      touch: () => tr("Jump, then hold {key} to fly", { key: `<kbd>${tr("Jump")}</kbd>` }),
      gamepad: () => tr("Jump, then hold {key} to fly", { key: "<kbd>A</kbd>" }),
    },
  },
  {
    id: "repair",
    target: () => ({ x: features.crash.x, y: 0, z: features.crash.z }),
    near: 3.2,
    use: true,
    lesson: {
      keyboard: (k) => `${k("use")} ${tr("Fix your rocket")}`,
      touch: () => `<kbd>${tr("Use")}</kbd> ${tr("Fix your rocket")}`,
      gamepad: () => `<kbd>X</kbd> ${tr("Fix your rocket")}`,
    },
  },
];

export function createTutorial(ctx) {
  let i = 0;
  const t0 = performance.now();
  const beacon = new T.Group();
  const col = new T.Mesh(
    new T.CylinderGeometry(0.55, 0.55, 14, 24, 1, true),
    new T.MeshBasicMaterial({ color: "#ffd23f", transparent: true, opacity: 0.18, depthWrite: false, side: T.DoubleSide }),
  );
  col.position.y = 7;
  beacon.add(col);
  const ring = new T.Mesh(new T.TorusGeometry(0.8, 0.05, 8, 40), new T.MeshBasicMaterial({ color: "#ffd23f" }));
  ring.rotation.x = Math.PI / 2;
  beacon.add(ring);
  ctx.engine.scene.add(beacon);
  const shown = new Set();
  function place() {
    const s = steps[i];
    if (!s) return;
    const tg = s.target();
    beacon.position.set(tg.x, tg.y + 0.05, tg.z);
    beacon.visible = true;
  }
  place();
  const api = {
    get step() {
      return steps[i]?.id;
    },
    get active() {
      return i < steps.length;
    },
    get useHere() {
      const s = steps[i];
      if (!s?.use) return false;
      const p = ctx.player.pos;
      return Math.hypot(p.x - features.crash.x, p.z - features.crash.z) < s.near;
    },
    update(dt, t) {
      const s = steps[i];
      if (!s) return;
      ring.scale.setScalar(1 + Math.sin(t * 4) * 0.12);
      col.material.opacity = 0.14 + Math.sin(t * 3) * 0.05;
      const dev = ctx.input.state.lastDevice === "touch" || ctx.input.state.touch ? "touch" : ctx.input.state.lastDevice;
      const key = (a) => `<kbd>${esc(keyName(ctx.input.bound(a)))}</kbd>`;
      const lessons = steps.map((x, n) => ({ html: (x.lesson[dev] || x.lesson.keyboard)(key), done: n < i })).slice(Math.max(0, i - 1), i + 1);
      teach(lessons);
      if (!shown.has(i)) {
        shown.add(i);
        setGoal([tr("<b>Grab the Wool tuft.</b>"), tr("<b>Hop up the rock.</b>"), tr("<b>Fly to the floating rock.</b>"), tr("<b>Your rocket is in bits.</b> Walk up and fix it.")][i]);
      }
      if (s.use) return;
      const tg = s.target();
      const p = ctx.player.pos;
      if (Math.hypot(p.x - tg.x, p.z - tg.z) < s.near && p.y > tg.y - 0.3 && p.y < tg.y + 2.5) api.next();
    },
    next() {
      i++;
      ctx.sfx("open");
      if (i < steps.length) place();
      else beacon.visible = false;
    },
    // Called when the player fixes the rocket, or skips.
    finish() {
      i = steps.length;
      beacon.visible = false;
      ctx.engine.scene.remove(beacon);
      teach([]);
      setGoal("");
      return performance.now() - t0;
    },
  };
  return api;
}

// The repaired rocket stands up and hops onto its pad.
export function repairRocket(ctx) {
  const { world, fx, sfx } = ctx;
  const r = world.nodes.rocket;
  const from = r.position.clone(), q0 = r.quaternion.clone();
  const pad = world.spots.pad;
  const to = new T.Vector3(pad.x, 0.28, pad.z);
  let t = 0;
  sfx("launch");
  r.userData.rig.flame.visible = true;
  return new Promise((resolve) => {
    const stop = ctx.engine.tick((dt) => {
      t += dt;
      const k = Math.min(1, t / 2.2);
      const e = smooth(k);
      r.position.lerpVectors(from, to, e);
      r.position.y += Math.sin(e * Math.PI) * 6;
      r.quaternion.slerpQuaternions(q0, new T.Quaternion(), Math.min(1, k * 2));
      if (Math.random() < 0.9) fx.emit(r.localToWorld(new T.Vector3(0, -0.4, 0)), { color: "#ffb347", v: [0, -4, 0], spread: 1.2, life: 0.6, size: 0.8, glow: true });
      if (k >= 1) {
        stop();
        r.userData.rig.flame.visible = false;
        world.parkRocket();
        for (let i = 0; i < 30; i++) fx.emit(to.clone().setY(0.5), { color: "#ffffff", v: [0, 2, 0], spread: 5, life: 1, size: 0.9, grow: 1.4 });
        resolve();
      }
    });
  });
}

// Stations pop in after the repair: a short scale-up for each.
export function popStations(ctx) {
  const keys = ["pad", "garage", "shelf", "wardrobe", "bench", "aureus"];
  keys.forEach((k, i) => {
    const n = ctx.world.nodes[k];
    if (!n) return;
    n.scale.setScalar(0.01);
    let t = -i * 0.18;
    const stop = ctx.engine.tick((dt) => {
      t += dt;
      if (t < 0) return;
      const k2 = Math.min(1, t / 0.45);
      const s = k2 < 1 ? 1 + Math.sin(k2 * Math.PI) * 0.18 : 1;
      n.scale.setScalar(Math.max(0.01, k2 * s));
      if (k2 >= 1) stop();
    });
  });
  toast(tr("Your island is coming together.<small>Garage, trophy shelf, wardrobe and builder's bench are open.</small>"), { big: true, ms: 4200 });
}
