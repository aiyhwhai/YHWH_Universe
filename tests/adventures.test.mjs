import { test } from "node:test";
import assert from "node:assert/strict";
import { stats, inventory } from "../src/progression.js";
import {
  battle,
  turn,
  wild,
  power,
  tools,
  availableTool,
} from "../src/wild.js";
import { readOptions } from "../src/panels.js";
import { duel, bench, preview, resolve, friendlyTeam } from "../src/arena.js";
import {
  unlocked,
  checkpoint,
  remember,
  realms,
  forge,
} from "../src/campaign.js";
import {
  expedition,
  enterRoom,
  stepShrine,
  use,
  chimes,
  pads,
} from "../src/shrine.js";
import { syncFrame, frame, teamRun } from "../src/team.js";
import { validGuest } from "../src/room.js";
const me = { p: 9, gear: [3, 1] },
  them = { p: 8, gear: [0, 0] };
test("Camera, volume and battle settings tolerate incomplete or damaged saves", () => {
  assert.deepEqual(
    readOptions({ sensitivity: 600, volume: -1, fast: true, hints: false }),
    { sensitivity: 100, volume: 80, enabled: false, fast: true, hints: false },
  );
  assert.equal(readOptions({ volume: 0 }).volume, 0);
});
test("A tag preserves original HP and cooldowns. Damage previews do not mutate a fight", () => {
  const b = inventory({ caught: ["bonbon", "sleet", "berry"] });
  const s = battle(0, stats(b, 0), wild[4], [0, 0], 4);
  const team = bench(s, b);
  const pre = structuredClone(s);
  const hint = preview(s, "power");
  assert.deepEqual(s, pre);
  assert.equal(turn(s, "power").damage, hint.damage);
  const store = s.hp;
  assert.equal(team.swap(8).act, "tag");
  assert.equal(team.swap(0), undefined);
  turn(s, "tap");
  turn(s, "tap");
  assert.equal(team.swap(0).act, "tag");
  assert.ok(s.hp <= store);
});
test("Duels cannot advance on one input, reused snapshots or invalid moves", () => {
  const link = { peer: them, remote: [], wake() {} };
  const fight = duel(link, me);
  fight.submit("tap");
  fight.submit("power");
  assert.deepEqual(link.data, [0]);
  assert.equal(fight.read(), undefined);
  link.remote = [5];
  assert.equal(fight.read(), undefined);
  link.remote = [0];
  assert.equal(fight.read().loss, 16);
  assert.equal(fight.read(), undefined);
  fight.submit("power");
  assert.equal(fight.read(), undefined);
});
test("Duel results mirror for every pilot, item and attack sequence", () => {
  for (let p = 0; p < 20; p++) {
    const player = { p, gear: [p % 6, p % 5] };
    const a = friendlyTeam(player, them),
      b = friendlyTeam(them, player);
    for (let n = 1; n < 25; n++) {
      const moves = [
        n % 4 === 0 ? 2 : n % 4 === 1 ? 1 : 0,
        n % 3 === 0 ? 1 : 0,
      ];
      const x = resolve(a, moves, n),
        y = resolve(b, moves.reverse(), n);
      assert.deepEqual(a, [b[1], b[0]]);
      if (x.result) {
        assert.equal(
          y.result,
          { win: "lost", lost: "win", draw: "draw" }[x.result],
        );
        break;
      }
    }
  }
});
test("Gear can be forged, equipped, upgraded and reloaded without overspending", () => {
  const b = inventory();
  assert.equal(forge(b, 1, 0), false);
  assert.ok(forge(b, 0, 0));
  assert.deepEqual(b.parts, [0, 0]);
  assert.equal(forge(b, 0, 0), false);
  b.parts = [20, 20];
  assert.ok(forge(b, 0, 0) && forge(b, 0, 0));
  assert.equal(forge(b, 0, 0), false);
  assert.equal(stats(inventory(b), 0).sword, 3);
  for (let i = 0; i < 6; i++)
    assert.ok(
      Number.isFinite(
        turn(battle(0, stats(b, 0), wild[2], [i, 0], 4), "power").damage,
      ),
    );
});
test("Old saves unlock Ember Vault. New players cannot skip straight to Eclipse", () => {
  assert.ok(
    unlocked(inventory({ temple: { won: true, keys: [1, 2, 3] } }).temple, 1),
  );
  const b = inventory({
    temple: { selected: 3, stages: [{}, { won: true }, { won: true }] },
  });
  assert.equal(b.temple.selected, 0);
  assert.equal(remember(b.temple, 3, [1, 2, 3], true), false);
  assert.ok(!availableTool(b, tools[1][4]));
});
for (let stage = 0; stage < 4; stage++)
  test("Solve both puzzles and defeat " + realms[stage].boss, () => {
    const b = inventory();
    for (let n = 0; n < stage; n++) remember(b.temple, n, [1, 2, 3], true);
    const s = expedition(
      checkpoint(b.temple, stage),
      stats(b, 0),
      [0, 0],
      stage,
    );
    enterRoom(s, 1);
    const [start, end] = pads(s);
    s.goal = start;
    for (let j = 0; j < 380; j++) stepShrine(s, 0.01, 0, 0);
    assert.equal(s.tiles, 1);
    assert.equal(s.charge, realms[stage].timer);
    s.goal = end;
    stepShrine(s, 0.01, 0, 0);
    use(s, "roll");
    for (let j = 0; j < 200; j++) stepShrine(s, 0.01, 0, 0);
    assert.deepEqual(s.seals, [1]);
    enterRoom(s, 2);
    for (const n of realms[stage].song) {
      s.cool = 0;
      Object.assign(s, chimes(s)[n]);
      use(s, "fire");
      stepShrine(s, 0.01, 0, 0);
    }
    assert.deepEqual(s.seals, [1, 2]);
    for (const room of [3, 4]) {
      assert.ok(enterRoom(s, room));
      const phases = new Set();
      for (let i = 0; i < 4400 && s.enemies.length && !s.result; i++) {
        if (s.shield) {
          phases.add(s.shield);
          s.goal = pads(s)[s.shield - 1];
        }
        if (s.hp <= s.max - 2) use(s, "tool");
        if (
          s.shots.some((o) => o.bad && Math.hypot(s.x - o.x, s.z - o.z) < 1.1)
        )
          use(s, "nova");
        use(s, "fire");
        stepShrine(s, 0.01, 0, 0);
      }
      if (room === 4) assert.deepEqual([...phases], [1, 2]);
    }
    assert.equal(s.result, "won");
    assert.ok(remember(b.temple, stage, s.seals, true));
    assert.equal(remember(b.temple, stage, s.seals, true), false);
    assert.ok(checkpoint(inventory(b).temple, stage).won);
  });
