// G7: rooms and heats at 2, 6 and 12 players over a network with latency and
// loss. Requests and replies each take 20 to 250 ms and one in ten is lost
// (testing/network.mjs); clients send again after a second, as the game does.
import test from "node:test";
import assert from "node:assert/strict";
import { server } from "./testing/pilot.mjs";
import { network } from "./testing/network.mjs";

const EPOCH = Date.UTC(2026, 11, 16, 12);
const sizes = [2, 6, 12];
const conditions = { latency: [20, 250], loss: 0.1 };
const base = {
  p: 1,
  zone: 0,
  pose: 0,
  x: 0,
  y: 0,
  z: 0,
  yaw: 0,
  lean: 0,
  trail: 1,
};
const token = (n) => n.toString(16).padStart(64, "0");

for (const size of sizes) {
  test(`v1 room of ${size}: one room, stable identities, no rollback, every chat line once`, async () => {
    const s = server();
    const net = network({
      seed: size * 7,
      ...conditions,
      clock: s.at,
      epoch: EPOCH,
    });
    const guests = Array.from({ length: size }, (_, i) => ({
      n: i + 1,
      seq: 0,
      ids: new Set(),
      rooms: new Set(),
      peers: 0,
      chat: new Map(),
      // The server's record of this guest's seq, after each request arrived.
      accepted: [],
    }));
    const line = {
      text: "first to the rings wins",
      nonce: "abcdef012345",
      acked: false,
    };
    const send = (g) => async (payload) => {
      const reply = await s.relay(token(g.n), payload.seq, payload.state);
      const row = s.sql
        .prepare(
          "SELECT seq FROM flock WHERE lobby>=0 AND seq IS NOT NULL AND id=?",
        )
        .get(reply.body.id ?? "");
      if (row) g.accepted.push(row.seq);
      return reply;
    };
    for (const g of guests) {
      const tick = () => {
        if (net.now > 8000) return;
        net.request(
          () => {
            const state = { ...base, x: g.n, chat: { after: 0 } };
            // Guest 1 says one line at 2 s and repeats it until acknowledged.
            if (g.n === 1 && net.now >= 2000 && !line.acked)
              state.chat = { after: 0, message: line.text, nonce: line.nonce };
            return { seq: ++g.seq, state };
          },
          send(g),
          (body, status) => {
            assert.equal(status, 200, JSON.stringify(body));
            g.ids.add(body.id);
            g.rooms.add(body.room);
            g.peers = body.peers.length;
            if (body.ack) line.acked = true;
            for (const c of body.chat ?? []) g.chat.set(c.n, c);
          },
        );
        net.at(net.now + 250 + net.random() * 100, tick);
      };
      net.at(net.random() * 300, tick);
    }
    await net.run(10000);

    for (const g of guests) {
      assert.equal(g.ids.size, 1, "one identity per tab");
      assert.deepEqual([...g.rooms], [1], "everyone in the first room");
      assert.equal(g.peers, size - 1, "everyone sees everyone");
      // Out-of-order arrivals never roll a guest back.
      assert(
        g.accepted.every((v, i, all) => i === 0 || v >= all[i - 1]),
        "the server's seq only moves forward",
      );
    }
    assert.equal(line.acked, true);
    assert.equal(
      s.sql.prepare("SELECT COUNT(*) AS n FROM chatter").get().n,
      1,
      "a repeated line is stored once",
    );
    for (const g of guests)
      assert.deepEqual(
        [...g.chat.values()].map((c) => c.message),
        [line.text],
        "every guest got the line once",
      );
    assert(
      net.stats.lostRequests + net.stats.lostReplies > 0,
      "the network lost some",
    );

    if (size === 12) {
      // A thirteenth guest goes to the next room, not over the cap.
      s.at(EPOCH + 10000);
      const extra = (await s.relay(token(99), 1, base)).body;
      assert.equal(extra.room, 2);
      assert.equal(extra.peers.length, 0);
    }
    s.at(null);
  });

  test(`live heat of ${size}: one finish order for everyone, no double counts, a dropped racer cannot hang it`, async () => {
    const s = server();
    s.at(EPOCH);
    const racers = [];
    for (let i = 0; i < size; i++) racers.push({ pilot: await s.signIn() });
    const checkpoints = 6;
    const host = racers[0].pilot;
    const made = (
      await host.as("heat-create", { event: "ring-rally/gate-1", checkpoints })
    ).body;
    for (const r of racers.slice(1))
      assert.equal(
        (await r.pilot.as("heat-join", { code: made.code })).status,
        200,
      );
    const start =
      (await host.as("heat-start", { heat: made.heat })).body.starts - EPOCH;

    const net = network({
      seed: 100 + size,
      ...conditions,
      clock: s.at,
      epoch: EPOCH,
    });
    // Each racer's true crossing times; the last racer of six or more drops
    // out after the second checkpoint and sends nothing more.
    const dropped = size >= 6 ? size - 1 : -1;
    racers.forEach((r, i) => {
      let t = start;
      r.truth = Array.from(
        { length: checkpoints },
        () => (t += 3000 + net.random() * 3000),
      );
      r.acked = 0;
      r.views = [];
      r.gone = i === dropped;
    });
    const call = (r, payload) => async () => ({
      ...(await r.pilot.as(payload.op, payload)),
    });
    const pass = (r) => {
      const cp = r.acked + 1;
      if (cp > checkpoints || (r.gone && cp > 2)) return;
      net.at(Math.max(net.now, r.truth[cp - 1]), () =>
        net.request(
          () => ({ op: "heat-pass", heat: made.heat, cp }),
          (p) => call(r, p)(),
          (body) => {
            const me = body.racers.find((x) => x.pilot === r.pilot.pilot);
            if (me.cp >= cp && r.acked < cp) {
              r.acked = me.cp;
              pass(r);
            }
          },
        ),
      );
    };
    const beat = (r) => {
      if (r.gone && r.acked >= 2) return;
      if (r.acked >= checkpoints || net.now > start + 120000) return;
      net.request(
        () => ({ op: "heat-state", heat: made.heat }),
        (p) => call(r, p)(),
        (body) => r.views.push(body),
      );
      net.at(net.now + 5000, () => beat(r));
    };
    for (const r of racers) {
      pass(r);
      net.at(start, () => beat(r));
    }
    await net.run(start + 180000);

    s.at(EPOCH + start + 180000);
    const finals = [];
    for (const r of racers)
      finals.push((await r.pilot.as("heat-state", { heat: made.heat })).body);
    const final = finals[0];
    assert.equal(final.over, true);
    for (const f of finals)
      assert.deepEqual(
        f.racers,
        final.racers,
        "every racer sees the same result",
      );

    const byPilot = new Map(final.racers.map((x) => [x.pilot, x]));
    const logged = s.sql
      .prepare("SELECT pilot, COUNT(*) AS n FROM heat_log GROUP BY pilot")
      .all();
    racers.forEach((r, i) => {
      const row = byPilot.get(r.pilot.pilot);
      const n = logged.find((l) => l.pilot === r.pilot.pilot)?.n;
      if (i === dropped) {
        assert.equal(row.out, true, "the dropped racer is out");
        assert.equal(n, 2);
        return;
      }
      assert.equal(n, checkpoints, "each checkpoint logged once");
      const stamp = start + row.finish;
      const late = stamp - r.truth.at(-1);
      // The server stamps arrival: never before the true crossing, and late
      // only by the network delay and any lost tries.
      assert(
        late >= 0 && late < 6000,
        `finish stamped ${late} ms after the crossing`,
      );
      r.stamp = stamp;
    });
    // Places follow the server's stamps, and agree with the true order
    // whenever two finishes are further apart than the network can blur.
    const finishers = racers.filter((_, i) => i !== dropped);
    const order = final.racers
      .filter((x) => x.finish !== null)
      .map((x) => x.pilot);
    assert.deepEqual(
      order,
      [...finishers]
        .sort((a, b) => a.stamp - b.stamp)
        .map((r) => r.pilot.pilot),
    );
    for (const a of finishers)
      for (const b of finishers)
        if (a.truth.at(-1) + 6000 < b.truth.at(-1))
          assert(order.indexOf(a.pilot.pilot) < order.indexOf(b.pilot.pilot));
    if (dropped >= 0)
      assert.equal(final.racers.at(-1).pilot, racers[dropped].pilot.pilot);
    assert(
      final.ends < EPOCH + start + 180000,
      "the heat ended without waiting for its limit",
    );
    s.at(null);
  });
}
