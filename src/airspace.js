import {
  T,
  group,
  ball,
  cyl,
  ring,
  star,
  box,
  batch,
  mesh,
} from "./models.js?v=46664d1ef16b";
import { extent } from "./space.js?v=b82a8ae025bd";
import { hoops, bearing } from "./aerobatics.js?v=4ebb7eff662f";
import { clamp } from "./motion.js?v=6ae531ba42e9";
// A tapered, time-based history for each jet. No trail survives a teleport.
function contrails(root) {
  const geo = new T.BufferGeometry(),
    size = 18;
  const vertices = new T.BufferAttribute(new Float32Array(2 * size * 2 * 3), 3);
  geo.setAttribute("position", vertices);
  const ix = [];
  for (let side of [0, 2 * size])
    for (let i = side; i < side + 2 * size - 2; i += 2)
      ix.push(i, i + 1, i + 2, i + 1, i + 3, i + 2);
  geo.setIndex(ix);
  const mat = new T.MeshBasicMaterial({
    transparent: true,
    opacity: 0.76,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
  });
  const lines = mesh(root, geo, mat);
  lines.frustumCulled = false;
  const history = [];
  return (p, yaw, bank, t, speed, trail) => {
    if (!p || speed < 4) {
      history.length = 0;
      lines.visible = false;
      return;
    }
    lines.visible = true;
    mat.color.set(["#ff629c", "#34ffed", "#ffd444"][trail]);
    const sample = { x: p.x, y: p.y + 0.31, z: p.z, yaw, bank, t };
    if (!history.length || t - history[0].t > 1 / 70) history.unshift(sample);
    else history[0] = sample;
    while (history.length > size || t - history.at(-1).t > 0.34) history.pop();
    for (let i = 0; i < size; i++) {
      const a = history[Math.min(i, history.length - 1)];
      for (let k = 0; k < 4; k++) {
        const off =
          (k < 2 ? -1 : 1) * 0.31 +
          (k % 2 ? 1 : -1) * 0.102 * Math.max(0, 1 - i / history.length);
        vertices.setXYZ(
          (k < 2 ? 0 : size * 2) + i * 2 + (k % 2),
          a.x + Math.cos(a.yaw) * off,
          a.y + Math.sin(a.bank) * off,
          a.z - Math.sin(a.yaw) * off,
        );
      }
    }
    vertices.needsUpdate = true;
  };
}
export function airspace(scene, $) {
  const root = group(scene),
    wake = contrails(root);
  root.visible = false;
  const gate = group(root),
    lights = group(gate);
  for (const [r, w, c] of [
    [2.98, 0.17, "#951564"],
    [2.79, 0.084, "!#71ffff"],
    [3.17, 0.052, "!#ffcf49"],
  ])
    ring(gate, c, 0, 0, 0, r, w);
  for (let i = 0; i < 20; i++) {
    const g = group(lights);
    g.rotation.z = (i * Math.PI) / 10;
    box(g, i % 2 ? "!#ff82b4" : "!#fff5b4", 0, 2.98, 0, 0.49, 0.224, 0.36);
    if (i % 5 === 0) star(g, 0, 3.38, 0, 0.39);
  }
  batch(lights);
  const balloons = [
    [-18, 19, -37],
    [37, 25, -24],
    [54, 20, 20],
    [-37, 22, 32],
    [-57, 17, -17],
    [9, 27, 34],
  ].map(([x, y, z], i) => {
    const g = group(root, x, y, z);
    const c = ["#ff417c", "#05eacd", "#ffd32a"][i % 3];
    for (let j = 0; j < 12; j++) {
      const v = (j * Math.PI) / 6;
      ball(
        g,
        j % 2 ? c : "#fff4d0",
        1.18 * Math.cos(v),
        0,
        1.18 * Math.sin(v),
        0.85,
        2.3,
        0.85,
      );
      if (j % 3 === 0)
        cyl(
          g,
          "#552c68",
          0.55 * Math.cos(v),
          -2.51,
          0.55 * Math.sin(v),
          0.036,
          1.83,
        );
    }
    cyl(g, "#f8903c", 0, -3.47, 0, 0.79, 0.78, 0.54);
    ring(g, "#ffedab", 0, -3.12, 0, 0.78, 0.079).rotation.x = Math.PI / 2;
    star(g, 0, -0.08, 2.01, 0.71, "#ffce38");
    batch(g);
    return [g, y];
  });
  return {
    toggle(show) {
      root.visible = show;
      wake(null);
    },
    tick(p, m, yaw, player, t, n, landing, settings, nav, moon) {
      const g = hoops[n % hoops.length];
      gate.visible = !landing && !nav && !moon;
      gate.position.set(g.x, g.y, g.z);
      gate.rotation.y = g.angle;
      lights.rotation.z = t * 0.57;
      for (const [i, [b, y]] of balloons.entries()) {
        b.position.y = y + 0.94 * Math.sin(t * 0.51 + i);
        b.rotation.z = 0.074 * Math.sin(t * 0.73 + i);
      }
      const speed = Math.hypot(m.vx, m.vz);
      wake(
        settings.still ? null : p,
        player.rotation.y,
        player.rotation.z,
        t,
        speed,
        settings.trail,
      );
      const status = landing
        ? "Landing"
        : m.brake
          ? "Braking"
          : m.rollTime
            ? "Roll"
            : m.dash
              ? "Boost"
              : m.cruise
                ? "Cruise"
                : speed < 0.4
                  ? "Hover"
                  : "Flight";
      const name = $("#airSpeed"),
        guide = $("#airGuide");
      const label = status + " · " + Math.round(speed * 3.6) + " km/h";
      const info = nav
        ? nav.name +
          " · " +
          Math.ceil(Math.hypot(p.x - nav.x, p.z - nav.z)) +
          " m"
        : Math.max(Math.abs(p.x), Math.abs(p.z)) >= extent - 2
          ? "Outer edge · Turn back"
          : landing
            ? "Touchdown in " + Math.ceil(p.y) + " m"
            : moon
              ? "Moon " + (moon.index + 1) + "  " + bearing(p, moon, yaw)
              : "Gate " +
                (n + 1) +
                "/" +
                hoops.length +
                "  " +
                bearing(p, g, yaw);
      if (name.textContent !== label) name.textContent = label;
      if (guide.textContent !== info) guide.textContent = info;
      $("#cruise").setAttribute("aria-pressed", !!m.cruise);
      $("#viewMode").setAttribute("aria-pressed", !!m.wide);
      $("#roll").style.opacity = m.rollCool > 0 ? ".56" : "1";
      $("#brake").classList.toggle("held", !!m.brake);
      $("#airReadout").style.setProperty(
        "--lift",
        clamp(m.thrust * 0.5, 0, 1) * 100 + "%",
      );
    },
  };
}
