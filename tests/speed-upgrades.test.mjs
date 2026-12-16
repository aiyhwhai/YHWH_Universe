import test from "node:test";
import assert from "node:assert/strict";
import {
  calendar,
  garage,
  fleet,
  buildSpec,
  handling,
  parts,
  partCost,
  wool,
  WOOL,
  RANKED_EDGE,
} from "../src/paddock.js";
import {
  newRun,
  stepRun,
  settleRace,
  circuit,
  tripEvent,
  freeEvent,
  roadTrips,
  openSide,
} from "../src/velocity.js";
import {
  lessons,
  lessonRun,
  lessonMedal,
  settleLesson,
} from "../src/speed-school.js";
import {
  keepGhost,
  ghostFor,
  sampleAt,
  ghostGap,
} from "../src/speed-ghosts.js";
import {
  saveBuild,
  loadBuild,
  dropBuild,
  history,
  lapEstimate,
  invested,
} from "../src/speed-garage.js";
import { item } from "../src/save/economy.js";

const line = (s) => ({
  gas: true,
  boost: s.charge > 0.24,
  turn: s.road.bend(s.distance + 14) * 45 - s.lane * 0.2,
});
function drive(s, input = line, limit = 40000) {
  for (let i = 0; i < limit && !s.finished; i++) stepRun(s, 1 / 40, input(s));
  return s;
}
function withCar(id, rank = 0) {
  const g = garage(),
    v = fleet[id];
  g.records.forEach((r) => (r.medal = 3));
  g.cars[v.key] = buildSpec(id, { rank: Array(6).fill(rank) });
  g.active[+v.ship] = id;
  return g;
}
function memory() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
  };
}

test("Vehicles and parts are priced in Wool, matching the server catalogue", () => {
  for (const v of fleet) {
    const entry = item("vehicle/" + v.key);
    assert.equal(entry ? entry.price : 0, wool(v.cost));
  }
  const spec = buildSpec(0);
  for (let k = 0; k < parts.length; k++)
    for (let rank = 1; rank <= 3; rank++) {
      spec.rank[k] = rank - 1;
      assert.equal(item(`part/merino/${k}/${rank}`).price, wool(partCost(spec, k)));
    }
  assert.equal(WOOL, 1000);
  assert.equal(invested(buildSpec(0, { rank: [3, 3, 3, 3, 3, 3] })).left, 0);
});

test("Ranked heats cap every bought part at about 2% of a lap; solo keeps the full gain", () => {
  for (const [event, id] of [
    [3, 0],
    [3, 5],
    [7, 6],
    [7, 10],
  ]) {
    const time = (rank, live) => drive(newRun(withCar(id, rank), event, live)).time;
    const soloGain = time(0, false) / time(3, false) - 1,
      rankedGain = time(0, true) / time(3, true) - 1;
    assert(soloGain > 0.08, fleet[id].name + " solo " + soloGain);
    assert(rankedGain < RANKED_EDGE + 0.006, fleet[id].name + " ranked " + rankedGain);
    assert(rankedGain > 0, fleet[id].name + " still rewards parts");
  }
  const h = handling(buildSpec(4, { rank: [3, 3, 3, 3, 3, 3] }), true),
    stock = handling(buildSpec(4));
  for (const k of ["top", "accel", "grip", "brake", "tank", "charge"])
    assert(h[k] <= stock[k] * (1 + RANKED_EDGE) + 1e-9, k);
});

test("Traction: braking hard in a bend uses up grip, and big power spins the tyres off the line", () => {
  const bendAt = (s) => {
    for (let d = 0; d < s.road.length; d += 2)
      if (Math.abs(s.road.bend(d + 6)) > 0.014) return d;
  };
  const probe = (brake, speed = 52) => {
    const s = newRun(garage(), 1);
    s.delay = 0;
    s.distance = bendAt(s);
    s.speed = speed;
    stepRun(s, 1 / 30, { gas: !brake, brake, turn: Math.sign(s.road.bend(s.distance + 6)) });
    return s;
  };
  assert(probe(true).load > probe(false).load + 0.1);
  // Over the limit the car runs wide and scrubs speed.
  const over = probe(true, 75);
  assert(over.load > 1 && over.traction < 1);
  const ram = newRun(withCar(2), 0);
  ram.delay = 0;
  stepRun(ram, 0.1, { gas: true, boost: true });
  assert(ram.wheelspin > 0, "Ramjet spins its tyres");
  const puff = newRun(withCar(1), 0);
  puff.delay = 0;
  stepRun(puff, 0.1, { gas: true });
  assert(puff.wheelspin < ram.wheelspin);
});

