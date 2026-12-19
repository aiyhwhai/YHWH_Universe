// Lowfold, the city at ground level (docs/fleecefall/lowfold.md).
//
// Open-world play on the common game frame: the player's own pilot on foot
// (walk, run, jump, jetpack onto roofs) or at the wheel of their garage car or
// a free Hop car, in a living city with traffic, sheep on the pavements and
// the Sheepdog Patrol. The player brings their own things: the car as they
// built it in the garage, the gear they wear, their rocket's trail. Free roam is practice and pays nothing; jobs and street
// events started from markers (or the card) finish through the frame, so
// their Wool goes through finishRun and the server's finish claims.
// Nobody gets hurt: pedestrians hop aside, cars bump, the patrol herds.
// The city has a story, The Wool Run (lowfold-story.js): its people wait by
// their jobs' markers, talk over the radio and say how a run went; Sheep
// Devil keeps watch at Brimstone Mill and his red vans are out in traffic.
// Its later jobs have rules of their own in lowfold-data.js: bales out of the
// fog (Harbour Drop), skeins over the roofs (Loft Run) and the chase after
// Sheep Devil's van (Devil's Due). Beside the story the city has cabs to
// drive (Flock Taxi) and the Patrol's rookies to keep ahead of (The Runaround).
import {
  BLOCKS, CELL, ROAD, BLOCK, HALF, LIMIT, SHORE, line, blockCentre, quarterOf, quarterAt, quarters, onRoad,
  cityLots, pushOut, floorAt, clampCity, ramps, rampAt, places, markers, hopRanks, PLAZA, GANTRY,
  trafficStart, laneStep, lanePos, heading, crowdStart, pedAt, bells as bellSpots, bellReach, bellsNear, doors, express, expressTier,
  lambs, lambStep, lambTier, sprintPath, sprint, pathLength, pathAt, sprintTier, stunts, stuntPoints, stuntTier,
  fuss as fussRules, addFuss, flavourOf, seeded, eventText, roofRise, roofAt, ridgeAlongX,
  carSpec, ownBuild, driveStep, perks, foot, footStep, GRAVITY, storyPlaces, stands, redVans, piers,
  drop, dropStart, dropStep, dropTier, vanAt, loft, loftRoute, loftAt, loftTier, duePath, due, dueStep, dueTag, dueBump, dueTier,
  taxi, taxiStart, taxiGoal, taxiStop, taxiWait, taxiStep, taxiJolt, taxiTime, taxiTier, seatFit, cabs,
  carWays, chaseStep, hunt, carGap, pullUp, drill, drillStart, drillStep, drillPoints, drillTier,
} from "./lowfold-data.js?v=4bc04a819f41";
import { bellStamps } from "./lowfold-bells.js?v=15c906054d35";
import { title as taleTitle, cast, jobs as taleJobs, state as taleState, jobOpen, verdict, hello, taunts, grumble, fares as fareLines, stitches, twin } from "./lowfold-story.js?v=7eba679a00ca";
import { label, dispose as release, swishTail } from "./models.js?v=1eea3ae24252";
import { wearOutfit, partColors } from "./looks.js?v=e17ce6bd529e";
import { t } from "./strings.js?v=410b006c0d88";

// Brimstone Mill's red: its walls, its vans, its dot on the map.
const BRIMSTONE = "#b3261e";
// Two on a car's bench: how far each sits from the middle (the driver on the left, a fare by the kerb).
const BENCH = 0.46;
// Sergeant Sheltie, who trains the Patrol's rookies: a sable and white sheltie,
// a size smaller than the Inspector, with a whistle on the collar.
const SHELTIE = Object.freeze({ coat: "#b9773a", size: 0.98, whistle: true });
const starters = ["god", "party", "crazy", "coat", "astro", "lab", "sunny", "club"];
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// The city's meshes are kept between sessions (free roam ↔ a job), per universe.
let kept = null;

