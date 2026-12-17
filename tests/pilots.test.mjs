// The 101 pilots: the twenty the game shipped with, the eighty of the 2026
// gallery and Lowfold's Sheep Devil (docs/fleecefall/pilots.md). Checks the
// save IDs, the rules that open each earned pilot, the wardrobe groups and
// text, the battle powers, and the roster data the art is built from.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { sheep, starters, wildFlock, districts as districtGames, games as gameIds, vehicles, freeVehicles } from "../src/save/catalog.js";
import { earnRules, rankPoints, districtTier, met, canFly, flyable } from "../src/save/pilots.js";
import { normalise } from "../src/save/schema.js";

const roster = JSON.parse(readFileSync(new URL("../docs/fleecefall/pilots.json", import.meta.url), "utf8"));
const now = Date.UTC(2026, 11, 16);
const fresh = () => normalise({}, { now });
const medal = (save, game, tier) => {
  save.medals[`${game}/test-${tier}`] = { tier, time: null, score: 100, runs: 1, at: now, verified: false };
  return save;
};

test("the 101 save IDs: the classic twenty first, then the gallery's eighty in its order, then Sheep Devil", () => {
  assert.equal(sheep.length, 101);
  assert.equal(new Set(sheep).size, 101, "no ID twice");
  assert.equal(starters, 8);
  assert.deepEqual(
    sheep.slice(20),
    roster.pilots.map((p) => p.id),
  );
  assert.deepEqual(
    roster.pilots.map((p) => p.n),
    Array.from({ length: 81 }, (_, i) => 21 + i),
  );
  assert.equal(sheep.at(-1), "devil", "new pilots join at the end: save IDs never move");
  for (const id of sheep) assert.match(id, /^[a-z][a-z0-9-]*$/, id);
  // Pilot and vehicle IDs are separate lists: a shared word (manta, halo) is fine.
  assert.ok(vehicles.length && freeVehicles.street);
});

test("the Wild Flock is the first twelve wild sheep and the ten new ones, and only they are caught", () => {
  assert.equal(wildFlock.length, 22);
  assert.deepEqual(wildFlock.slice(0, 12), sheep.slice(starters, 20));
  const caught = roster.pilots.filter((p) => p.unlock.kind === "wild").map((p) => p.id);
  assert.deepEqual(wildFlock.slice(12), caught);
  for (const id of sheep.slice(20)) assert.equal(wildFlock.includes(id) || !!earnRules[id], true, id + " has a way in");
  for (const id of wildFlock) assert.equal(earnRules[id], undefined, id + " is caught, not earned");
});

test("every earn rule names a real game, event, district, stage or milestone, and matches the roster", async () => {
  const { catalogue } = await import("../fleecefall/src/play-events.js");
  const kinds = { medal: 0, event: 0, rank: 0, stage: 0, other: 0 };
  for (const p of roster.pilots) {
    const r = earnRules[p.id];
    const u = p.unlock;
    if (u.kind === "wild") continue;
    assert.ok(r, p.id);
    if (u.kind === "medal") {
      kinds.medal++;
      assert.deepEqual(r, { game: u.game, tier: u.tier }, p.id);
      assert.ok(gameIds.includes(r.game) && r.game !== "snooker-practice", p.id);
    } else if (u.kind === "event") {
      // One event of one game, by its medal id: Sheep Devil and Devil's Due.
      kinds.event++;
      assert.deepEqual(r, { event: u.event, tier: u.tier }, p.id);
      const [game, event] = r.event.split("/");
      assert.ok(gameIds.includes(game) && catalogue[game].some((e) => e.id === event && !e.practice), p.id);
    } else if (u.kind === "rank") {
      kinds.rank++;
      assert.deepEqual(r, { district: u.district, tier: u.tier }, p.id);
      assert.ok(districtGames[r.district], p.id);
    } else if (u.kind === "stage") {
      kinds.stage++;
      assert.deepEqual(r, { stage: u.stage }, p.id);
      assert.ok(r.stage >= 1 && r.stage <= 9, p.id);
    } else {
      kinds.other++;
      const expected = { tutorial: { flag: "first-launch" }, aureus: { aureus: true }, "districts-gold": { goldInEvery: "district" }, car: { car: true }, "rocket-part": { rocketPart: true }, part: { part: 3 } }[u.kind];
      assert.deepEqual(r, expected, p.id);
    }
    assert.ok([1, 2, 3].includes(r.tier ?? 1), p.id);
  }
  assert.deepEqual(kinds, { medal: 42, event: 1, rank: 13, stage: 9, other: 6 });
  // Each medal game opens one pilot per tier, and no two pilots share a rule.
  const seen = new Set(Object.values(earnRules).map((r) => JSON.stringify(r)));
  assert.equal(seen.size, Object.keys(earnRules).length);
  // The market district is opt-in: no pilot is a reward for opening it.
  for (const r of Object.values(earnRules)) assert.notEqual(r.flag, "wallsheep");
});

