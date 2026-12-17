// The places the sheep can walk: the home island and the five district hubs.
// Each world returns its group, walkable radius, colliders, things to use and
// a per-frame update. Placeholder models come from models.js by stable name.
import { T, make, label, ball, cyl, box, mat, clearIsland } from "./models.js?v=3184d3709cee";
import { decorateRocket } from "./looks.js?v=8624d0a203ba";
import { gameTier } from "../../src/save/schema.js?v=edef6906062c";
import { districts, games, stations, stationRadius, pieces, islandRadius, features, ranks } from "./data.js?v=ee915be95423";
import { t as tr } from "./strings.js?v=3503204c4125";
import { currentDecree, haloColors } from "./arseus.js?v=a5805259511a";
import { districtRank, tuftsLeft, has } from "./rules.js?v=74b78b12cc42";

const at = (s, R) => [Math.cos(s.angle) * R * s.at, Math.sin(s.angle) * R * s.at];
const face = (obj, x, z) => (obj.rotation.y = Math.atan2(-x, -z));

// Collider for a placed piece.
export function pieceCollider(p) {
  const def = pieces[p.piece];
  return { x: p.x, z: p.z, r: def.r * 0.8, top: def.top, bounce: def.bounce, uid: p.id };
}

export function buildHome(save, { tutorial = false } = {}) {
  const group = new T.Group();
  const R = islandRadius(save.island.stage);
  // The underside grows a crystal for every growth stage (models.js, underSpots).
  const island = make("ff.island", { radius: R, seed: 11, grass: "#8fdc7a", tuft: "#6fca6a", rock: "#7a64a8", dirt: "#a8735a", crystal: "#5fd4ff", stage: save.island.stage });
  group.add(island);
  const colliders = [];
  const uses = [];
  const anim = [];
  const nodes = {};
  const repaired = has(save, "tutorial");

  // Stations.
  const S = {};
  for (const [key, s] of Object.entries(stations)) {
    const [x, z] = at(s, stationRadius);
    S[key] = { x, z };
  }
  const put = (name, key, o = {}) => {
    const m = make(name, o);
    m.position.set(S[key].x, 0, S[key].z);
    face(m, S[key].x, S[key].z);
    group.add(m);
    nodes[key] = m;
    return m;
  };
  // Before the tutorial the island is bare: stations wait, hidden and solid-free.
  const later = [];
  const solid = (c) => (repaired ? colliders.push(c) : later.push(c));
  const pad = put("ff.station.pad", "pad");
  solid({ x: S.pad.x, z: S.pad.z, r: 2.6, top: 0.28, station: "pad" });
  put("ff.station.garage", "garage");
  solid({ x: S.garage.x, z: S.garage.z, r: 2.5, station: "garage" });
  // The active street car parks in front of the garage.
  const car = carModel(save);
  const gdir = Math.atan2(-S.garage.z, -S.garage.x);
  car.position.set(S.garage.x + Math.cos(gdir) * 3.2, 0, S.garage.z + Math.sin(gdir) * 3.2);
  car.rotation.y = -gdir;
  group.add(car);
  solid({ x: car.position.x, z: car.position.z, r: 1.0 });
  const shelf = put("ff.station.shelf", "shelf");
  solid({ x: S.shelf.x, z: S.shelf.z, r: 1.9, station: "shelf" });
  fillShelf(shelf, save);
  put("ff.station.wardrobe", "wardrobe");
  solid({ x: S.wardrobe.x, z: S.wardrobe.z, r: 1.1, station: "wardrobe" });
  put("ff.station.bench", "bench");
  solid({ x: S.bench.x, z: S.bench.z, r: 1.2, station: "bench" });
  const aureus = put("ff.station.aureus", "aureus");
  solid({ x: S.aureus.x, z: S.aureus.z, r: 1.1, top: 0.8, station: "aureus" });
  if (!repaired) for (const k of ["pad", "garage", "shelf", "wardrobe", "bench", "aureus"]) nodes[k].visible = false;
  car.visible = repaired;
  nodes.car = car;
  anim.push((dt, t) => {
    const h = aureus.userData.rig.halo;
    if (h) h.position.y = 2.85 + Math.sin(t * 2) * 0.08;
  });

  // Arseus-de-YHWH holds court in the clouds beyond the Aureus altar, high
  // over the island's edge, dressed by the decrees (arseus.js). A faint beam
  // joins him to the altar where players speak to him.
  const decree = currentDecree();
  const arseus = make("ff.arseus", { halo: haloColors[decree.halo], aura: decree.aura, clouds: decree.clouds });
  const aDir = Math.atan2(S.aureus.z, S.aureus.x);
  const aFar = R + 22, aHigh = 3;
  arseus.scale.setScalar(1.7);
  arseus.position.set(Math.cos(aDir) * aFar, aHigh, Math.sin(aDir) * aFar);
  face(arseus, arseus.position.x, arseus.position.z);
  arseus.name = "arseus";
  group.add(arseus);
  nodes.arseus = arseus;
  const beamFrom = new T.Vector3(S.aureus.x, 0.8, S.aureus.z), beamTo = arseus.position.clone().add(new T.Vector3(0, 3.8, 0));
  const beamLen = beamFrom.distanceTo(beamTo);
  const beam = new T.Mesh(new T.CylinderGeometry(0.18, 0.5, beamLen, 12, 1, true), mat("#fff1a8", { glow: haloColors[decree.halo], glowI: 0.8, opacity: 0.18 }));
  beam.position.copy(beamFrom).lerp(beamTo, 0.5);
  beam.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), beamTo.clone().sub(beamFrom).normalize());
  beam.castShadow = false;
  beam.visible = repaired;
  group.add(beam);
  nodes.arseusBeam = beam;
  anim.push((dt, t) => {
    arseus.position.y = aHigh + Math.sin(t * 0.5) * 0.4;
    const r = arseus.userData.rig;
    if (r.aura) r.aura.rotation.z = t * 0.08;
    if (r.cloud) r.cloud.rotation.y = t * 0.03;
    if (r.ring) r.ring.scale.setScalar(1 + Math.sin(t * 1.6) * 0.04);
  });

  // Labels float over each station, small and readable.
  for (const key of ["pad", "garage", "shelf", "wardrobe", "bench", "aureus"]) {
    const l = label(stations[key].name, { size: 48, width: 1.2 });
    const h = { pad: 6.6, garage: 5.0, shelf: 4.6, wardrobe: 4.1, bench: 3.4, aureus: 3.6 }[key];
    l.position.set(S[key].x, h, S[key].z);
    l.visible = repaired;
    l.userData.stationLabel = true;
    group.add(l);
  }

  // The rocket: crashed in the middle until the tutorial repairs it.
  const rocket = make("ff.rocket", { paint: save.rocket.paint });
  decorateRocket(rocket, save.rocket.fitted);
  group.add(rocket);
  nodes.rocket = rocket;
  const crash = features.crash;
  function parkRocket() {
    rocket.position.set(S.pad.x, 0.28, S.pad.z);
    rocket.rotation.set(0, 0, 0);
  }
  if (repaired) parkRocket();
  else {
    rocket.position.set(crash.x, -0.9, crash.z);
    rocket.rotation.set(0.15, 0.6, -0.62);
  }
  const rocketCollider = repaired
    ? { x: S.pad.x, z: S.pad.z, r: 1.1 }
    : { x: crash.x - 0.8, z: crash.z, r: 1.4 };
  colliders.push(rocketCollider);

  // Tutorial rocks: a ledge to jump onto and a floating rock for the jetpack.
  const ledge = features.ledge, skyrock = features.skyrock;
  const lg = new T.Group();
  lg.position.set(ledge.x, 0, ledge.z);
  ball(lg, "#a89cc8", 0, 0.45, 0, 1.45, 0.62, 1.3, { flat: true });
  ball(lg, "#8fdc7a", 0, 0.98, 0, 1.2, 0.1, 1.05);
  group.add(lg);
  colliders.push({ x: ledge.x, z: ledge.z, r: 1.3, top: ledge.top });
  const sk = new T.Group();
  sk.position.set(skyrock.x, skyrock.top, skyrock.z);
  const under = new T.Mesh(new T.ConeGeometry(1.25, 2.2, 7), mat("#8a78b8", { flat: true }));
  under.rotation.x = Math.PI;
  under.position.y = -1.15;
  under.castShadow = true;
  sk.add(under);
  ball(sk, "#8fdc7a", 0, -0.02, 0, 1.25, 0.12, 1.25);
  group.add(sk);
  colliders.push({ x: skyrock.x, z: skyrock.z, r: 1.25, top: skyrock.top, float: true });
  anim.push((dt, t) => (sk.position.y = skyrock.top + Math.sin(t * 1.1) * 0.06));

  // Placed set pieces.
  let built = false;
  const pieceNodes = new Map();
  for (const p of save.island.pieces) addPiece(p);
  function addPiece(p) {
    const m = make("ff.piece", { piece: p.piece });
    m.position.set(p.x, 0, p.z);
    m.rotation.y = (p.rot * Math.PI) / 180;
    m.userData.uid = p.id;
    group.add(m);
    pieceNodes.set(p.id, m);
    colliders.push(pieceCollider(p));
    keepBare();
    return m;
  }
  function removePiece(uid) {
    const m = pieceNodes.get(uid);
    if (m) group.remove(m);
    pieceNodes.delete(uid);
    const i = colliders.findIndex((c) => c.uid === uid);
    if (i > -1) colliders.splice(i, 1);
    keepBare();
  }
  // The island kit's grass, flowers and stones keep off whatever stands on the
  // ground: the stations and the car (even before the tutorial shows them), the
  // crashed or parked rocket, the ledge and every placed piece.
  function keepBare() {
    if (built) clearIsland(island, [...colliders, ...later].filter((c) => !c.float).map((c) => [c.x, c.z, c.r + 0.35]));
  }
  function refreshPiece(p) {
    removePiece(p.id);
    return addPiece(p);
  }
  anim.push((dt, t) => {
    for (const m of pieceNodes.values()) {
      const spin = m.getObjectByName("spin");
      if (spin) spin.rotation.z += dt * 1.2;
      const jet = m.getObjectByName("jet");
      if (jet) jet.scale.y = 0.5 + Math.abs(Math.sin(t * 3)) * 0.3;
      const cloth = m.getObjectByName("cloth");
      if (cloth) cloth.rotation.y = Math.sin(t * 3 + m.position.x) * 0.25;
    }
  });

  // Daily Wool tufts.
  const tufts = [];
  function placeTufts() {
    for (const t of tufts) group.remove(t.node);
    tufts.length = 0;
    for (const i of tuftsLeft(save)) {
      const s = features.tufts[i];
      const node = tuftModel();
      node.position.set(s.x, s.y + 0.8, s.z);
      group.add(node);
      tufts.push({ i, node, x: s.x, y: s.y, z: s.z });
    }
  }
  placeTufts();
  anim.push((dt, t) => {
    for (const tf of tufts) {
      tf.node.rotation.y += dt * 1.6;
      tf.node.position.y = tf.y + 0.8 + Math.sin(t * 2.4 + tf.i) * 0.15;
    }
  });

  // Pad lights pulse once the rocket is ready.
  anim.push((dt, t) => {
    pad.userData.rig.lights?.forEach((l, i) => (l.material = mat(repairedNow() && Math.sin(t * 4 - i * 0.6) > 0.2 ? "#7ef9ff" : "#3d6f8a", { glow: repairedNow() ? "#3fd8ff" : "#000000", glowI: 1.5 })));
  });
  let repairedState = repaired;
  const repairedNow = () => repairedState;
  built = true;
  keepBare();

  return {
    kind: "home",
    name: tr("Home island"),
    group,
    radius: R,
    colliders,
    uses,
    nodes,
    tufts,
    spots: S,
    // Back home: a step to the right of the pad's approach, facing it, so the
    // camera behind stays clear of the floating rock.
    spawn: repaired ? padView(S.pad) : { x: features.spawn.x, z: features.spawn.z, yaw: features.spawn.yaw },
    addPiece,
    removePiece,
    refreshPiece,
    placeTufts,
    pieceNodes,
    fillShelf: () => fillShelf(shelf, save),
    setRepaired() {
      repairedState = true;
      const i = colliders.indexOf(rocketCollider);
      Object.assign(rocketCollider, { x: S.pad.x, z: S.pad.z, r: 1.1 });
      if (i < 0) colliders.push(rocketCollider);
      group.children.forEach((c) => c.userData.stationLabel && (c.visible = true));
      colliders.push(...later.splice(0));
      for (const k of ["pad", "garage", "shelf", "wardrobe", "bench", "aureus", "car", "arseusBeam"]) nodes[k].visible = true;
      // The crash site grows over; the rocket stands on the pad now.
      keepBare();
    },
    parkRocket,
    // C10: the island swells from its old size to the new one, with a
    // bounce. The colliders already use the new radius.
    growFrom(oldR, ms = 1800) {
      let t = 0;
      const from = oldR / R;
      island.scale.set(from, 1, from);
      const step = (dt) => {
        t = Math.min(1, t + (dt * 1000) / ms);
        const e = 1 - Math.pow(1 - t, 3) + Math.sin(t * Math.PI) * 0.06;
        const k = from + (1 - from) * e;
        island.scale.set(k, 1, k);
        if (t >= 1) anim.splice(anim.indexOf(step), 1);
      };
      anim.push(step);
    },
    update(dt, t) {
      for (const a of [...anim]) a(dt, t);
    },
  };
}

