// Fleece Speed rebuilt inside Fleecefall (E1–E4, E21).
//
// The driving is the classic game's own simulation (src/velocity.js): the same
// grip, drift, draft, boost, contact and Orbit flight, the same ten cup events,
// the same five computer drivers and the same lessons, routes and free-drive
// loop, so records and medals mean the same thing in both. The classic road
// scene (src/motor-view.js) draws it; this module adds what Fleecefall brings:
// the common frame and finish claims, driving assists for every event (E4),
// a choice of rival pace (E3), a minimap, ghosts and the player's pilot.
import { newRun, stepRun, settleRace, tripEvent, freeEvent } from "../../src/velocity.js?v=a6789f72ad38";
import { clock, fleet } from "../../src/paddock.js?v=5be989b87c42";
import { paces, speedGarage, raceOpen, assisted } from "./speed-assist.js?v=3a920b097349";
import { lessons, lessonRun, settleLesson, lessonText } from "../../src/speed-school.js?v=461ee147b252";
import { ghostFor, keepGhost, sampleAt, ghostGap } from "../../src/speed-ghosts.js?v=64963e340a8d";
import { roadScene } from "../../src/motor-view.js?v=9d16bce84728";
import { catalogue } from "./play-events.js?v=e7174f64395e";
import { t } from "./strings.js?v=d19f788c1270";