export async function create(api, start) {
  const { T, control, make } = api;
  const scene = api.engine.scene;
  const camera = api.engine.camera;
  const phone = !!api.phone;
  const universe = (typeof document !== "undefined" && document.documentElement.dataset.universe) || "rocketsheep";
  const F = flavourOf(universe);
  const event = start.id || "roam";
  const roam = event === "roam";
  const rnd = seeded(Date.now() & 0xffff);

  // ---- The city ----------------------------------------------------------------
  if (!kept || kept.universe !== universe) kept = { universe, ...buildCity(T, F, make) };
  const { group: city, lots, posts, stacks } = kept;
  // The city as a patrol car finds its way through it (carWays in lowfold-data.js).
  const ways = (kept.ways ||= carWays(lots));
  // The universe's roofs are part of the ground a sheep can stand on.
  const roof = F.kit.roof;
  // Push a body of radius r out of every post; true when it touched one.
  // Posts stand on the ground; chimney stacks stand on roofs (y0 to y1).
  const bump = (p, r, list = posts, y = 0) => {
    let hit = false;
    for (const o of list) {
      if (o.y1 !== undefined && (y > o.y1 || y + 1.2 < o.y0)) continue;
      const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz), m = o.r + r;
      if (d < m && d > 1e-6) (p.x = o.x + (dx / d) * m), (p.z = o.z + (dz / d) * m), (hit = true);
    }
    return hit;
  };
  scene.add(city);
  const dyn = new T.Group();
  dyn.name = "ff.play.lowfold.dyn";
  scene.add(dyn);
  api.engine.setSky(...F.sky);
  api.engine.setFog(...F.fog);
  api.show(scene, camera);

  // ---- Player: the sheep and the cars it can drive ---------------------------
  const sheep = make("ff.sheep", { look: api.pilot });
  if (api.save.pilot?.outfit) wearOutfit(sheep, api.save.pilot.outfit);
  dyn.add(sheep);
  const rig = sheep.userData.rig || {};
  // What the pilot brings along (docs/fleecefall/lowfold.md, "Your own things"):
  // the gear worn, the car as the garage built it, the rocket's trail.
  const perk = perks(api.save.kit);
  const WALK = foot.walk * perk.run, RUN = foot.run * perk.run, JUMP = foot.jump * perk.jump, FUEL = foot.fuel * perk.fuel;
  // The same numbers as footStep (lowfold-data.js) wants them, with the city to stand on.
  const hooves = { walk: WALK, run: RUN, jump: JUMP, fuel: FUEL, charge: perk.charge, lots, roof };
  const geared = (spec) => ({ ...spec, tank: spec.tank * perk.tank, charge: spec.charge * perk.charge });
  const garageKey = api.save.garage?.active?.street || "merino";
  let workshop = null;
  try {
    workshop = JSON.parse(localStorage.getItem("odyssey") || "null")?.bag?.garage ?? null;
  } catch {}
  const own = geared(carSpec(garageKey, ownBuild(garageKey, api.save.garage?.vehicles?.[garageKey], workshop)));
  const hop = geared({ ...carSpec("puff"), name: t("Hop car"), paint: "#ffd23f" });
  const trail = partColors.trail[api.save.rocket?.fitted?.trail] || partColors.trail.strawberry;
  const cars = [];
  function addCar(spec, x, z, yaw, kind) {
    const node = carMesh(T, spec.paint, kind === "hop", false, F.kit.car, { look: spec.look, flame: trail, driven: true });
    node.position.set(x, 0, z);
    node.rotation.y = yaw;
    dyn.add(node);
    const c = { node, spec, kind, x, z, y: 0, yaw, speed: 0, slip: 0, meter: 1, air: false, vy: 0, spin: 0 };
    cars.push(c);
    return c;
  }
  const P = { x: places.pad[0], y: 0, z: places.pad[1] + 6, vy: 0, yaw: 0, fuel: FUEL, grounded: true, car: null, moving: 0, walkT: 0, thrust: false };
  const from = start.from || null;
  if (from) Object.assign(P, { x: from.x, z: from.z, yaw: from.yaw || 0 });
  // The player's own car waits in its bay (or where the player left it).
  let mine = addCar(own, places.bay[0], places.bay[1], Math.PI, "own");
  for (const [x, z] of hopRanks) addCar(hop, x, z, onRoad(x + 3, z) ? Math.PI / 2 : 0, "hop");
  // Seat a pilot in a car (only while driven).
  const driver = make("ff.sheep", { look: api.pilot });
  driver.scale.setScalar(0.62);
  driver.visible = false;
  function seat(c) {
    c.node.add(driver);
    // With a fare aboard (Flock Taxi) the driver keeps to the left of the bench.
    sit(driver, c, job.cab === c && job.taxi?.aboard ? BENCH : 0, 0.62);
    driver.visible = true;
  }
  // A pilot rides as its universe builds its pilots (seatFit in lowfold-data.js):
  // a round sheep on the bench at `round` of its size, lower when a hat or
  // horns would meet the roof; an upright one (The Real Sheep's are half
  // human) at full size, sunk into the seat. The stand-in every pilot starts
  // as is a round sheep in every universe.
  const uprightPilots = F.kit.pilot === "upright";
  const sitBox = new T.Box3(), sitPart = new T.Box3(), sitInv = new T.Matrix4(), sitSize = new T.Vector3();
  // The box of a figure's meshes in the figure's own measure (its name tag is no mesh).
  function boxOf(node) {
    node.updateWorldMatrix(true, true);
    sitInv.copy(node.matrixWorld).invert();
    sitBox.makeEmpty();
    node.traverse((m) => {
      if (!m.isMesh) return;
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      sitBox.union(sitPart.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld).applyMatrix4(sitInv));
    });
    return sitBox;
  }
  function shapeOf(node) {
    // Measured for the stand-in, and again once the universe's own model has arrived.
    const u = node.userData;
    if (u.sat && u.sat.standIn === !!u.placeholder) return u.sat;
    const box = boxOf(node);
    const { x: w, y: h, z: d } = box.isEmpty() ? sitSize.set(1, 1, 1) : box.getSize(sitSize);
    return (u.sat = { standIn: !!u.placeholder, w, h, d });
  }
  function sit(node, c, x, round) {
    const u = c.node.userData, shape = shapeOf(node);
    const fit = seatFit(shape, u, round, uprightPilots && !node.userData.placeholder);
    shape.upright = fit.upright;
    node.scale.setScalar(fit.scale);
    node.position.set(x, fit.y, u.seat + 0.1);
    node.rotation.set(0, 0, 0);
  }
  // Has a seated pilot's own model arrived since it sat down?
  const reshaped = (node) => node.userData.sat && node.userData.sat.standIn !== !!node.userData.placeholder;
  // For the tests: how a seated figure is drawn (its size, the height of its feet, the shape it was
  // measured at, whether it sits as an upright pilot) and whether that is the universe's own model yet
  // (not the stand-in); and the cabin of a car.
  const sat = (node) => ({ size: node.scale.x, y: node.position.y, shape: node.userData.sat ? [node.userData.sat.w, node.userData.sat.h, node.userData.sat.d] : null, upright: !!node.userData.sat?.upright, model: !node.userData.placeholder && !reshaped(node) });
  const cabin = (car) => ({ bench: car.userData.bench, ceiling: car.userData.ceiling, top: car.userData.top });

  // ---- Traffic, pedestrians, patrol ----------------------------------------
  const traffic = trafficStart(phone ? 10 : 18).map((c, i) => {
    // Two of them are Brimstone's red vans, horns on the roof.
    const van = redVans.includes(i);
    const node = carMesh(T, van ? BRIMSTONE : "#" + ((c.color * 16777215) / 1e6 | 0).toString(16).padStart(6, "0"), false, false, F.kit.car);
    node.add(headMesh(T, van ? "#3a2226" : ["#fffaf0", "#ffe6f6", "#f4ffe6", "#f3f6ff"][i % 4], node.userData.seat));
    if (van) node.add(vanHorns(T, node.userData.top, node.userData.seat));
    dyn.add(node);
    return { ...c, node, wait: 0, cruise: c.speed, van };
  });
  const crowd = crowdStart(phone ? 6 : 14).map((p) => {
    const node = make("ff.sheep", { look: starters[p.look] });
    node.scale.setScalar(0.9);
    dyn.add(node);
    return { ...p, node, dodge: 0, dx: 0, dz: 0 };
  });
  let fussLevel = 0, unseen = 0, patrol = null, herdedAt = -9;
  const raiseFuss = (n) => (fussLevel = addFuss(fussLevel, n * perk.fuss));

  // ---- Markers, bells, the Groundlift ------------------------------------------
  const ringGeo = new T.TorusGeometry(2.2, 0.14, 8, 40);
  const beamGeo = new T.CylinderGeometry(1.6, 1.6, 60, 24, 1, true);
  const glowMat = (c, o = 0.35) => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: T.DoubleSide });
  const marks = [];
  function marker(x, z, color, text, big = false) {
    const g = new T.Group();
    g.position.set(x, 0, z);
    const ring = new T.Mesh(ringGeo, new T.MeshBasicMaterial({ color }));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.2;
    ring.scale.setScalar(big ? 1.4 : 1);
    g.add(ring);
    const beam = new T.Mesh(beamGeo, glowMat(color, 0.18));
    beam.position.y = 30;
    beam.scale.set(big ? 1.3 : 0.8, 1, big ? 1.3 : 0.8);
    g.add(beam);
    if (text) {
      const l = label(text, { size: 52, width: 1.3 });
      l.position.y = 4.2;
      g.add(l);
    }
    dyn.add(g);
    return g;
  }
  const lift = marker(places.pad[0], places.pad[1], "#7ef9ff", t("Groundlift · up to the sky"), true);
  // A job is on the street once the story offers it (lowfold-story.js `after`).
  const lifeMarks = roam ? markers.filter((m) => jobOpen(api.save, m.event)).map((m) => ({ ...m, node: marker(m.at[0], m.at[1], "#ffd23f", m.icon + " " + t(m.name)) })) : [];
  const bellList = bellSpots(lots, roof);
  const found = new Set(api.progress().bells || []);
  const ringer = () => found.size === bellList.length;
  const bellNodes = roam
    ? bellList.map((b, i) => {
        if (found.has(i)) return null;
        const g = bellMesh(T);
        g.position.set(b[0], b[1], b[2]);
        dyn.add(g);
        return g;
      })
    : [];

  // ---- The Wool Run: its people in the streets -------------------------------
  // Each job's giver waits by its marker, Urze at the Bobbin's door and Sheep
  // Devil in front of his mill. They turn to look at whoever comes close.
  const tale = taleState(api.save);
  const spots = storyPlaces(lots);
  const folk = [];
  let said = "", saidN = 0, gone = false, tauntAt = -99, tauntN = 0;
  // A line over the radio: who speaks, and what they say.
  function say(who, line, ms = 5200) {
    if (gone || !line) return;
    said = line;
    saidN++;
    api.sfx("tick");
    api.toast(`<b>${api.esc(cast[who].name)}</b><small>${api.esc(t(line))}</small>`, { ms });
  }
  // A name tag hangs half a metre over the top of its figure, whatever that is:
  // a bare head, a party hat, the Inspector's cap or Sheep Devil's horns. It
  // is hung over the stand-in a figure starts as, and hung again when the
  // universe's own model of it has arrived. The half metre is in the figure's
  // own measure, like the tag itself: Sheep Devil's are a quarter larger.
  const TAG = 0.5;
  function hang(f) {
    f.hung = !!f.node.userData.placeholder;
    const box = boxOf(f.node);
    f.top = box.isEmpty() ? 1.6 : box.max.y;
    f.tag.position.y = f.top + TAG;
  }
  function person(who, [x, z], node, yaw = 0) {
    node.position.set(x, 0, z);
    node.rotation.y = yaw;
    const tag = label(cast[who].name, { size: 40, width: 1.05 });
    node.add(tag);
    dyn.add(node);
    const f = { who, x, z, r: 0.7, node, yaw, tag };
    hang(f);
    folk.push(f);
    return node;
  }
  if (roam) {
    for (const m of lifeMarks) {
      const who = taleJobs[m.event]?.who;
      // A phone draws only the giver of the story's next job.
      if (!who || (phone && tale.next?.job !== m.event)) continue;
      // The Patrol's two are sheepdogs, not pilots of the list: the city draws their figures.
      person(who, stands[m.event], cast[who].look ? make("ff.sheep", { look: cast[who].look }) : collieMesh(T, who === "sheltie" ? SHELTIE : undefined));
    }
    if (!phone) person("urze", spots.urze, make("ff.sheep", { look: cast.urze.look }));
  }
  // Sheep Devil is pilot 101 of the character list, so the city draws his
  // pilot model: the universe's own where it has one, and the stand-in in his
  // own pieces where it has not. Down here he walks and drives, so he leaves
  // the rocket pack off. He stands a head taller than the flock.
  function devilFigure(size) {
    const d = make("ff.sheep", { look: cast.devil.look, pack: false });
    d.scale.setScalar(size);
    return d;
  }
  // He keeps watch at his mill, except when he is at the wheel of his van.
  if (event !== "devils-due") person("devil", spots.devil, devilFigure(1.25), Math.PI);

  // ---- Camera --------------------------------------------------------------------
  let camYaw = 0;
  let far = false;
  const cam = new T.Vector3();
  const map = api.map();

  // ---- The event ---------------------------------------------------------------
  const job = { time: 0, over: false, score: 0, n: 0, delay: roam ? 0 : 3, shown: 4 };
  let target = null; // [x, z] the guide points at
  let targetNode = null;
  if (event === "wool-express") {
    const [x, z] = places.depot;
    mine.x = x + 4;
    mine.z = z - 8;
    mine.yaw = Math.PI / 2;
    enterCar(mine);
    targetNode = marker(doors[0][0], doors[0][1], "#ff5fa8", t("Door {n}", { n: 1 }));
  } else if (event === "lamb-roundup") {
    Object.assign(P, { x: places.park[0], z: places.park[1], yaw: Math.PI });
    job.lambs = lambs.start.map(([x, z], i) => {
      const node = make("ff.sheep", { look: starters[(i + 2) % 8] });
      node.scale.setScalar(0.55);
      dyn.add(node);
      return { x, z, yaw: 0, node, caught: false };
    });
  } else if (event === "harbour-sprint") {
    const s0 = pathAt(0);
    mine.x = s0.x - 8;
    mine.z = s0.z + 3;
    mine.yaw = s0.yaw;
    enterCar(mine);
    job.L = pathLength();
    job.gates = [];
    for (let i = 0; i < sprintPath.length; i++) {
      const a = sprintPath[i], b = sprintPath[(i + 1) % sprintPath.length];
      job.gates.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], b);
    }
    job.gate = 0;
    job.lap = 0;
    job.rivals = sprint.rivals.map((v, i) => {
      const node = carMesh(T, ["#ff7fbf", "#4fb4ff", "#ffd84a"][i], false, false, F.kit.car);
      node.add(headMesh(T, ["#ffe6f6", "#f3f6ff", "#fff6cf"][i], node.userData.seat));
      dyn.add(node);
      return { node, v, s: -4 - i * 7, lane: (i - 1) * 3, done: null };
    });
    targetNode = marker(job.gates[0][0], job.gates[0][1], "#ff5fa8", "");
  } else if (event === "ridge-stunts") {
    mine.x = places.bowl[0];
    mine.z = places.bowl[1] + 6;
    mine.yaw = 0;
    enterCar(mine);
  } else if (event === "harbour-drop") {
    // Out of Warehouse 7 into the fog, heading west along the quay.
    mine.x = drop.door[0];
    mine.z = line(BLOCKS) - 3.5;
    mine.yaw = -Math.PI / 2;
    enterCar(mine);
    api.engine.setFog(F.fog[0], 14, 105);
    job.drop = dropStart();
    job.bales = drop.bales.map(([x, z]) => {
      const node = baleMesh(T);
      dyn.add(node);
      // A soft beam, so a bale can be found in the fog.
      const mark = marker(x, z, "#fff1b8", "");
      mark.scale.setScalar(0.55);
      return { node, mark };
    });
    job.vans = drop.vans.map(() => redVan());
    job.vans.forEach((node, k) => park(node, job.drop.vans[k]));
    targetNode = marker(drop.door[0], drop.door[1], "#ff5fa8", t("Warehouse 7"));
    stow();
  } else if (event === "loft-run") {
    // On the loft's roof with the first skein; the skylights wait across Old Fold.
    job.route = loftRoute(lots, roof);
    const [sx, sy, sz] = job.route.start, first = job.route.stops[0];
    Object.assign(P, { x: sx, y: sy, z: sz, yaw: Math.atan2(first[0] - sx, first[2] - sz), grounded: true });
    job.lights = job.route.stops.map(([x, y, z]) => {
      const node = skylightMesh(T);
      node.position.set(x, y, z);
      dyn.add(node);
      return node;
    });
    targetNode = marker(first[0], first[2], "#ff5fa8", t("Skylight {n}", { n: 1 }));
    targetNode.position.y = first[1];
    job.skein = skeinMesh(T);
    job.skein.scale.setScalar(0.8);
    job.skein.position.set(0, 1.14, -0.42);
    sheep.add(job.skein);
  } else if (event === "devils-due") {
    // At the mill gate, on the bumper of a van that is already leaving.
    const s0 = pathAt(0, duePath);
    mine.x = s0.x + 8;
    mine.z = s0.z + 2;
    mine.yaw = s0.yaw;
    enterCar(mine);
    job.due = { s: due.lead, pages: 0, surge: 0, calm: 0 };
    job.his = redVan(true);
    park(job.his, pathAt(due.lead, duePath));
    job.vans = due.vans.map(() => redVan());
    job.rounds = due.vans.map((v) => v.s);
    job.vans.forEach((node, k) => park(node, vanAt(due.vans[k], job.rounds[k])));
    job.sheets = [];
  } else if (event === "flock-taxi") {
    // A shift in the runner's own car, from the Hop rank by the market square.
    Object.assign(mine, taxi.start);
    enterCar(mine);
    mine.node.add(cabSign(T, mine.node.userData.top, mine.node.userData.seat));
    job.taxi = taxiStart();
    job.left = [];
    hail();
  } else if (event === "runaround") {
    // Outside the Patrol's kennel in the runner's own car, the first rookie a few lengths behind.
    Object.assign(mine, drill.start);
    enterCar(mine);
    job.drill = drillStart();
    job.score = drillPoints(0);
    job.rookies = [];
    job.drill.cars.forEach(rookieCar);
  } else if (from?.car === "own") {
    mine.x = from.x;
    mine.z = from.z;
    mine.yaw = from.yaw || 0;
    enterCar(mine);
  }
  // Races, stunts and the jobs with vans of their own have the roads to themselves.
  if (["harbour-sprint", "ridge-stunts", "harbour-drop", "devils-due", "runaround"].includes(event)) for (const tc of traffic) tc.node.visible = false;
  // The job's giver briefs the runner over the radio while the lights count down.
  const story = taleJobs[event] || null;
  if (story) say(story.who, story.brief, 6000);
  // Part-way through, somebody cuts in: once a job.
  let midSaid = false;
  const mid = () => {
    if (midSaid || !story?.mid) return;
    midSaid = true;
    say(story.mid[0], story.mid[1]);
  };

  camYaw = P.car ? P.car.yaw : P.yaw;
  cam.set(P.x - Math.sin(camYaw) * 10, P.y + 8, P.z - Math.cos(camYaw) * 10);

  function enterCar(c) {
    P.car = c;
    Object.assign(P, { x: c.x, z: c.z, y: c.y, yaw: c.yaw });
    camYaw = c.yaw;
    sheep.visible = false;
    seat(c);
    api.sfx("open");
  }
  function leaveCar() {
    const c = P.car;
    if (!c || Math.abs(c.speed) > 4 || c.air) return false;
    P.car = null;
    driver.removeFromParent();
    driver.visible = false;
    sheep.visible = true;
    // Out on the driver's side, pushed clear of buildings.
    P.x = c.x + Math.cos(c.yaw) * 2.2;
    P.z = c.z - Math.sin(c.yaw) * 2.2;
    P.y = 0;
    P.vy = 0;
    P.yaw = c.yaw;
    pushOut(lots, P, 0.5, 0);
    c.speed = 0;
    c.boosting = false;
    api.sfx("close");
    return true;
  }
  function nearCar(r = 3.2) {
    let best = null, bd = r;
    for (const c of cars) {
      const d = Math.hypot(c.x - P.x, c.z - P.z);
      if (d < bd) (bd = d), (best = c);
    }
    return best;
  }
  function callCar() {
    if (P.car) return;
    // The nearest road point beside the player.
    const k = Math.round((P.x + HALF) / CELL), j = Math.round((P.z + HALF) / CELL);
    const lx = line(Math.max(0, Math.min(BLOCKS, k))), lz = line(Math.max(0, Math.min(BLOCKS, j)));
    const alongX = Math.abs(P.z - lz) < Math.abs(P.x - lx);
    mine.x = alongX ? P.x : lx + 3.5;
    mine.z = alongX ? lz + 3.5 : P.z;
    mine.yaw = alongX ? Math.PI / 2 : 0;
    mine.speed = 0;
    mine.air = false;
    mine.y = 0;
    api.sfx("whoosh");
    api.call(t("Your {car} is here", { car: own.name }));
    setTimeout(() => api.call(""), 1400);
  }

  // ---- The later jobs' own things ----------------------------------------------
  // A red Brimstone van with horns on the roof; `boss` puts Sheep Devil at the wheel.
  function redVan(boss = false) {
    // His own van has a clear cabin, like a car the player drives: he is seen at the wheel.
    const node = carMesh(T, BRIMSTONE, false, false, F.kit.car, { driven: boss });
    if (boss) {
      const d = devilFigure(1);
      node.add(d);
      sit(d, { node }, 0, 0.62);
      job.boss = d;
    } else node.add(headMesh(T, "#3a2226", node.userData.seat));
    node.add(vanHorns(T, node.userData.top, node.userData.seat));
    dyn.add(node);
    return node;
  }
  // The Runaround: a rookie's patrol car, its number painted on the roof
  // behind the lamps, where the runner's camera reads it and it hides nothing.
  function rookieCar(c) {
    const node = carMesh(T, "#ffffff", false, true, F.kit.car);
    const pad = document.createElement("canvas");
    pad.width = pad.height = 128;
    const g = pad.getContext("2d");
    g.fillStyle = "#1f2a5a";
    g.font = '800 116px "Lilita One", system-ui, sans-serif';
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(String(c.k + 1), 64, 70);
    const map = new T.CanvasTexture(pad);
    map.colorSpace = T.SRGBColorSpace;
    const number = new T.Mesh(new T.PlaneGeometry(0.8, 0.8), new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
    // Flat on the roof, its top toward the bonnet.
    number.rotation.set(-Math.PI / 2, 0, Math.PI);
    number.position.set(0, node.userData.top + 0.03, node.userData.seat - 0.62);
    node.add(number);
    park(node, c);
    dyn.add(node);
    job.rookies[c.k] = node;
  }
  // Flock Taxi: the next fare waits at its kerb, facing the road, under the job's marker.
  function hail() {
    const f = taxi.fares[job.taxi.n];
    if (!f) return void (targetNode.visible = false);
    const node = make("ff.sheep", { look: cast[f.who].look });
    stand(node, f.from);
    dyn.add(node);
    job.fare = { ...f, node };
    if (targetNode) retarget(f.from[0], f.from[1], cast[f.who].name);
    else targetNode = marker(f.from[0], f.from[1], "#ff5fa8", cast[f.who].name);
  }
  // Stand a fare at a kerb's edge, clear of the lamp posts and the trees.
  function stand(node, kerb) {
    const at = taxiWait(kerb);
    bump(at, 0.6);
    node.position.set(at.x, 0, at.z);
    node.rotation.set(0, at.yaw, 0);
    return at;
  }
  // The fare climbs in on the kerb side and says where to; the driver shifts over.
  function board(c) {
    const f = job.fare;
    c.node.add(f.node);
    sit(f.node, c, -BENCH, 0.58);
    job.cab = c;
    seat(c);
    api.sfx("gate");
    say(f.who, fareLines[f.who]);
    retarget(f.to[0], f.to[1], t(f.place));
  }
  // Set down at the kerb: the fare waves the cab off, and the next one is hailed.
  function setDown() {
    const f = job.fare, s = job.taxi;
    dyn.add(f.node);
    f.node.scale.setScalar(1);
    const at = stand(f.node, f.to);
    job.left.push({ node: f.node, x: at.x, z: at.z, until: job.time + 4 });
    job.fare = null;
    if (P.car) seat(P.car);
    job.n = s.n;
    api.sfx(s.n >= taxi.fares.length ? "win" : "gate");
    api.call(t("Fare {n} of {m}", { n: s.n, m: taxi.fares.length }));
    setTimeout(() => api.call(""), 1100);
    if (s.n === 3) mid();
    hail();
  }
  // A bump with a fare aboard drops a stitch: seconds on the clock, and the fare says so once a ride.
  function jolt() {
    const s = job.taxi;
    if (!s || !taxiJolt(s)) return;
    api.call(t("Dropped stitch! +{n} s", { n: taxi.jolt }));
    setTimeout(() => api.call(""), 1300);
    if (!job.fare.told) (job.fare.told = true), say(job.fare.who, stitches[(s.jolts - 1) % stitches.length], 3200);
  }
  // Stand a van where it is, facing the way it drives.
  function park(node, at) {
    node.position.set(at.x, 0, at.z);
    node.rotation.y = at.yaw;
  }
  // Move the job's pink marker (and rename it); y is the roof it stands on.
  function retarget(x, z, text, y = 0) {
    targetNode.position.set(x, y, z);
    // The old name goes for good: a label's picture is its own (models.js `label`).
    const old = targetNode.children[2];
    if (old) (old.removeFromParent(), old.material.map?.dispose(), old.material.dispose());
    if (!text) return;
    const l = label(text, { size: 52, width: 1.3 });
    l.position.y = 4.2;
    targetNode.add(l);
  }
  // Harbour Drop: put every bale where the rules say it is: where it lay, on
  // the roof of the runner's car, or stacked by the warehouse door.
  function stow() {
    const d = job.drop;
    const carrier = P.car || job.carrier || mine;
    job.carrier = carrier;
    let piled = 0;
    job.bales.forEach(({ node, mark }, i) => {
      const where = d.bales[i];
      mark.visible = where === "out";
      if (where === "car") {
        const k = d.load.indexOf(i), top = carrier.node.userData.top, seat = carrier.node.userData.seat;
        carrier.node.add(node);
        node.scale.setScalar(0.8);
        node.position.set(0, top + (k === 2 ? 0.62 : 0), seat + (k === 2 ? 0 : k ? -0.5 : 0.5));
        node.rotation.y = Math.PI / 2;
      } else {
        dyn.add(node);
        node.scale.setScalar(1);
        node.rotation.y = i * 0.9;
        if (where === "in") {
          const k = piled++;
          node.position.set(drop.door[0] - 3.4 - (k % 3) * 1.3, Math.floor(k / 3) * 0.78, drop.door[1] - 1.1);
          node.rotation.y = 0;
        } else node.position.set(drop.bales[i][0], 0, drop.bales[i][1]);
      }
    });
  }
  // Devil's Due: pages of the ledger fly out of his van.
  let sheetGeo = null, sheetMat = null;
  function flutter(x, z, yaw) {
    sheetGeo ||= new T.PlaneGeometry(0.42, 0.56);
    sheetMat ||= new T.MeshBasicMaterial({ color: "#fff8e8", side: T.DoubleSide });
    for (let k = 0; k < (phone ? 3 : 6); k++) {
      const node = new T.Mesh(sheetGeo, sheetMat);
      node.position.set(x - Math.sin(yaw) * 2.2, 1.4 + Math.random() * 0.6, z - Math.cos(yaw) * 2.2);
      dyn.add(node);
      job.sheets.push({ node, vx: (Math.random() - 0.5) * 5, vy: 3 + Math.random() * 3, vz: (Math.random() - 0.5) * 5, spin: 3 + Math.random() * 5, life: 2.6 });
    }
  }

  // ---- Controls ------------------------------------------------------------------
  function read() {
    const m = control.move;
    const kb = control.device === "keyboard";
    return {
      x: m.x || 0,
      y: m.y || 0,
      gas: control.held(["KeyW", "ArrowUp"], [7]) ? 1 : control.held(["KeyS", "ArrowDown"], [6]) ? -1 : kb ? 0 : Math.abs(m.y) > 0.2 ? m.y : 0,
      steer: (control.held(["KeyD", "ArrowRight"]) ? 1 : 0) - (control.held(["KeyA", "ArrowLeft"]) ? 1 : 0) || (Math.abs(m.x) > 0.12 ? m.x : 0),
      jump: control.held(["Space"], [0], "jump"),
      jumpOnce: control.pressed(["Space"], [0], "jump"),
      run: control.held(["ShiftLeft", "ShiftRight"], [1, 10], "boost"),
      use: control.pressed(["KeyE", "Enter"], [2], "use"),
      horn: control.pressed(["KeyH"], [3], "horn"),
      call: control.pressed(["KeyV"], [9]),
      cam: control.pressed(["KeyC"]),
    };
  }

  // ---- Update ------------------------------------------------------------------
  let mapT = 0, place = "", chimed = -1;
  const helpRows = [
    [t("W A S D or stick"), t("Walk; in a car W gas, S brake, A D steer")],
    [t("Shift"), t("Run; in a car boost")],
    [t("Space"), t("Jump, hold in the air for the jetpack; in a car drift")],
    [t("E"), t("Use: get in or out of a car, start a job, ride the Groundlift")],
    [t("V"), t("Call your own car")],
    [t("H"), t("Horn")],
    [t("C"), t("Camera near or far")],
    [t("Gamepad"), t("Stick moves, RT gas, LT brake, A jump or drift, B boost, X use, Y horn")],
    [own.name, t("Your garage car, with the paint, look, parts and tuning you gave it")],
    ...perk.worn.map((w) => [t(w.name) + (w.rank > 1 ? " · " + t("rank {n}", { n: w.rank }) : ""), t(w.text)]),
  ];
  // The pause card's line on the Golden Bells in free roam: how many are
  // found, and the passport's hint for the nearest one still out there.
  function bellRow() {
    const head = t("Golden Bells") + " " + found.size + "/" + bellList.length;
    if (ringer()) return [head, t("All ten found. You are Lowfold's bell-ringer, and your horn rings like a bell.")];
    const far = (k) => Math.hypot(P.x - bellList[k][0], P.z - bellList[k][2]);
    const k = bellList.map((b, n) => n).filter((n) => !found.has(n)).reduce((a, n) => (far(n) < far(a) ? n : a));
    return [head, t("Nearest to find: {name}. {where}", { name: t(bellStamps[k].name), where: t(bellStamps[k].where) })];
  }
  const self = {
    // Read by the frame each time the game is paused.
    get help() {
      return roam ? [...helpRows, bellRow()] : helpRows;
    },
    pad: [
      { id: "jump", label: t("Jump") },
      { id: "use", label: t("Use") },
      { id: "boost", label: t("Boost") },
      { id: "horn", label: t("Horn") },
    ],
    info: () => ({
      x: P.x, y: P.y, z: P.z, yaw: P.yaw, car: P.car ? P.car.kind : null, speed: P.car ? P.car.speed : 0, fuss: fussLevel,
      patrol: !!patrol, event, time: job.time, score: job.score, n: job.n, over: job.over, quarter: quarterAt(P.x, P.z),
      bells: found.size, ringer: ringer(), lap: job.lap ?? null, gate: job.gate ?? null, universe, calls: api.renderer.info.render.calls,
      grounded: P.grounded, kit: F.kit, moving: P.moving, fuel: P.fuel, meter: P.car ? P.car.meter : null,
      boosting: !!P.car?.boosting, chime: chimed, flames: (mine.node.userData.flames || []).filter((fl) => fl.visible).length,
      own: { key: own.key, paint: own.paint, top: own.top, accel: own.accel, grip: own.grip, brake: own.brake, tank: own.tank, charge: own.charge, look: own.look },
      perks: { run: perk.run, jump: perk.jump, fuel: perk.fuel, tank: perk.tank, charge: perk.charge, fuss: perk.fuss, chime: perk.chime, worn: perk.worn.map((w) => w.id) },
      story: { count: tale.count, next: tale.next?.id ?? null, said, lines: saidN, folk: folk.map((f) => f.who), vans: traffic.filter((c) => c.van).length, marks: lifeMarks.map((m) => m.event) },
      // Each figure's name tag: the top it was hung over, the tag's own height, and whether that was the universe's model yet.
      tags: folk.map((f) => ({ who: f.who, top: f.top, y: f.tag.position.y, model: !f.hung })),
      drop: job.drop ? { bales: [...job.drop.bales], load: job.drop.load.length, vans: job.drop.vans.map((v) => [v.x, v.z]) } : null,
      loft: job.route ? { start: job.route.start, stops: job.route.stops } : null,
      // How the pilot at the wheel is drawn (see `sat`), and the cabin it sits in: the car's bench, its
      // ceiling and the top of its roof.
      seat: P.car ? { ...sat(driver), ...cabin(P.car.node) } : null,
      // The Runaround: how often the runner was herded, whether the rookies are holding after a herd, and where they are.
      drill: job.drill ? { herds: job.drill.herds, held: job.drill.held !== null, near: job.near ?? null, cars: job.drill.cars.map((r) => ({ x: r.x, z: r.z, yaw: r.yaw, speed: r.speed })) } : null,
      taxi: job.taxi ? { n: job.taxi.n, aboard: job.taxi.aboard, jolts: job.taxi.jolts, who: job.fare?.who ?? null, goal: taxiGoal(job.taxi), stop: taxiGoal(job.taxi) && taxiStop(taxiGoal(job.taxi)) } : null,
      due: job.due ? { x: job.his.position.x, z: job.his.position.z, s: job.due.s, pages: job.due.pages, calm: job.due.calm, gap: job.gap ?? null, sheets: job.sheets.length, ahead: pathAt(job.due.s + 9, duePath), caught: job.caught ?? null, boss: { ...sat(job.boss), ...cabin(job.his) } } : null,
    }),
    // For the browser tests: y drops the sheep from that height (onto a roof,
    // say); the camera comes round behind the sheep, so W walks the way it faces.
    teleport(x, z, yaw = P.yaw, y = 0) {
      if (P.car) Object.assign(P.car, { x, z, yaw, speed: 0 });
      else Object.assign(P, { x, z, yaw, y, vy: 0, grounded: y === 0 }), (camYaw = yaw);
    },
    update(frameDt, now) {
      // Small fixed steps, so a slow frame (or the tests' fast clock) plays the same.
      const steps = Math.max(1, Math.min(10, Math.ceil(frameDt / 0.034)));
      const dt = Math.min(frameDt, 0.34) / steps;
      const i = read();
      if (i.cam) far = !far;
      for (let k = 0; k < steps; k++) step(dt, k ? { ...i, use: false, horn: false, call: false, jumpOnce: false } : i, now);
      pose(dt * steps, now);
      follow(dt * steps);
      hud(dt * steps);
    },
    dispose() {
      gone = true;
      scene.remove(city, dyn);
      // The city stays built for the next visit; what moved in it goes.
      release(dyn);
      // So do the ledger's pages, which have left the scene by now.
      sheetGeo?.dispose();
      sheetMat?.dispose();
      // Back to the sky's colours for the Skyport.
      api.engine.setSky("#0b0630", "#2b1a6a", "#7ef9ff");
      api.engine.setFog("#25165e", 70, 260);
    },
  };

  function step(dt, i, now) {
    if (job.delay > 0) {
      job.delay -= dt;
      const n = Math.ceil(job.delay);
      if (n < job.shown && n > 0) (job.shown = n), api.sfx("tick"), api.call(String(n));
      if (job.delay <= 0) (api.sfx("go"), api.call(t("Go!")), setTimeout(() => api.call(""), 700));
    }
    const live = job.delay <= 0 && !job.over;
    if (live) {
      if (P.car) drive(dt, i);
      else walk(dt, i);
      if (i.use) use();
      if (i.call && roam) callCar();
      if (i.horn) honk();
    }
    if (live && !roam) job.time += dt;
    stepTraffic(dt);
    stepCrowd(dt, now);
    if (roam) stepPatrol(dt);
    if (live) stepJob(dt);
  }

  function use() {
    // In the Patrol's drill the runner stays at the wheel: on foot there is nothing for a rookie to chase.
    if (P.car && job.drill) return api.toast(t("Stay at the wheel until the drill is over."));
    if (P.car) return leaveCar() || api.toast(t("Slow down to get out."));
    // The Groundlift.
    if (Math.hypot(P.x - places.pad[0], P.z - places.pad[1]) < 3.2) return api.leave();
    if (roam)
      for (const m of lifeMarks)
        if (Math.hypot(P.x - m.at[0], P.z - m.at[1]) < 3) return api.play(m.event, {});
    const c = nearCar();
    if (c) return enterCar(c);
  }
  function honk() {
    // Whoever has found all ten Golden Bells is the city's bell-ringer: the horn rings.
    api.sfx(ringer() ? "bell" : "boing");
    // Pedestrians nearby wave; traffic in front gives way.
    for (const p of crowd) if (Math.hypot(p.node.position.x - P.x, p.node.position.z - P.z) < 12) p.dodge = Math.max(p.dodge, 0.6);
  }

  // Golden Bells: a sheep on foot or a car takes one by touching it. Each is a
  // stamp in the passport (lowfold-bells.js names it); the tenth makes the
  // player the city's bell-ringer. Free roam only, and it pays no Wool.
  function takeBells(reach) {
    if (!roam || ringer()) return;
    for (const k of bellsNear(bellList, P.x, P.y, P.z, reach)) {
      if (found.has(k)) continue;
      found.add(k);
      bellNodes[k]?.removeFromParent();
      api.progress((pr) => ({ ...pr, bells: [...found].sort((a, b) => a - b) }));
      api.sfx(ringer() ? "win" : "bell");
      // One message, in the toasts: a call over the road as well would sit on top of it on a small screen.
      const count = t("Golden Bell {n} of {m}", { n: found.size, m: bellList.length });
      api.toast(`<b>${api.esc(t(bellStamps[k].name))}</b><small>${api.esc(count)} · ${api.esc(t("A new stamp in your passport"))}</small>`, { ms: 4200 });
      if (ringer()) api.toast(`<b>${api.esc(t("Bell-ringer of Lowfold"))}</b><small>${api.esc(t("All ten Golden Bells are yours. From now on your horn rings like a bell."))}</small>`, { big: true, ms: 7000 });
    }
  }

  function walk(dt, i) {
    // The camera's heading plus the stick gives the way to go (footStep, lowfold-data.js).
    const sound = footStep(P, dt, { want: camYaw + Math.atan2(-i.x, i.y), mag: Math.hypot(i.x, i.y), run: i.run, jump: i.jump, jumpOnce: i.jumpOnce }, hooves);
    if (sound) api.sfx(sound);
    if (P.y < 3) bump(P, 0.4), bump(P, 0.4, folk);
    else if (stacks.length) bump(P, 0.4, stacks, P.y);
    clampCity(P);
    takeBells(bellReach.foot);
    // Lambs: a hug catches one.
    if (job.lambs)
      for (const l of job.lambs)
        if (!l.caught && Math.hypot(l.x - P.x, l.z - P.z) < lambs.catch) {
          l.caught = true;
          job.n++;
          api.sfx("gate");
          api.call(t("Caught {n} of {m}", { n: job.n, m: job.lambs.length }));
          setTimeout(() => api.call(""), 900);
        }
  }

  function drive(dt, i) {
    const c = P.car;
    const before = { x: c.x, z: c.z };
    const wasAir = c.air;
    driveStep(c, dt, { gas: i.gas, steer: i.steer, drift: i.jump, boost: i.run }, c.spec);
    // Ramps and the air.
    const ramp = rampAt(c.x, c.z);
    if (!c.air) {
      if (ramp) {
        c.y = ramp.y;
        if (ramp.lip && c.speed > 7) {
          c.air = true;
          c.vy = c.speed * (ramp.h / ramp.len) * 1.5 + 3;
          c.spin = 0;
          c.airT = 0;
          c.airDir = c.yaw;
        }
      } else c.y = 0;
    }
    if (c.air) {
      c.airT += dt;
      c.vy -= GRAVITY * dt;
      c.y += c.vy * dt;
      if (c.y <= 0) {
        c.y = 0;
        c.air = false;
        // Clean: landed facing the way it flew (after any number of spins).
        const clean = Math.abs(wrap(c.yaw - c.airDir)) < 0.6;
        if (!clean) c.speed *= 0.4;
        const pts = stuntPoints(c.airT, c.spin, clean);
        if (pts) stunt(pts, c.airT, c.spin, clean);
        api.sfx("land");
      }
    }
    // Buildings: a bump, never a crash.
    if (c.y < 2) bump(c, 1.3, folk);
    const hit = pushOut(lots, c, 1.4, c.y, roof) || (c.y < 2 && bump(c, 1.2));
    if (hit) {
      if (Math.abs(c.speed) > 6) {
        api.sfx("hit");
        if (roam) raiseFuss(fussRules.bump * 0.5);
        jolt();
      }
      c.speed *= 0.55;
    }
    clampCity(c, 1);
    // Other cars: bounce apart. The same for traffic and for a job's red vans.
    const knock = (at, tc) => {
      const dx = c.x - at.x, dz = c.z - at.z, d = Math.hypot(dx, dz);
      if (d >= 2.8 || d <= 0) return;
      c.x += (dx / d) * (2.8 - d);
      c.z += (dz / d) * (2.8 - d);
      if (Math.abs(c.speed) > 5) {
        api.sfx("hit");
        if (roam) raiseFuss(fussRules.bump);
        if (tc) tc.wait = 2.5;
        jolt();
      }
      c.speed *= 0.5;
    };
    for (const tc of traffic) if (tc.node.visible) knock(tc.node.position, tc);
    for (const van of job.vans || []) knock(van.position);
    // The Patrol's cars are met bumper to bumper (carGap in lowfold-data.js), as they meet the runner's.
    for (const r of patrol ? [patrol] : job.drill?.cars || []) {
      const hard = Math.abs(c.speed) > 5;
      if (pullUp(c, r, 0.5) && hard) api.sfx("hit");
    }
    // Pavements and lawns raise fuss when people are about.
    if (roam && Math.abs(c.speed) > 6 && !onRoad(c.x, c.z)) {
      const near = crowd.some((p) => Math.hypot(p.node.position.x - c.x, p.node.position.z - c.z) < 7);
      if (near) raiseFuss(fussRules.pavement * dt * 4);
    }
    if (wasAir && !c.air) c.spin = 0;
    P.x = c.x;
    P.z = c.z;
    P.y = c.y;
    P.yaw = c.yaw;
    P.moving = Math.abs(c.speed);
    takeBells(bellReach.car);
    void before;
  }

  function stunt(pts, air, spin, clean) {
    if (event !== "ridge-stunts") return;
    job.score += pts;
    job.n++;
    const spins = Math.floor(Math.abs(spin) / (Math.PI * 2) + 0.15);
    api.sfx(spins ? "win" : "gate");
    api.call(`+${pts} · ${air.toFixed(1)} s${spins ? " · " + t("{n} spin", { n: spins }) : ""}${clean ? " · " + t("clean") : ""}`);
    setTimeout(() => api.call(""), 1200);
  }

  function stepTraffic(dt) {
    for (const tc of traffic) {
      if (!tc.node.visible) continue;
      // Slow behind the player or another car in the lane ahead.
      const [x, z] = lanePos(tc);
      const h = heading(tc);
      const fx = Math.sin(h), fz = Math.cos(h);
      let block = false;
      const ahead = (ox, oz, r) => {
        const dx = ox - x, dz = oz - z;
        const along = dx * fx + dz * fz, across = Math.abs(dx * fz - dz * fx);
        return along > 0 && along < r && across < 2.4;
      };
      if (ahead(P.x, P.z, 9)) block = true;
      for (const o of traffic) if (o !== tc && o.node.visible && ahead(o.node.position.x, o.node.position.z, 8)) block = true;
      for (const p of crowd) if (p.dodge > 0 && ahead(p.node.position.x, p.node.position.z, 6)) block = true;
      tc.wait = Math.max(0, tc.wait - dt);
      const want = block || tc.wait > 0 ? 0 : tc.cruise;
      tc.speed += (want - tc.speed) * Math.min(1, dt * (want ? 1.2 : 4));
      laneStep(tc, tc.speed * dt, rnd);
      const [nx, nz] = lanePos(tc);
      tc.node.position.set(nx, 0, nz);
      const want2 = heading(tc);
      tc.node.rotation.y += wrap(want2 - tc.node.rotation.y) * Math.min(1, dt * 6);
    }
  }

  function stepCrowd(dt, now) {
    const t0 = now / 1000;
    // The cars that are driven hard: the runner's, the Patrol's and its rookies'.
    const movers = [P.car, patrol, ...(job.drill?.cars || [])].filter((car) => car && Math.abs(car.speed) > 3);
    for (const p of crowd) {
      // A car coming close makes a pedestrian hop aside (and say so).
      const q = pedAt(p);
      for (const car of movers) {
        if (p.dodge > 0) break;
        const dx = q.x - car.x, dz = q.z - car.z;
        const fx = Math.sin(car.yaw), fz = Math.cos(car.yaw);
        const along = dx * fx + dz * fz, across = dx * fz - dz * fx;
        if (along <= -1 || along >= 9 || Math.abs(across) >= 2.6) continue;
        p.dodge = 1;
        const s = across >= 0 ? 1 : -1;
        p.dx = fz * s * 3.2;
        p.dz = -fx * s * 3.2;
        // Only the runner's own driving makes a fuss, and only a hop nearby is heard.
        if (roam && car === P.car) raiseFuss(fussRules.pavement);
        if (car === P.car || Math.hypot(q.x - P.x, q.z - P.z) < 30) api.sfx("boing");
      }
      if (p.dodge > 0) p.dodge = Math.max(0, p.dodge - dt * 0.8);
      else p.t += p.speed * dt;
      const k = p.dodge > 0 ? Math.sin(Math.min(1, (1 - p.dodge) * 3) * Math.PI * 0.5) : 0;
      const back = p.dodge > 0 && p.dodge < 0.4 ? p.dodge / 0.4 : 1;
      p.node.position.set(q.x + p.dx * k * back, p.dodge > 0.6 ? Math.sin((1 - p.dodge) * Math.PI * 2.5) * 0.8 : 0, q.z + p.dz * k * back);
      p.node.rotation.y = q.yaw;
      const r = p.node.userData.rig;
      r?.legs?.forEach((leg, j) => (leg.rotation.x = p.dodge ? -0.4 : Math.sin(t0 * 7 + j * Math.PI) * 0.5));
    }
  }

  function stepPatrol(dt) {
    if (!patrol && fussLevel >= 1 && job.time - herdedAt > 5) {
      // A patrol car comes round the corner, some way off.
      const a = Math.atan2(P.x, P.z) + Math.PI;
      const x = Math.max(-LIMIT + 4, Math.min(LIMIT - 4, P.x + Math.sin(a) * 60));
      const z = Math.max(-LIMIT + 4, Math.min(LIMIT - 4, P.z + Math.cos(a) * 60));
      const node = carMesh(T, "#ffffff", false, true, F.kit.car);
      dyn.add(node);
      patrol = { node, x, z, y: 0, yaw: Math.atan2(P.x - x, P.z - z), speed: 0, slip: 0, meter: 1, air: false };
      api.call(t("The Sheepdog Patrol is coming!"));
      setTimeout(() => api.call(""), 1500);
    }
    if (!patrol) {
      job.time += dt;
      return;
    }
    job.time += dt;
    // It finds its way round the buildings (chaseStep in lowfold-data.js): nobody shakes the Patrol off behind a house.
    const d = chaseStep(patrol, dt, P, { top: (P.car ? P.car.spec.top : RUN) * 0.92, accel: hunt.accel }, ways);
    bump(patrol, 1.2);
    // It pulls up at the bumper of the runner's car, not inside it.
    if (P.car) pullUp(patrol, P.car);
    patrol.node.position.set(patrol.x, 0, patrol.z);
    patrol.node.rotation.y = patrol.yaw;
    const lights = patrol.node.userData.siren;
    // The lamps flash blue and pink in turn (and hold still where motion is reduced).
    if (lights) lights.forEach((l, i) => (l.material.color.set((api.reducedMotion ? !i : Math.sin(job.time * 10 + i * Math.PI) > 0) ? "#4fb4ff" : "#ff5fa8")));
    if ((P.car ? carGap(patrol, P.car) < drill.reach : d < fussRules.catch) && fussLevel > 0) {
      // Herded: a friendly woof, the fuss clears, the car stops.
      fussLevel = 0;
      herdedAt = job.time;
      if (P.car) P.car.speed = 0;
      api.sfx("deny");
      api.call(t("Herded! A friendly woof from the Sheepdog Patrol."));
      setTimeout(() => api.call(""), 2200);
    }
    // Out of sight long enough, the fuss fades.
    if (d > 70) unseen += dt;
    else unseen = 0;
    if (unseen > fussRules.cool) fussLevel = addFuss(fussLevel, -fussRules.decay * dt * 5);
    if (fussLevel <= 0 && (d > 40 || herdedAt === job.time)) {
      patrol.node.removeFromParent();
      patrol = null;
      unseen = 0;
    }
  }

  function stepJob(dt) {
    if (roam) return;
    if (event === "wool-express") {
      const d = doors[job.n];
      target = d;
      const c = P.car;
      const speed = c ? Math.abs(c.speed) : P.moving;
      if (d && Math.hypot(P.x - d[0], P.z - d[1]) < express.drop + 2 && speed < express.dropSpeed) {
        job.n++;
        api.sfx("gate");
        api.call(t("Delivered {n} of {m}", { n: job.n, m: doors.length }));
        setTimeout(() => api.call(""), 900);
        if (job.n === 3) mid();
        const next = doors[job.n];
        if (next) retarget(next[0], next[1], t("Door {n}", { n: job.n + 1 }));
        else targetNode.visible = false;
      }
      if (job.n >= doors.length || job.time >= express.limit) end();
    } else if (event === "lamb-roundup") {
      for (const l of job.lambs) {
        lambStep(l, dt, P, rnd);
        l.node.position.set(l.x, l.caught ? 0 : Math.abs(Math.sin(job.time * 9 + l.x)) * (l.run ? 0.3 : 0), l.z);
        l.node.rotation.y = l.yaw || 0;
        if (l.caught) l.node.visible = false;
      }
      const left = job.lambs.filter((l) => !l.caught);
      if (job.n >= 3) mid();
      let near = null, nd = Infinity;
      for (const l of left) {
        const d = Math.hypot(l.x - P.x, l.z - P.z);
        if (d < nd) (nd = d), (near = l);
      }
      target = near ? [near.x, near.z] : null;
      if (!left.length || job.time >= lambs.limit) end();
    } else if (event === "harbour-sprint") {
      const g = job.gates[job.gate];
      target = g;
      if (Math.hypot(P.x - g[0], P.z - g[1]) < sprint.gate) {
        job.gate++;
        api.sfx("gate");
        if (job.gate >= job.gates.length) {
          job.gate = 0;
          job.lap++;
          if (job.lap < sprint.laps) {
            api.call(t("Lap {n}", { n: job.lap + 1 }));
            setTimeout(() => api.call(""), 900);
            mid();
          }
        }
        const ng = job.gates[job.gate];
        targetNode.position.set(ng[0], 0, ng[1]);
      }
      const mine$ = job.lap * job.L + (job.gate / job.gates.length) * job.L;
      for (const r of job.rivals) {
        if (r.done !== null) continue;
        // Rivals ease off in the corners and keep their own line.
        const here = pathAt(r.s);
        const ahead = pathAt(r.s + 14);
        const corner = Math.abs(wrap(ahead.yaw - here.yaw)) > 0.3;
        r.s += r.v * (corner ? 0.72 : 1) * dt;
        const q = pathAt(r.s);
        const ox = Math.cos(q.yaw) * r.lane, oz = -Math.sin(q.yaw) * r.lane;
        r.node.position.set(q.x + ox, 0, q.z + oz);
        r.node.rotation.y += wrap(q.yaw - r.node.rotation.y) * Math.min(1, dt * 6);
        if (r.s >= sprint.laps * job.L) r.done = job.time;
      }
      job.place = 1 + job.rivals.filter((r) => r.done !== null || r.s > mine$).length;
      if (job.lap >= sprint.laps) {
        job.finished = true;
        end();
      } else if (job.time > 300) end();
    } else if (event === "ridge-stunts") {
      target = null;
      if (job.time >= stunts.limit * 0.5) mid();
      if (job.time >= stunts.limit) end();
    } else if (event === "harbour-drop") {
      const d = job.drop, c = P.car;
      const did = dropStep(d, dt, c ? { x: c.x, z: c.z, speed: c.speed } : null);
      for (const e of did) {
        if (e.got !== undefined) (api.sfx("gate"), api.call(t("{n} of {m} aboard", { n: d.load.length, m: drop.carry })));
        else if (e.lost !== undefined) (api.sfx("deny"), api.call(t("A red van shook a bale loose!")));
        else {
          job.n = d.done;
          api.sfx("win");
          api.call(t("Delivered {n} of {m}", { n: job.n, m: drop.bales.length }));
          mid();
        }
        setTimeout(() => api.call(""), 1100);
      }
      if (did.length || (c && c !== job.carrier)) stow();
      job.vans.forEach((node, k) => {
        const v = d.vans[k];
        node.position.set(v.x, 0, v.z);
        node.rotation.y += wrap(v.yaw - node.rotation.y) * Math.min(1, dt * 6);
      });
      // The guide: the nearest bale still out, or the door with a full load or none left to fetch.
      let near = null, nd = Infinity;
      drop.bales.forEach((b, i) => {
        const far = Math.hypot(b[0] - P.x, b[1] - P.z);
        if (d.bales[i] === "out" && far < nd) (nd = far), (near = b);
      });
      target = d.load.length >= drop.carry || !near ? drop.door : near;
      if (job.n >= drop.bales.length || job.time >= drop.limit) end();
    } else if (event === "loft-run") {
      const stop = job.route.stops[job.n];
      target = stop ? [stop[0], stop[2]] : null;
      job.high = stop ? stop[1] : null;
      if (stop && !P.car && loftAt(stop, P)) {
        job.lights[job.n].userData.light();
        job.n++;
        api.sfx("gate");
        api.call(t("Skein {n} of {m}", { n: job.n, m: job.route.stops.length }));
        setTimeout(() => api.call(""), 900);
        if (job.n === 3) mid();
        const next = job.route.stops[job.n];
        if (next) retarget(next[0], next[2], t("Skylight {n}", { n: job.n + 1 }), next[1]);
        else (targetNode.visible = false), (job.skein.visible = false);
      }
      if (job.n >= job.route.stops.length || job.time >= loft.limit) end();
    } else if (event === "devils-due") {
      const d = job.due, c = P.car;
      const q = dueStep(d, dt);
      job.his.position.set(q.x, 0, q.z);
      job.his.rotation.y += wrap(q.yaw - job.his.rotation.y) * Math.min(1, dt * 8);
      due.vans.forEach((v, k) => {
        job.rounds[k] += v.v * dt;
        const at = vanAt(v, job.rounds[k]), node = job.vans[k];
        node.position.set(at.x, 0, at.z);
        node.rotation.y += wrap(at.yaw - node.rotation.y) * Math.min(1, dt * 6);
      });
      target = [q.x, q.z];
      job.gap = Math.hypot(q.x - P.x, q.z - P.z);
      if (c && job.gap < due.reach && dueTag(d)) {
        job.n = d.pages;
        flutter(q.x, q.z, q.yaw);
        api.sfx(d.pages >= due.pages ? "win" : "gate");
        api.call(t("Page {n} of {m}!", { n: d.pages, m: due.pages }));
        setTimeout(() => api.call(""), 1100);
        if (d.pages === 2) mid();
        // The clock stops with the last page; his van rolls to a stop.
        if (d.pages >= due.pages) job.caught = job.time;
      }
      if (c && dueBump(d, q, c)) (P.x = c.x), (P.z = c.z);
      if (job.caught !== undefined ? d.v < 1 || job.time - job.caught > 1.6 : d.s >= due.run) end();
    } else if (event === "flock-taxi") {
      const s = job.taxi, c = P.car;
      target = taxiGoal(s);
      // A fare is set down by the cab it rides in, not by another car the runner has borrowed.
      for (const e of taxiStep(s, dt, c && (!s.aboard || c === job.cab) ? c : null)) e.pick !== undefined ? board(c) : setDown();
      if (s.n >= taxi.fares.length || taxiTime(s, job.time) >= taxi.limit) end();
    } else if (event === "runaround") {
      const s = job.drill, c = P.car;
      target = null;
      for (const e of drillStep(s, dt, job.time, c, c.spec, ways)) {
        if (e.join !== undefined) {
          rookieCar(s.cars[e.join]);
          api.sfx("tick");
          api.call(t("Rookie {n} joins the drill!", { n: e.join + 1 }));
          setTimeout(() => api.call(""), 1300);
        } else {
          // Herded: a friendly woof, the car stops, and a hundred points are gone.
          c.speed = 0;
          job.n = s.herds;
          job.score = drillPoints(s.herds);
          api.sfx("deny");
          api.call(t("Herded by rookie {n}! −{p} points", { n: e.herd + 1, p: drill.each }));
          setTimeout(() => api.call(""), 1600);
        }
      }
      s.cars.forEach((r, k) => {
        // Lamp posts, trees and whoever stands on the pavement turn a rookie aside too.
        bump(r, 1.2);
        bump(r, 1.3, folk);
        const node = job.rookies[k];
        node.position.set(r.x, 0, r.z);
        node.rotation.y = r.yaw;
      });
      job.near = Math.min(...s.cars.map((r) => Math.hypot(r.x - c.x, r.z - c.z)));
      // With the second rookie in, the Inspector has a word over the radio.
      if (job.time >= drill.rookies[1].at + 6) mid();
      if (job.time >= drill.limit) end();
    }
  }

  function end() {
    if (job.over) return;
    job.over = true;
    if (P.car) P.car.boosting = false;
    const resume = { event: "roam", label: t("Back to the streets"), opts: { from: { x: P.x, z: P.z, yaw: P.yaw, car: P.car?.kind === "own" ? "own" : null } } };
    let r;
    if (event === "wool-express") {
      const tier = expressTier(job.n, job.time);
      r = {
        tier,
        score: job.n,
        time: Math.round(job.time * 1000),
        headline: t("{n} of {m} parcels", { n: job.n, m: doors.length }) + " · " + job.time.toFixed(1) + " s",
        targets: t("All five for bronze, under {s} s for silver, under {g} s for gold.", { s: express.silver, g: express.gold }),
        lines: [[t("Time"), job.time.toFixed(1) + " s"]],
      };
    } else if (event === "lamb-roundup") {
      r = {
        tier: lambTier(job.n, job.time),
        score: job.n,
        time: Math.round(job.time * 1000),
        headline: t("{n} of {m} lambs", { n: job.n, m: job.lambs.length }) + " · " + job.time.toFixed(1) + " s",
        targets: t("Four lambs for bronze, all six for silver, all six under {g} s for gold.", { g: lambs.gold }),
        lines: [[t("Time"), job.time.toFixed(1) + " s"]],
      };
    } else if (event === "harbour-sprint") {
      const place = job.finished ? job.place : 4;
      r = {
        tier: sprintTier(place, !!job.finished),
        score: Math.max(0, 5 - place),
        time: Math.round(job.time * 1000),
        headline: job.finished ? t("Finished {n} of 4", { n: place }) + " · " + job.time.toFixed(1) + " s" : t("Out of time"),
        targets: t("Third for bronze, second for silver, first for gold."),
        lines: [[t("Time"), job.time.toFixed(1) + " s"], [t("Place"), String(place)]],
      };
    } else if (event === "harbour-drop") {
      r = {
        tier: dropTier(job.n, job.time),
        score: job.n,
        time: Math.round(job.time * 1000),
        headline: t("{n} of {m} bales", { n: job.n, m: drop.bales.length }) + " · " + job.time.toFixed(1) + " s",
        targets: t("All six bales for bronze, under {s} s for silver, under {g} s for gold.", { s: drop.silver, g: drop.gold }),
        lines: [[t("Time"), job.time.toFixed(1) + " s"]],
      };
    } else if (event === "loft-run") {
      r = {
        tier: loftTier(job.n, job.time),
        score: job.n,
        time: Math.round(job.time * 1000),
        headline: t("{n} of {m} skeins", { n: job.n, m: job.route.stops.length }) + " · " + job.time.toFixed(1) + " s",
        targets: t("All six skeins for bronze, under {s} s for silver, under {g} s for gold.", { s: loft.silver, g: loft.gold }),
        lines: [[t("Time"), job.time.toFixed(1) + " s"]],
      };
    } else if (event === "flock-taxi") {
      const s = job.taxi, time = taxiTime(s, job.time);
      r = {
        tier: taxiTier(s.n, time),
        score: s.n,
        time: Math.round(time * 1000),
        headline: t("{n} of {m} fares", { n: s.n, m: taxi.fares.length }) + " · " + time.toFixed(1) + " s",
        targets: t("All six fares for bronze, under {s} s for silver, under {g} s for gold.", { s: taxi.silver, g: taxi.gold }),
        lines: [[t("Time"), job.time.toFixed(1) + " s"], [t("Dropped stitches"), s.jolts ? `${s.jolts} · +${s.jolts * taxi.jolt} s` : "0"]],
      };
    } else if (event === "devils-due") {
      const time = job.caught ?? job.time;
      const pages = t("{n} of {m} pages", { n: job.n, m: due.pages });
      r = {
        tier: dueTier(job.n, time),
        score: job.n,
        time: Math.round(time * 1000),
        headline: job.caught !== undefined ? pages + " · " + time.toFixed(1) + " s" : t("He made his boat") + " · " + pages,
        targets: t("All four pages for bronze, under {s} s for silver, under {g} s for gold.", { s: due.silver, g: due.gold }),
        lines: [[t("Time"), time.toFixed(1) + " s"]],
      };
    } else if (event === "runaround") {
      const herds = job.drill.herds, points = drillPoints(herds);
      r = {
        tier: drillTier(herds, job.time),
        score: points,
        headline: t("{n} pts", { n: points }),
        targets: t("{b} points for bronze, {s} for silver, {g} for gold.", { b: drill.bronze, s: drill.silver, g: drill.gold }),
        lines: [[t("Times herded"), String(herds)]],
      };
    } else {
      r = {
        tier: stuntTier(job.score),
        score: job.score,
        headline: t("{n} pts", { n: job.score }),
        targets: t("{b} points for bronze, {s} for silver, {g} for gold.", { b: stunts.bronze, s: stunts.silver, g: stunts.gold }),
        lines: [[t("Jumps"), String(job.n)]],
      };
    }
    // What the job's giver makes of the run.
    const v = verdict(event, r.tier);
    setTimeout(() => api.finish({ ...r, resume, quote: v ? [v[0], t(v[1])] : null }), 600);
  }

  // ---- Drawing -----------------------------------------------------------------
  function pose(dt, now) {
    const s = now / 1000;
    for (const c of cars) {
      c.node.position.set(c.x, c.y, c.z);
      c.node.rotation.set(c.air ? -Math.max(-0.4, Math.min(0.4, c.vy * 0.03)) : 0, c.yaw + c.slip * 0.4, 0);
      const wheels = c.node.userData.wheels;
      if (wheels) for (const w of wheels) w.rotation.x += c.speed * dt * 2.2;
      // Boosting, the car trails the pilot's own rocket trail.
      const lit = P.car === c && !!c.boosting;
      for (const fl of c.node.userData.flames || []) {
        fl.visible = lit;
        if (lit) fl.scale.z = 0.75 + Math.random() * 0.5;
      }
    }
    sheep.position.set(P.x, P.y, P.z);
    sheep.rotation.y = P.yaw;
    if (!P.car) {
      const k = Math.min(1, P.moving / RUN);
      P.walkT += dt * (4 + P.moving * 1.2);
      rig.legs?.forEach((leg, j) => (leg.rotation.x = P.grounded ? Math.sin(P.walkT + (j % 2 ? Math.PI : 0) + (j > 1 ? Math.PI : 0)) * 0.7 * k : -0.4));
      if (rig.body) rig.body.position.y = P.grounded ? Math.abs(Math.sin(P.walkT)) * 0.08 * k : 0;
      // A pilot with a tail of its own (Sheep Devil, once worn) flicks it in step.
      swishTail(rig, s, P.walkT, P.grounded ? P.moving : 0, api.reducedMotion);
      rig.flames?.forEach((fl) => {
        fl.visible = P.thrust;
        fl.scale.y = 0.8 + Math.random() * 0.4;
      });
    }
    for (const [k, b] of bellNodes.entries()) if (b) (b.rotation.y = s * 1.6 + k), (b.position.y = bellList[k][1] + Math.sin(s * 2 + k) * 0.2);
    for (const f of folk) {
      const dx = P.x - f.x, dz = P.z - f.z, d = Math.hypot(dx, dz);
      // Within a few steps they turn to face the runner; otherwise they mind the street.
      const want = d < 14 ? Math.atan2(dx, dz) : f.who === "devil" ? Math.PI : 0;
      f.yaw += wrap(want - f.yaw) * Math.min(1, dt * 4);
      f.node.rotation.y = f.yaw;
      if (f.hung !== !!f.node.userData.placeholder) hang(f);
      const rig$ = f.node.userData.rig;
      if (rig$?.body) rig$.body.position.y = Math.abs(Math.sin(s * 1.7 + f.x)) * 0.03;
      // Sheep Devil's tail sways as he keeps watch (models.js; no other pilot has one).
      swishTail(rig$, s + f.x, 0, 0, api.reducedMotion);
      if (f.who === "devil" && roam && d < 7 && s - tauntAt > 9) {
        tauntAt = s;
        say("devil", api.pilot === "devil" ? twin : tale.done ? grumble : taunts[tauntN++ % taunts.length]);
      }
    }
    // A universe's own model can arrive after its pilot has sat down: seat it
    // again, by the shape it has now.
    if (P.car && reshaped(driver)) seat(P.car);
    if (job.taxi?.aboard && job.fare && reshaped(job.fare.node)) sit(job.fare.node, job.cab, -BENCH, 0.58);
    if (job.boss && reshaped(job.boss)) sit(job.boss, { node: job.boss.parent }, 0, 0.62);
    // Flock Taxi: the fare at the kerb hops as the cab comes near. One just set
    // down waves the cab off, and is gone once the cab is streets away.
    if (job.fare && !job.taxi.aboard) job.fare.node.position.y = Math.hypot(P.x - job.fare.from[0], P.z - job.fare.from[1]) < 30 ? Math.abs(Math.sin(s * 7)) * 0.22 : 0;
    if (job.left?.length) {
      for (const l of job.left) {
        l.node.position.y = job.time < l.until ? Math.abs(Math.sin(s * 7)) * 0.2 : 0;
        l.far = Math.hypot(P.x - l.x, P.z - l.z) > 70;
        if (l.far) (l.node.removeFromParent(), release(l.node));
      }
      job.left = job.left.filter((l) => !l.far);
    }
    if (job.sheets) {
      for (const sh of job.sheets) {
        sh.life -= dt;
        // Paper: it flies up, then drifts down slowly and lies on the road.
        sh.vy -= 7 * dt;
        const n = sh.node.position;
        n.set(n.x + sh.vx * dt, Math.max(0.06, n.y + Math.max(sh.vy, -1.6) * dt), n.z + sh.vz * dt);
        if (n.y > 0.07) (sh.node.rotation.x += sh.spin * dt), (sh.node.rotation.z += sh.spin * 0.6 * dt);
        else (sh.node.rotation.x = -Math.PI / 2), (sh.vx = sh.vz = 0);
        if (sh.life <= 0) sh.node.removeFromParent();
      }
      job.sheets = job.sheets.filter((sh) => sh.life > 0);
    }
    if (job.skein) job.skein.rotation.y = s * 2;
    // The rookies' lamps flash blue and pink in turn (and hold still where motion is reduced).
    for (const node of job.rookies || []) node.userData.siren.forEach((l, k) => l.material.color.set((api.reducedMotion ? !k : Math.sin(s * 10 + k * Math.PI) > 0) ? "#4fb4ff" : "#ff5fa8"));
    lift.children[1].material.opacity = 0.14 + Math.sin(s * 2) * 0.05;
    for (const m of lifeMarks) m.node.children[0].rotation.z = s;
    if (targetNode) targetNode.children[0].rotation.z = s * 2;
    api.engine.followShadow(new T.Vector3(P.x, P.y, P.z));
  }

  function follow(dt) {
    const c = P.car;
    const yaw = c ? c.yaw : P.yaw;
    const moving = c ? Math.abs(c.speed) > 1 : P.moving > 0.5;
    if (moving || c) camYaw += wrap(yaw - camYaw) * Math.min(1, dt * (c ? 3 : 1.6));
    const dist = (c ? 9.5 : 6.5) * (far ? 1.7 : 1), up = (c ? 4.2 : 3.2) * (far ? 1.8 : 1);
    const want = new T.Vector3(P.x - Math.sin(camYaw) * dist, P.y + up, P.z - Math.cos(camYaw) * dist);
    // Keep the camera out of buildings: pull it in toward the player.
    for (let k = 0; k < 6; k++) {
      const top = floorAt(lots, want.x, want.z, 999, roof);
      if (want.y > top + 0.5) break;
      want.lerp(new T.Vector3(P.x, P.y + up, P.z), 0.3);
    }
    cam.lerp(want, api.reducedMotion ? 1 : Math.min(1, dt * 5));
    camera.position.copy(cam);
    camera.lookAt(P.x, P.y + 1.4, P.z);
  }

  function hud(dt) {
    const q = quarterAt(P.x, P.z);
    if (q !== place) {
      place = q;
      if (roam) api.title("Lowfold", t(quarters[q].name));
    }
    const paws = fussLevel > 0 ? "●".repeat(Math.ceil(fussLevel)) + "○".repeat(fussRules.max - Math.ceil(fussLevel)) : "";
    const speed = P.car ? [t("Speed"), Math.round(Math.abs(P.car.speed) * 3.6) + " km/h"] : null;
    if (roam) {
      api.stats([speed, [t("Golden Bells"), found.size + "/" + bellList.length], paws ? [t("Fuss"), paws, "hot"] : null]);
      api.bar(P.car ? P.car.meter : P.fuel / FUEL);
    } else if (event === "wool-express") {
      api.stats([[t("Parcels"), job.n + "/" + doors.length], [t("Time left"), Math.max(0, express.limit - job.time).toFixed(1), express.limit - job.time < 15 ? "hot" : ""], speed]);
      api.bar(P.car ? P.car.meter : P.fuel / FUEL);
    } else if (event === "lamb-roundup") {
      api.stats([[t("Lambs"), job.n + "/" + job.lambs.length], [t("Time left"), Math.max(0, lambs.limit - job.time).toFixed(1), lambs.limit - job.time < 15 ? "hot" : ""]]);
      api.bar(P.fuel / FUEL);
    } else if (event === "harbour-sprint") {
      api.stats([[t("Lap"), Math.min(sprint.laps, job.lap + 1) + "/" + sprint.laps], [t("Place"), String(job.place || 4)], speed]);
      api.bar(P.car ? P.car.meter : 0);
    } else if (event === "harbour-drop") {
      api.stats([[t("Bales"), job.n + "/" + drop.bales.length], [t("Aboard"), job.drop.load.length + "/" + drop.carry], [t("Time left"), Math.max(0, drop.limit - job.time).toFixed(1), drop.limit - job.time < 20 ? "hot" : ""], speed]);
      api.bar(P.car ? P.car.meter : P.fuel / FUEL);
    } else if (event === "loft-run") {
      api.stats([[t("Skeins"), job.n + "/" + job.route.stops.length], [t("Time left"), Math.max(0, loft.limit - job.time).toFixed(1), loft.limit - job.time < 15 ? "hot" : ""], speed]);
      api.bar(P.car ? P.car.meter : P.fuel / FUEL);
    } else if (event === "devils-due") {
      const left = Math.max(0, due.run - job.due.s);
      api.stats([[t("Pages"), job.n + "/" + due.pages], [t("His boat"), Math.round(left) + " m", left < 350 ? "hot" : ""], speed]);
      api.bar(P.car ? P.car.meter : P.fuel / FUEL);
    } else if (event === "flock-taxi") {
      const left = Math.max(0, taxi.limit - taxiTime(job.taxi, job.time));
      api.stats([[t("Fares"), job.n + "/" + taxi.fares.length], [t("Aboard"), job.taxi.aboard ? cast[job.fare.who].name : "–"], [t("Time left"), left.toFixed(1), left < 20 ? "hot" : ""], speed]);
      api.bar(P.car ? P.car.meter : P.fuel / FUEL);
    } else if (event === "runaround") {
      const left = Math.max(0, drill.limit - job.time), near = job.near ?? drill.tail;
      api.stats([[t("Points"), String(job.score)], [t("Time left"), left.toFixed(1), left < 10 ? "hot" : ""], [t("Nearest rookie"), Math.round(near) + " m", near < 15 ? "hot" : ""], speed]);
      api.bar(P.car ? P.car.meter : 0);
    } else {
      api.stats([[t("Points"), String(job.score)], [t("Time left"), Math.max(0, stunts.limit - job.time).toFixed(1), stunts.limit - job.time < 10 ? "hot" : ""], speed]);
      api.bar(P.car ? P.car.meter : 0);
    }
    // Where to go: an arrow relative to the camera, and the distance. A worn
    // chime picks up a Golden Bell close by and the guide points at it instead.
    const bell = roam && !target ? nearBell() : -1;
    if (bell !== chimed) {
      chimed = bell;
      if (bell >= 0) api.sfx("tick");
    }
    const goal = bell >= 0 ? [bellList[bell][0], bellList[bell][2]] : target || (roam ? nearestMarker() : null);
    if (goal) {
      const dx = goal[0] - P.x, dz = goal[1] - P.z;
      const rel = wrap(Math.atan2(dx, dz) - camYaw);
      const k = Math.round((rel * 4) / Math.PI);
      const what = bell >= 0 ? t("Golden Bell") + (bellList[bell][1] > P.y + 3 ? " ▲" : "") : roam && !target ? goalName : "";
      // A goal on a roof: up or down from here.
      const rise = bell < 0 && target && job.high != null ? (job.high > P.y + 3 ? " ▲" : job.high < P.y - 3 ? " ▼" : "") : "";
      api.hint(["↑", "↖", "←", "↙", "↓", "↘", "→", "↗"][(k + 8) % 8] + " " + Math.round(Math.hypot(dx, dz)) + " m" + rise + (what ? " · " + what : ""));
    } else api.hint("");
    // Prompts near things to use.
    if (roam && !P.car) {
      const m = lifeMarks.find((m) => Math.hypot(P.x - m.at[0], P.z - m.at[1]) < 3);
      if (m) api.hint(t("E · {job}", { job: t(eventText[m.event]) }));
      else if (Math.hypot(P.x - places.pad[0], P.z - places.pad[1]) < 3.2) api.hint(t("E · Ride the Groundlift up to the sky"));
      else if (nearCar()) api.hint(t("E · Get in"));
    }
    mapT -= dt;
    if (mapT <= 0) (mapT = 0.1), drawMap(goal);
  }
  let goalName = "";
  // The nearest Golden Bell not yet found, within the chime's reach, or -1.
  function nearBell() {
    let best = -1, bd = perk.chime;
    if (bd > 0)
      bellList.forEach((b, k) => {
        const d = Math.hypot(b[0] - P.x, b[1] - P.y, b[2] - P.z);
        if (!found.has(k) && d < bd) (bd = d), (best = k);
      });
    return best;
  }
  function nearestMarker() {
    let best = null, bd = Infinity;
    // The story's next job comes first; with the story told, the nearest job.
    const lead = tale.next ? lifeMarks.find((m) => m.event === tale.next.job) : null;
    for (const m of lead ? [lead] : lifeMarks) {
      const d = Math.hypot(m.at[0] - P.x, m.at[1] - P.z);
      if (d < bd && d > 6) (bd = d), (best = m);
    }
    goalName = best ? t(best.name) : "";
    return best ? best.at : null;
  }
  function drawMap(goal) {
    const S = 240 / (2 * (LIMIT + 6));
    const mx = (x) => 120 + x * S, mz = (z) => 120 + z * S;
    map.clearRect(0, 0, 240, 240);
    map.fillStyle = "rgba(30,20,70,.55)";
    map.fillRect(0, 0, 240, 240);
    map.fillStyle = "rgba(60,140,220,.6)";
    map.fillRect(0, mz(SHORE), 240, 240);
    map.strokeStyle = "rgba(255,255,255,.45)";
    map.lineWidth = ROAD * S;
    map.beginPath();
    for (let k = 0; k <= BLOCKS; k++) {
      map.moveTo(mx(line(k)), mz(-HALF));
      map.lineTo(mx(line(k)), mz(HALF));
      map.moveTo(mx(-HALF), mz(line(k)));
      map.lineTo(mx(HALF), mz(line(k)));
    }
    map.stroke();
    const dot = (x, z, c, r) => {
      map.fillStyle = c;
      map.beginPath();
      map.arc(mx(x), mz(z), r, 0, Math.PI * 2);
      map.fill();
    };
    dot(places.pad[0], places.pad[1], "#7ef9ff", 4);
    dot(spots.mill.x, spots.mill.z, BRIMSTONE, 3.5);
    for (const m of lifeMarks) dot(m.at[0], m.at[1], "#ffd23f", 4);
    if (job.rivals) for (const r of job.rivals) dot(r.node.position.x, r.node.position.z, "#ffffff", 3);
    if (job.drop) drop.bales.forEach((b, i) => job.drop.bales[i] === "out" && dot(b[0], b[1], "#fff1b8", 3));
    if (job.vans) for (const van of job.vans) dot(van.position.x, van.position.z, BRIMSTONE, 3.5);
    if (job.due) dot(spots.pier[0], spots.pier[1] + 9, "#ffffff", 3);
    if (patrol) dot(patrol.x, patrol.z, "#4fb4ff", 4);
    if (job.drill) for (const r of job.drill.cars) dot(r.x, r.z, "#4fb4ff", 4);
    if (goal) dot(goal[0], goal[1], "#ff5fa8", 5);
    // The player: an arrow.
    map.save();
    map.translate(mx(P.x), mz(P.z));
    map.rotate(-(P.car ? P.car.yaw : P.yaw) + Math.PI);
    map.fillStyle = "#ffffff";
    map.beginPath();
    map.moveTo(0, -7);
    map.lineTo(5, 5);
    map.lineTo(-5, 5);
    map.closePath();
    map.fill();
    map.restore();
  }

  if (roam) api.title("Lowfold", t(quarters[quarterAt(P.x, P.z)].name));
  if (roam && !from) {
    api.call(t("Welcome to Lowfold"));
    setTimeout(() => api.call(""), 2000);
    // Where the story stands: a newcomer hears from Flint, a runner sees what is next.
    setTimeout(() => {
      if (gone) return;
      if (tale.count <= 1) say("flint", hello, 7000);
      else if (tale.next) api.toast(`<b>${api.esc(t(taleTitle))} · ${api.esc(t(tale.next.title))}</b><small>${api.esc(t(tale.next.goal))}</small>`, { ms: 6000 });
    }, 2200);
  }
  return self;
}