test("district ranks use the trophy shelf's bands", async () => {
  const data = await import("../fleecefall/src/data.js");
  const rules = await import("../fleecefall/src/rules.js");
  assert.deepEqual([...rankPoints], data.ranks.map((r) => r.points));
  const save = fresh();
  for (const [k, list] of Object.entries(districtGames)) assert.equal(districtTier(save, k), 0, k);
  medal(save, "fleece-speed", 2);
  medal(save, "rocket-circuit", 1);
  assert.equal(districtTier(save, "speed"), 1);
  medal(save, "ring-rally", 3);
  assert.equal(districtTier(save, "speed"), 2);
  for (const k of Object.keys(districtGames)) assert.equal(districtTier(save, k), rules.districtRank(save, k), k);
});

test("a fresh save flies the eight starters; medals, ranks, growth and milestones open the rest", () => {
  const save = fresh();
  assert.deepEqual(flyable(save), sheep.slice(0, starters));
  assert.equal(canFly(save, "nope"), false);
  assert.equal(canFly(save, "bonbon"), false, "wild sheep wait to be caught");

  medal(save, "snowboard-downhill", 2);
  assert.ok(canFly(save, "frost") && canFly(save, "slush"), "silver opens the silver and the bronze pilot");
  assert.equal(canFly(save, "solstice"), false, "gold's pilot waits for gold");

  save.island.stage = 4;
  assert.ok(["pip", "urze", "saffron", "candy"].every((id) => canFly(save, id)));
  assert.equal(canFly(save, "bram"), false);

  save.flags.push("first-launch");
  assert.ok(canFly(save, "rocket"));

  assert.equal(canFly(save, "axle"), false);
  save.garage.vehicles.velvet = save.garage.vehicles.merino;
  assert.equal(canFly(save, "axle"), !!vehicles.find(([k, kind]) => k === "velvet" && kind === "street"));

  assert.equal(canFly(save, "vinyl"), false);
  save.rocket.owned.push("hull/chrome");
  assert.ok(canFly(save, "vinyl"));

  assert.equal(canFly(save, "rivet"), false);
  save.garage.vehicles.merino.rank[2] = 3;
  assert.ok(canFly(save, "rivet"));

  assert.equal(canFly(save, "wallsheep"), false);
  save.flags.push("wallsheep");
  assert.equal(canFly(save, "wallsheep"), false, "opening the market opens nothing");
  medal(save, "trick-shots", 3);
  assert.ok(canFly(save, "wallsheep"), "Moonpool's Bronze rank opens WallSheep");

  assert.equal(canFly(save, "goldgod"), false);
  for (const list of Object.values(districtGames)) medal(save, list[0], 3);
  assert.ok(canFly(save, "goldgod"));

  assert.equal(canFly(save, "aureus"), false, "Aureus keeps the 1,000,000 $YHWH gate");
  save.island.aureus = { sky: "dawn" };
  assert.ok(canFly(save, "aureus"));
  assert.ok(met(save, earnRules.aureus));

  // Sheep Devil opens with his own event, not with any medal in the city.
  assert.equal(canFly(save, "devil"), false);
  medal(save, "lowfold", 3);
  save.medals["lowfold/harbour-drop"] = { ...save.medals["lowfold/test-3"] };
  assert.equal(canFly(save, "devil"), false, "gold elsewhere in Lowfold is not his due");
  save.medals["lowfold/devils-due"] = { ...save.medals["lowfold/test-3"], tier: 1 };
  assert.ok(canFly(save, "devil"), "any medal in Devil's Due");
});

