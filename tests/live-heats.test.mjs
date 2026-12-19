// Live heats (G6) on the client: which events can be raced, how progress
// becomes checkpoints, the server's clock, and the checkpoint queue, driven
// against the real Live Flock worker on a virtual clock.
import test from "node:test";
import assert from "node:assert/strict";
import {
  heatEvents,
  heatEventsOf,
  trialFor,
  classicEvent,
  checkpointAt,
  clockSample,
  untilStart,
  phase,
  raceTime,
  board,
  passQueue,
  limits,
  HEAT_CHECKPOINTS,
  eventLabel,
} from "../src/live-heats.js";
import { medalKey } from "../src/save/schema.js";
import { practice } from "../src/save/economy.js";
import * as feed from "../src/activity-feed.js";
import { server } from "../live-flock/testing/pilot.mjs";

test("every raceable event is a real medal event the server accepts, with a classic trial", () => {
  assert(heatEvents.length >= 25);
  const seen = new Set();
  for (const e of heatEvents) {
    assert(medalKey(e.event), e.event);
    assert(!practice.includes(e.event.split("/")[0]));
    assert(!seen.has(e.event), "listed once: " + e.event);
    seen.add(e.event);
    const [mode, stage, venue] = trialFor(e.event);
    assert.equal(classicEvent(mode, stage, venue), e.event, "round trip");
  }
  assert.equal(classicEvent("race", 0, 0), "ring-rally/ring-course");
  assert.equal(classicEvent("circuit", 1, 2), "rocket-circuit/comet-slingshot-pulse");
  assert.equal(classicEvent("surf", 0, 1), null, "freestyle sessions have no finish line to race to");
  assert.equal(classicEvent("tennis", 0, 0), null, "matches are not races");
  assert.equal(classicEvent("race", 0, 0, { drill: true }), null);
  assert.equal(heatEventsOf("cloud-court").length, 0);
  assert.equal(heatEventsOf("comet-wing").length, 3);
  assert.equal(eventLabel("rocket-circuit/aurora-rush-pulse"), "Aurora rush pulse");
});

test("progress becomes checkpoints evenly, and only a won finish passes the last", () => {
  const n = HEAT_CHECKPOINTS;
  assert.equal(checkpointAt(0, n), 0);
  assert.equal(checkpointAt(0.099, n), 0);
  assert.equal(checkpointAt(0.1, n), 1);
  assert.equal(checkpointAt(0.55, n), 5);
  assert.equal(checkpointAt(1, n), n - 1, "the finish is not progress");
  assert.equal(checkpointAt(7, n), n - 1);
  assert.equal(checkpointAt(NaN, n), 0);
  assert.equal(checkpointAt(-1, n), 0);
  // Floating point never drops a checkpoint at an exact boundary.
  assert.equal(checkpointAt(3 / 10, 10), 3);
  assert.equal(checkpointAt(7 / 10, 10), 7);
});

test("the countdown follows the server's clock, from the quickest round trip", () => {
  let c = clockSample({ now: 10_000 }, 1_000, 1_400); // 400 ms round trip
  assert.deepEqual(c, { offset: 10_000 - 1_200, rtt: 400 });
  c = clockSample({ now: 20_000 }, 2_000, 2_100, c); // 100 ms: better
  assert.deepEqual(c, { offset: 20_000 - 2_050, rtt: 100 });
  assert.equal(clockSample({ now: 1 }, 3_000, 3_900, c), c, "a slower sample is ignored");
  assert.equal(clockSample({}, 0, 1, c), c);
  const view = { starts: 30_000, racers: [{ pilot: "a", cp: 0, finish: null, out: false }] };
  assert.equal(untilStart(view, c.offset, 10_000), 30_000 - (10_000 + c.offset));
  assert.equal(phase(null, "a"), "lobby");
  assert.equal(phase({ starts: null, racers: [] }, "a"), "lobby");
  assert.equal(phase(view, "a", 0, 29_000), "countdown");
  assert.equal(phase(view, "a", 0, 30_001), "racing");
  assert.equal(phase({ ...view, racers: [{ pilot: "a", finish: 9000 }] }, "a", 0, 40_000), "finished");
  assert.equal(phase({ ...view, racers: [{ pilot: "a", finish: null, out: true }] }, "a", 0, 40_000), "out");
  assert.equal(phase({ ...view, over: true }, "a"), "over");
  assert.equal(raceTime(83_400), "1:23.4");
  assert.equal(raceTime(null), "–");
});

