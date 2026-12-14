import test from "node:test";
import assert from "node:assert/strict";
import {
  videoId,
  initial,
  firstTrack,
  list,
  playlist,
  playerLink,
  channel,
} from "../src/channel.js";
import { address, homepage } from "../src/computer.js";
import { speech } from "../src/voice-bridge.js";

test("Share only a YouTube ID from a known video destination", () => {
  for (const item of [
    firstTrack,
    "https://youtu.be/" + firstTrack + "?t=24",
    "www.youtube.com/watch?v=" + firstTrack + "&list=" + list,
    "https://music.youtube.com/watch?v=" + firstTrack,
    "https://youtube.com/shorts/" + firstTrack,
  ])
    assert.equal(videoId(item), firstTrack);
  for (const item of [
    "<script>",
    "javascript:void(0)",
    "https://youtube.com.bad.org/watch?v=" + firstTrack,
    "https://foo@youtube.com/watch?v=" + firstTrack,
    "https://example.org/" + firstTrack,
    "https://youtube.com/watch?v=x",
  ])
    assert.equal(videoId(item), undefined);
});
test("An empty stage starts the specified Mix. A follower uses the shared song and clock.", () => {
  const origin = "https://aiyhwhai.github.io";
  const start = new URL(playerLink(initial(), origin));
  assert.equal(start.pathname, "/embed/" + firstTrack);
  assert.equal(
    start.searchParams.get("list"),
    new URL(playlist).searchParams.get("list"),
  );
  assert.equal(start.searchParams.get("origin"), origin);
  const synced = new URL(
    playerLink({ ...initial(), position: 23.8, open: false }, origin),
  );
  assert.equal(synced.searchParams.get("start"), "23");
  assert.equal(synced.searchParams.has("list"), false);
});
test("Only a playing host sends time. Receivers correct drift without overriding local pause.", () => {
  let time = 0,
    playing = true,
    seek = 0;
  const loads = [],
    a = channel({
      now: () => time,
      load: (s) => loads.push(s),
      read: () => ({
        video: firstTrack,
        playing,
        position: 5,
        seek: (v) => (seek = v),
      }),
      wake() {},
      notify() {},
    });
  a.receive(initial());
  assert.equal(a.packet().action, "tick");
  assert.deepEqual(a.packet(), {});
  time = 6000;
  a.receive({ ...initial(), open: false, position: 40 });
  assert.equal(seek, 40);
  assert.deepEqual(a.packet(), {});
  time = 12500;
  playing = false;
  a.receive({ ...initial(), open: false, position: 46 });
  assert.equal(seek, 40);
  time += 2200;
  assert.equal(a.position(), 48.2);
  a.receive({ ...initial(), version: 2, video: "abc_def-012" });
  a.receive(initial());
  a.receive({ ...initial(), position: NaN, version: 3 });
  assert.equal(loads.length, 2);
  assert.equal(a.current.version, 2);
});
test("Channel changes are acknowledged by generation and the wait interval applies globally", () => {
  let t = 0,
    woken = 0,
    loads = 0;
  const a = channel({
    now: () => t,
    load() {
      loads++;
    },
    notify() {},
    wake() {
      woken++;
    },
    read: () => ({ playing: true, video: firstTrack }),
  });
  a.receive({ ...initial(), wait: 3400 });
  assert(!a.tune(firstTrack, true));
  t = 3500;
  assert(a.tune(firstTrack));
  assert.equal(a.packet().action, "tune");
  assert(!a.tune(firstTrack, true));
  assert.equal(woken, 1);
  a.receive({ ...initial(), lead: true, version: 1, mix: false });
  assert(!a.waiting);
  assert.equal(loads, 2);
});
test("Computer home and entered destinations use HTTPS without credentials", () => {
  assert.equal(address("chatgpt.com").href, homepage);
  assert.equal(
    address(" https://example.org/faq?q=1 ").hostname,
    "example.org",
  );
  for (const input of [
    "file:///etc",
    "https://a:b@host.net",
    "https://localhost",
    "javascript:alert(1)",
    "data:text/html,test",
    "http://example.org",
    "127.0.0.1",
    "https://example.org:9000",
  ])
    assert(!address(input));
});
test("Speech decoding preserves silence and the full signed range", () => {
  const data = speech([1, 128, 255]);
  assert.deepEqual([...data], [-1, 0, 1]);
});
