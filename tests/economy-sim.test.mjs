// F7: the economy simulation runs, is repeatable and respects the server's ceilings.
import { test } from "node:test";
import assert from "node:assert/strict";
import { simulate, goals, dayFor, report, profiles } from "../tools/economy-sim.mjs";
import { ceilings } from "../src/save/economy.js";

test("the simulation is repeatable and never pays past a ceiling", () => {
  assert.deepEqual(simulate("regular", 30), simulate("regular", 30));
  for (const k of Object.keys(profiles)) {
    const run = simulate(k, 60);
    for (const d of run.daily) assert.ok(d.finishWool <= ceilings.finishWoolPerDay, `${k} day ${d.day}`);
    assert.ok(run.total > 0);
  }
});

test("every player can buy something on day one, and signing in earns more than staying a guest", () => {
  const first = goals()[0][1];
  for (const k of Object.keys(profiles)) assert.equal(dayFor(simulate(k, 7), first), 1, k);
  assert.ok(simulate("regular", 90).total > simulate("guest", 90).total);
  const text = report(60).text;
  assert.match(text, /## Days until each goal is affordable/);
  assert.match(text, /## Findings/);
});