function tuftModel() {
  const g = new T.Group();
  const m = mat("#fff8ec", { rough: 1, glow: "#ffe6b0", glowI: 0.25 });
  for (const [x, y, z, r] of [[0, 0, 0, 0.32], [0.22, 0.08, 0.05, 0.22], [-0.2, 0.06, -0.04, 0.22], [0, 0.22, 0, 0.2]]) {
    const b = new T.Mesh(new T.SphereGeometry(1, 12, 10), m);
    b.position.set(x, y, z);
    b.scale.setScalar(r);
    b.castShadow = true;
    g.add(b);
  }
  const ring = new T.Mesh(new T.TorusGeometry(0.5, 0.025, 6, 32), mat("#ffd23f", { glow: "#ffcc33", glowI: 1.5 }));
  ring.rotation.x = Math.PI / 2;
  ring.position.y = -0.4;
  g.add(ring);
  return g;
}

function carModel(save) {
  const g = new T.Group();
  const active = save.garage.active.street;
  const spec = save.garage.vehicles[active] || {};
  const paint = spec.paint || { merino: "#ff5a6a", puff: "#7ac8ff", ram: "#ffd23f", curl: "#9b7bff", sol: "#ff9a3d", crown: "#3ef0c8" }[active] || "#ff5a6a";
  box(g, paint, 0, 0.55, 0, 1.5, 0.5, 2.6, { rough: 0.35, metal: 0.3 });
  box(g, paint, 0, 0.95, -0.15, 1.2, 0.42, 1.3, { rough: 0.35, metal: 0.3 });
  box(g, "#7fe3ff", 0, 0.98, 0.52, 1.1, 0.34, 0.05, { rough: 0.1 });
  for (const [x, z] of [[-0.75, 0.85], [0.75, 0.85], [-0.75, -0.85], [0.75, -0.85]]) {
    const w = cyl(g, "#22203a", x, 0.32, z, 0.32, 0.26);
    w.rotation.z = Math.PI / 2;
  }
  ball(g, "#fff1a8", -0.5, 0.6, 1.31, 0.12, 0.1, 0.04, { glow: "#ffd24a", glowI: 1.5 });
  ball(g, "#fff1a8", 0.5, 0.6, 1.31, 0.12, 0.1, 0.04, { glow: "#ffd24a", glowI: 1.5 });
  g.name = "ff.vehicle." + active;
  return g;
}

