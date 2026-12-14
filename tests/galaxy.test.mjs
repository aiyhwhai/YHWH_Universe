import test from "node:test";
import assert from "node:assert/strict";
import { student, available, train, recordTennis } from "../src/academy.js";
import { adventure, capersStep, chapters } from "../src/capers.js";
import {
  tracks,
  portGames,
  courts,
  restartRace,
  raceKey,
} from "../src/galaxy.js";
import { choice } from "../src/leagues.js";
import { worlds } from "../src/space.js";
import { tennisStep, match, intercept, armDrive } from "../src/tennis.js";
import { startRace, raceStep } from "../src/aurora.js";
import { stats, inventory } from "../src/progression.js";
test("All orbital events link to a playable venue with distinct saves", () => {
  const keys = new Set();
  worlds.forEach((v, i) => {
    const games = portGames(i);
    assert.equal(games.length, i === 3 ? 2 : 1);
    for (const game of games) {
      if (game.kind === "Tennis")
        assert.equal(courts[Number(game.link.split("-")[1])].port, i);
      if (game.kind === "Race")
        assert.equal(tracks[Number(game.link.split("-")[1])].port, i);
    }
  });
  for (let n = 0; n < tracks.length; n++)
    for (const stage of [0, 1]) {
      keys.add(raceKey(n, stage));
      if (n)
        assert.deepEqual(choice(restartRace(n, stage)), ["circuit", stage, n]);
    }
  assert.equal(keys.size, 10);
  assert(!choice("level-1", new Set()));
  assert.deepEqual(choice("level-2", new Set(["chapter1"])), ["comet", 2]);
});
test("Tennis ranks persist per pilot, cap at three and never spend unearned points", () => {
  const bag = inventory(),
    p = bag.pilots[0].academy;
  assert.equal(train(p, 0), false);
  for (let i = 1; i <= 4; i++) recordTennis(p, { venue: i }, true);
  recordTennis(p, { venue: 1 }, true);
  recordTennis(p, { drill: true, score: 10 });
  recordTennis(p, { drill: true, score: 1 });
  assert.equal(available(p), 7);
  for (let i = 0; i < 3; i++) assert(train(p, 0));
  assert(!train(p, 0));
  assert(train(p, 1));
  assert(train(p, 2));
  const saved = inventory(JSON.parse(JSON.stringify(bag)));
  assert.deepEqual(stats(saved, 0).training, [3, 1, 1]);
  assert.deepEqual(stats(saved, 1).training, [0, 0, 0]);
  assert.deepEqual(
    student({ drill: -1, wins: [1, 1, 8], ranks: [3, 3, 3] }).ranks,
    [1, 0, 0],
  );
});
function returnBall(x = 0) {
  const s = match();
  Object.assign(s, {
    phase: "play",
    rally: 2,
    incoming: true,
    x,
    ball: { x: 0, y: 1.55, z: 3.72, vx: 0, vy: -1, vz: 6 },
    remaining: 0.398,
  });
  return s;
}
test("Two taps before contact select the requested shot, including on touch", () => {
  for (const [first, second, shot] of [
    [false, false, "Flat"],
    [false, true, "Lob"],
    [true, false, "Drop"],
    [true, true, "Slice"],
  ]) {
    const s = returnBall();
    for (let i = 0; i < 60 && s.incoming; i++)
      tennisStep(s, 1 / 120, 0, i === 0 || i === 11, {
        slice: i === 0 ? first : i === 11 && second,
      });
    assert.equal(s.shot, shot);
  }
});
test("An armed rescue spends one meter, runs across court and lofts a legal return", () => {
  const s = returnBall(-5);
  assert(!armDrive(s));
  s.drive = 100;
  assert(armDrive(s));
  tennisStep(s, 1 / 120, 0, true, { slice: true });
  assert(s.saving && !s.armed && s.drive === 0 && s.x < -4.5);
  for (let i = 0; i < 80 && s.incoming; i++) tennisStep(s, 1 / 120, 0, false);
  assert.equal(s.shot, "Orbit Save");
  assert.equal(s.saves, 1);
  assert.equal(s.drives, 0);
  assert.equal(s.drive, 0);
  assert(!s.saving && !s.incoming);
  assert(s.landZ < -5);
});
for (let drill of [false, true])
  for (let n = 0; n < 5; n++) {
    if (drill && n) continue;
    test(
      drill
        ? "Ten feeds including three drop targets"
        : "Playable win at " + (courts[n]?.court || "Sky Tennis"),
      () => {
        const s = match(0, 0, 0, n, drill);
        let res = "";
        for (let t = 0; t < 30000; t++) {
          const x = s.incoming ? intercept(s, s.z) : 0;
          let axis = Math.max(-1, Math.min(1, (x - s.x) * 4));
          const swing =
            s.phase === "serve" || (s.incoming && s.ball.z > s.z - 1);
          if (s.drive >= 100 && !s.armed) armDrive(s);
          if (drill) axis = swing ? Math.sign(s.target.x) : 0;
          const ev = tennisStep(s, 1 / 120, axis, swing, {
            held: !drill && s.incoming && s.ball.z > 2.65,
            slice: drill && s.target.short,
            spin: drill && s.target.short && swing ? 1 : 0,
          });
          if (ev === "finish") {
            res = ev;
            break;
          }
        }
        assert.equal(res, "finish");
        assert.equal(s.score, drill ? 10 : 5);
        if (!drill) assert(s.drives >= 1);
        assert(s.opponent < s.score);
      },
    );
  }