test("standings from the server are forced to numbers before they are drawn", () => {
  const rows = board({ checkpoints: 4, racers: [{ pilot: "p", place: "<b>", cp: "2<script>", finish: "x", out: "yes" }] });
  assert.deepEqual(rows, [{ pilot: "p", place: 1, cp: 0, share: 0, finish: null, out: false }]);
  const [r] = board({ checkpoints: 4, racers: [{ pilot: "q", place: 2, cp: 9, finish: 12345, out: false }] });
  assert.equal(r.cp, 4);
  assert.equal(r.finish, 12345);
});

test("the activity feed carries any game's runs to whoever listens", () => {
  const notes = [];
  const stop = feed.onActivity((n) => notes.push(n));
  feed.reportProgress("ring-rally/ring-course", 0.2);
  feed.reportProgress("ring-rally/ring-course", 0.2); // unchanged: not repeated
  feed.reportProgress("ring-rally/ring-course", 0.5);
  feed.reportFinish("ring-rally/ring-course", { won: true });
  feed.reportLeave("ring-rally/ring-course"); // already over: nothing
  stop();
  feed.reportStart("comet-wing/marshmallow-mile");
  assert.deepEqual(
    notes.map((n) => [n.kind, n.fraction ?? n.won ?? null]),
    [["start", null], ["progress", 0.2], ["progress", 0.5], ["finish", true]],
  );
  const go = () => {};
  const drop = feed.registerStarter("comet-wing", go);
  assert.equal(feed.starterFor("comet-wing/aurora-narrows"), go);
  drop();
  assert.equal(feed.starterFor("comet-wing/aurora-narrows"), null);
});

// A virtual clock shared by the worker and the queue.
function virtual(s, start) {
  let clock = start;
  s.at(clock);
  return {
    now: () => clock,
    wait: async (ms) => {
      clock += Math.max(1, Math.ceil(ms));
      s.at(clock);
    },
    advance(ms) {
      clock += ms;
      s.at(clock);
    },
  };
}

test("two racers race a heat end to end through the queue, on the server's clock", async () => {
  const s = server();
  const v = virtual(s, Date.UTC(2026, 11, 16, 12));
  const [ann, ben] = [await s.signIn(), await s.signIn()];
  const me = async (p) => (await p.as("me")).body.pilot;
  const ids = { ann: await me(ann), ben: await me(ben) };
  const made = (await ann.as("heat-create", { event: "ring-rally/ring-course", checkpoints: 4 })).body;
  await ben.as("heat-join", { code: made.code });
  const started = (await ann.as("heat-start", { heat: made.heat })).body;

  const views = { ann: null, ben: null };
  const queue = (p, who) =>
    passQueue({
      send: (cp) => p.as("heat-pass", { heat: made.heat, cp }),
      me: () => ids[who],
      onView: (view) => (views[who] = view),
      now: v.now,
      wait: v.wait,
    });
  const qa = queue(ann, "ann"), qb = queue(ben, "ben");

  // Too early: the queue waits for the start rather than giving up.
  v.advance(started.starts - v.now() - 100);
  await qa.reach(checkpointAt(0.3, 4));
  assert.equal(qa.passed, 1);
  assert(v.now() >= started.starts);

  // Ben jumps two checkpoints at once: both are sent in order, spaced.
  v.advance(2000);
  await qb.reach(checkpointAt(0.6, 4));
  assert.equal(qb.passed, 2);
  v.advance(4000);
  await qa.reach(4); // Ann wins and finishes first
  v.advance(1000);
  await qb.reach(4);
  assert.equal(qa.passed, 4);
  assert.equal(qb.passed, 4);
  // Asking for less, or again, sends nothing.
  await qa.reach(2);

  const final = (await ann.as("heat-state", { heat: made.heat })).body;
  assert.equal(final.over, true);
  assert.deepEqual(
    final.racers.map((r) => [r.pilot, r.place, r.cp]),
    [[ids.ann, 1, 4], [ids.ben, 2, 4]],
  );
  assert.equal(final.log.length, 8, "every checkpoint logged once");
  const gaps = (pilot) => final.log.filter((l) => l.pilot === pilot).map((l) => l.at).map((at, i, a) => (i ? at - a[i - 1] : Infinity));
  for (const pilot of Object.values(ids)) assert(gaps(pilot).every((g) => g >= 250), "never faster than the server allows");
  assert.equal(views.ann.racers.length, 2);
});