export async function create(api, start) {
  const { control } = api;
  let raw = null;
  try {
    raw = JSON.parse(localStorage.getItem("odyssey") || "null")?.bag?.garage ?? null;
  } catch {}
  const g = speedGarage(api.save, raw);
  const prefs = api.prefs();
  const on = { gas: !!prefs.gas, steer: !!prefs.steer, brake: !!prefs.brake };
  const pace = { id: prefs.pace, k: paces[prefs.pace] || 1 };
  const ship = start.ship ?? (start.race !== undefined ? start.race >= 5 : prefs.ship === "orbit");
  let run;
  if (start.lesson !== undefined) run = lessonRun(g, start.lesson, {});
  else if (start.free) run = newRun(g, null, false, { event: freeEvent(ship) });
  else if (start.trip !== undefined) run = newRun(g, null, false, { event: tripEvent(start.trip, ship) });
  else {
    if (!raceOpen(g, start.race)) throw Error("locked");
    run = newRun(g, start.race, false, {});
  }
  for (const r of run.rivals) r.top *= pace.k;
  const ghost = start.lesson === undefined ? ghostFor(run.e) : null;
  const world = roadScene(run);
  let view = 0;
  // The classic road scene draws through renderer.render; hand it to the engine instead.
  const proxy = {
    getSize: (v) => api.renderer.getSize(v),
    render: (scene, camera) => {
      if (!proxy.shown) {
        api.show(scene, camera, { classic: true });
        proxy.shown = true;
      }
    },
    shown: false,
  };
  api.title(start.name, run.road.theme.name);
  const help = [
    [t("W or ↑"), t("Gas")],
    [t("S or ↓"), t("Brake")],
    [t("A D or ← →"), t("Steer")],
    [t("Space"), t("Drift: slide through a bend, then straighten up to bank points")],
    [t("Shift"), t("Boost. Press it in the last half-second of the countdown for a perfect launch")],
    ...(ship ? [[t("E / Q"), t("Climb on straights, dive into bends")]] : []),
    [t("C"), t("Change camera")],
    [t("Gamepad"), t("Stick steers, RT gas, LT brake, A drift, X boost, bumpers climb and dive")],
  ];
  // Minimap of the course.
  const map = api.map();
  const pts = run.road.path.filter((_, i) => i % 6 === 0).map((a) => a.p);
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const p of pts) (minX = Math.min(minX, p.x)), (maxX = Math.max(maxX, p.x)), (minZ = Math.min(minZ, p.z)), (maxZ = Math.max(maxZ, p.z));
  const span = Math.max(maxX - minX, maxZ - minZ) || 1;
  const mx = (x) => 20 + ((x - minX) / span) * 200, mz = (z) => 20 + ((z - minZ) / span) * 200;
  function drawMap() {
    map.clearRect(0, 0, 240, 240);
    map.lineWidth = 10;
    map.lineJoin = "round";
    map.strokeStyle = "rgba(255,255,255,.35)";
    map.beginPath();
    pts.forEach((p, i) => (i ? map.lineTo(mx(p.x), mz(p.z)) : map.moveTo(mx(p.x), mz(p.z))));
    if (run.road.closed) map.closePath();
    map.stroke();
    const dot = (d, lane, color, r) => {
      const a = run.road.at(d);
      const p = a.p.addScaledVector(a.r, lane);
      map.fillStyle = color;
      map.beginPath();
      map.arc(mx(p.x), mz(p.z), r, 0, 7);
      map.fill();
    };
    for (const r of run.rivals) dot(r.distance, r.lane, "#9fe8ff", 7);
    dot(run.distance, run.lane, "#ffd23f", 10);
  }
  let lastCount = 4;
  let done = false;
  const self = {
    help,
    pad: [
      { id: "gas", label: t("Gas") },
      { id: "brake", label: t("Brake") },
      { id: "drift", label: t("Drift") },
      { id: "boost", label: t("Boost") },
      ...(ship ? [{ id: "up", label: "▲" }, { id: "down", label: "▼" }] : []),
    ],
    run,
    info: () => ({ distance: run.distance, place: run.place, time: run.time, finished: run.finished, speed: run.speed, lane: run.lane, delay: run.delay, assists: { ...on }, pace: pace.id, rivals: run.rivals.length }),
    update(dt, now) {
      if (control.pressed(["KeyC"], [3])) view = (view + 1) % 3;
      const m = control.move;
      const tx = (control.held(["KeyD", "ArrowRight"]) ? 1 : 0) - (control.held(["KeyA", "ArrowLeft"]) ? 1 : 0);
      const input = {
        gas: control.held(["KeyW", "ArrowUp"], [7], "gas") || (control.device !== "keyboard" && m.y > 0.5),
        brake: control.held(["KeyS", "ArrowDown"], [6], "brake") || (control.device !== "keyboard" && m.y < -0.5),
        drift: control.held(["Space"], [0], "drift"),
        boost: control.held(["ShiftLeft", "ShiftRight"], [2], "boost"),
        lift: Number(control.held(["KeyE"], [5], "up")) - Number(control.held(["KeyQ"], [4], "down")),
        turn: tx || (Math.abs(m.x) > 0.12 ? m.x : 0),
      };
      if (!done) {
        stepRun(run, dt, run.delay > 0 ? input : assisted(run, input, on));
        const c = Math.ceil(run.delay);
        if (c < lastCount && run.delay > 0) {
          lastCount = c;
          api.sfx("tick");
          api.call(String(c));
        } else if (run.delay <= 0 && lastCount > 0) {
          lastCount = 0;
          api.sfx("go");
          api.call(t("Go!"));
          setTimeout(() => !done && api.call(""), 700);
        }
        if (run.notice > 0 && run.call) api.call(run.call);
        else if (run.delay <= 0 && lastCount === 0 && !done) api.call("");
      }
      const gs = ghost ? sampleAt(ghost.s, run.time) : null;
      const gap = ghost && run.delay <= 0 ? ghostGap(ghost.s, run.distance, run.time) : null;
      api.stats([
        !run.e.free && run.rivals.length ? [t("Place"), run.place + "/" + (run.rivals.length + 1)] : null,
        run.e.laps > 1 ? [t("Lap"), Math.min(run.lap, run.e.laps) + "/" + run.e.laps] : null,
        [t("Time"), clock(run.time)],
        [t("km/h"), String(Math.round(run.speed * 3.6))],
        run.e.type === "Drift" || start.lesson !== undefined ? [t("Points"), String(Math.round(run.score + (run.chain > 0.24 ? run.drift : 0)))] : null,
        gap !== null && Number.isFinite(gap) ? [t("Ghost"), (gap > 0 ? "+" : "") + gap.toFixed(2), gap > 0 ? "hot" : "good"] : null,
        run.traction < 0.92 ? [t("Grip"), Math.round(run.traction * 100) + "%", "hot"] : null,
      ]);
      api.bar(run.charge);
      drawMap();
      world.draw(proxy, done ? dt * 0.3 : dt, now, view, api.reducedMotion, [], {
        ghost: gs && { state: gs, id: ghost.car, paint: ghost.paint },
      });
      if (run.finished && !done) {
        done = true;
        setTimeout(() => finish(), 900);
      }
    },
    dispose() {
      world.dispose();
    },
  };
  function finish() {
    const e = run.e;
    if (start.lesson !== undefined) {
      const l = lessons[start.lesson];
      const r = settleLesson(g, start.lesson, run);
      api.progress((p) => {
        const school = Array.isArray(p.school) ? p.school.slice(0, lessons.length) : [];
        while (school.length < lessons.length) school.push(0);
        school[start.lesson] = Math.max(school[start.lesson] | 0, r.medal);
        return { ...p, school };
      });
      return api.finish({
        practice: true,
        tier: r.medal,
        best: r.best,
        headline: lessonText(start.lesson, r.value),
        note: t("Driving school medals go on your licence on the game card. Lessons pay no Wool."),
        targets: l.goals.map((v, k) => [t("Bronze"), t("Silver"), t("Gold")][k] + " " + lessonText(start.lesson, v)).join(" · "),
        lines: [
          [t("Time"), clock(run.time)],
          [t("Top speed"), Math.round(run.topSpeed * 3.6) + " km/h"],
          run.contacts ? [t("Wall contacts"), String(run.contacts)] : null,
        ],
      });
    }
    const kept = keepGhost(run);
    if (e.trip !== undefined) {
      api.progress((p) => {
        const routes = p.routes && typeof p.routes === "object" ? p.routes : {};
        const k = e.slot;
        const best = routes[k];
        const ms = Math.round(run.time * 1000);
        routes[k] = { place: Math.min(best?.place || 9, run.place), ms: best?.ms ? Math.min(best.ms, ms) : ms };
        return { ...p, routes };
      });
    }
    const r = start.race !== undefined ? settleRace(g, run) : null;
    const tier = r ? r.medal : run.place === 1 ? 3 : run.place <= 3 ? 2 : 1;
    const drift = e.type === "Drift";
    api.finish({
      practice: !!start.practice,
      tier,
      time: Math.round(run.time * 1000),
      score: drift ? run.score : null,
      headline: (drift ? run.score + " pts · " : run.rivals.length ? "P" + run.place + " · " : "") + clock(run.time),
      targets: e.goal ? (drift ? t("Gold at {n} points.", { n: e.goal }) : t("Gold under {n} s.", { n: e.goal })) : run.rivals.length ? t("Gold for a win, silver for the podium.") : "",
      note: e.trip !== undefined ? t("Routes keep your best place and time on the game card. They pay no Wool.") : "",
      lines: [
        ...(e.laps > 1 ? run.splits.map((v, i) => [t("Lap {n}", { n: i + 1 }), clock(v - (run.splits[i - 1] || 0))]) : []),
        [t("Top speed"), Math.round(run.topSpeed * 3.6) + " km/h"],
        run.zeroTo100 ? ["0–100", run.zeroTo100.toFixed(2) + " s"] : null,
        [t("Contacts"), String(run.contacts)],
        run.pads ? [t("Flux pads"), String(run.pads)] : null,
        run.bestDrift ? [t("Best drift"), String(run.bestDrift)] : null,
        run.draftTime > 0.5 ? [t("Drafting"), run.draftTime.toFixed(1) + " s"] : null,
        kept ? [t("Ghost"), t("Saved: race it next time")] : null,
        [t("Car"), fleet[run.car.id]?.name || ""],
      ],
    });
  }
  return self;
}