for (let n = 0; n <= 4; n++)
  for (const stage of [0, 1]) {
    test(
      tracks[n].name + " class " + stage + " has a continuous, winnable course",
      () => {
        const r = startRace(stats(inventory(), 0), "god", stage, n);
        const { items, bendAt, length } = r.course;
        let event;
        for (let i = 0; i < 120 * 110; i++) {
          const d = r.distance % length;
          const goal = items.find((a) => a[0] > d);
          const target = goal && goal[0] - d < 52 ? goal[1] : 0;
          const axis = (target - r.lane) * 0.25 + bendAt(d + 10) * 0.6;
          event = raceStep(
            r,
            1 / 120,
            Math.max(-1, Math.min(1, axis)),
            true,
            false,
          );
          if (event === "finish") break;
        }
        assert.equal(event, "finish");
        assert.equal(r.place, 1);
        assert.equal(r.splits.length, 2);
        assert(r.life > 0 && r.pads > 6);
        const path = r.course.path;
        for (let i = 0; i < path.length; i++) {
          const a = path[i],
            b = path[(i + 1) % path.length];
          assert(a.p.distanceTo(b.p) < 1.5 && a.up.dot(b.up) > 0.96);
        }
      },
    );
  }

for (let hz of [60, 120])
  for (let i = 0; i < chapters.length; i++) {
    test(
      chapters[i].name +
        " can be cleared with only movement and jump at " +
        hz +
        " Hz",
      () => {
        const s = adventure(i);

        let prev = 0;
        for (let j = 0; j < hz * 55; j++) {
          const p = s.pads[s.floor];
          if (p) prev = s.floor;
          const next = s.pads[prev + 1];
          const foe = s.bugs.find(
            (b) => !b.dead && b.x > s.x && b.x - s.x < 2.8 && b.pad === s.floor,
          );
          let jump = p
            ? (next && s.x > p.b + p.dx - 0.67) || !!foe
            : s.charge &&
              next &&
              s.vy < 0 &&
              s.x < next.a + next.dx &&
              s.y < next.y + 0.2 &&
              s.x < next.a + next.dx - 0.2;
          const e = capersStep(s, 1 / hz, 1, jump, true, false);
          if (e === "respawn") assert.equal(s.floor, s.checkpoint);
          if (e === "finish") break;
        }
        assert(s.life > 0 && s.score >= 20 && s.checkpoint && s.cleared);
      },
    );
  }
test("Holding the shot and aiming early keeps the trainee planted for every feed", () => {
  const s = match(0, 0, 0, 0, true);
  let event;
  for (let i = 0; i < 120 * 90; i++) {
    const back = s.target.short;
    event = tennisStep(s, 1 / 120, Math.sign(s.target.x), false, {
      held: true,
      slice: back,
      spin: back ? 1 : 0,
    });
    if (event === "finish") break;
  }
  assert.equal(event, "finish");
  assert.equal(s.score, 10);
});
import { courtCue } from "../src/court.js";
test("Court cues replace duplicate rally counts with movement and timing hints", () => {
  const s = returnBall();
  s.ball.z = 1;
  s.shot = "Drop";
  assert.deepEqual(courtCue(s), ["Move in", "RALLY 2"]);
  s.ball.z = s.z - 1;
  assert.equal(courtCue(s)[0], "Hit!");
  s.incoming = false;
  assert.equal(courtCue(s)[0], "Recover");
  assert.equal(courtCue(match(0, 4, 4))[1], "DECIDING POINT");
  assert.equal(courtCue(match(0, 4, 0, 0, true))[1], "RIGHT · BACK + SLICE");
});
