// The jetpack games, rebuilt inside Fleecefall around the district islands
// (E5 Ring Rally, E10 Sky Mail and Comet Chase, E24 free flight).
//
// They keep the classic rules (src/routes.js and the classic flight modes):
// Sky Mail delivers four stars in 48 seconds, Comet Chase catches seven
// moving beacons in 40 seconds, Ring Rally flies a course of ten rings and
// needs eight. Here they are flown with the player's own pilot around the
// real district island, with the same jetpack flight in all four.
import { buildHub } from "./worlds.js?v=edbb36d15fe1";
import { skyTier } from "./play-events.js?v=154cbd6f994f";
import { t } from "./strings.js?v=9bca1473af35";

// [x, z, altitude] as in the classic routes table.
export const mailStops = [[-23, 2, 15], [-23, -25, 15], [23, -25, 15], [0, 25, 15]];
export const chaseStops = [[0, -21, 16], [22, -23, 19], [24, 0, 14], [20, 25, 16], [-20, 25, 19], [-24, 0, 15], [0, 0, 18]];
// Ring Rally: ten rings in a loop round the Speed island's volcano.
export const rallyRings = Array.from({ length: 10 }, (_, i) => {
  const a = (i / 10) * Math.PI * 2 + 0.3;
  const r = 24 + 5 * Math.sin(i * 1.7);
  return [Math.cos(a) * r, Math.sin(a) * r, 8 + 7 * (0.5 + 0.5 * Math.sin(i * 1.3)), a + Math.PI / 2];
});
// Free flight: a gentler loop of gates round the Sky island.
export const freeGates = Array.from({ length: 8 }, (_, i) => {
  const a = (i / 8) * Math.PI * 2;
  const r = 27;
  return [Math.cos(a) * r, Math.sin(a) * r, 10 + 6 * Math.sin(i * 0.9), a + Math.PI / 2];
});
export const modes = Object.freeze({
  mail: { stops: mailStops, limit: 48, district: "sky" },
  chase: { stops: chaseStops, limit: 40, district: "sky", moving: true },
  rings: { rings: rallyRings, limit: 70, district: "speed", need: 8 },
  free: { rings: freeGates, limit: Infinity, district: "sky", loop: true },
});

/** One step of the jetpack flight. Pure, so Node tests can fly it. */
export function flyStep(f, dt, c) {
  f.yaw += -(c.turn || 0) * 1.9 * dt;
  const want = c.boost && f.meter > 0 ? 22 : c.fast ? 14 : c.slow ? 4 : 9;
  if (c.boost && f.meter > 0) f.meter = Math.max(0, f.meter - dt * 0.55);
  else f.meter = Math.min(1, f.meter + dt * 0.18);
  f.speed += (want - f.speed) * Math.min(1, dt * 2.4);
  const vy = c.climb ? 7 : c.dive ? -8 : -1.2;
  f.vy += (vy - f.vy) * Math.min(1, dt * 4);
  f.x += Math.sin(f.yaw) * f.speed * dt;
  f.z += Math.cos(f.yaw) * f.speed * dt;
  f.y = Math.max(0.6, Math.min(40, f.y + f.vy * dt));
  // Keep the course in reach: a soft wall 60 m out turns the pilot back.
  const d = Math.hypot(f.x, f.z);
  if (d > 60) (f.x *= 60 / d), (f.z *= 60 / d);
  f.bank += (-(c.turn || 0) * 0.5 - f.bank) * Math.min(1, dt * 5);
  return f;
}
// Did the segment a→b pass within r of point p?
export function passed(a, b, p, r) {
  const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const ap = [p[0] - a[0], p[1] - a[1], p[2] - a[2]];
  const l = ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2 || 1;
  const k = Math.max(0, Math.min(1, (ap[0] * ab[0] + ap[1] * ab[1] + ap[2] * ab[2]) / l));
  return Math.hypot(a[0] + ab[0] * k - p[0], a[1] + ab[1] * k - p[1], a[2] + ab[2] * k - p[2]) < r;
}
// Where a moving Comet Chase beacon is at time `time`.
export const chaseAt = ([x, z, y], i, time) => [x + Math.cos(time * 0.9 + i * 1.7) * 3.2, z + Math.sin(time * 0.9 + i * 1.7) * 3.2, y + Math.sin(time * 1.3 + i) * 1.2];