// ---- Meshes ----------------------------------------------------------------------
function mat(T, color, o = {}) {
  return new T.MeshStandardMaterial({ color, roughness: o.rough ?? 0.75, metalness: o.metal ?? 0, emissive: o.glow ? new T.Color(o.glow) : new T.Color(0), emissiveIntensity: o.glowI ?? 1 });
}
const boxGeo = (T) => {
  const g = new T.BoxGeometry(1, 1, 1);
  g.translate(0, 0.5, 0);
  return g;
};

// A soft pool of light for under a car: bright in the middle, gone at the rim.
let poolTex = null, poolPlane = null;
function poolMap(T) {
  if (poolTex) return poolTex;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  const fade = g.createRadialGradient(32, 32, 6, 32, 32, 32);
  fade.addColorStop(0, "rgba(255,255,255,1)");
  fade.addColorStop(0.6, "rgba(255,255,255,0.6)");
  fade.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = fade;
  g.fillRect(0, 0, 64, 64);
  poolTex = new T.CanvasTexture(c);
  return poolTex;
}
function poolGeo(T) {
  if (!poolPlane) (poolPlane = new T.PlaneGeometry(1, 1)), poolPlane.rotateX(-Math.PI / 2);
  return poolPlane;
}

// How a garage finish reads on the body: [roughness, metalness].
const FINISH = { gloss: [0.28, 0.2], satin: [0.62, 0.08], chrome: [0.16, 0.62] };
const GLOW = { off: 0, soft: 0.32, neon: 0.7 };
const RIDE = { low: -0.05, standard: 0, high: 0.07 };
const HUB = { star: 0.2, turbine: 0.24, mesh: 0.27, disc: 0.31 };

