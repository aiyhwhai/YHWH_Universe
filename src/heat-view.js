import { T, group, sheep, ring } from "./models.js?v=0f7d92e42103";
import { piece } from "./atelier.js?v=04dc00b1f09e";
import { cast } from "./rules.js?v=b2eb0fcd8fb8";
import { alias } from "./room.js?v=95fa57c5590d";
import {
  events,
  reading,
  sameHeat,
  line,
  compareHeats,
  forming,
  makeSeed,
} from "./heats.js?v=6219b7901173";
// The relay streams comparable progress even in puzzle games where a second
// body would cover a clue. Riders share the stage as non-colliding ghosts.
export function heats(scene, show, local) {
  const root = group(scene),
    slots = [],
    to = new T.Vector3(),
    dialog = document.querySelector("dialog");
  const badge = document.getElementById("heatBadge");
  let active,
    network,
    peers,
    waiting,
    history,
    stamp = 0,
    ended,
    expires = 0;
  function clear() {
    active = waiting = ended = history = null;
    badge.hidden = true;
    root.visible = false;
  }
  function start(name, stage, venue, drill, seed = makeSeed()) {
    clear();
    active = [events.indexOf(name), stage, venue, +!!drill, seed];
    network.wake();
  }
  function snapshot() {
    if (!active) return ended && Date.now() < expires ? ended : undefined;
    const { run, pos, yaw } = local();
    if (!run) return;
    const phase = waiting
      ? 3
      : active[0] === 12 && run.result
        ? run.result === "caught"
          ? 1
          : 2
        : 0;
    return reading(active, run, pos, yaw, phase);
  }
  const players = (h) =>
    network.status === "online"
      ? peers().filter((p) => sameHeat(h, p.heat) && p.age < 4600)
      : [];
  function rows(h, rivals) {
    return [
      { heat: h, label: "You" },
      ...rivals.map((p) => ({ heat: p.heat, label: alias(p) })),
    ].sort((a, b) => compareHeats(a.heat, b.heat));
  }
  function table(list) {
    return list
      .map(
        ({ heat, label }) =>
          `<div><span>${label}</span><b>${line(heat)}</b></div>`,
      )
      .join("");
  }
  function refresh() {
    if (waiting) {
      const host = waiting.host;
      if (!dialog.open || !document.getElementById("heatLineup")) {
        waiting = null;
        network.wake();
        return;
      }
      const h = snapshot();
      if (!h) return;
      const others = players(h);
      const lineup = document.getElementById("heatLineup");
      const markup = table(rows(h, others));
      if (lineup.innerHTML !== markup) lineup.innerHTML = markup;
      if (host) {
        const leader = others.find((p) => p.id === host);
        if (
          (leader && !forming(leader.heat)) ||
          Date.now() > waiting.until ||
          network.status !== "online"
        ) {
          waiting = null;
          dialog.close();
          network.wake();
        }
      }
    }
    if (ended && Date.now() < expires) {
      const box = document.getElementById("heatResults");
      if (!box) return;
      for (const p of players(ended)) history.set(p.id, p);
      if (history.size) {
        box.hidden = false;
        const markup = table(rows(ended, [...history.values()]));
        if (box.innerHTML !== markup) box.innerHTML = markup;
      }
    }
  }
  function lobby(host) {
    waiting = { host, until: Date.now() + 90000 };
    show(
      "lineup",
      "Live challenge",
      `<p>${host ? "Waiting for the leader. You can start your own clock at any time." : "Ask your friends in room " + network.number + " to open Live and join. Everyone gets the same course. Fastest clears or highest scores win."}</p><div id="heatLineup" class="heatList"></div><button id="heatGo" class="primary">${host ? "Start now" : "Start together"}</button>`,
    );
    const go = () => {
      waiting = null;
      network.wake();
    };
    const onClose = () => {
      if (dialog.open) return;
      dialog.removeEventListener("close", onClose);
      go();
    };
    dialog.addEventListener("close", onClose);
    document.getElementById("heatGo").onclick = () => {
      go();
      dialog.close();
    };
    refresh();
    network.wake();
  }
  function finish(won) {
    if (!active || network.status !== "online") return;
    const h = snapshot();
    if (!h) return;
    h[12] = won ? 1 : 2;
    const before = new Map(players(h).map((p) => [p.id, p]));
    return () => {
      ended = h;
      expires = Date.now() + 90000;
      history = before;
      document
        .querySelector("dialog article h2")
        ?.insertAdjacentHTML(
          "afterend",
          '<section id="heatResults" class="heatList" aria-label="Live results" hidden></section>',
        );
      refresh();
      network.wake();
    };
  }
  function draw(dt, t, still) {
    if (!active || network.status !== "online") {
      root.visible = false;
      badge.hidden = true;
      return;
    }
    const rivals = players(active);
    if (!rivals.length) {
      badge.hidden = true;
      root.visible = false;
      return;
    }
    const [id] = active;
    const h = snapshot();
    if (!h) return;
    if (badge.hidden || performance.now() - stamp > 200) {
      stamp = performance.now();
      const list = rows(h, rivals),
        place = list.findIndex((v) => v.heat === h);
      const near = list[place === 0 ? 1 : place - 1];
      badge.textContent = `LIVE  ${place + 1}/${list.length}  ·  ${near.label}  ${line(near.heat)}`;
      badge.hidden = false;
    }
    root.visible = ![5, 11, 12].includes(id);
    if (!root.visible) return;
    slots.forEach((s) => (s.g.visible = false));
    const { pos, run } = local();
    const rolling = id === 1 || id === 2 || id === 3;
    for (const [i, p] of rivals.slice(0, 3).entries()) {
      const a = p.heat;
      if (a[12] !== 0) continue;
      to.set(a[8], a[9], a[10]);
      let turn = a[11];
      if (rolling) {
        to.z += h[7] - a[7];
        if (id !== 3) to.x += bend(a[7], id) - bend(h[7], id);
      }
      if (id === 0) {
        const { p: at, f, up, right } = run.course.frameAt(a[7]);
        to.copy(at)
          .addScaledVector(right, a[8])
          .addScaledVector(up, 0.84 + Math.sin(a[9] * Math.PI) * 3.24);
        turn = Math.atan2(f.x, f.z);
      }
      if (
        to.distanceToSquared(pos) > 80 ** 2 ||
        to.distanceToSquared(pos) < 1.17 ||
        (rolling && to.z > 1.3)
      )
        continue;
      let slot = slots[i];
      if (!slot) {
        const g = group(root),
          halo = ring(g, "!#3efffb", 0, 2.1, 0, 0.39, 0.042);
        halo.rotation.x = Math.PI / 2;
        slot = slots[i] = {
          g,
          halo,
          jet: piece(g, "DeltaJet", 0, 0, 0, 0.9),
          surf: piece(g, "PearlLongboard"),
          snow: piece(g, "FrostCarver"),
        };
      }
      const { g } = slot;
      if (slot.p !== p.p) {
        if (slot.model) g.remove(slot.model);
        slot.model = sheep(g, cast[p.p][0], true);
        slot.p = p.p;
      }
      if (slot.id !== p.id || g.position.distanceToSquared(to) > 25 ** 2)
        g.position.copy(to);
      slot.id = p.id;
      g.visible = true;
      g.position.lerp(to, 1 - Math.exp(-dt * 12));
      g.rotation.y = turn;
      g.scale.setScalar(id === 4 ? 0.65 : 0.84);
      for (const [j, obj] of [slot.jet, slot.surf, slot.snow].entries())
        if (obj) obj.visible = id === j;
      const body = slot.model;
      body.position.y = id === 1 || id === 2 ? 0.2 : 0.58;
      body.rotation.x = id === 0 ? 0.67 : 0;
      if (id === 0 || id === 3 || id === 7 || id === 8 || id === 9)
        body.fly(t, 1, 0, 1);
      else body.animate(t, !still);
    }
  }
  return {
    start,
    clear,
    snapshot,
    finish,
    draw,
    refresh,
    lobby,
    attach(s) {
      network = s.network;
      peers = s.peers;
    },
  };
}
const bend = (d, id) =>
  Math.sin(d * 0.022) * (id === 1 ? 4 : 9) + Math.sin(d * 0.053) * 1.6;