test("Drafting behind a rival lowers drag and refills boost", () => {
  const pair = (gap) => {
    const s = newRun(garage(), 3, false, {
      solo: true,
      rivals: [{ distance: gap, lane: 0, speed: 50, top: 50 }],
      delay: 0,
      speed: 50,
    });
    s.charge = 0.5;
    stepRun(s, 1, { gas: true, turn: -s.lane * 0.3 });
    return s;
  };
  const tow = pair(9),
    alone = pair(400);
  assert(tow.draft > 0.3 && alone.draft === 0);
  assert(tow.charge > alone.charge);
  assert(tow.draftTime > 0.5);
});

test("Contact shares momentum: the faster car behind slows and the car ahead is pushed on", () => {
  const s = newRun(garage(), 3, false, {
    solo: true,
    rivals: [{ distance: 3, lane: 0, speed: 30, top: 30 }],
    delay: 0,
    speed: 45,
  });
  stepRun(s, 1 / 60, { gas: true });
  assert(s.speed < 43, "you lose speed");
  assert(s.rivals[0].speed > 30, "the rival is shoved on");
  assert(s.contacts === 1 && s.damage > 0 && s.rivals[0].damage > 0);
  // A glancing touch of the wall costs less than hitting it square on.
  const wall = (lateral) => {
    const w = newRun(garage(), 3, false, { solo: true, delay: 0, speed: 40 });
    w.lane = w.road.width - 1.04 - 0.01;
    w.lateral = lateral;
    stepRun(w, 1 / 60, { gas: true });
    return w.speed;
  };
  assert(wall(2) > wall(14));
});

test("Orbit flight: altitude, a slow bank that adds grip, inertia and a spooling ion boost", () => {
  const s = newRun(garage(), 5);
  s.delay = 0;
  drive(s, () => ({ gas: true, lift: 1 }), 120);
  assert(s.alt > 2.8, "climbs with E");
  drive(s, () => ({ gas: true, lift: -1 }), 160);
  assert(s.alt < 1, "dives with Q");
  // The bank follows the stick slowly.
  const b = newRun(garage(), 5);
  b.delay = 0;
  b.speed = 60;
  stepRun(b, 0.1, { gas: true, turn: 1 });
  assert(b.bank > 0 && b.bank < 0.4);
  stepRun(b, 1.2, { gas: true, turn: 1 });
  assert(b.bank > 0.7);
  // Ion boost takes about half a second to spool; a car's nitro does not.
  const ship = newRun(garage(), 5),
    car = newRun(garage(), 0);
  for (const r of [ship, car]) {
    r.delay = 0;
    r.speed = 40;
    stepRun(r, 0.15, { gas: true, boost: true });
  }
  assert(ship.spool < 0.4 && car.spool === 1);
  // Steering early through a lap builds banked time; a car never banks.
  const early = drive(newRun(garage(), 6), (r) => ({
    gas: true,
    turn: r.road.bend(r.distance + 38) * 50 - r.lane * 0.2,
  }));
  assert(early.bankTime > 1);
  assert.equal(drive(newRun(garage(), 1)).bankTime, 0);
});