/**
 * A small arcade car: body, cabin, wheels, lamps. Patrol cars get a siren.
 * Each universe builds its cars its own way (the flavour's kit.car): a glide
 * car with an under-glow, a round bubble car, a tall wagon or a pickup with a
 * wool bale. The size on the road is the same for all four.
 *
 * `own.look` dresses the car as the player's garage build (carLook in
 * lowfold-data.js): the paint's finish, graphics in the accent colour, the
 * aero kit, the wing, hub caps, ride height, under-glow, glass tint and lamp
 * colour, on whatever kind of car the universe drives. `own.flame` gives it a boost flame
 * in that colour, shown by the game while the car boosts.
 */
export function carMesh(T, paint, hop = false, patrol = false, style = "glide", own = {}) {
  const g = new T.Group();
  // Everything that rides on the springs; the wheels and the glow stay on the road.
  const hull = new T.Group();
  g.add(hull);
  const add = (geo, m, x, y, z, sx, sy, sz, to = hull) => {
    const o = new T.Mesh(geo, m);
    o.position.set(x, y, z);
    o.scale.set(sx, sy, sz);
    o.castShadow = true;
    to.add(o);
    return o;
  };
  const look = own.look || null;
  const b = boxGeo(T);
  const [rough, metal] = look ? FINISH[look.finish] : [0.35, 0.2];
  const body = mat(T, paint, { rough, metal });
  const pane = look ? look.glassColour : "#bfe6ff";
  const glass = mat(T, pane, { rough: 0.1, metal: 0.3 });
  // Clear glass for the cabins a driver sits inside.
  const clear = mat(T, pane, { rough: 0.1, metal: 0.3 });
  clear.transparent = true;
  clear.opacity = 0.5;
  clear.depthWrite = false;
  const wood = mat(T, "#6b4a32", { rough: 0.9 });
  const lamp = look ? look.lampColour : "#fff6c8";
  const lampF = mat(T, lamp, { glow: lamp, glowI: 0.8 });
  const lampR = mat(T, "#ff5b5b", { glow: "#ff3b3b", glowI: 0.6 });
  // Where the driver sits (z), how high the bench is (a seated sheep's hooves:
  // head and shoulders show over the body where the cabin is clear or open),
  // how high the cabin's ceiling and the roof's top are (lowfold-data's `cabs`,
  // for the cabins a pilot is seen in); the flanks (width, bottom, height,
  // length) and the deck a wing stands on (y, z).
  let seat = -0.25, bench = 0.35, ceiling = 1.42, top = 1.48, wheel = 1, wheelW = 1;
  let flank = [2.0, 0.32, 0.62, 4.1], deck = [0.94, -1.72];
  if (style === "bubble") {
    add(b, body, 0, 0.3, 0, 2.0, 0.72, 3.8);
    add(new T.SphereGeometry(1, 18, 12), clear, 0, 1.0, -0.2, 0.92, 0.78, 1.25).castShadow = false;
    for (const sx of [-1, 1]) add(new T.SphereGeometry(0.24, 12, 10), lampF, sx * 0.62, 0.72, 1.86, 1, 1, 0.6);
    add(b, lampR, 0, 0.6, -1.92, 1.5, 0.16, 0.06);
    seat = -0.2;
    ({ bench, ceiling, top } = cabs.bubble);
    wheel = 1.28;
    wheelW = 1.2;
    flank = [2.0, 0.3, 0.72, 3.8];
    deck = [1.02, -1.66];
  } else if (style === "wagon") {
    // An open wagon under a wooden canopy on four posts.
    add(b, body, 0, 0.36, 0, 1.9, 0.5, 4.0);
    add(b, body, 0, 0.86, -0.35, 1.8, 0.5, 2.5);
    add(b, wood, 0, 0.3, 0, 2.06, 0.12, 4.1);
    for (const [px, pz] of [[-0.82, 0.8], [0.82, 0.8], [-0.82, -1.5], [0.82, -1.5]]) add(b, wood, px, 1.36, pz, 0.1, 0.56, 0.1);
    add(b, wood, 0, 1.9, -0.35, 1.95, 0.1, 2.75);
    add(b, clear, 0, 1.36, 0.86, 1.6, 0.5, 0.05).castShadow = false;
    add(b, lampF, 0, 0.62, 2.01, 1.3, 0.2, 0.06);
    add(b, lampR, 0, 0.6, -2.01, 1.4, 0.14, 0.06);
    seat = -0.35;
    ({ bench, ceiling, top } = cabs.wagon);
    wheel = 1.18;
    wheelW = 0.6;
    flank = [1.9, 0.42, 0.44, 4.0];
    deck = [2.0, -1.5];
  } else if (style === "pickup") {
    add(b, body, 0, 0.34, 0, 2.0, 0.6, 4.3);
    add(b, clear, 0, 0.94, 0.45, 1.86, 0.78, 1.5).castShadow = false;
    add(b, body, 0, 1.72, 0.45, 1.92, 0.1, 1.56);
    // The bed's sides and its load: a bale of wool.
    for (const sx of [-1, 1]) add(b, body, sx * 0.93, 0.94, -1.2, 0.14, 0.32, 1.8);
    add(b, body, 0, 0.94, -2.08, 2.0, 0.32, 0.14);
    add(new T.IcosahedronGeometry(1, 1), mat(T, "#f4efe4", { rough: 1 }), 0, 1.3, -1.15, 0.78, 0.5, 0.72);
    add(b, lampF, 0, 0.6, 2.16, 1.6, 0.16, 0.06);
    add(b, lampR, 0, 0.6, -2.16, 1.6, 0.14, 0.06);
    seat = 0.45;
    ({ bench, ceiling, top } = cabs.pickup);
    wheel = 1.1;
    flank = [2.0, 0.34, 0.6, 4.3];
    deck = [1.26, -2.08];
  } else {
    add(b, body, 0, 0.32, 0, 2.0, 0.62, 4.1);
    // A car the player drives has clear glass, so the pilot at the wheel can be seen.
    if (own.driven) {
      add(b, clear, 0, 0.92, -0.25, 1.7, 0.55, 2.0).castShadow = false;
      add(b, body, 0, 1.45, -0.25, 1.74, 0.06, 2.04);
      ({ bench, ceiling, top } = cabs.glide);
    } else add(b, glass, 0, 0.92, -0.25, 1.7, 0.55, 2.0);
    add(b, lampF, 0, 0.55, 2.06, 1.6, 0.16, 0.06);
    add(b, lampR, 0, 0.55, -2.06, 1.6, 0.14, 0.06);
  }
  // The pool of light on the road beneath the car: the glide car's own, or
  // the player's under-glow in their colour.
  const pool = look ? GLOW[look.glow] : style === "glide" ? 0.6 : 0;
  if (pool) add(poolGeo(T), new T.MeshBasicMaterial({ map: poolMap(T), color: look ? look.glowColour : "#7ef9ff", transparent: true, opacity: pool, depthWrite: false, blending: T.AdditiveBlending }), 0, 0.05, 0, 3.4, 1, 5.8, g).castShadow = false;
  if (hop) add(b, mat(T, "#2a2550"), 0, top, seat, 0.9, 0.22, 0.5);
  const wg = new T.CylinderGeometry(0.38, 0.38, 0.3, 14);
  wg.rotateZ(Math.PI / 2);
  const wm = mat(T, "#1f1b2e");
  const wheels = [];
  for (const [x, z] of [[-1, 1.35], [1, 1.35], [-1, -1.35], [1, -1.35]]) wheels.push(add(wg, wm, x, 0.38 * wheel, z, wheelW, wheel, wheel, g));
  if (look) {
    const [fw, fy, fh, fl] = flank;
    const accent = mat(T, look.accent, { rough: 0.4, metal: 0.1 });
    const steel = mat(T, look.metal, { rough: 0.3, metal: 0.7 });
    // Graphics: stripes along both flanks in the accent colour.
    const bands = { clean: [], twin: [[0.5, 0.09, 0, 0.92], [0.74, 0.09, 0, 0.92]], offset: [[0.42, 0.3, 0, 1]], circuit: [-2, -1, 0, 1, 2].map((k) => [0.38, 0.34, k * 0.2, 0.11]) }[look.graphics];
    for (const sx of [-1, 1]) for (const [at, h, z, len] of bands) add(b, accent, sx * (fw / 2 + 0.006), fy + fh * at, z * fl, 0.02, fh * h, fl * len).castShadow = false;
    // The wing on the tail (or on the canopy, or over the tailgate).
    const [wy, wz] = deck;
    if (look.wing === "lip") add(b, body, 0, wy, wz, 1.7, 0.1, 0.32);
    else if (look.wing === "track") {
      for (const sx of [-1, 1]) add(b, steel, sx * 0.62, wy, wz, 0.08, 0.4, 0.1);
      add(b, body, 0, wy + 0.4, wz, 1.9, 0.07, 0.44);
      for (const sx of [-1, 1]) add(b, accent, sx * 0.96, wy + 0.3, wz, 0.05, 0.26, 0.5);
    } else if (look.wing === "split")
      for (const sx of [-1, 1]) {
        add(b, steel, sx * 0.55, wy, wz, 0.08, 0.28, 0.1);
        add(b, body, sx * 0.55, wy + 0.28, wz, 0.78, 0.07, 0.4);
        add(b, accent, sx * 0.94, wy + 0.2, wz, 0.05, 0.22, 0.44);
      }
    // The aero kit: sills along the flanks, and flares over the wheels when wide.
    const sill = { stock: 0, sport: 0.09, wide: 0.16 }[look.aero];
    if (sill)
      for (const sx of [-1, 1]) {
        add(b, body, sx * (fw / 2 + sill / 2), fy, 0, sill, 0.16, fl * 0.44);
        if (look.aero === "wide") for (const z of [1.35, -1.35]) add(b, body, sx * (fw / 2 + 0.07), fy + fh - 0.12, z, 0.14, 0.12, 1.1);
      }
    // Hub caps in the build's metal, as wide as the wheel style.
    const hub = new T.CylinderGeometry(HUB[look.wheels], HUB[look.wheels], 0.34, 12);
    hub.rotateZ(Math.PI / 2);
    for (const w of wheels) w.add(new T.Mesh(hub, steel));
    hull.position.y = RIDE[look.ride];
  }
  if (own.flame) {
    // Two flames at the tail for the boost, lit by the game.
    const fg = new T.ConeGeometry(0.2, 1.3, 10);
    fg.rotateX(-Math.PI / 2);
    fg.translate(0, 0, -0.65);
    const fm = new T.MeshBasicMaterial({ color: own.flame, transparent: true, opacity: 0.9, depthWrite: false });
    g.userData.flames = [-0.5, 0.5].map((x) => {
      const fl = add(fg, fm, x, 0.5, -flank[3] / 2, 1, 1, 1, g);
      fl.castShadow = false;
      fl.visible = false;
      return fl;
    });
  }
  g.userData.wheels = wheels;
  g.userData.seat = seat;
  g.userData.bench = bench;
  g.userData.ceiling = ceiling;
  g.userData.top = top;
  g.userData.style = style;
  g.userData.look = look;
  if (patrol) {
    // The lamps sit on the roof, where the street can see them flash.
    const y = top;
    const siren = [add(b, new T.MeshBasicMaterial({ color: "#4fb4ff" }), -0.35, y, seat + 0.05, 0.5, 0.18, 0.3), add(b, new T.MeshBasicMaterial({ color: "#ff5fa8" }), 0.35, y, seat + 0.05, 0.5, 0.18, 0.3)];
    g.userData.siren = siren;
    // The patrol's driver: a friendly sheepdog.
    const head = new T.Mesh(new T.SphereGeometry(0.32, 14, 10), mat(T, "#6b4a2b"));
    head.position.set(0, 1.25, seat + 0.35);
    g.add(head);
    for (const s of [-1, 1]) {
      const ear = new T.Mesh(new T.SphereGeometry(0.13, 8, 6), mat(T, "#2b1d12"));
      ear.scale.set(0.6, 1.4, 0.6);
      ear.position.set(s * 0.26, 1.35, seat + 0.3);
      g.add(ear);
    }
  }
  return g;
}