test("a lost reply is sent again and counted once; a heat that is gone stops the queue", async () => {
  const s = server();
  const v = virtual(s, Date.UTC(2026, 11, 16, 13));
  const ann = await s.signIn();
  const made = (await ann.as("heat-create", { event: "sky-mail/delivery-round", checkpoints: 3 })).body;
  const started = (await ann.as("heat-start", { heat: made.heat })).body;
  v.advance(started.starts - v.now() + 1000);
  let drops = 1, sent = 0;
  const q = passQueue({
    send: async (cp) => {
      sent++;
      const r = await ann.as("heat-pass", { heat: made.heat, cp });
      if (drops-- > 0) return { status: 0, body: {} }; // the server got it, we didn't hear back
      return r;
    },
    now: v.now,
    wait: v.wait,
  });
  await q.reach(2);
  assert.equal(q.passed, 2);
  assert.equal(sent, 3, "one retry");
  const st = (await ann.as("heat-state", { heat: made.heat })).body;
  assert.equal(st.racers[0].cp, 2);

  const gone = passQueue({ send: async () => ({ status: 404, body: { error: "not-found" } }), now: v.now, wait: v.wait });
  await gone.reach(1);
  assert.equal(gone.passed, 0);
  gone.reach(2);
  assert.equal(gone.wanted, 1, "stopped for good");
  assert(limits.gap >= 250);
});

test("every rebuilt game with raceable events plays them and reports its course to the feed", async () => {
  const { readFileSync } = await import("node:fs");
  const { catalogue } = await import("../fleecefall/src/play-events.js");
  const { rebuiltGames } = await import("../fleecefall/src/data.js");
  const play = readFileSync(new URL("../fleecefall/src/play.js", import.meta.url), "utf8");
  for (const verb of ["reportStart", "reportProgress", "reportFinish", "reportLeave"]) assert(play.includes(verb + "("), "the frame calls " + verb);
  let raced = 0;
  for (const game of rebuiltGames) {
    const events = heatEventsOf(game);
    if (!events.length) continue;
    raced++;
    for (const e of events)
      assert((catalogue[game] || []).some((x) => x.id === e.event.split("/")[1]), e.event + " plays in Fleecefall");
    const file = /"([^"]+)": \(\) => import\("\.\/(game-[a-z]+\.js)/g;
    const mod = [...play.matchAll(file)].find((m) => m[1] === game)?.[2];
    assert(mod, game + " has a module");
    const src = readFileSync(new URL("../fleecefall/src/" + mod, import.meta.url), "utf8");
    assert(/\bcourse: \(\) =>/.test(src), mod + " reports course()");
  }
  assert(raced >= 6);
});

test("Loomworks answers name the offer they answer, and stale ones are dropped", async () => {
  const { isOffer, answering, answers, politeTo } = await import("../fleecefall/src/loom-calls.js");
  const offer = (id) => `v=0\r\no=- ${id} 2 IN IP4 127.0.0.1\r\ns=-\r\nt=0 0\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111\r\na=setup:actpass\r\n`;
  const answer = "v=0\r\no=- 999 2 IN IP4 127.0.0.1\r\ns=-\r\nt=0 0\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111\r\na=setup:active\r\n";
  assert(isOffer(offer(1)) && !isOffer(answer));
  const marked = answering(answer, offer(4242));
  assert(marked.includes("\r\ns=4242\r\n") && marked.includes("o=- 999 "), "only the session line changes");
  assert(answers(marked, offer(4242)));
  assert(!answers(marked, offer(4243)), "an answer to a replaced offer");
  assert(answers(answer, offer(7)), "unmarked answers from older clients still count");
  assert.equal(politeTo("b", "a"), true);
  assert.equal(politeTo("a", "b"), false);
});