test("the save keeps a worn pilot only while it can fly, so a hand-edited save cannot wear a locked one", () => {
  const locked = normalise({ pilot: { sheep: "solstice", buddy: "frost" } }, { now });
  assert.equal(locked.pilot.sheep, "god");
  assert.equal(locked.pilot.buddy, null);
  const earned = normalise({ pilot: { sheep: "solstice", buddy: "frost" }, medals: { "snowboard-downhill/downhill-run": { tier: 3, runs: 1 } } }, { now });
  assert.equal(earned.pilot.sheep, "solstice");
  assert.equal(earned.pilot.buddy, "frost");
  const caught = normalise({ pilot: { sheep: "sporeling", flock: ["sporeling", "bonbon", "rocket", "god"] } }, { now });
  assert.equal(caught.pilot.sheep, "sporeling");
  assert.deepEqual(caught.pilot.flock, ["bonbon", "sporeling"], "the flock holds wild sheep only, in Wild Flock order");
  // The pilot is worked out last but keeps its place in the save object.
  assert.equal(Object.keys(fresh())[Object.keys(fresh()).indexOf("pilot")], "pilot");
  assert.deepEqual(Object.keys(normalise(fresh(), { now })), Object.keys(fresh()));
});

test("Fleecefall knows every pilot: a look, a wardrobe group, earn text and a battle power", async () => {
  const { sheepLooks } = await import("../fleecefall/src/models.js");
  const { pilotGroups, earnText, powers, wildLevels } = await import("../fleecefall/src/pilots.js");
  // The same strings module pilots.js uses: its import carries a ?v= hash.
  const spec = readFileSync(new URL("../fleecefall/src/pilots.js", import.meta.url), "utf8").match(/"\.\/(strings\.js[^"]*)"/)[1];
  const { setLanguage } = await import("../fleecefall/src/" + spec);
  const { effects } = await import("../src/wild.js");
  const grouped = pilotGroups.flatMap((g) => g.ids);
  assert.deepEqual([...grouped].sort(), [...sheep].sort(), "every pilot in exactly one group");
  assert.equal(grouped.length, 101);
  const byId = Object.fromEntries(roster.pilots.map((p) => [p.id, p]));
  for (const id of sheep) {
    const l = sheepLooks[id];
    assert.ok(l?.name, id + " has a look");
    for (const k of ["wool", "face", "horn"]) assert.match(l[k], /^#[0-9a-f]{6}$/, id + " " + k);
    const p = byId[id];
    if (!p) continue;
    assert.equal(l.name, p.name, id);
    assert.deepEqual([l.wool, l.face, l.horn], [p.wool, p.face, p.horn].map((c) => c.toLowerCase()), id);
    assert.deepEqual(powers[id], [p.power.type, p.power.move, p.power.effect], id);
    assert.ok(Object.hasOwn(effects, p.power.effect), id);
  }
  assert.equal(Object.keys(powers).length, 81);
  setLanguage("en");
  assert.equal(earnText("god"), "");
  assert.equal(earnText("bonbon"), "Catch in Wild Flock");
  assert.equal(earnText("sporeling"), "Catch in Wild Flock");
  assert.equal(earnText("frost"), "Silver medal in Snowboard Downhill");
  assert.equal(earnText("taffy"), "Speed district, Bronze rank");
  assert.equal(earnText("wallsheep"), "Moonpool district, Bronze rank");
  assert.equal(earnText("candy"), "Island stage 5");
  assert.equal(earnText("rocket"), "Your first launch");
  assert.equal(earnText("vinyl"), "Buy a part for your rocket");
  assert.equal(earnText("rivet"), "A vehicle part at rank 3");
  assert.equal(earnText("devil"), "Bronze medal in Devil's Due, Lowfold");
  // A rule that names one event tells it by the play menu's own name for it.
  const { catalogue } = await import("../fleecefall/src/play-events.js");
  for (const [id, r] of Object.entries(earnRules)) {
    if (!r.event) continue;
    const [game, event] = r.event.split("/");
    assert.ok(earnText(id).includes(catalogue[game].find((e) => e.id === event).name + ", "), id);
  }
  for (const id of sheep.slice(starters)) assert.ok(earnText(id), id + " says how it is earned");
  setLanguage("pt-PT");
  assert.equal(earnText("frost"), "Medalha de Prata em Snowboard Downhill");
  assert.equal(earnText("devil"), "Medalha de Bronze em Devil's Due, Lowfold");
  setLanguage("en");
  assert.deepEqual(Object.keys(wildLevels).sort(), [...wildFlock.slice(12)].sort());
});