// A driver seen through the windscreen: a puff of wool with a face.
function headMesh(T, wool, seat = -0.25) {
  const g = new T.Group();
  const puff = new T.Mesh(new T.IcosahedronGeometry(0.42, 1), mat(T, wool, { rough: 1 }));
  puff.position.set(0, 1.28, seat + 0.15);
  g.add(puff);
  const face = new T.Mesh(new T.SphereGeometry(0.24, 10, 8), mat(T, "#3a2d3f"));
  face.scale.set(1, 1.1, 0.8);
  face.position.set(0, 1.22, seat + 0.47);
  g.add(face);
  return g;
}

// The lit sign on the roof of a cab, for a Flock Taxi shift.
function cabSign(T, top, seat) {
  const g = new T.Group();
  const b = boxGeo(T);
  const foot = new T.Mesh(b, mat(T, "#2a2550", { rough: 0.5 }));
  foot.position.set(0, top, seat);
  foot.scale.set(0.9, 0.1, 0.42);
  const lamp = new T.Mesh(b, mat(T, "#ffd23f", { glow: "#ffb000", glowI: 0.9 }));
  lamp.position.set(0, top + 0.1, seat);
  lamp.scale.set(0.72, 0.28, 0.3);
  lamp.castShadow = true;
  g.add(foot, lamp);
  return g;
}

