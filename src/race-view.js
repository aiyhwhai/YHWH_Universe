import { piece } from "./atelier.js?v=04dc00b1f09e";
import { candyView } from "./candy-view.js?v=cff643d540b3";
import { T, group, mesh, ball, sheep } from "./models.js?v=0f7d92e42103";
import { lapNumber } from "./aurora.js?v=022ee738cf0a";
import { speedway } from "./speedway.js?v=968dc5212687";
import { clamp, ease } from "./motion.js?v=621b9916d678";
const shape = new T.Matrix4(),
  vertical = new T.Vector3(0, 1, 0);
const colors = ["#ff50aa", "#1dfffa", "#ffde46", "#ae91ff", "#ff8050"];

// A low-profile pair of fins on the pack. The afterglow follows the banked
// surface behind the rider instead of cutting through the road on turns.
function fins(p) {
  const rig = group(p);
  const jet = piece(rig, "DeltaJet", 0, 0, 0, 1, "metal");
  const fin = new T.BufferGeometry();
  fin.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      [
        0.34, 0.17, 0.69, 1.72, 0.05, -1.23, 0.92, 0.19, -0.82, 0.38, 0.16,
        -0.76, 1.12, 0.56, -1.12,
      ],
      3,
    ),
  );
  fin.setIndex([0, 1, 2, 0, 2, 3, 2, 4, 1, 2, 4, 3]);
  fin.computeVertexNormals();
  const body = new T.MeshStandardMaterial({
    color: "#3c356e",
    metalness: 0.4,
    roughness: 0.27,
    side: T.DoubleSide,
  });
  const light = new T.MeshBasicMaterial();
  for (const s of [-1, 1]) {
    const wing = group(rig);
    wing.scale.x = s;
    if (!jet) mesh(wing, fin, body);
    ball(wing, light, 1.13, 0.14, -0.38, 0.059, 0.046, 1.13).rotation.y =
      -0.619;
    ball(wing, light, 0.87, 0.19, -0.89, 0.364, 0.065, 0.09);
  }
  return { rig, light };
}
function wake(root) {
  const geo = new T.BufferGeometry();
  const vertices = new T.BufferAttribute(new Float32Array(2 * 2 * 10 * 3), 3);
  geo.setAttribute("position", vertices);
  const idx = [];
  for (let side of [0, 20])
    for (let i = side; i < side + 18; i += 2)
      idx.push(i, i + 1, i + 2, i + 1, i + 3, i + 2);
  geo.setIndex(idx);
  const mat = new T.MeshBasicMaterial({
    side: T.DoubleSide,
    transparent: true,
    opacity: 0.66,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  const glow = mesh(root, geo, mat);
  glow.frustumCulled = false;
  return function (r, tint, strength) {
    glow.visible = !!r && r.speed > 12;
    if (!glow.visible) return;
    mat.color.set(tint);
    const span = strength ? 12 : 5.7;
    for (let i = 0; i < 10; i++) {
      const u = i / 9,
        d = 1 + u * span;
      const a = r.course.frameAt(r.distance - d);
      const lane = clamp(
        r.lane - ((r.lateral || 0) * d) / r.speed,
        -7.65,
        7.65,
      );
      const lift = 0.86 + Math.sin(Math.PI * r.air) * 3.24;
      for (let k = 0; k < 4; k++) {
        const x =
          lane + (k < 2 ? -1 : 1) * 0.86 + (k % 2 ? 1 : -1) * 0.225 * (1 - u);
        const point = a.p
          .clone()
          .addScaledVector(a.right, x)
          .addScaledVector(a.up, lift);
        vertices.setXYZ(
          i * 2 + (k < 2 ? 0 : 20) + (k % 2),
          point.x,
          point.y,
          point.z,
        );
      }
    }
    vertices.needsUpdate = true;
  };
}
function rider(root, obj) {
  const shade = ball(
    root,
    new T.MeshBasicMaterial({
      color: "#09082d",
      transparent: true,
      opacity: 0.55,
    }),
    0,
    0,
    0,
    1.23,
    0.028,
    1.66,
  );
  const { rig, light } = fins(obj),
    trail = wake(root);
  return {
    rig,
    draw(r, pilot, t, tint, still) {
      rig.visible = shade.visible = !!r;
      if (!r) {
        trail(null);
        return;
      }
      const a = r.course.frameAt(r.distance);
      const { p, f, up, right } = a;
      const boost = r.boost || r.burst,
        turn = r.turn,
        tilt = turn * 0.42;
      const rolling =
        r.roll && !still
          ? r.roll * 2 * Math.PI * clamp((1 - r.air - 0.4) / 0.59, 0, 1)
          : 0;
      shade.position
        .copy(p)
        .addScaledVector(right, r.lane)
        .addScaledVector(up, 0.09);
      shade.quaternion.setFromRotationMatrix(
        shape.makeBasis(right, up, f.negate()),
      );
      shade.material.opacity = 0.59 - 0.38 * Math.sin(Math.PI * r.air);
      obj.position
        .copy(shade.position)
        .addScaledVector(
          up,
          0.76 + Math.sin(Math.PI * r.air) * 3.24 + 0.054 * Math.sin(t * 7),
        );
      obj.quaternion.copy(shade.quaternion);
      obj.rotateY(Math.PI - turn * 0.21);
      obj.rotateZ(tilt + rolling);
      rig.rotation.x = boost ? 0.12 : 0;
      light.color.set(
        r.carve >= 0.24 ? "#4ffff3" : r.braking ? "#ff3e47" : tint,
      );
      pilot.rotation.set(r.braking ? 0.27 : boost ? 0.95 : 0.59, 0, 0, "YXZ");
      pilot.position.y = 0.56;
      pilot.fly(
        t,
        boost ? 1.67 : r.braking ? 0.56 : 1.04,
        tilt,
        colors.indexOf(tint) % 3,
      );
      trail(rolling || still ? null : r, tint, boost);
    },
  };
}
function mapHUD(svg, course) {
  const { path, length } = course;
  const xs = path.map((o) => o.p.x),
    zs = path.map((o) => o.p.z);
  const a = Math.min(...xs) - 32,
    b = Math.min(...zs) - 32;
  svg.setAttribute(
    "viewBox",
    [a, b, Math.max(...xs) + 32 - a, Math.max(...zs) + 32 - b].join(" "),
  );
  const ns = "http://www.w3.org/2000/svg";
  const line = path
    .filter((_, i) => !(i % 6))
    .map(({ p }) => p.x + "," + p.z)
    .join(" ");
  svg.innerHTML =
    '<polyline points="' +
    line +
    '" stroke="#0a112e" stroke-width="24" fill="none"/><polyline points="' +
    line +
    '" stroke="#d3ddff" stroke-width="9" fill="none"/>';
  const dots = colors.map((c, i) => {
    const el = document.createElementNS(ns, "circle");
    el.setAttribute("fill", i === 4 ? "#ffe458" : c);
    el.setAttribute("stroke", i === 4 ? "#fff" : "#20135b");
    el.setAttribute("stroke-width", i === 4 ? "6" : "3");
    el.setAttribute("r", i === 4 ? "25" : "13");
    svg.append(el);
    return el;
  });
  return (r) =>
    dots.forEach((dot, i) => {
      const d = i === 4 ? r.distance : r.rivals[i].distance;
      const { p } = path[Math.round((d / length) * path.length) % path.length];
      dot.setAttribute("cx", p.x);
      dot.setAttribute("cy", p.z);
    });
}
function hud(course) {
  const el = (id) => document.getElementById(id);
  const map = mapHUD(el("courseMap"), course);
  const label = (id, v) => {
    const a = el(id);
    if (a.textContent !== String(v)) a.textContent = v;
  };
  return (r) => {
    label("raceRank", r.place);
    label("raceItem", r.stars >= 3 ? "Nova" : r.item || "Empty");
    el("raceItem").style.setProperty("--nova", (r.stars / 3) * 100 + "%");
    el("raceItem").disabled = (!r.item && r.stars < 3) || r.delay > 0;
    el("raceItem").dataset.item = r.stars === 3 ? "Nova" : r.item;
    label(
      "raceTip",
      r.warning
        ? "DODGE · MOVE SIDEWAYS"
        : r.guard
          ? "GUARD " + r.guard.toFixed(1)
          : r.sticky
            ? "SLOWED"
            : "",
    );

    label("raceLap", lapNumber(r));
    label("raceSpeed", Math.round(r.speed * 3.6));
    label("raceTimer", r.time.toFixed(2));
    label(
      "raceSector",
      (r.stage ? "PULSE · " : "") + course.sector(r.distance),
    );
    label("raceLife", r.life);
    const corner = course.bendAt(r.distance + Math.max(14, 0.64 * r.speed));
    label(
      "raceInfo",
      r.delay
        ? r.delay < 0.48 && !r.chargedStart
          ? "Boost!"
          : Math.ceil(r.delay)
        : r.flashTime
          ? r.flash
          : r.braking
            ? r.carve >= 0.24
              ? "Release · boost"
              : r.carve
                ? "Charging…"
                : "Air brake"
            : r.draft
              ? r.slip >= 0.75
                ? "Pull out · Boost"
                : "Slipstream"
              : r.wakeReady
                ? "Steer to boost"
                : Math.abs(corner) > 0.72 && r.speed > 35
                  ? corner > 0
                    ? "Right bend ›"
                    : "‹ Left bend"
                  : "",
    );
    el("raceInfo").classList.toggle("countdown", r.delay > 0);
    el("raceHUD").classList.toggle("scrape", r.hit > 0.99);
    el("raceHUD").classList.toggle("turbo", r.boost > 0);
    el("raceHUD").style.setProperty("--energy", r.energy * 100 + "%");
    el("raceHUD").style.setProperty(
      "--life",
      (r.life / r.skills.Life) * 100 + "%",
    );
    el("boost").classList.toggle("depleted", r.energy < 0.42 || r.cool > 0);
    map(r);
  };
}
export function raceView(scene, walker, camera) {
  const root = group(scene);
  const own = rider(root, walker);
  const arenas = new Map();
  let candy, hudUpdate, active;
  const seats = Array.from({ length: 4 }, () => {
    const vehicle = group(root);
    return { vehicle, body: rider(root, vehicle) };
  });
  let lens = 0;
  const cache = new Map();
  const fog = new T.FogExp2("#7e71bf", 0.0068);
  function toggle(run) {
    lens = 0;
    root.visible = own.rig.visible = !!run;
    scene.fog = run ? fog : null;
    camera.far = run ? 370 : 110;
    camera.up.copy(vertical);
    camera.updateProjectionMatrix();
    walker.quaternion.identity();
    if (!run) {
      document.getElementById("boost").classList.remove("depleted");
      return;
    }
    const course = run.course;
    if (active) active.stage.visible = false;
    if (!arenas.has(course.id)) {
      const stage = group(root);
      speedway(stage, course);
      arenas.set(course.id, { stage, candy: candyView(stage, course) });
    }
    active = arenas.get(course.id);
    active.stage.visible = true;
    candy = active.candy;
    hudUpdate = hud(course);
    fog.color.set(course.spec.fog);
    seats.forEach((seat, i) => seat.pilot?.removeFromParent());
    seats.forEach((seat, i) => {
      const key = run.rivals[i].key;
      if (!cache.has(key)) cache.set(key, sheep(new T.Group(), key, true));
      seat.pilot = cache.get(key);
      seat.pilot.scale.setScalar(0.68);
      seat.vehicle.add(seat.pilot);
    });
  }
  function draw(run, player, dt, t, settings) {
    const { still, trail } = settings;
    const { frameAt, length } = run.course;
    own.draw(run, player, t, colors[trail], still);
    seats.forEach(({ vehicle, pilot, body }, i) => {
      const other = run.rivals[i];
      const gap = (other.distance - run.distance + length * 2) % length;
      vehicle.visible =
        other.distance < length * 2 && (gap < 150 || gap > length - 2.6);
      body.draw(vehicle.visible ? other : null, pilot, t, colors[i], still);
    });
    const a = frameAt(run.distance);
    const cameraLift = 0.25 * Math.sin(Math.PI * run.air);
    const back = frameAt(run.distance - 8.42);
    const target = frameAt(
      run.distance + 10 + (still ? 0 : Math.min(4, run.speed * 0.055)),
    );
    camera.position
      .copy(back.p)
      .addScaledVector(back.right, run.lane * 0.91)
      .addScaledVector(back.up, 4.24 + cameraLift * 8);
    camera.up
      .copy(vertical)
      .lerp(a.up, still ? 0.12 : 0.65)
      .normalize();
    target.p
      .addScaledVector(target.right, run.lane * 0.78)
      .addScaledVector(target.up, 0.78 + cameraLift * 6);
    camera.lookAt(target.p);
    const fov =
      (camera.aspect < 0.82 ? 78 : 60) +
      (still ? 0 : run.speed * 0.143 + (run.boost ? 5 : 0));
    lens = lens ? ease(lens, fov, 6, dt) : fov;
    camera.fov = lens;
    camera.updateProjectionMatrix();
    candy(run, still ? 0 : t);
    hudUpdate(run);
  }
  return { toggle, draw };
}