export async function create(api, start) {
  const { T, control, make } = api;
  const mode = modes[start.mode];
  const scene = api.engine.scene;
  const camera = api.engine.camera;
  const world = buildHub(mode.district, api.save);
  world.group.name = "ff.play.sky";
  scene.add(world.group);
  const sheep = make("ff.sheep", { look: api.pilot });
  const rig = sheep.userData.rig;
  scene.add(sheep);
  const marks = new T.Group();
  scene.add(marks);
  const gold = new T.MeshBasicMaterial({ color: "#ffd23f" });
  const pink = new T.MeshBasicMaterial({ color: "#ff5fa8" });
  const done = new T.MeshBasicMaterial({ color: "#7cf0c2", transparent: true, opacity: 0.35 });
  const ghostMat = new T.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.25 });
  const torus = new T.TorusGeometry(2.6, 0.16, 8, 40);
  const small = new T.TorusGeometry(2.38, 0.07, 6, 32);
  const starGeo = new T.OctahedronGeometry(0.9);
  // Beacons (mail, chase) or rings (rally, free flight).
  const items = (mode.stops || mode.rings).map((p, i) => {
    const g = new T.Group();
    if (mode.rings) {
      const ring = new T.Mesh(torus, i === 0 ? pink : gold);
      g.add(ring);
      g.rotation.y = p[3];
    } else {
      for (let k = 0; k < 3; k++) {
        const r = new T.Mesh(small, k === 1 ? pink : gold);
        r.rotation.y = (k * Math.PI) / 3;
        g.add(r);
      }
      const s = new T.Mesh(starGeo, gold);
      s.name = "star";
      g.add(s);
    }
    g.position.set(p[0], p[2], p[1]);
    marks.add(g);
    return { g, p, hit: false, missed: false };
  });
  // A chevron over the pilot points at the next target.
  const arrow = new T.Mesh(new T.ConeGeometry(0.3, 0.9, 4), new T.MeshBasicMaterial({ color: "#fff69c", depthTest: false }));
  arrow.renderOrder = 5;
  scene.add(arrow);
  api.show(scene, camera);

  const f = { x: 0, y: 3, z: 12, yaw: Math.PI, speed: 0, vy: 0, meter: 1, bank: 0 };
  let next = 0, score = 0, time = 0, delay = 3, shown = 4, over = false, lap = 0, best = null, lapStart = 0;
  const cam = new T.Vector3(f.x, f.y + 4, f.z + 9);
  const self = {
    help: [
      [t("A D or ← →"), t("Turn")],
      [t("W / S"), t("Faster / slower")],
      [t("Space"), t("Climb")],
      [t("Q or Ctrl"), t("Dive")],
      [t("Shift"), t("Boost while the meter lasts")],
      [t("Gamepad"), t("Stick turns and sets speed, A climbs, B dives, X boosts")],
    ],
    pad: [
      { id: "climb", label: t("Climb") },
      { id: "dive", label: t("Dive") },
      { id: "boost", label: t("Boost") },
    ],
    info: () => ({ x: f.x, y: f.y, z: f.z, yaw: f.yaw, next, score, time, delay, over, lap }),
    // How much of the course is behind the pilot, for live heats (E20 feed).
    course: () => (mode.rings ? next : score) / items.length,
    // For the browser tests: put the pilot somewhere.
    teleport(x, y, z, yaw = f.yaw) {
      Object.assign(f, { x, y, z, yaw });
    },
    update(dt, now) {
      const m = control.move;
      const turn = (control.held(["KeyD", "ArrowRight"]) ? 1 : 0) - (control.held(["KeyA", "ArrowLeft"]) ? 1 : 0) || (Math.abs(m.x) > 0.12 ? m.x : 0);
      const c = {
        turn,
        fast: control.held(["KeyW", "ArrowUp"]) || (control.device !== "keyboard" && m.y > 0.4),
        slow: control.held(["KeyS", "ArrowDown"]) || (control.device !== "keyboard" && m.y < -0.4),
        climb: control.held(["Space"], [0], "climb"),
        dive: control.held(["KeyQ", "ControlLeft", "ControlRight"], [1], "dive"),
        boost: control.held(["ShiftLeft", "ShiftRight"], [2], "boost"),
      };
      if (delay > 0) {
        delay -= dt;
        const n = Math.ceil(delay);
        if (n < shown && n > 0) (shown = n), api.sfx("tick"), api.call(String(n));
        if (delay <= 0) (api.sfx("go"), api.call(t("Go!")), setTimeout(() => api.call(""), 700));
      } else if (!over) {
        const before = [f.x, f.y, f.z];
        flyStep(f, dt, c);
        time += dt;
        const after = [f.x, f.y, f.z];
        check(before, after);
        if (time >= mode.limit) end();
      }
      // The pilot and its flames.
      sheep.position.set(f.x, f.y, f.z);
      sheep.rotation.set(0, f.yaw, 0);
      if (rig.body) {
        rig.body.rotation.z = f.bank;
        rig.body.rotation.x = Math.max(-0.4, Math.min(0.4, -f.vy * 0.04)) + 0.15;
      }
      rig.flames?.forEach((fl) => {
        fl.visible = delay <= 0 && (c.climb || c.boost || f.vy > -0.5);
        fl.scale.y = (c.boost && f.meter > 0 ? 1.5 : 0.8) + Math.random() * 0.4;
      });
      // Targets spin; Comet Chase beacons move.
      for (const [i, it] of items.entries()) {
        if (mode.moving && !it.hit) {
          const q = chaseAt(it.p, i, time);
          it.g.position.set(q[0], q[2], q[1]);
        }
        it.g.visible = mode.rings ? true : i === next || it.hit;
        if (!mode.rings) it.g.rotation.y += dt * 1.2;
        it.g.children.forEach((ch) => (ch.material = it.hit ? done : it.missed ? ghostMat : i === next ? pink : gold));
        if (it.hit && !mode.rings) it.g.visible = false;
      }
      // Chase camera.
      const dir = new T.Vector3(Math.sin(f.yaw), 0, Math.cos(f.yaw));
      const want = new T.Vector3(f.x, f.y, f.z).addScaledVector(dir, -8.5).add(new T.Vector3(0, 3.4, 0));
      cam.lerp(want, api.reducedMotion ? 1 : Math.min(1, dt * 4));
      camera.position.copy(cam);
      camera.lookAt(f.x + dir.x * 4, f.y + 1, f.z + dir.z * 4);
      api.engine.followShadow(sheep.position);
      // Pointer and guidance.
      const target = items[next];
      arrow.visible = !!target && !over;
      if (target) {
        const tp = target.g.position;
        arrow.position.set(f.x, f.y + 2.2, f.z);
        arrow.lookAt(tp);
        arrow.rotateX(Math.PI / 2);
        const dx = tp.x - f.x, dz = tp.z - f.z;
        let rel = Math.atan2(dx, dz) - f.yaw;
        rel = Math.atan2(Math.sin(rel), Math.cos(rel));
        const k = Math.round((rel * 4) / Math.PI);
        const pointer = ["↑", "↖", "←", "↙", "↓", "↘", "→", "↗"][(k + 8) % 8];
        const h = Math.abs(f.y - tp.y) > 1.8 ? (f.y < tp.y ? " ▲" : " ▼") : "";
        api.hint(pointer + " " + Math.round(Math.hypot(dx, dz)) + " m" + h);
      } else api.hint("");
      const total = items.length;
      api.stats([
        [start.mode === "rings" || start.mode === "free" ? t("Rings") : start.mode === "mail" ? t("Stars") : t("Beacons"), score + "/" + total],
        mode.limit < Infinity ? [t("Time left"), Math.max(0, mode.limit - time).toFixed(1), mode.limit - time < 8 ? "hot" : ""] : [t("Lap"), String(lap + 1)],
        best !== null ? [t("Best lap"), best.toFixed(1) + " s"] : null,
        [t("Altitude"), Math.round(f.y) + " m"],
      ]);
      api.bar(f.meter);
    },
    dispose() {
      scene.remove(world.group, sheep, marks, arrow);
      torus.dispose();
      small.dispose();
      starGeo.dispose();
    },
  };
  function check(a, b) {
    if (mode.rings) {
      // Any ring ahead may be flown; rings skipped on the way are missed.
      for (let i = next; i < items.length; i++) {
        const it = items[i];
        const p = [it.p[0], it.p[2], it.p[1]];
        if (passed(a, b, p, 2.7)) {
          for (let k = next; k < i; k++) items[k].missed = true;
          it.hit = true;
          score++;
          next = i + 1;
          api.sfx("gate");
          api.call(t("Ring {n}", { n: score }));
          setTimeout(() => api.call(""), 600);
          if (next >= items.length) {
            if (mode.loop) {
              const lapTime = time - lapStart;
              if (score === items.length && (best === null || lapTime < best)) {
                best = lapTime;
                api.progress((pr) => ({ ...pr, freeLap: pr.freeLap ? Math.min(pr.freeLap, Math.round(lapTime * 1000)) : Math.round(lapTime * 1000) }));
              }
              api.call(t("Lap {n} · {s} s", { n: lap + 1, s: lapTime.toFixed(1) }));
              lap++;
              lapStart = time;
              score = 0;
              next = 0;
              for (const x of items) x.hit = x.missed = false;
            } else end();
          }
          return;
        }
      }
      return;
    }
    const it = items[next];
    if (!it) return;
    const q = mode.moving ? chaseAt(it.p, next, time) : it.p;
    if (passed(a, b, [q[0], q[2], q[1]], 2.6)) {
      it.hit = true;
      score++;
      next++;
      api.sfx("gate");
      api.call(start.mode === "mail" ? t("Delivered {n} of {m}", { n: score, m: items.length }) : t("Caught {n} of {m}", { n: score, m: items.length }));
      setTimeout(() => api.call(""), 700);
      if (next >= items.length) end();
    }
  }
  function end() {
    if (over) return;
    over = true;
    const total = items.length;
    const tier = skyTier(start.mode, score, time);
    setTimeout(
      () =>
        api.finish({
          tier,
          score,
          time: Math.round(time * 1000),
          headline: (start.mode === "mail" ? t("{n} of {m} stars", { n: score, m: total }) : start.mode === "chase" ? t("{n} of {m} beacons", { n: score, m: total }) : t("{n} of {m} rings", { n: score, m: total })) + " · " + time.toFixed(1) + " s",
          targets:
            start.mode === "mail"
              ? t("All four for bronze, under 18 s for silver, under 12 s for gold.")
              : start.mode === "chase"
                ? t("All seven for bronze, under 22 s for silver, under 15 s for gold.")
                : t("Eight rings for bronze, all ten for silver, all ten under 12.5 s for gold."),
          lines: [[t("Time"), time.toFixed(1) + " s"]],
        }),
      700,
    );
  }
  return self;
}