// A slow answerer: the caller offers again before the first answer arrives,
// then both answers come in. Driven with a fake WebRTC on a virtual clock.
test("Loomworks voice: an answer to the replaced offer still connects, and re-offers count from the send", async () => {
  const { createCalls, callLimits } = await import("../fleecefall/src/loom-calls.js");
  let clock = 1000, ids = 100;
  const sent = [];
  class FakePC {
    constructor() {
      this.signalingState = "stable";
      this.connectionState = "new";
      this.iceGatheringState = "complete";
      this.localDescription = null;
      this.remote = null;
      this.closed = false;
      this.ts = [];
    }
    addTransceiver() {
      this.ts.push({ direction: "sendrecv", sender: { replaceTrack: async () => {} } });
    }
    getTransceivers() {
      return this.ts;
    }
    async createOffer() {
      return { type: "offer", sdp: `v=0\r\no=- ${++ids} 2 IN IP4 127.0.0.1\r\ns=-\r\nt=0 0\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111\r\na=setup:actpass\r\n` };
    }
    async setLocalDescription(d) {
      this.localDescription = d;
      if (d.type === "offer") this.signalingState = "have-local-offer";
    }
    async setRemoteDescription(d) {
      this.remote = d;
      if (d.type === "answer") {
        this.signalingState = "stable";
        this.connectionState = "connecting";
      }
    }
    addEventListener() {}
    removeEventListener() {}
    close() {
      this.closed = true;
      this.connectionState = "closed";
    }
  }
  const track = { enabled: true, stop() {} };
  const media = { getUserMedia: async () => ({ getAudioTracks: () => [track], getTracks: () => [track] }) };
  const call = async (op, extra) => {
    if (op === "loom-ice") return { status: 200, body: { iceServers: [], ttl: 300 } };
    if (op === "loom-signal") {
      clock += 5000; // a slow account call
      sent.push({ ...extra, at: clock });
    }
    return { status: 200, body: {} };
  };
  const calls = createCalls({ room: "r", me: "a", call, media, RTC: FakePC, now: () => clock });
  const members = [{ pilot: "a", here: true }, { pilot: "b", here: true }];
  await calls.joinVoice();
  await calls.update({ members, signals: [] });
  assert.equal(sent.length, 1, "one offer to b");
  const first = sent[0].sdp;
  // 24 s after it went out (29 s after the connection was made): not yet.
  clock = sent[0].at + callLimits.reoffer - 1000;
  await calls.update({ members, signals: [] });
  assert.equal(sent.length, 1, "the wait counts from the send");
  clock = sent[0].at + callLimits.reoffer + 1000;
  await calls.update({ members, signals: [] });
  assert.equal(sent.length, 2, "offered again");
  const second = sent[1].sdp;
  const answerTo = (offer) => `v=0\r\no=- 9 2 IN IP4 127.0.0.1\r\ns=${/^o=- (\d+)/m.exec(offer)[1]}\r\nt=0 0\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111\r\na=setup:active\r\n`;
  // b was half way through answering the first offer: that answer connects.
  await calls.update({ members, signals: [{ sender: "b", kind: "voice", at: clock, sdp: answerTo(first) }] });
  assert.deepEqual(calls.voice.peers.map((p) => [p.state, p.waiting]), [["connecting", true]]);
  // Then its answer to the second offer: that connection takes it instead,
  // and the first, its offer now past the server's 30 s keep, is closed.
  await calls.update({ members, signals: [{ sender: "b", kind: "voice", at: clock + 1, sdp: answerTo(second) }] });
  assert.deepEqual(calls.voice.peers.map((p) => [p.state, p.waiting, p.signaling]), [["connecting", false, "stable"]]);
  assert.equal(sent.length, 2, "no third offer while one is connecting");
  calls.close();
});
