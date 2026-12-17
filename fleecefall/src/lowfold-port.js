// The Skyport: a small sky dock over Lowfold, the city at ground level
// (docs/fleecefall/lowfold.md). It is the star map's "Lowfold" stop. The
// Groundlift, a beam of light down through the clouds, drops the sheep into
// the city's free roam; a kiosk opens the city's card (events, medals); the
// rocket flies home. Far below, the city's lights show through the haze.
import { T, make, label, box, cyl, clearIsland } from "./models.js?v=92305090d3c2";
import { decorateRocket } from "./looks.js?v=2268abd0b66c";
import { gameTier } from "../../src/save/schema.js?v=edef6906062c";
import { t as tr } from "./strings.js?v=3503204c4125";

export function buildSkyport(save, { drop } = {}) {
  const group = new T.Group();
  const R = 15;
  const island = make("ff.island", { radius: R, seed: 61, grass: "#7ce0c8", tuft: "#7ce0c8", rock: "#2c3d55", dirt: "#2c3d55", stone: "#c9fff2" });
  group.add(island);
  const colliders = [], uses = [], anim = [];

  // The Groundlift: a ring on the island's edge and a beam falling to the city.
  const gx = 0, gz = -8;
  const ring = new T.Mesh(new T.TorusGeometry(2.6, 0.22, 10, 48), new T.MeshBasicMaterial({ color: "#7ef9ff" }));
  ring.rotation.x = Math.PI / 2;
  ring.position.set(gx, 0.25, gz);
  group.add(ring);
  const beamMat = new T.MeshBasicMaterial({ color: "#7ef9ff", transparent: true, opacity: 0.22, depthWrite: false, side: T.DoubleSide });
  const beam = new T.Mesh(new T.CylinderGeometry(2.2, 2.2, 220, 24, 1, true), beamMat);
  beam.position.set(gx, -100, gz);
  group.add(beam);
  const gl = label(tr("Groundlift · down to Lowfold"), { size: 52, width: 1.5 });
  gl.position.set(gx, 4.4, gz);
  group.add(gl);
  uses.push({ x: gx, z: gz, r: 2.8, run: () => drop?.(), text: tr("Ride the Groundlift down to Lowfold") });
  anim.push((dt, t) => {
    ring.rotation.z += dt * 0.8;
    beamMat.opacity = 0.18 + Math.sin(t * 2) * 0.05;
  });

  // The city's card: events and medals.
  const kx = 7, kz = 3;
  const k = make("ff.kiosk", { color: "#7ef9ff" });
  k.position.set(kx, 0, kz);
  group.add(k);
  const kl = label("Lowfold", { size: 54, width: 1.25 });
  kl.position.set(kx, 3.4, kz);
  group.add(kl);
  const medal = make("ff.medal", { tier: gameTier(save, "lowfold") });
  medal.position.set(kx, 2.55, kz);
  medal.scale.setScalar(1.6);
  group.add(medal);
  uses.push({ x: kx, z: kz, r: 1.7, game: "lowfold", text: tr("Lowfold jobs and events") });
  anim.push((dt) => {
    medal.rotation.y += dt * 0.9;
    k.userData.rig.ring && (k.userData.rig.ring.rotation.z += dt * 0.8);
  });

  // A railing at the lookout and a few crates for the dock.
  for (let i = -3; i <= 3; i++) cyl(group, "#2c3d55", gx + i * 0.9, 0.5, gz - 4.6, 0.06, 1);
  box(group, "#2c3d55", gx, 1.0, gz - 4.6, 6, 0.1, 0.1);
  for (const [x, z] of [[-9, -2], [-10, 0.5], [-8.4, 1.6]]) box(group, "#b88a5a", x, 0.5, z, 1, 1, 1);
  colliders.push({ x: -9.2, z: 0, r: 1.8 });

  // Rocket home.
  const hx = -6.5, hz = 8;
  const padM = make("ff.station.pad");
  padM.position.set(hx, 0, hz);
  padM.rotation.y = 0.6;
  group.add(padM);
  const rocket = make("ff.rocket", { paint: save.rocket.paint });
  decorateRocket(rocket, save.rocket.fitted);
  rocket.position.set(hx, 0.28, hz);
  group.add(rocket);
  colliders.push({ x: hx, z: hz, r: 2.6, top: 0.28 }, { x: hx, z: hz, r: 1.1 });
  uses.push({ x: hx, z: hz, r: 3.4, home: true, text: tr("Fly home") });
  const hl = label(tr("Rocket home"), { size: 48, width: 1.1 });
  hl.position.set(hx, 6.6, hz);
  group.add(hl);
  anim.push((dt, t) => padM.userData.rig.lights?.forEach((l, i) => (l.visible = Math.sin(t * 4 - i * 0.6) > -0.2)));
  clearIsland(island, [[gx, gz, 3.2], [kx, kz, 2.2], ...colliders.map((c) => [c.x, c.z, c.r + 0.35])]);

  // The city far below: blocks of light through the haze.
  const below = new T.Group();
  below.position.set(0, -170, 0);
  const n = 160;
  const blocks = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ color: "#ffffff" }), n);
  const m4 = new T.Matrix4(), c = new T.Color();
  let s = 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < n; i++) {
    const x = (Math.floor(i % 13) - 6) * 18 + rnd() * 6, z = (Math.floor(i / 13) - 6) * 18 + rnd() * 6, h = 4 + rnd() * 22;
    m4.makeScale(10, h, 10).setPosition(x, h / 2, z);
    blocks.setMatrixAt(i, m4);
    blocks.setColorAt(i, c.set(["#ffd23f", "#ff9ad8", "#7ef9ff", "#9b7bff"][i % 4]).multiplyScalar(0.55));
  }
  below.add(blocks);
  group.add(below);

  return {
    kind: "skyport",
    key: "lowfold",
    name: tr("Skyport · above Lowfold"),
    group,
    radius: R,
    colliders,
    uses,
    pads: [{ game: "lowfold", x: kx, z: kz, k, medal }],
    nodes: { rocket },
    spawn: { x: 0, z: 10, yaw: Math.PI },
    update(dt, t) {
      for (const a of anim) a(dt, t);
    },
  };
}
