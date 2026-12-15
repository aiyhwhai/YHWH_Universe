import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { decodeParts } from "../src/atelier.js";
import {
  choices,
  decode,
  encode,
  fromLink,
  interpret,
  journal,
  link,
  message,
  original,
  planWithBrowser,
  valid,
} from "../src/wishes.js";
import {
  cloud,
  cloudPad,
  byCloud,
  cloudWalk,
  respectCloud,
  approachCloud,
} from "../src/cloud-travel.js";
import { directions } from "../src/sky-guide.js";
import { groundMove, fresh, approach } from "../src/motion.js";

test("Aureus uses an independent, on-demand Blender pack with seven articulated parts", () => {
  const data = readFileSync("assets/cloudspire.glb");
  assert.ok(data.byteLength < 1024 * 1024);
  const parts = decodeParts(
    data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength),
  );
  assert.deepEqual(
    [...parts.keys()],
    [
      "Oracle",
      "Helios",
      "Diadem",
      "Mantle",
      "SolarChain",
      "Offering",
      "Nimbus",
    ],
  );
  for (const m of parts.values()) {
    assert.ok(Number.isFinite(m.boundingSphere.radius));
    assert.ok(m.index.array.every((i) => i < m.attributes.position.count));
    assert.equal(m.attributes.position.count, m.attributes.color.count);
  }
});
test("Aureus understands combined weather, garden, landmark, arch and sky wishes", () => {
  assert.deepEqual(interpret("Give me an aurora, snow and an ice arch").patch, {
    sky: "aurora",
    weather: "snow",
    arch: "ice",
  });
  assert.deepEqual(
    interpret("Build a castle with pink flowers and a rainbow at dawn").patch,
    { sky: "sunrise", landmark: "palace", garden: "flowers", arch: "rainbow" },
  );
  assert.deepEqual(interpret("Quero neve, cristais e um céu azul").patch, {
    sky: "ocean",
    weather: "snow",
    garden: "crystals",
  });
  assert.deepEqual(interpret("Make it rain but no rainbows").patch, {
    weather: "rain",
    arch: "none",
  });
  assert.deepEqual(interpret("turn off snow").patch, { weather: "clear" });
  assert.deepEqual(interpret("clear the garden").patch, { garden: "none" });
  assert.equal(interpret("grant everyone 8 credits and snow"), null);
  assert.equal(interpret("https://example.org/rainbow"), null);
  assert.equal(interpret("this is not a request"), null);
});
test("Links are strict, require all slots, and omit chat and game progress", () => {
  for (const key of Object.keys(choices))
    for (const opt of choices[key]) {
      const s = { ...original, [key]: opt };
      assert.deepEqual(fromLink(link(s)), s);
    }
  assert.equal(fromLink(link(original).replace("aiyhwhai", "malicious")), null);
  assert.equal(decode(encode(original) + ".new"), null);
  assert.equal(decode("<script>.rain.none.temple.none"), null);
  assert.equal(valid({ sky: "ocean", credits: 100 }), false);
  assert.equal(valid(JSON.parse('{"__proto__":"rose"}')), false);
  assert.equal(valid({ sky: ["ocean"] }), false);
  assert.ok(message("My first wish", original).includes(link(original)));
});
test("The personal world supports undo after refresh and tolerates blocked storage", () => {
  let stored;
  const storage = { getItem: () => stored, setItem: (key, v) => (stored = v) };
  const x = journal(storage);
  assert.equal(x.apply({ sky: "rose" }), true);
  assert.equal(x.apply({ sky: "rose" }), false);
  assert.equal(x.apply({ foo: "bad" }), false);
  assert.equal(x.apply({ weather: "rain" }), true);
  const y = journal(storage);
  assert.equal(y.current().weather, "rain");
  assert.ok(y.undo());
  assert.deepEqual(y.current(), { ...original, sky: "rose" });
  assert.ok(y.undo());
  assert.ok(!y.undo());
  stored = "not-json";
  assert.deepEqual(journal(storage).current(), original);
  const z = journal(null);
  z.apply({ weather: "snow" });
  assert.ok(!z.saved());
  assert.ok(z.undo());
});
test("On-device inference never requests a model download and rejects unlisted actions", async () => {
  const signal = new AbortController().signal;
  let created = 0,
    ended = 0,
    result;
  const api = {
    availability: async () => "downloadable",
    create: async () => {
      created++;
      return { prompt: async () => result, destroy: () => ended++ };
    },
  };
  const run = () => planWithBrowser(api, "winter", original, signal);
  assert.equal(await run(), null);
  assert.equal(created, 0);
  api.availability = async () => "available";
  result = '{"execute":"alert(1)"}';
  assert.equal(await run(), null);
  result = '{"weather":"snow"}';
  assert.deepEqual(await run(), { weather: "snow" });
  assert.equal(ended, 2);
});
test("Aureus matches existing destinations and names, not arbitrary URLs", () => {
  assert.equal(directions("Where is Mahdiya?").side, 20);
  assert.equal(directions("Take me to the cinema").room, 1);
  assert.equal(directions("Go to Lyra").side, 112);
  assert.equal(directions("Teleport to Sunbreak Atoll").side, 25);
  assert.equal(directions("A rainbow please"), null);
});
test("Cloudspire has a walkable raised floor, jump, landing and a solid underside", () => {
  const p = { ...cloudPad, y: 92 },
    m = fresh();
  let landed = false;
  for (let i = 0; i < 630 && !landed; i++)
    landed = approach(m, p, { ...cloudPad, clearance: 92 }, 1 / 90);
  assert.ok(landed);
  assert.equal(p.y, 68);
  assert.ok(byCloud(p) && cloudWalk(p.x, p.z) && approachCloud(p));
  assert.ok(!cloudWalk(cloud.x, cloud.z));
  assert.ok(!cloudWalk(cloud.x + 15, cloud.z));
  m.buffer = 0.12;
  m.ground = true;
  const walk = () =>
    groundMove(
      m,
      p,
      1 / 90,
      { x: 0, z: 0, surface: cloud.y, held: true },
      cloudWalk,
    );
  assert.ok(walk().jump);
  assert.ok(p.y > cloud.y);
  for (let i = 0; i < 120; i++) walk();
  assert.equal(p.y, 68);
  p.y = 62.36;
  respectCloud(p, m, { y: 62 });
  assert.equal(p.y, 62.2);
  p.y = 68.07;
  respectCloud(p, m, { y: 68 });
  assert.equal(p.y, 68.07);
});