// The horns on the roof of a Brimstone van.
function vanHorns(T, top, seat) {
  const g = new T.Group();
  const m = mat(T, "#15111a", { rough: 0.4, metal: 0.2 });
  const cone = new T.ConeGeometry(0.13, 0.5, 10);
  for (const s of [-1, 1]) {
    const h = new T.Mesh(cone, m);
    h.position.set(s * 0.5, top + 0.2, seat);
    h.rotation.z = -s * 0.5;
    h.castShadow = true;
    g.add(h);
  }
  return g;
}

/**
 * Inspector Collie of the Sheepdog Patrol: a border collie in black and white
 * with a navy patrol cap, a gold badge, a blue collar and a plume of a tail.
 * A figure of the city's own: the Inspector is a sheepdog, not a pilot of the
 * character list. The Patrol's other sheepdogs are the same figure in their
 * own coat and size (`o.coat`, `o.size`); `o.whistle` hangs a training
 * whistle on the collar in place of the tag.
 */
export function collieMesh(T, o = {}) {
  const g = new T.Group();
  const body = new T.Group();
  g.add(body);
  const sph = new T.SphereGeometry(1, 16, 12);
  const rod = new T.CylinderGeometry(1, 1, 1, 12);
  const box = boxGeo(T);
  const black = mat(T, "#22202a", { rough: 0.9 });
  // The coat's dark part: the Inspector's is black.
  const coat = o.coat ? mat(T, o.coat, { rough: 0.9 }) : black;
  const white = mat(T, "#f6f1e6", { rough: 0.95 });
  const navy = mat(T, "#1f2a5a", { rough: 0.6 });
  const gold = mat(T, "#ffcf3d", { rough: 0.3, metal: 0.8 });
  const put = (geo, m, x, y, z, sx, sy = sx, sz = sx, to = body) => {
    const o = new T.Mesh(geo, m);
    o.position.set(x, y, z);
    o.scale.set(sx, sy, sz);
    o.castShadow = true;
    to.add(o);
    return o;
  };
  // The coat: a dark back, a white chest and belly.
  put(sph, coat, 0, 0.68, -0.06, 0.36, 0.33, 0.56);
  put(sph, white, 0, 0.62, 0.32, 0.29, 0.31, 0.28);
  put(sph, white, 0, 0.5, 0, 0.29, 0.2, 0.46);
  // Dark legs in white socks.
  for (const [x, z] of [[0.19, 0.3], [-0.19, 0.3], [0.19, -0.34], [-0.19, -0.34]]) {
    put(rod, coat, x, 0.4, z, 0.075, 0.36, 0.075);
    put(rod, white, x, 0.14, z, 0.08, 0.24, 0.08);
    put(sph, white, x, 0.045, z + 0.03, 0.095, 0.06, 0.12);
  }
  // The head: dark with a white blaze, a long muzzle, ears half pricked.
  const head = new T.Group();
  head.position.set(0, 1.04, 0.5);
  body.add(head);
  put(sph, coat, 0, 0, 0, 0.26, 0.25, 0.26, head);
  put(sph, white, 0, -0.07, 0.2, 0.13, 0.115, 0.2, head);
  put(sph, white, 0, 0.07, 0.17, 0.055, 0.16, 0.11, head);
  put(sph, black, 0, -0.04, 0.4, 0.05, 0.04, 0.04, head);
  const eye = mat(T, "#6b4a2b");
  for (const s of [-1, 1]) {
    put(sph, white, s * 0.115, 0.05, 0.215, 0.05, 0.055, 0.03, head);
    put(sph, eye, s * 0.115, 0.05, 0.24, 0.028, 0.034, 0.02, head);
    put(sph, coat, s * 0.2, 0.2, -0.02, 0.09, 0.15, 0.06, head).rotation.z = -s * 0.5;
  }
  // The patrol cap and its badge.
  put(rod, navy, 0, 0.27, 0, 0.2, 0.1, 0.2, head);
  put(box, navy, 0, 0.21, 0.2, 0.3, 0.03, 0.16, head);
  put(sph, gold, 0, 0.28, 0.2, 0.045, 0.045, 0.02, head);
  // A blue collar with the Patrol's gold tag, or a sergeant's silver whistle.
  put(new T.TorusGeometry(1, 0.2, 8, 20), mat(T, "#4fb4ff"), 0, 0.88, 0.38, 0.17).rotation.x = 1.1;
  if (o.whistle) put(rod, mat(T, "#d8dce6", { rough: 0.25, metal: 0.8 }), 0, 0.71, 0.53, 0.035, 0.13, 0.035).rotation.z = Math.PI / 2;
  else put(sph, gold, 0, 0.73, 0.52, 0.05, 0.05, 0.02);
  // The tail: a dark plume with a white tip, wagged by the game.
  const tail = new T.Group();
  tail.position.set(0, 0.8, -0.58);
  body.add(tail);
  put(sph, coat, 0, 0.12, -0.1, 0.09, 0.22, 0.1, tail).rotation.x = -0.6;
  put(sph, white, 0, 0.3, -0.22, 0.07, 0.1, 0.08, tail).rotation.x = -0.6;
  g.scale.setScalar(o.size || 1.15);
  g.userData.rig = { body, head, tail };
  return g;
}

// A bale of wool: a soft cream block bound with two straps.
function baleMesh(T) {
  const g = new T.Group();
  const b = boxGeo(T);
  const wool = new T.Mesh(b, mat(T, "#f4efe4", { rough: 1 }));
  wool.scale.set(1.2, 0.75, 0.8);
  wool.castShadow = true;
  g.add(wool);
  const strap = mat(T, "#8a5a3a", { rough: 0.8 });
  for (const x of [-0.3, 0.3]) {
    const band = new T.Mesh(b, strap);
    band.scale.set(0.08, 0.78, 0.84);
    band.position.x = x;
    g.add(band);
  }
  return g;
}

// A skylight on a roof: a frame round a pane that glows blue, and gold once its skein is in.
function skylightMesh(T) {
  const g = new T.Group();
  const b = boxGeo(T);
  // The frame goes down into the roof, so it sits on a ridge as well as on a flat roof.
  const frame = new T.Mesh(b, mat(T, "#3a3550", { rough: 0.6, metal: 0.3 }));
  frame.scale.set(1.7, 0.75, 1.7);
  frame.position.y = -0.42;
  frame.castShadow = true;
  g.add(frame);
  const pane = new T.Mesh(b, new T.MeshBasicMaterial({ color: "#7ec8ff" }));
  pane.scale.set(1.36, 0.06, 1.36);
  pane.position.y = 0.31;
  g.add(pane);
  g.userData.light = () => pane.material.color.set("#ffcf3d");
  return g;
}

// A skein of golden yarn, carried on the runner's back.
function skeinMesh(T) {
  const g = new T.Group();
  const ball = new T.Mesh(new T.SphereGeometry(0.24, 12, 9), mat(T, "#ffcf3d", { rough: 0.9 }));
  ball.castShadow = true;
  g.add(ball);
  const band = new T.TorusGeometry(0.245, 0.025, 6, 16);
  const dark = mat(T, "#c8962a", { rough: 0.9 });
  for (const [rx, rz] of [[1.2, 0], [0.5, 0.9], [-0.4, 0.4]]) {
    const ring = new T.Mesh(band, dark);
    ring.rotation.set(rx, 0, rz);
    g.add(ring);
  }
  return g;
}

/**
 * The places of The Wool Run (lowfold-data.js `storyPlaces`), dressed the
 * same in every universe. Brimstone Mill: horns on the roof, its name between
 * them, a banded chimney behind with a glowing mouth and red smoke. The
 * Bobbin: an awning over the door, round washer windows and a bobbin of
 * golden yarn hung out over the pavement. Warehouse 7: a roller door on the
 * quay and its number. The loft: a street door with a brass plate and the
 * Bobbin's reel on the roof. Sheep Devil's boat at the east pier. The
 * Sheepdog Patrol's kennel in Old Fold: a navy door under a blue lamp.
 */