test("Wild Flock: the new wild sheep fight in the classic shape, and every pilot brings a power", async () => {
  const W = await import("../src/wild.js");
  const { creatureOf, pilotPower, pilotIndex } = await import("../fleecefall/src/game-wild.js");
  const { catalogue, locked } = await import("../fleecefall/src/play-events.js");
  for (const id of wildFlock) {
    const w = creatureOf(id);
    assert.ok(w, id);
    for (const k of ["key", "name", "wool", "color", "type", "move", "effect", "level", "health"]) assert.ok(w[k] !== undefined, id + " " + k);
    assert.equal(w.health, 52 + w.level * 9);
    assert.equal(w.stats.length, 6);
  }
  assert.deepEqual(creatureOf("bonbon"), W.creature.bonbon, "the first twelve stay the classic ones");
  for (const id of sheep) {
    const p = pilotPower(id);
    assert.ok([0, 1, 2].includes(p.type) && p.move && Object.hasOwn(W.effects, p.effect), id);
  }
  assert.deepEqual(pilotPower("crazy"), W.power(pilotIndex("crazy")));
  // Every wild sheep is on exactly one trail, and the trails open in order.
  const trails = catalogue["wild-flock"].filter((e) => e.foes);
  assert.deepEqual(trails.flatMap((e) => e.foes).sort(), [...wildFlock].sort());
  const save = normalise({}, { now });
  assert.ok(locked("wild-flock", trails.find((e) => e.id === "fernlight-trail"), save));
  save.medals["wild-flock/star-trail"] = { tier: 1, time: null, score: 1, runs: 1, at: now, verified: false };
  assert.equal(locked("wild-flock", trails.find((e) => e.id === "fernlight-trail"), save), "");
  assert.ok(locked("wild-flock", trails.find((e) => e.id === "tidewind-trail"), save));
});

test("Wild Flock: a careful run clears the two long trails, and charging in loses them", async () => {
  const W = await import("../src/wild.js");
  const { creatureOf, pilotPower, pilotIndex, pilotStats } = await import("../fleecefall/src/game-wild.js");
  const { catalogue, wildTier } = await import("../fleecefall/src/play-events.js");
  const ev = Object.fromEntries(catalogue["wild-flock"].map((e) => [e.id, e]));
  // Throw from a good chance, brace for the big hits, finish with Power when out of balls.
  const run = (foes, careful, seed, pilot) => {
    let r = seed;
    const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
    let s = null, balls = 5, won = 0, caught = 0;
    for (const k of foes) {
      const hp = s?.hp;
      s = W.battle(pilotIndex(pilot), pilotStats({ pilot: { flock: wildFlock.slice(0, 12) } }), creatureOf(k), [0, 0], balls);
      s.special = pilotPower(pilot);
      if (hp != null) s.hp = Math.min(s.max, hp + Math.round(s.max * 0.25));
      while (!s.result) {
        let a = "tap";
        if (W.ready(s, "catch") && (!careful || W.chance(s) >= 60)) a = "catch";
        else if (careful && W.intent(s).big && W.ready(s, "rest")) a = "rest";
        else if (W.ready(s, "power") && (s.foe > W.catchLine(s) + 25 || s.balls === 0)) a = "power";
        W.turn(s, a, rnd);
      }
      balls = s.balls;
      if (s.result === "lost") break;
      won++;
      if (s.result === "caught") caught++;
    }
    return wildTier(won, foes.length, caught);
  };
  for (const id of ["fernlight-trail", "tidewind-trail"]) {
    assert.equal(ev[id].foes.length, 5);
    for (const pilot of ["god", "rocket", "sporeling"]) {
      const careful = Array.from({ length: 10 }, (_, i) => run(ev[id].foes, true, i + 1, pilot));
      const reckless = Array.from({ length: 10 }, (_, i) => run(ev[id].foes, false, i + 1, pilot));
      assert.ok(careful.filter(Boolean).length >= 9, `${id} with ${pilot}: ${careful}`);
      assert.ok(reckless.filter(Boolean).length <= 2, `${id} with ${pilot}: ${reckless}`);
    }
  }
});