test("Computer drivers brake for bends, pass a slower car and keep both divisions close", () => {
  const s = newRun(garage(), 1);
  let straight = 0,
    corner = Infinity;
  drive(s, (r) => {
    const o = r.rivals[2],
      k = Math.abs(r.road.bend(o.distance));
    if (r.time > 8 && k < 0.002) straight = Math.max(straight, o.speed);
    if (r.time > 8 && k > 0.016) corner = Math.min(corner, o.speed);
    return line(r);
  });
  assert(corner < straight * 0.9, "slows for the hairpin");
  const p = newRun(garage(), 3, false, {
    solo: true,
    rivals: [
      { distance: 30, lane: 0, top: 50, speed: 40, style: "Attacker" },
      { distance: 40, lane: 0, top: 30, speed: 30 },
    ],
    delay: 0,
  });
  stepRun(p, 0.5, { gas: false, brake: true });
  assert(Math.abs(p.rivals[0].offset) > 1, "pulls out to pass");
  // Each division: the starter on a clean line is in the fight in its opener
  // and a fully upgraded car wins every race, Street and Orbit alike.
  const lead = [];
  for (const e of calendar.filter((e) => !e.goal)) {
    const starter = drive(newRun(withCar(e.ship ? 6 : 0), e.id));
    const maxed = drive(newRun(withCar(e.ship ? 10 : 5, 3), e.id));
    assert(starter.place <= 3, e.name + " starter P" + starter.place);
    assert.equal(maxed.place, 1, e.name);
    lead.push([e.ship, Math.max(...starter.rivals.map((r) => r.distance)) / starter.finishAt]);
  }
  const mean = (ship) => {
    const l = lead.filter(([s]) => s === ship).map(([, x]) => x);
    return l.reduce((a, b) => a + b) / l.length;
  };
  assert(Math.abs(mean(true) - mean(false)) < 0.04, mean(true) + " vs " + mean(false));
});

test("Driving school lessons end at their distance, grade by medal and pay only for new medals", () => {
  assert.equal(lessons.length, 10);
  for (const [i, l] of lessons.entries()) {
    assert.equal(lessonMedal(i, l.goals[2]), 3);
    assert.equal(
      lessonMedal(i, l.measure === "time" ? l.goals[0] + 5 : 0),
      0,
    );
  }
  const g = garage();
  const s = drive(lessonRun(g, 0), (r) => ({ gas: true, boost: r.delay > 0 && r.delay < 0.4 }));
  assert(Math.abs(s.distance - lessons[0].length) < 1e-6);
  const first = settleLesson(g, 0, s);
  assert(first.medal >= 2 && first.credits > 0, JSON.stringify(first));
  assert(!settleLesson(g, 0, s));
  const again = drive(lessonRun(g, 0), (r) => ({ gas: true, boost: r.delay > 0 && r.delay < 0.4 }));
  assert.equal(settleLesson(g, 0, again).credits, 0);
  assert.equal(g.school[0].runs, 2);
  // The slipstream lesson has a pace car to follow.
  const tow = lessonRun(g, 3);
  assert.equal(tow.rivals.length, 1);
  assert(tow.finishAt < tow.road.length);
});

test("Ghosts keep only the fastest solo run and replay it in step with the clock", () => {
  const store = memory();
  const slow = drive(newRun(garage(), 3), () => ({ gas: true }));
  const fast = drive(newRun(garage(), 3));
  assert(keepGhost(slow, store));
  assert(keepGhost(fast, store));
  assert(!keepGhost(slow, store));
  const ghost = ghostFor(calendar[3], store);
  assert.equal(ghost.ms, Math.round(fast.time * 1000));
  const mid = sampleAt(ghost.s, fast.time / 2);
  assert(mid.distance > 0 && mid.distance < fast.finishAt);
  assert(sampleAt(ghost.s, fast.time + 5).done);
  assert(ghostGap(ghost.s, mid.distance, fast.time / 2 + 1) > 0.9);
  const live = drive(newRun(garage(), 0, true));
  assert(!keepGhost(live, store));
});