function storyHouses(T, lots, kit) {
  const g = new T.Group();
  g.name = "ff.play.lowfold.story";
  const { mill, bobbin, chimney, warehouse, loft: tower, boat, kennel } = storyPlaces(lots);
  const box = boxGeo(T);
  const tube = new T.CylinderGeometry(1, 1, 1, 18);
  tube.translate(0, 0.5, 0);
  const stack = new T.CylinderGeometry(1, 1.25, 1, 18);
  stack.translate(0, 0.5, 0);
  const spike = new T.ConeGeometry(1, 1, 14);
  spike.translate(0, 0.5, 0);
  const sph = new T.SphereGeometry(1, 12, 9);
  const part = (geo, m, x, y, z, sx, sy = sx, sz = sx, to = g) => {
    const o = new T.Mesh(geo, m);
    o.position.set(x, y, z);
    o.scale.set(sx, sy, sz);
    o.castShadow = true;
    to.add(o);
    return o;
  };
  const brick = mat(T, "#7a2a22", { rough: 0.9 });
  const black = mat(T, "#15111a", { rough: 0.5, metal: 0.2 });
  const gold = mat(T, "#ffcf3d", { rough: 0.6 });
  const wood = mat(T, "#6b4a32", { rough: 0.9 });
  // Brimstone Mill.
  const [cx, cz] = chimney;
  part(stack, brick, cx, 0, cz, 1.3, 30, 1.3);
  for (const y of [21.5, 26]) part(tube, black, cx, y, cz, 1.52, 0.8, 1.52);
  part(tube, new T.MeshBasicMaterial({ color: "#ff6a2a" }), cx, 29.9, cz, 1.1, 0.25, 1.1).castShadow = false;
  const smoke = mat(T, "#6a2a30", { rough: 1 });
  for (const [dx, y, r] of [[0.4, 32.4, 1.5], [1.6, 35, 2.1], [3.4, 38.2, 2.8]]) part(sph, smoke, cx + dx, y, cz - dx * 0.4, r, r * 0.8, r).castShadow = false;
  const top = mill.h + roofRise(mill, kit.roof);
  for (const s of [-1, 1]) {
    const horn = new T.Group();
    horn.position.set(mill.x + s * 9, top - 0.3, mill.z);
    horn.rotation.z = -s * 0.4;
    part(spike, black, 0, 0, 0, 0.95, 4.4, 0.95, horn);
    part(spike, black, s * 0.55, 3.7, 0, 0.5, 2, 0.5, horn).rotation.z = s * 0.8;
    g.add(horn);
  }
  const sign = label("BRIMSTONE MILL", { size: 54, width: 2.5, bg: BRIMSTONE + "ee", color: "#fff3d6" });
  sign.position.set(mill.x, top + 2.4, mill.z);
  g.add(sign);
  const north = mill.z - mill.d / 2;
  part(box, black, mill.x, 0.15, north - 0.07, 3.2, 3.3, 0.14);
  for (const s of [-1, 1]) part(box, new T.MeshBasicMaterial({ color: "#ff6a2a" }), mill.x + s * 2.2, 2.6, north - 0.1, 0.36, 0.5, 0.2).castShadow = false;
  // The Bobbin.
  const south = bobbin.z + bobbin.d / 2;
  part(box, wood, bobbin.x, 0.15, south + 0.06, 1.5, 2.35, 0.12);
  part(box, gold, bobbin.x, 3.05, south + 0.85, 6.6, 0.14, 1.7).rotation.x = 0.2;
  const disc = new T.CylinderGeometry(1, 1, 1, 20);
  disc.rotateX(Math.PI / 2);
  const steel = mat(T, "#c8c8d4", { rough: 0.35, metal: 0.6 });
  const glass = mat(T, "#7ec8ff", { rough: 0.15, metal: 0.2, glow: "#4fb4ff", glowI: 0.25 });
  for (const dx of [-5.2, -2.6, 2.6, 5.2]) {
    part(disc, steel, bobbin.x + dx, 2.15, south + 0.1, 0.64, 0.64, 0.14);
    part(disc, glass, bobbin.x + dx, 2.15, south + 0.14, 0.48, 0.48, 0.14).castShadow = false;
  }
  // The shop sign: a bobbin wound with golden yarn, on a bracket.
  part(box, black, bobbin.x + 6.3, 5.3, south + 0.75, 0.1, 0.1, 1.5);
  const reel = new T.Group();
  reel.position.set(bobbin.x + 6.3, 4.05, south + 1.3);
  part(tube, gold, 0, 0, 0, 0.36, 0.9, 0.36, reel);
  for (const y of [-0.06, 0.9]) part(tube, wood, 0, y, 0, 0.52, 0.08, 0.52, reel);
  part(tube, black, 0, 0.98, 0, 0.03, 0.3, 0.03, reel);
  g.add(reel);
  const name = label("The Bobbin · wool wash", { size: 46, width: 1.5, bg: "#ffcf3dee", color: "#1a0b4a" });
  name.position.set(bobbin.x, 4.5, south + 1.5);
  g.add(name);
  // Warehouse 7: a roller door on the quay side, its number over it.
  const quay = warehouse.z + warehouse.d / 2;
  part(box, mat(T, "#4a5a6e", { rough: 0.5, metal: 0.4 }), warehouse.x, 0.15, quay + 0.07, 4.4, 3.6, 0.14);
  for (const y of [1, 1.8, 2.6, 3.4]) part(box, black, warehouse.x, y, quay + 0.15, 4.4, 0.05, 0.03).castShadow = false;
  const seven = label("WAREHOUSE 7", { size: 54, width: 2.1, bg: "#22304aee", color: "#fff3d6" });
  seven.position.set(warehouse.x, 5.6, quay + 0.5);
  g.add(seven);
  // The loft: a street door with a brass plate, and on the roof, where the
  // runners set off, the Bobbin's reel on a mast.
  const west = tower.x - tower.w / 2;
  part(box, wood, west - 0.06, 0.15, tower.z, 0.12, 2.35, 1.5);
  const plate = label("PIANO LESSONS · top floor", { size: 40, width: 1.5, bg: "#ffcf3dee", color: "#1a0b4a" });
  plate.position.set(west - 0.7, 3.5, tower.z);
  g.add(plate);
  const mast = new T.Group();
  mast.position.set(tower.x - tower.w / 2 + 1.6, tower.h, tower.z - tower.d / 2 + 1.6);
  part(tube, black, 0, 0, 0, 0.07, 2.6, 0.07, mast);
  part(tube, gold, 0, 2.6, 0, 0.42, 1, 0.42, mast);
  for (const y of [2.54, 3.6]) part(tube, wood, 0, y, 0, 0.6, 0.08, 0.6, mast);
  g.add(mast);
  // The Sheepdog Patrol's kennel: a navy door on the street, a blue lamp over
  // it and the Patrol's name. Sergeant Sheltie drills the rookies from here.
  const street = kennel.z - kennel.d / 2;
  part(box, mat(T, "#1f2a5a", { rough: 0.6 }), kennel.x, 0.15, street - 0.06, 1.5, 2.35, 0.12);
  part(sph, new T.MeshBasicMaterial({ color: "#4fb4ff" }), kennel.x, 3.05, street - 0.3, 0.24).castShadow = false;
  // The sign stands half its own width off the wall: it turns to face whoever
  // looks, and from along the street the wall would cut its far end.
  const badge = label("SHEEPDOG PATROL", { size: 40, width: 1.5, bg: "#1f2a5aee", color: "#fff3d6" });
  badge.position.set(kennel.x, 5.6, street - 1.8);
  g.add(badge);
  // Sheep Devil's boat lies along the east pier, bow to the sea: red, a
  // black funnel with a red band, horns on the bow.
  const [bx, bz] = boat;
  const hull = mat(T, "#8a2a22", { rough: 0.6 });
  part(box, hull, bx, -0.5, bz, 3.4, 1.5, 9);
  part(box, hull, bx, -0.5, bz + 4.5, 2.4, 1.5, 2.4).rotation.y = Math.PI / 4;
  part(box, mat(T, "#f0ead8", { rough: 0.8 }), bx, 1, bz - 1.2, 2.4, 1.6, 3.2);
  part(box, black, bx, 2.6, bz - 1.2, 2.7, 0.14, 3.5);
  part(tube, black, bx, 2.7, bz - 2, 0.42, 1.7, 0.42);
  part(tube, mat(T, BRIMSTONE), bx, 3.6, bz - 2, 0.45, 0.35, 0.45);
  for (const s of [-1, 1]) part(spike, black, bx + s * 0.75, 1, bz + 4.4, 0.2, 1.1, 0.2).rotation.z = -s * 0.45;
  const ship = label("S.S. POLYESTER", { size: 40, width: 1.3, bg: BRIMSTONE + "ee", color: "#fff3d6" });
  ship.position.set(bx, 5, bz - 1.2);
  g.add(ship);
  return g;
}

function bellMesh(T) {
  const g = new T.Group();
  const m = mat(T, "#ffcf3d", { metal: 0.8, rough: 0.25, glow: "#ffb000", glowI: 0.5 });
  const bell = new T.Mesh(new T.CylinderGeometry(0.22, 0.55, 0.8, 18, 1, true), m);
  bell.material.side = T.DoubleSide;
  g.add(bell);
  const top = new T.Mesh(new T.SphereGeometry(0.24, 12, 8), m);
  top.position.y = 0.4;
  g.add(top);
  const clap = new T.Mesh(new T.SphereGeometry(0.12, 8, 6), m);
  clap.position.y = -0.45;
  g.add(clap);
  return g;
}

/** The whole city as a few instanced meshes. Kept between sessions. */
export function buildCity(T, F, make) {
  const group = new T.Group();
  group.name = "ff.play.lowfold";
  const lots = cityLots();
  const rnd = seeded(23);
  const b = boxGeo(T);
  const flat = (color, w, d, x, y, z, h = 0.1) => {
    const m = new T.Mesh(b, mat(T, color, { rough: 0.95 }));
    m.scale.set(w, h, d);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    group.add(m);
    return m;
  };
  // Ground, roads, pavements, park lawns and the harbour water. The ground
  // stops at the shore: under the sea it would lie a centimetre above the
  // water and hide it.
  const span = 2 * HALF + ROAD;
  flat(F.ground, 1400, 700 + SHORE, 0, -0.12, (SHORE - 700) / 2);
  flat(F.road, span, span, 0, -0.06, 0, 0.06);
  for (let bz = 0; bz < BLOCKS; bz++)
    for (let bx = 0; bx < BLOCKS; bx++) {
      const q = quarterOf(bx, bz);
      const plaza = bx === PLAZA[0] && bz === PLAZA[1];
      flat(F.walk, BLOCK, BLOCK, blockCentre(bx), 0, blockCentre(bz), 0.15);
      if (q === "park") flat(F.grass, BLOCK - 5, BLOCK - 5, blockCentre(bx), 0.15, blockCentre(bz), 0.02);
      if (plaza) flat(F.lines, 14, 14, blockCentre(bx), 0.15, blockCentre(bz), 0.02);
    }
  const water = new T.Mesh(new T.PlaneGeometry(1400, 600), new T.MeshStandardMaterial({ color: F.water, roughness: 0.2, metalness: 0.1 }));
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, -0.08, SHORE + 300);
  group.add(water);
  flat(F.walk, span + 20, SHORE - HALF - ROAD / 2, 0, -0.02, (SHORE + HALF + ROAD / 2) / 2, 0.12);
  // Piers.
  for (const x of piers) flat(F.walk, 6, 30, x, 0, SHORE + 15, 0.3);

  // Lane dashes.
  const dashes = [];
  for (let k = 0; k <= BLOCKS; k++)
    for (let s = -HALF + 10; s < HALF - 6; s += 6) {
      const near = Math.abs(((s + HALF) % CELL) - 0) < ROAD / 2 + 1 || Math.abs(((s + HALF) % CELL) - CELL) < ROAD / 2 + 1;
      if (near) continue;
      dashes.push([s, line(k), 0], [line(k), s, 1]);
    }
  const dash = new T.InstancedMesh(b, mat(T, F.lines, { rough: 0.6 }), dashes.length);
  const m4 = new T.Matrix4(), q4 = new T.Quaternion(), v3 = new T.Vector3(), s3 = new T.Vector3();
  dashes.forEach(([x, z, rot], i) => {
    s3.set(rot ? 0.25 : 2.4, 0.02, rot ? 2.4 : 0.25);
    v3.set(x, 0.0, z);
    dash.setMatrixAt(i, m4.compose(v3, q4.identity(), s3));
  });
  group.add(dash);

  // Buildings: one instanced mesh, coloured per lot, and floors of windows.
  const houses = new T.InstancedMesh(b, mat(T, "#ffffff", { rough: 0.85 }), lots.length);
  houses.castShadow = houses.receiveShadow = true;
  const col = new T.Color();
  // Windows: one pane every 2.6 m along each wall, a row per 3 m floor. Some
  // are lit (they glow), the rest are dark glass.
  const panes = [];
  for (const l of lots) {
    const n = Math.max(1, Math.floor((l.h - 1.5) / 3));
    const big = l.kind === "hangar" || l.kind === "warehouse";
    for (let f = 0; f < n; f++) {
      const y = 1.4 + f * 3;
      for (const [len, along, fixed, nx] of [[l.w, "x", l.z - l.d / 2 - 0.04, 0], [l.w, "x", l.z + l.d / 2 + 0.04, 0], [l.d, "z", l.x - l.w / 2 - 0.04, 1], [l.d, "z", l.x + l.w / 2 + 0.04, 1]]) {
        const k = Math.floor((len - 1.6) / (big ? 4 : 2.6));
        for (let j = 0; j < k; j++) {
          const o = (j - (k - 1) / 2) * (big ? 4 : 2.6);
          panes.push([along === "x" ? l.x + o : fixed, y, along === "x" ? fixed : l.z + o, nx, big ? 2.6 : 1.3, rnd() < (l.quarter === "neon" ? 0.45 : 0.25)]);
        }
      }
    }
  }
  const lit = panes.filter((p) => p[5]), dark = panes.filter((p) => !p[5]);
  const paneSet = (list, m) => {
    const im = new T.InstancedMesh(b, m, list.length);
    list.forEach(([x, y, z, nx, w], i) => im.setMatrixAt(i, m4.compose(v3.set(x, y, z), q4.identity(), nx ? s3.set(0.1, 1.5, w) : s3.set(w, 1.5, 0.1))));
    group.add(im);
  };
  paneSet(dark, mat(T, "#2b3350", { rough: 0.15, metal: 0.5 }));
  paneSet(lit, mat(T, "#ffe9b0", { glow: "#ffd98a", glowI: 0.35 + F.glow * 0.6, rough: 0.3 }));
  const walls = [];
  const sites = storyPlaces(lots);
  lots.forEach((l, i) => {
    const pal = l.kind === "shop" ? F.quarters.shop : F.quarters[l.quarter] || F.quarters.old;
    col.set(pal[Math.floor(rnd() * pal.length)]);
    // Brimstone Mill is red brick in every universe.
    if (l === sites.mill) col.set("#8a2a22");
    walls.push(col.getHex());
    houses.setMatrixAt(i, m4.compose(v3.set(l.x, 0, l.z), q4.identity(), s3.set(l.w, l.h, l.d)));
    houses.setColorAt(i, col);
  });
  group.add(houses);
  // The universe's own roofs over the houses, shops and warehouses, and what
  // stands on them. A separate dice, so the streets below stay the same.
  const kit = F.kit;
  const dice = seeded(41);
  const stacks = [];
  if (kit.roof !== "flat") group.add(roofMesh(T, lots, F, walls, dice));
  if (kit.roof === "gable") {
    // Brick chimneys on the ridges of the houses.
    const homes = lots.filter((l) => l.kind === "house" && roofRise(l, kit.roof));
    const stack = new T.InstancedMesh(b, mat(T, "#7a3a2a", { rough: 0.9 }), homes.length);
    const pot = new T.InstancedMesh(b, mat(T, "#2a2a2e", { rough: 0.8 }), homes.length);
    homes.forEach((l, i) => {
      const along = (dice() < 0.5 ? -1 : 1) * (Math.max(l.w, l.d) / 2 - 2.2);
      const x = l.x + (ridgeAlongX(l) ? along : 0), z = l.z + (ridgeAlongX(l) ? 0 : along);
      const y = l.h + roofRise(l, kit.roof) - 0.6;
      stack.setMatrixAt(i, m4.compose(v3.set(x, y, z), q4.identity(), s3.set(0.9, 1.8, 0.9)));
      pot.setMatrixAt(i, m4.compose(v3.set(x, y + 1.8, z), q4.identity(), s3.set(0.5, 0.3, 0.5)));
      stacks.push({ x, z, r: 0.55, y0: y, y1: y + 2.1 });
    });
    stack.castShadow = true;
    group.add(stack, pot);
  }
  // A kerb round every block.
  const kerbs = new T.InstancedMesh(b, mat(T, "#d8d4e0", { rough: 0.9 }), BLOCKS * BLOCKS * 4);
  let ki = 0;
  for (let bz = 0; bz < BLOCKS; bz++)
    for (let bx = 0; bx < BLOCKS; bx++)
      for (const [dx, dz, w, d] of [[0, -BLOCK / 2, BLOCK, 0.4], [0, BLOCK / 2, BLOCK, 0.4], [-BLOCK / 2, 0, 0.4, BLOCK], [BLOCK / 2, 0, 0.4, BLOCK]])
        kerbs.setMatrixAt(ki++, m4.compose(v3.set(blockCentre(bx) + dx, 0, blockCentre(bz) + dz), q4.identity(), s3.set(w, 0.2, d)));
  group.add(kerbs);
  // Roof boxes and signs on the tall towers.
  // (The loft's roof is kept clear: the Loft Run sets off from it.)
  const tops = lots.filter((l) => l.h > 9 && !roofRise(l, kit.roof) && l !== sites.loft);
  const roof = new T.InstancedMesh(b, mat(T, "#9a98a8", { rough: 0.6, metal: 0.3 }), tops.length);
  tops.forEach((l, i) => roof.setMatrixAt(i, m4.compose(v3.set(l.x + l.w * 0.2, l.h, l.z - l.d * 0.15), q4.identity(), s3.set(2.2, 1.6, 2.2))));
  group.add(roof);
  if (kit.roof === "flat") {
    // The RocketSheep's skyline: aerials with a beacon on the tall towers.
    const high = lots.filter((l) => l.kind === "tower" && l.h > 20);
    const aerial = new T.InstancedMesh(b, mat(T, "#c8c0d8", { metal: 0.6, rough: 0.35 }), high.length);
    const beacon = new T.InstancedMesh(b, new T.MeshBasicMaterial({ color: "#ff5fa8" }), high.length);
    high.forEach((l, i) => {
      const x = l.x + l.w * 0.2, z = l.z - l.d * 0.15, hgt = 5 + dice() * 5;
      aerial.setMatrixAt(i, m4.compose(v3.set(x, l.h + 1.6, z), q4.identity(), s3.set(0.14, hgt, 0.14)));
      beacon.setMatrixAt(i, m4.compose(v3.set(x, l.h + 1.6 + hgt, z), q4.identity(), s3.set(0.4, 0.4, 0.4)));
    });
    group.add(aerial, beacon);
  }
  const signLots = lots.filter((l) => l.quarter === "neon" || l.kind === "shop");
  const signs = new T.InstancedMesh(b, new T.MeshStandardMaterial({ color: "#ffffff", emissive: "#ffffff", emissiveIntensity: F.glow * 0.6, roughness: 0.4 }), signLots.length);
  signLots.forEach((l, i) => {
    col.set(F.signs[i % F.signs.length]);
    const h = Math.min(l.h - 2, 6 + (i % 3) * 3);
    signs.setMatrixAt(i, m4.compose(v3.set(l.x, h, l.z + (l.d / 2 + 0.2) * (l.z < blockCentre(l.bz) ? -1 : 1)), q4.identity(), s3.set(Math.min(l.w - 2, 8), 1.6, 0.25)));
    signs.setColorAt(i, col);
  });
  group.add(signs);
  // Shop names from the island shop, over the market square's corners.
  const shopNames = ["Rocket", "Outfits", "Gear store", "Garage"];
  lots
    .filter((l) => l.kind === "shop")
    .forEach((l, i) => {
      const tag = label(shopNames[i % 4], { size: 46, width: 1.4, bg: F.signs[i % F.signs.length] + "dd", color: "#1a0b4a" });
      tag.position.set(l.x, l.h + roofRise(l, kit.roof) + 1.4, l.z);
      group.add(tag);
    });

  group.add(storyHouses(T, lots, kit));

  // Trees in the park and along Old Fold, lamps at the crossings.
  const trees = [];
  for (let bz = 0; bz < BLOCKS; bz++)
    for (let bx = 0; bx < BLOCKS; bx++) {
      const q = quarterOf(bx, bz);
      const n = q === "park" ? 9 : q === "old" ? 2 : 0;
      for (let k = 0; k < n; k++) {
        const x = blockCentre(bx) + (rnd() - 0.5) * (BLOCK - 6), z = blockCentre(bz) + (rnd() - 0.5) * (BLOCK - 6);
        if (q === "old") {
          const e = rnd() < 0.5 ? -1 : 1;
          trees.push([blockCentre(bx) + e * (BLOCK / 2 - 1.5), blockCentre(bz) + (rnd() - 0.5) * 30]);
        } else if (!ramps.some((r) => Math.hypot(r[0] - x, r[1] - z) < 7)) trees.push([x, z]);
      }
    }
  // Each universe grows its own trees on the same spots: a trunk and a crown
  // of one to three parts, each tree a slightly different green.
  const tree = TREES[kit.tree] || TREES.ball;
  const trunk = new T.InstancedMesh(b, mat(T, "#6b4a32"), trees.length);
  trees.forEach(([x, z], i) => trunk.setMatrixAt(i, m4.compose(v3.set(x, 0, z), q4.identity(), s3.set(tree.trunk[0], tree.trunk[1], tree.trunk[0]))));
  trunk.castShadow = true;
  group.add(trunk);
  const ballG = new T.SphereGeometry(1, 10, 8);
  const coneG = new T.ConeGeometry(1, 1, 9);
  coneG.translate(0, 0.5, 0);
  const tones = trees.map(() => (dice() - 0.5) * 0.07);
  for (const [shape, dx, y, dz, sx, sy, sz, shade] of tree.parts) {
    const crown = new T.InstancedMesh(shape === "cone" ? coneG : ballG, mat(T, "#ffffff", { rough: 0.9 }), trees.length);
    trees.forEach(([x, z], i) => {
      crown.setMatrixAt(i, m4.compose(v3.set(x + dx, y, z + dz), q4.identity(), s3.set(sx, sy, sz)));
      crown.setColorAt(i, col.set(F.grass).offsetHSL(0, 0, shade + tones[i]));
    });
    crown.castShadow = true;
    group.add(crown);
  }
  const lamps = [];
  for (let a = 0; a < BLOCKS; a++) for (let c = 0; c < BLOCKS; c++) lamps.push([line(a) + ROAD / 2 + 1, line(c) + ROAD / 2 + 1]);
  // Street lamps, in the universe's style: a post and the parts on it.
  const lamp = LAMPS[kit.lamp] || LAMPS.mast;
  const pole = new T.InstancedMesh(b, mat(T, lamp.post[0], { metal: lamp.post[3] ?? 0.5, rough: 0.4 }), lamps.length);
  lamps.forEach(([x, z], i) => pole.setMatrixAt(i, m4.compose(v3.set(x, 0, z), q4.identity(), s3.set(lamp.post[1], lamp.post[2], lamp.post[1]))));
  group.add(pole);
  for (const [shape, color, y, sx, sy, sz, lit] of lamp.parts) {
    const part = new T.InstancedMesh(shape === "ball" ? ballG : b, lit ? new T.MeshBasicMaterial({ color }) : mat(T, color, { rough: 0.6 }), lamps.length);
    lamps.forEach(([x, z], i) => part.setMatrixAt(i, m4.compose(v3.set(x, y, z), q4.identity(), s3.set(sx, sy, sz))));
    group.add(part);
  }

  // Stunt ramps.
  for (const [x, z, yaw, len, h] of ramps) {
    const shape = new T.Shape();
    shape.moveTo(-len / 2, 0);
    shape.lineTo(len / 2, 0);
    shape.lineTo(len / 2, h);
    shape.closePath();
    const geo = new T.ExtrudeGeometry(shape, { depth: 4.8, bevelEnabled: false });
    geo.translate(0, 0, -2.4);
    geo.rotateY(-Math.PI / 2);
    const m = new T.Mesh(geo, mat(T, F.signs[1], { rough: 0.5 }));
    m.position.set(x, 0, z);
    m.rotation.y = yaw;
    m.castShadow = m.receiveShadow = true;
    group.add(m);
  }

  // The Groundlift pad and the gantry in the Launch Yard.
  const pad = make("ff.station.pad");
  pad.position.set(places.pad[0], 0.1, places.pad[1]);
  group.add(pad);
  const gx = blockCentre(GANTRY[0]) + 4, gz = blockCentre(GANTRY[1]) - 8;
  const steel = mat(T, "#c8c0d8", { metal: 0.6, rough: 0.35 });
  for (const [x, z] of [[-2.5, -2.5], [2.5, -2.5], [-2.5, 2.5], [2.5, 2.5]]) {
    const leg = new T.Mesh(b, steel);
    leg.scale.set(0.5, 34, 0.5);
    leg.position.set(gx + x, 0, gz + z);
    group.add(leg);
  }
  for (let y = 4; y < 34; y += 5) {
    const ring = new T.Mesh(b, steel);
    ring.scale.set(5.6, 0.4, 5.6);
    ring.position.set(gx, y, gz);
    group.add(ring);
  }
  const rocket = make("ff.rocket", { paint: "#ff5fa8" });
  rocket.scale.setScalar(2.4);
  rocket.position.set(gx + 7, 0, gz);
  group.add(rocket);

  // The universe's signature landmark in the middle of the market square.
  group.add(landmark(T, F, blockCentre(PLAZA[0]), blockCentre(PLAZA[1]), make));

  // The sky world above: floating islands high over the city.
  const sky = new T.Group();
  [[-180, 190, -260, 14], [120, 230, -300, 18], [300, 210, 60, 12], [-320, 240, 120, 16], [40, 260, 340, 13]].forEach(([x, y, z, r], i) => {
    const isl = make("ff.island", { radius: r, seed: 40 + i, grass: "#8fdc7a", tuft: "#8fdc7a" });
    isl.position.set(x, y, z);
    isl.scale.setScalar(1.6);
    sky.add(isl);
  });
  group.add(sky);
  // Hills round the edge of the world.
  const hillG = new T.ConeGeometry(1, 1, 7);
  const hills = new T.InstancedMesh(hillG, mat(T, F.grass, { rough: 1 }), 28);
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    if (Math.sin(a) > 0.55) {
      hills.setMatrixAt(i, m4.compose(v3.set(0, -50, 0), q4.identity(), s3.set(0.01, 0.01, 0.01)));
      continue;
    }
    const r = 330 + rnd() * 80;
    hills.setMatrixAt(i, m4.compose(v3.set(Math.cos(a) * r, 0, Math.sin(a) * r), q4.identity(), s3.set(60 + rnd() * 40, 30 + rnd() * 40, 60 + rnd() * 40)));
  }
  group.add(hills);
  group.traverse((o) => o.isMesh && (o.userData.shared = true));
  // Tree trunks and lamp posts: thin posts a car or a sheep bumps into.
  const posts = [...trees.map(([x, z]) => ({ x, z, r: 0.45 })), ...lamps.map(([x, z]) => ({ x, z, r: 0.2 })), { x: sites.chimney[0], z: sites.chimney[1], r: 1.75 }];
  return { group, lots, posts, stacks };
}