// The trophy shelf: one row per district, one medal per game.
const shelfRows = ["speed", "sport", "sky", "story", "moonpool"];
function fillShelf(shelf, save) {
  const old = shelf.getObjectByName("medals");
  if (old) shelf.remove(old);
  const g = new T.Group();
  g.name = "medals";
  shelfRows.forEach((d, row) => {
    districts[d].games.forEach((game, col) => {
      const m = make("ff.medal", { tier: gameTier(save, game) });
      m.position.set(-1.3 + col * 1.3, 0.16 + (4 - row) * 0.66, 0.1);
      m.scale.setScalar(1.25);
      m.userData.game = game;
      g.add(m);
    });
    const tag = label(districts[d].name, { size: 40, width: 0.55, bg: districts[d].color + "dd", color: "#1a0b4a" });
    tag.position.set(-2.55, 0.45 + (4 - row) * 0.66, 0.4);
    g.add(tag);
  });
  shelf.add(g);
}

// District hub: themed island, the three games on glowing pads, a pad for
// the district's other games, a medal board and the rocket home.
function padView(pad) {
  const x = pad.x * 0.45 + 2.4, z = pad.z * 0.45 + 3;
  return { x, z, yaw: Math.atan2(pad.x - x, pad.z - z) };
}

export function buildHub(key, save) {
  const d = districts[key];
  const group = new T.Group();
  const R = 17;
  const island = make("ff.island", { radius: R, seed: 3 + key.length * 7, grass: d.grass, tuft: d.grass, rock: d.ground, dirt: d.ground, stone: d.accent, crystal: d.accent, crystals: 5 });
  group.add(island);
  const colliders = [], uses = [], anim = [];
  const land = make("ff.landmark", { district: key });
  land.position.set(0, 0, -7);
  land.scale.setScalar(key === "speed" ? 0.75 : 0.9);
  group.add(land);
  const landR = { speed: 3.6, sport: 1.0, sky: 0.1, story: 1.5, moonpool: 2.2 }[key];
  if (landR > 0.5) colliders.push({ x: 0, z: -7, r: landR });
  anim.push((dt) => land.traverse((o) => o.name === "spin" && (o.rotation.y += dt * 0.6)));

  const pads = [];
  const spots = [[-7, 2.5], [0, 4.5], [7, 2.5]];
  d.games.forEach((game, i) => {
    const [x, z] = spots[i];
    const tier = gameTier(save, game);
    const k = make("ff.kiosk", { color: games[game].soon ? "#7b99ec" : d.color });
    k.position.set(x, 0, z);
    group.add(k);
    const name = label(games[game].name, { size: 54, width: 1.25 });
    name.position.set(x, 3.4, z);
    group.add(name);
    const medal = make("ff.medal", { tier });
    medal.position.set(x, 2.55, z);
    medal.scale.setScalar(1.6);
    group.add(medal);
    pads.push({ game, x, z, k, medal });
    uses.push({ x, z, r: 1.7, game, text: tr("Play {game}", { game: games[game].name }) });
    anim.push((dt, t) => {
      k.userData.rig.ring && (k.userData.rig.ring.rotation.z += dt * 0.8);
      k.userData.rig.ring2 && (k.userData.rig.ring2.rotation.z -= dt * 1.1);
      medal.rotation.y += dt * 0.9;
      k.userData.rig.icon && (k.userData.rig.icon.position.y = 2.0 + Math.sin(t * 2 + i) * 0.1);
    });
  });
  // More games.
  const more = make("ff.kiosk", { color: d.accent });
  more.position.set(-12.5, 0, -5);
  group.add(more);
  const ml = label(tr("More in {district}", { district: d.name }), { size: 48, width: 1.1 });
  ml.position.set(-12.5, 4.3, -5);
  group.add(ml);
  uses.push({ x: -12.5, z: -5, r: 1.7, extras: true, text: tr("More {district} games", { district: d.name }) });
  // Medal board.
  const board = new T.Group();
  board.position.set(12, 0, -5);
  board.rotation.y = -0.6;
  box(board, "#2d2850", 0, 1.6, 0, 3.2, 2.4, 0.2);
  for (const x of [-1.4, 1.4]) cyl(board, "#2d2850", x, 0.4, 0, 0.1, 0.8);
  const rank = districtRank(save, key);
  const title = label(d.name + " · " + ranks[rank].name, { size: 44, width: 0.9, bg: d.color, color: "#1a0b4a" });
  title.position.set(0, 2.55, 0.2);
  board.add(title);
  d.games.forEach((game, i) => {
    const m = make("ff.medal", { tier: gameTier(save, game) });
    m.position.set(-1 + i, 1.15, 0.12);
    m.scale.setScalar(1.6);
    board.add(m);
  });
  group.add(board);
  colliders.push({ x: 12, z: -5, r: 1.6 });
  uses.push({ x: 12, z: -5, r: 2.6, board: true, text: tr("District medals") });

  // Rocket home, beside the landing spot.
  const hx = -7.5, hz = 10;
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
  // Bare ground under the landmark, the game pads, the board and the rocket pad.
  clearIsland(island, [[0, -7, Math.max(2.2, landR + 0.6)], ...colliders.map((c) => [c.x, c.z, c.r + 0.35]), ...uses.map((u) => [u.x, u.z, Math.min(u.r, 2.2)])]);
  const hl = label(tr("Rocket home"), { size: 48, width: 1.1 });
  hl.position.set(hx, 6.6, hz);
  group.add(hl);
  anim.push((dt, t) => padM.userData.rig.lights?.forEach((l, i) => (l.visible = Math.sin(t * 4 - i * 0.6) > -0.2)));

  return {
    kind: "hub",
    key,
    name: d.name + " district · " + d.title,
    group,
    radius: R,
    colliders,
    uses,
    pads,
    nodes: { rocket },
    spawn: { x: 0, z: 11, yaw: Math.PI },
    update(dt, t) {
      for (const a of anim) a(dt, t);
    },
  };
}