test("Free drive: an open island edge drops the car into a backflip and twin-rocket recovery", () => {
  for (const still of [false, true]) {
    const s = newRun(garage(), null, false, { event: freeEvent(false), still, delay: 0 });
    const edge = s.road.edges[0];
    s.distance = edge.from + 10;
    s.lane = edge.side * (s.road.width - 1.2);
    s.lateral = edge.side * 6;
    s.speed = 40;
    stepRun(s, 0.05, { gas: true, turn: edge.side });
    assert(s.fall, "falls off the open side");
    let lowest = 0,
      flip = 0,
      lit = false;
    for (let i = 0; i < 400 && s.fall; i++) {
      stepRun(s, 1 / 60, { gas: true });
      if (!s.fall) break;
      lowest = Math.min(lowest, s.fall.y);
      flip = Math.min(flip, s.fall.flip);
      lit ||= s.fall.rockets;
    }
    assert(!s.fall && lit, "the rockets bring it back");
    assert(lowest < -3, "a real drop");
    assert(Math.abs(s.lane) < s.road.width - 1);
    if (still) assert.equal(flip, 0, "reduced motion skips the spin");
    else assert(Math.abs(flip + 2 * Math.PI) < 0.05, "one full backflip");
    assert.equal(s.falls, 1);
  }
  // A barrier side stays a wall.
  const s = newRun(garage(), null, false, { event: freeEvent(false), delay: 0 });
  const edge = s.road.edges[0];
  s.distance = edge.from + 10;
  s.lane = -edge.side * (s.road.width - 1.2);
  s.lateral = -edge.side * 6;
  s.speed = 40;
  stepRun(s, 0.05, { gas: true });
  assert(!s.fall && openSide(s.road, s.distance) === edge.side);
});

test("Point-to-point routes run on the free-drive loop, finish at the far end and keep records", () => {
  const free = circuit(freeEvent(false));
  assert.equal(free.starts.length, roadTrips.length);
  assert.notEqual(circuit(calendar[5]), free, "Orbit Skyline keeps its own road");
  for (const t of roadTrips)
    for (const ship of [false, true]) {
      const e = tripEvent(t.id, ship),
        g = garage();
      const s = drive(newRun(g, null, false, { event: e }));
      assert(s.finished && !s.road.closed);
      assert(s.road.at(s.road.length + 20).p.distanceTo(s.road.at(s.road.length).p) > 19);
      const pay = settleRace(g, s);
      assert(pay.medal > 0 && g.routes[e.slot].runs === 1);
      assert.equal(g.records.reduce((n, r) => n + r.runs, 0), 0);
    }
  // Free drive never finishes and counts loops.
  const s = newRun(garage(), null, false, { event: freeEvent(true), delay: 0 });
  s.distance = s.road.length - 5;
  s.speed = 60;
  stepRun(s, 0.5, { gas: true });
  assert(!s.finished && s.lap === 2);
});

test("Saved builds, undo and the save keep cosmetics separate from bought parts", () => {
  const g = garage(),
    spec = g.cars.merino;
  spec.rank = [2, 0, 0, 0, 0, 0];
  spec.decal = [3, 4, 1, 3, 2];
  spec.paint = "#123456";
  for (let i = 0; i < 4; i++) assert(saveBuild(g, spec, "Look " + i));
  assert(!saveBuild(g, spec), "four at most");
  spec.paint = "#ffffff";
  spec.rank[0] = 3;
  assert(loadBuild(g, spec, 1));
  assert.equal(spec.paint, "#123456");
  assert.equal(spec.rank[0], 3, "parts stay fitted");
  assert(dropBuild(g, spec, 0) && g.builds.merino.length === 3);
  const back = garage(JSON.parse(JSON.stringify(g)));
  assert.deepEqual(back.builds, g.builds);
  assert.deepEqual(back.cars.merino.decal, [3, 4, 1, 3, 2]);
  const junk = garage({
    builds: { merino: [{ name: "<b>", paint: "x", decal: [99] }], nope: [{}] },
    school: [{ medal: 9 }],
    routes: "x",
  });
  assert.equal(junk.builds.merino[0].name, "b");
  assert.equal(junk.builds.merino[0].decal[0], 0);
  assert(!junk.builds.nope);
  assert.equal(junk.school[0].medal, 0);
  assert.equal(junk.routes.length, 8);
  const h = history();
  h.mark(spec);
  spec.paint = "#00ff00";
  h.mark(spec);
  spec.decal[0] = 6;
  assert(h.undo(spec) && spec.decal[0] === 3);
  assert(h.undo(spec) && spec.paint === "#123456");
  assert(h.redo(spec) && spec.paint === "#00ff00");
  assert(!h.canRedo || h.redo(spec));
});

test("Compare uses the real physics: an upgraded build laps faster than stock", () => {
  const stock = buildSpec(0),
    tuned = buildSpec(0, { rank: [3, 3, 3, 3, 3, 3] });
  assert(lapEstimate(tuned) < lapEstimate(stock) - 1);
  assert(lapEstimate(buildSpec(6)) > 0);
});