test("Co-op snapshots mirror both actors. A single guest input is applied once", () => {
  const get = () =>
    expedition({ keys: [] }, stats(inventory(), 0), [0, 1], 0, [3, 1]);
  const host = get(),
    guest = get(),
    link = { remote: [1, 0, 0, 0, 1, 0] };
  const a = teamRun(
    host,
    link,
    () => {},
    () => {},
  );
  a.step(0, 0, false);
  a.step(0, 0, false);
  assert.equal(host.shots.length, 2);
  a.write();
  syncFrame(guest, link.data, () => {});
  assert.equal(host.x, guest.partner.x);
  assert.equal(host.partner.x, guest.x);
  assert.equal(host.shots.length, guest.shots.length);
  assert.ok(JSON.stringify(link.data).length < 1600);
  syncFrame(guest, [1, 0, 0], () => assert.fail());
  link.remote = [1, 0, 0, 0, 2, 10];
  a.step(0, 0, false);
  for (let i = 0; i < 150; i++) stepShrine(host, 0.01, 0, 0);
  assert.equal(host.room, 1);
});
test("Invalid remote items cannot reach the renderer", () => {
  const p = {
    id: "a".repeat(24),
    seq: 1,
    age: 10,
    p: 8,
    zone: 0,
    pose: 0,
    x: 0,
    y: 0,
    z: 0,
    yaw: 0,
    lean: 0,
    trail: 1,
  };
  assert.ok(validGuest({ ...p, gear: [5, 4] }));
  assert.ok(!validGuest({ ...p, gear: [7, 1] }));
  assert.ok(!validGuest({ ...p, gear: [1, 5] }));
});
test("A cleared chapter awards its own utility and old swords keep their rank", () => {
  const b = inventory({ blades: [2, 3, 0] });
  for (let i = 0; i < 4; i++) {
    assert.ok(remember(b.temple, i, [1, 2, 3], true));
    assert.equal(availableTool(b, tools[1][3]), i >= 1);
    assert.equal(availableTool(b, tools[1][4]), i === 3);
  }
  assert.deepEqual(inventory(b).blades, [2, 3, 1]);
});
test("Nova clears projectiles, and the compass resets it once per cooldown", () => {
  const s = expedition({ keys: [] }, stats(inventory(), 0), [4, 4], 3);
  enterRoom(s, 3);
  use(s, "fire");
  assert.ok(s.shots[0].pierce);
  s.shots.push({ bad: true });
  assert.equal(use(s, "nova"), "nova");
  assert.ok(!s.shots.some((o) => o.bad));
  assert.equal(use(s, "nova"), undefined);
  assert.equal(use(s, "tool"), "tool");
  assert.equal(s.nova, 0);
  assert.equal(use(s, "nova"), "nova");
  assert.equal(use(s, "tool"), undefined);
  assert.equal(s.wait, 3.5);
});
test("Later co-op rooms carry guest sword rank and reject a stale chime", () => {
  const host = expedition(
    { keys: [] },
    stats(inventory(), 0),
    [3, 3],
    2,
    [5, 3],
  );
  const link = { remote: [] };
  const coop = teamRun(
    host,
    link,
    () => {},
    () => {},
  );
  enterRoom(host, 2);
  link.remote = [1, 0, 0, 0, 1, 18, 3, 8];
  coop.step(0, 0, false);
  assert.equal(host.partner.goal, null);
  link.remote = [host.rev, 0, 0, 0, 2, 18, 3, 8];
  coop.step(0, 0, false);
  assert.equal(host.partner.skills.sword, 3);
  for (let i = 0; i < 100; i++) stepShrine(host, 0.01, 0, 0);
  assert.deepEqual(host.played, [1]);
});
