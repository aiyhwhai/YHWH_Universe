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
assert.equal((await friend.as("friend-accept", { pilot: pilot.pilot })).body.state, "friends");
const board = await friend.as("board", { ref: "ring-rally/gate-1" });
assert.equal(board.body.entries[0].pilot, pilot.pilot);
assert.equal((await pilot.as("export")).body.account.pilot, pilot.pilot);
assert.equal((await pilot.as("desk")).status, 404, "the Buy Wool desk is off by default");
console.log("Bundled ledger, rewards, cloud save, friends, boards and export answer correctly");

// Online snooker through the bundle: two seats, then the breaker's stroke is
// played by the server's own copy of the physics and rules.
{
  const { memoryD1 } = await import("../testing/d1.mjs");
  const env = { DB: memoryD1().DB };
  const call = async (body) => {
    const r = await workerModule.default.fetch(
      new Request("https://example.test/v1/snooker", {
        method: "POST",
        headers: { Origin: "https://aiyhwhai.github.io", "Content-Type": "text/plain" },
        body: JSON.stringify({ room: "SNK123", ...body }),
      }),
      env,
    );
    assert.equal(r.status, 200);
    return r.json();
  };
  const a = "a".repeat(64),
    b = "b".repeat(64);
  assert.equal((await call({ op: "join", secret: a })).seat, 0);
  const seated = await call({ op: "join", secret: b });
  assert.equal(seated.seat, 1);
  const hit = await call({
    op: "strike",
    secret: a,
    rev: seated.rev,
    input: { angle: 0, power: 0.6, side: 0, top: 0, cue: [737, 889 - 120] },
  });
  assert.equal(hit.error, "");
  assert(hit.frame.strokes === 1 && hit.replay, "the server played the break");
  console.log("Bundled online snooker plays a stroke");
}
