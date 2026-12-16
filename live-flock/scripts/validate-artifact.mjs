import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const projectRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));
const workerPath = resolve(projectRoot, "dist/server/index.js");
const manifestPath = resolve(projectRoot, "dist/.openai/hosting.json");

const [source, manifest] = await Promise.all([
  readFile(workerPath, "utf8"),
  readFile(manifestPath, "utf8"),
]);
JSON.parse(manifest);

// A data URL forces ESM parsing even though the generated output has no package.json.
const moduleUrl = `data:text/javascript;base64,${Buffer.from(source).toString("base64")}`;
const workerModule = await import(moduleUrl);
assert.equal(
  typeof workerModule.default?.fetch,
  "function",
  `${pathToFileURL(workerPath)} must export default.fetch`,
);

console.log("Artifact is valid ESM and exports default.fetch");

// Run a signed-in pilot through the ledger and cloud save against the bundle
// itself, so a bundling mistake cannot pass on the strength of the sources.
const { server } = await import("../testing/pilot.mjs");
const s = server({ worker: workerModule.default });
const pilot = await s.signIn();
const carry = await pilot.as("carry", {
  save: "s-0123456789abcdef",
  rev: 1,
  wool: 40000,
  items: [],
});
assert.equal(carry.body.balance, 40000);
const buy = await pilot.as("spend", {
  id: "smoke-buy-1",
  item: "vehicle/puff",
  revision: 1,
});
assert.deepEqual([buy.status, buy.body.balance], [200, 10000]);
const paid = await pilot.as("claim", {
  claims: [
    {
      id: "smoke-run-1",
      kind: "finish",
      ref: "ring-rally/gate-1",
      result: { tier: 1, time: 90000 },
    },
  ],
});
assert.equal(paid.body.balance, 10000 + 1500 + 5000);
const { freshSave } = await import("../../src/save/schema.js");
const save = freshSave();
const pushed = await pilot.as("push", { save, base: 0 });
assert.equal(pushed.body.version, 1);
const pulled = await pilot.as("pull");
assert.equal(pulled.body.save.id, save.id);
assert(
  pulled.body.save.garage.vehicles.puff,
  "server-owned items are written into the copy",
);
const friend = await s.signIn();
const { code } = (await friend.as("me")).body;
assert.equal((await pilot.as("friend-add", { code })).body.state, "sent");
assert.equal(
  (await friend.as("friend-accept", { pilot: pilot.pilot })).body.state,
  "friends",
);
const board = await friend.as("board", { ref: "ring-rally/gate-1" });
assert.equal(board.body.entries[0].pilot, pilot.pilot);
assert.equal((await pilot.as("export")).body.account.pilot, pilot.pilot);
assert.equal(
  (await pilot.as("desk")).status,
  404,
  "the Buy Wool desk is off by default",
);
// Batch 3: goals, island visits, Loomworks, heats and the age rules.
const goals = (await pilot.as("goals")).body;
assert.equal(goals.daily.length, 3);
assert.equal((await friend.as("visit", { pilot: pilot.pilot })).status, 200);
const room = (await pilot.as("loom-create", { name: "Smoke room" })).body;
assert.equal(
  (await friend.as("loom-join", { code: room.code })).body.room,
  room.room,
);
assert.equal(
  (await friend.as("loom-state", { room: room.room })).body.members.length,
  2,
);
const heat = (
  await pilot.as("heat-create", { event: "ring-rally/gate-1", checkpoints: 2 })
).body;
assert.equal(
  (await friend.as("heat-join", { code: heat.code })).body.heat,
  heat.heat,
);
const young = await s.signIn(undefined, { birth: "2015-01" });
assert.equal((await young.as("me")).body.error, "age");
console.log(
  "Bundled ledger, rewards, cloud save, friends, boards, export, goals, islands, rooms, heats and age rules answer correctly",
);