// Each universe's trees: the trunk's [width, height] and the crown's parts,
// [shape, dx, y, dz, sx, sy, sz, lighter or darker].
const TREES = {
  ball: { trunk: [0.35, 2.4], parts: [["ball", 0, 3.2, 0, 1.8, 1.6, 1.8, 0]] },
  puff: { trunk: [0.42, 2.2], parts: [["ball", 0, 3.0, 0, 1.7, 1.5, 1.7, 0], ["ball", 0.95, 3.9, 0.3, 1.1, 1.0, 1.1, 0.07], ["ball", -0.85, 4.1, -0.4, 1.2, 1.1, 1.2, -0.05]] },
  cypress: { trunk: [0.26, 1.2], parts: [["cone", 0, 1.0, 0, 1.15, 5.6, 1.15, -0.08]] },
  oak: { trunk: [0.5, 2.6], parts: [["ball", 0, 3.6, 0, 2.5, 1.7, 2.5, -0.05], ["ball", 0.9, 4.5, -0.5, 1.5, 1.2, 1.5, 0.03]] },
};
// Each universe's street lamps: the post's [colour, width, height, metalness]
// and the parts on it, [shape, colour, y, sx, sy, sz, lit].
const LAMPS = {
  mast: { post: ["#3a3550", 0.18, 5], parts: [["box", "#fff1b8", 5, 0.5, 0.3, 0.5, true]] },
  globe: { post: ["#ff8fd0", 0.24, 4.3, 0], parts: [["ball", "#fff6d8", 4.75, 0.55, 0.55, 0.55, true], ["box", "#ff5fa8", 0, 0.5, 0.3, 0.5, false]] },
  lantern: { post: ["#6b4a32", 0.22, 3.6, 0], parts: [["box", "#ffd98a", 3.6, 0.55, 0.7, 0.55, true], ["box", "#3a3028", 4.3, 0.8, 0.12, 0.8, false]] },
  iron: { post: ["#1f2226", 0.16, 4.6, 0.7], parts: [["box", "#1f2226", 4.25, 1.0, 0.08, 0.08, false], ["box", "#ffe9b0", 4.6, 0.4, 0.5, 0.4, true], ["box", "#1f2226", 5.1, 0.52, 0.1, 0.52, false]] },
};

/**
 * Every shaped roof of the city in one mesh. Slopes take the universe's roof
 * colours; the wall that closes a gable or a vault keeps its house's colour.
 * The shapes are the ones roofAt() gives the physics, plus the eaves.
 */
function roofMesh(T, lots, F, walls, dice) {
  const kind = F.kit.roof;
  const pos = [], tint = [];
  const c = new T.Color(), A = new T.Vector3(), B = new T.Vector3(), C = new T.Vector3(), N = new T.Vector3(), O = new T.Vector3();
  lots.forEach((l, i) => {
    const rise = roofRise(l, kind);
    if (!rise) return;
    const alongX = ridgeAlongX(l);
    const L = Math.max(l.w, l.d) / 2, S = Math.min(l.w, l.d) / 2;
    // From roof coordinates (a along the ridge, y over the walls, k across) to the world.
    const at = (a, y, k) => (alongX ? [l.x + a, l.h + y, l.z + k] : [l.x + k, l.h + y, l.z + a]);
    O.set(l.x, l.h, l.z);
    const tri = (p, q, r, hex) => {
      A.fromArray(p), B.fromArray(q), C.fromArray(r);
      N.subVectors(B, A).cross(C.clone().sub(A));
      if (N.lengthSq() < 1e-6) return;
      // Faces look away from the middle of the house.
      const out = N.dot(A.clone().add(B).add(C).divideScalar(3).sub(O)) >= 0;
      for (const v of out ? [p, q, r] : [p, r, q]) pos.push(...v);
      c.set(hex);
      for (let k = 0; k < 3; k++) tint.push(c.r, c.g, c.b);
    };
    const quad = (p, q, r, s, hex) => (tri(p, q, r, hex), tri(p, r, s, hex));
    const tile = c.set(F.roofs[Math.floor(dice() * F.roofs.length)]).getHex();
    const wall = walls[i];
    const eave = 0.35, drop = (rise * eave) / S;
    if (kind === "gable") {
      const over = 0.3;
      for (const k of [-1, 1]) quad(at(-L - over, -drop, k * (S + eave)), at(L + over, -drop, k * (S + eave)), at(L + over, rise, 0), at(-L - over, rise, 0), tile);
      for (const e of [-1, 1]) tri(at(e * L, 0, -S), at(e * L, 0, S), at(e * L, rise, 0), wall);
    } else if (kind === "hip") {
      const R = L - S;
      for (const k of [-1, 1]) quad(at(-L - eave, -drop, k * (S + eave)), at(L + eave, -drop, k * (S + eave)), at(R, rise, 0), at(-R, rise, 0), tile);
      for (const e of [-1, 1]) tri(at(e * (L + eave), -drop, -S - eave), at(e * (L + eave), -drop, S + eave), at(e * R, rise, 0), tile);
    } else {
      // A vault: a rounded loaf, closed at both ends by the wall.
      const n = 8;
      const arc = Array.from({ length: n + 1 }, (_, j) => {
        const k = -S + (2 * S * j) / n;
        return [k, rise * (1 - (k / S) ** 2)];
      });
      for (let j = 0; j < n; j++) {
        quad(at(-L, arc[j][1], arc[j][0]), at(L, arc[j][1], arc[j][0]), at(L, arc[j + 1][1], arc[j + 1][0]), at(-L, arc[j + 1][1], arc[j + 1][0]), tile);
        for (const e of [-1, 1]) tri(at(e * L, 0, 0), at(e * L, arc[j][1], arc[j][0]), at(e * L, arc[j + 1][1], arc[j + 1][0]), wall);
      }
    }
  });
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(tint, 3));
  geo.computeVertexNormals();
  const m = mat(T, "#ffffff", { rough: 0.8 });
  m.vertexColors = true;
  m.side = T.DoubleSide;
  const mesh = new T.Mesh(geo, m);
  mesh.name = "ff.play.lowfold.roofs";
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

function landmark(T, F, x, z, make) {
  const g = new T.Group();
  g.position.set(x, 0, z);
  const m = (c, o) => mat(T, c, o);
  const b = boxGeo(T);
  const part = (geo, mt, px, py, pz, sx = 1, sy = 1, sz = 1) => {
    const o = new T.Mesh(geo, mt);
    o.position.set(px, py, pz);
    o.scale.set(sx, sy, sz);
    o.castShadow = true;
    g.add(o);
    return o;
  };
  if (F.landmark === "watertower") {
    // A smiling water tower on four legs.
    for (const [lx, lz] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) part(b, m("#ff8fd0"), lx, 0, lz, 0.4, 10, 0.4);
    part(new T.CylinderGeometry(3.4, 3.4, 4.5, 24), m("#6bd6ff"), 0, 12.2, 0);
    part(new T.ConeGeometry(3.8, 2.2, 24), m("#ff5fa8"), 0, 15.5, 0);
    for (const s of [-1, 1]) part(new T.SphereGeometry(0.4, 10, 8), m("#1a1a2a"), s * 1.1, 12.8, 3.3);
    part(new T.TorusGeometry(1.2, 0.18, 8, 20, Math.PI), m("#1a1a2a"), 0, 11.8, 3.35).rotation.z = Math.PI;
  } else if (F.landmark === "belltower") {
    // A bell tower: a white tower under a red spire, the bell in the open.
    part(b, m("#fff3d6"), 0, 0, 0, 5, 16, 5);
    part(b, m("#2b2f6b"), 0, 16, 0, 5.6, 0.5, 5.6);
    part(new T.ConeGeometry(4, 6, 4), m("#e23b2e"), 0, 19.5, 0).rotation.y = Math.PI / 4;
    const bell = bellMesh(T);
    bell.scale.setScalar(2.2);
    bell.position.set(0, 13, 0);
    g.add(bell);
  } else if (F.landmark === "mill") {
    // A wool-mill clock tower in brick, with a chimney beside it.
    part(b, m("#8a4a3a"), 0, 0, 0, 5, 18, 5);
    part(new T.CylinderGeometry(1.9, 1.9, 0.3, 24), m("#f0ead8"), 0, 14, 2.6).rotation.x = Math.PI / 2;
    part(b, m("#2a2a2a"), 0, 14, 2.8, 0.12, 1.4, 0.05);
    part(new T.ConeGeometry(3.8, 4, 4), m("#4a4a50"), 0, 20, 0).rotation.y = Math.PI / 4;
    part(new T.CylinderGeometry(0.9, 1.3, 26, 14), m("#7a3a2a"), 6, 13, -4);
  } else {
    // The RocketSheep: a fountain with a golden rocket-sheep on top.
    part(new T.CylinderGeometry(5, 5.5, 1, 28), m("#7ef9ff", { glow: "#7ef9ff", glowI: 0.3 }), 0, 0.5, 0);
    part(new T.CylinderGeometry(0.8, 1.2, 5, 16), m("#ffd23f", { metal: 0.7, rough: 0.3 }), 0, 3, 0);
    const s = make("ff.sheep", { look: "god" });
    s.scale.setScalar(2.2);
    s.position.y = 5.5;
    g.add(s);
  }
  return g;
}
