import {
  fleet,
  activeSpec,
  handling,
  styleOptions,
  sliders,
  swatches,
  parts,
  calendar,
  districts,
  stars,
  unlocked,
  partCost,
  buy,
  equip,
  upgradePart,
  buildSpec,
  clock,
  bound,
  woolText,
  wool as toWool,
  decals,
  decalSides,
} from "./paddock.js?v=5be989b87c42";
import { woolWallet, vehicleItem, partItem } from "./garage-wool.js?v=95b8a0291ab4";
import { roadScene, showroom } from "./motor-view.js?v=9d16bce84728";
import {
  newRun,
  stepRun,
  settleRace,
  circuit,
  roadTrips,
  tripEvent,
  freeEvent,
} from "./velocity.js?v=a6789f72ad38";
import {
  lessons,
  lessonRun,
  settleLesson,
  lessonText,
  schoolStars,
} from "./speed-school.js?v=461ee147b252";
import {
  ghostFor,
  keepGhost,
  sampleAt,
  ghostGap,
  ghostKey,
} from "./speed-ghosts.js?v=64963e340a8d";
import {
  saveBuild,
  loadBuild,
  dropBuild,
  history,
  invested,
  rankedEdge,
  compareHtml,
  sparkline,
  MAX_BUILDS,
} from "./speed-garage.js?v=2a8bc8a4e9a9";
import { alias } from "./room.js?v=95fa57c5590d";
import { sameHeat, compareHeats, line } from "./heats.js?v=6219b7901173";
const button = (key, title, on = false, disabled = false, extra = "") =>
  `<button data-pit="${key}" ${on ? 'aria-pressed="true"' : ""} ${disabled ? "disabled" : ""} ${extra}>${title}</button>`;
const hot = (key, title, off) =>
  button(key, title, false, off, 'class="sfsHot"');
const medal = (n) => ["Open", "★ Bronze", "★★ Silver", "★★★ Gold"][n];
function stats(spec) {
  const h = handling(spec);
  return [
    [Math.round(h.top), "km/h"],
    [h.accel.toFixed(1), "m/s²"],
    [h.grip.toFixed(2), "grip"],
    [Math.round(h.brake), "brake"],
    [h.tank.toFixed(1) + "s", "boost"],
    [Math.round(h.charge * 100) + "%", "charge"],
  ]
    .map(([value, label]) => `<span><b>${value}</b>${label}</span>`)
    .join("");
}
function minimap(road) {
  const pts = road.path.filter((_, i) => !(i % 9)).map((a) => a.p);
  const bounds = (k) => [
    Math.min(...pts.map((p) => p[k])),
    Math.max(...pts.map((p) => p[k])),
  ];
  const [x, x1] = bounds("x"),
    [z, z1] = bounds("z"),
    k = 121 / Math.max(x1 - x, z1 - z);
  const map = (p) => [
    72 + (p.x - (x + x1) / 2) * k,
    72 + (p.z - (z + z1) / 2) * k,
  ];
  return {
    point: (d) => map(road.at(d).p),
    html: `<svg viewBox="0 0 144 144" class="sfsMap"><path d="M${pts.map((p) => map(p).map(Math.round).join(",")).join("L")}Z" fill="none" stroke="#aab9e5" stroke-width="4"/><circle cx="${map(pts[0])[0]}" cy="${map(pts[0])[1]}" fill="#fff" r="4"/><g></g></svg>`,
  };
}
export function motors({
  bag,
  save,
  earn,
  tone,
  motor,
  close,
  down,
  heat,
  social,
  reset,
  still,
  openShip,
  join,
}) {
  const g = bag.garage,
    ui = document.createElement("section");
  // F4: the garage spends the island's Wool, not candy credits. Vehicles and
  // parts bought on the island come into this garage first.
  const wallet = woolWallet();
  if (wallet.pull(bag)) save();
  const have = () => wallet.balance();
  const credit = (n) => n + (n === 1 ? " credit" : " credits");
  // A payer for paddock's buy() and upgradePart(): Wool from the island save.
  const payWool = (itemId) => () => {
    const r = wallet.pay(itemId);
    if (!r.ok)
      notify(
        r.why === "ledger"
          ? "Signed in · buy it in your island's garage, with your account Wool"
          : r.why === "wool"
            ? "Need " + r.need.toLocaleString("en-GB") + " more Wool"
            : r.why === "save"
              ? "Your island save is open in a newer tab · reload to buy"
              : "Already yours",
      );
    return r.ok;
  };
  ui.id = "sfs";
  document.body.append(ui);
  const $ = (q) => ui.querySelector(q);
  let ship = join ? join.heat[1] === 1 : !!openShip,
    id = g.active[+ship],
    event = join ? join.heat[2] - 5 : +ship * 5;
  let tab = join ? 3 : 0,
    finish,
    live = false,
    angle = -0.91,
    rise = 0.34,
    zoom = 1,
    spin = false,
    show,
    world,
    run,
    paused = false,
    view = 0,
    map,
    drag,
    held = new Map(),
    paintKey = "paint",
    notif = "",
    notified = 0,
    stale = false,
    lesson = 0,
    compare = "",
    useGhost = true,
    ghostData = null,
    replay = null,
    summary = "",
    tele = null,
    prompt = null,
    lastMark = ["", 0];
  const hist = history();
  let touched = matchMedia("(pointer:coarse)").matches,
    auto = touched;
  let car, owned, draft, displayed, keys, statBox, canvasBox;
  const unpack = () => {
    car = fleet[id];
    owned = g.cars[car.key];
    draft = owned || buildSpec(id);
  };
  function choose(n) {
    id = n;
    unpack();
    stale = true;
  }
  function preview() {
    if (!show) {
      show = showroom();
      stale = true;
    }
    if (stale) {
      show.set(draft);
      stale = false;
    }
  }
  function notify(msg) {
    tone(440);
    notif = msg;
    notified = performance.now() + 2600;
  }
  function change(msg) {
    save();
    if (msg) {
      tone(878);
      notif = msg;
      notified = performance.now() + 2100;
    }
  }
  function lineup() {
    return `<div class="sfsRows">${fleet
      .filter((o) => o.ship === ship)
      .map((v) => {
        const spec = g.cars[v.key];
        return button(
          "pick-" + v.id,
          `<i style="background:${spec?.paint || v.paint}"></i><span>${v.name}<small>${v.series} · ${Math.round(handling(spec || buildSpec(v.id)).top)} km/h</small></span><b>${g.active[+ship] === v.id ? "Active" : spec ? "Owned" : woolText(v.cost)}</b>`,
          v.id === id,
        );
      })
      .join(
        "",
      )}</div>
 <div class="sfsGroup">${button("testdrive", "Test drive · telemetry")}</div>
 <h3>Compare</h3>${compareBox()}
 <p>Vehicles and parts are bought with your island's Wool. New medals here pay Wool on your island; race prizes are candy credits for the pilot store. A test drive is free, for any car, owned or not. Your purchases and tuning stay with your pilot save.</p>`;
  }
  // Side by side with another vehicle in this class or a saved build.
  function compareBox() {
    const builds = g.builds[car.key] || [];
    const options = [
      ...fleet
        .filter((o) => o.ship === ship && o.id !== id)
        .map((o) => ["v-" + o.id, o.name + (g.cars[o.key] ? " · yours" : " · stock")]),
      ...builds.map((b, i) => ["b-" + i, "Saved · " + b.name]),
    ];
    if (!options.some(([k]) => k === compare)) compare = options[0][0];
    const [kind, n] = compare.split("-"),
      other =
        kind === "b"
          ? buildSpec(id, { ...draft, ...builds[+n], rank: draft.rank })
          : g.cars[fleet[+n].key] || buildSpec(+n);
    const name =
      kind === "b" ? builds[+n].name : fleet[+n].name;
    return `<label class="sfsLine">With <select data-compare aria-label="Compare with">${options.map(([k, t]) => `<option value="${k}" ${k === compare ? "selected" : ""}>${t}</option>`).join("")}</select></label>${compareHtml(draft, other, car.name, name)}`;
  }
  function design() {
    const colors = [
      ["paint", "Paint"],
      ["accent", "Accent"],
      ["glow", "Glow"],
      ["metal", ship ? "Trim" : "Rims"],
    ];
    return `<div class="sfsGroup">${colors.map(([k, t]) => button("color-" + k, t, k === paintKey)).join("")}</div>
 <div class="sfsSwatches">${swatches.map((c, i) => button("swatch-" + i, "", draft[paintKey].toLowerCase() === c, false, `style="background:${c}" aria-label="Colour ${c}"`)).join("")}</div>
 <div class="sfsLine"><label>Custom <input aria-label="Custom colour" type="color" value="${draft[paintKey]}"></label><label>Race no. <input aria-label="Race number" type="number" min="0" max="99" value="${draft.number}"></label></div>
 ${styleOptions(ship)
   .map(
     ([title, ...options], i) =>
       `<div class="sfsLine"><b>${title}</b><select data-look="${i}" aria-label="${title}">${options.map((name, j) => `<option value="${j}" ${j === draft.look[i] ? "selected" : ""}>${name}</option>`).join("")}</select></div>`,
   )
   .join("")}
 <h3>Decal</h3>
 <div class="sfsLine"><b>Shape</b><select data-decal="0" aria-label="Decal shape">${decals.map((n, j) => `<option value="${j}" ${j === draft.decal[0] ? "selected" : ""}>${n}</option>`).join("")}</select></div>
 <label class="sfsSlider">Position <output>${draft.decal[1]}</output><input type="range" min="-5" max="5" data-decal="1" value="${draft.decal[1]}" aria-label="Decal position"><small>Front <em>Rear</em></small></label>
 <label class="sfsSlider">Height <output>${draft.decal[2]}</output><input type="range" min="0" max="4" data-decal="2" value="${draft.decal[2]}" aria-label="Decal height"><small>Low <em>High</em></small></label>
 <label class="sfsSlider">Size <output>${draft.decal[3]}</output><input type="range" min="1" max="3" data-decal="3" value="${draft.decal[3]}" aria-label="Decal size"><small>Small <em>Large</em></small></label>
 <div class="sfsLine"><b>Sides</b><select data-decal="4" aria-label="Decal sides">${decalSides.map((n, j) => `<option value="${j}" ${j === draft.decal[4] ? "selected" : ""}>${n}</option>`).join("")}</select></div>
 <div class="sfsGroup">${button("undo", "↶ Undo", false, !hist.canUndo)}${button("redo", "Redo ↷", false, !hist.canRedo)}${button("factory", "Reset look")}</div>
 <h3>Saved builds</h3>${builds()}
 <p>Every look change is free and can be undone. A saved build keeps the paint, decal, parts of the look and the tuning sliders; bought parts stay fitted.</p>`;
  }
  function builds() {
    const list = g.builds[car.key] || [];
    return `<div class="sfsRows">${list
      .map(
        (b, i) =>
          `<div class="sfsBuild"><i style="background:${b.paint || car.paint}"></i><span>${b.name}<small>${decals[b.decal[0]]} · tune ${b.tune.join(" ")}</small></span>${button("load-" + i, "Load")}${button("drop-" + i, "Delete", false, false, 'aria-label="Delete ' + b.name + '"')}</div>`,
      )
      .join(
        "",
      )}</div><div class="sfsGroup">${button("keep", list.length < MAX_BUILDS ? "Save this build" : "Four builds saved", false, list.length >= MAX_BUILDS)}</div>`;
  }
  function shop() {
    const h = handling(draft);
    return `<div class="sfsRows">${parts
      .map((p, k) => {
        const cost = partCost(draft, k),
          lvl = draft.rank[k];
        const next = buildSpec(id, draft);
        if (cost) next.rank[k]++;
        const part = ["accel", "top", "grip", "brake", "tank", "charge"][k];
        const val = (h) => h[part].toFixed([1, 0, 2, 1, 1, 2][k]);
        return button(
          "stage-" + k,
          `<span>${p[+ship]} · ${lvl}/3<small>${p[2]} &nbsp; ${val(h)}${cost ? " → " + val(handling(next)) : ""}</small></span><b>${cost ? "Fit · " + woolText(cost) : "Max"}</b>`,
          false,
          !cost || toWool(cost) > have(),
        );
      })
      .join("")}</div>
 ${(() => {
   const inv = invested(draft),
     edge = rankedEdge(draft);
   return `<p class="sfsCost">Parts fitted · <b>${inv.spent.toLocaleString("en-GB")} Wool</b> &nbsp; Still to buy · ${inv.left.toLocaleString("en-GB")} Wool<br>Ranked live races cap all parts at a 2% edge. This build uses <b>${(edge * 100).toFixed(1)}%</b>.</p>`;
 })()}
 <h3>Fine tuning</h3><div class="sfsGroup">${["Stock", "Grip", "Slide", "Speed"].map((t, i) => button("preset-" + i, t)).join("")}</div>
 ${sliders.map((p, i) => `<label class="sfsSlider">${p[+ship]} <output>${draft.tune[i]}</output><input type="range" min="-5" max="5" data-tune="${i}" value="${draft.tune[i]}"><small>${p[2]} <em>${p[3]}</em></small></label>`).join("")}
 <p>Sliders are free. Higher downforce improves grip and lowers top speed. A stronger boost drains faster. Stiffer suspension responds faster with less grip.</p>`;
  }
  function season() {
    const e = calendar[event],
      r = g.records[event],
      road = circuit(e);
    return `<div class="sfsTour"><b>${ship ? "Orbit" : "Street"} cup</b> ${stars(g, ship)} / 15 ★</div><div class="sfsRows">${calendar
      .filter((a) => a.ship === ship)
      .map((o) =>
        button(
          "event-" + o.id,
          `<span>${o.name}<small>${districts[o.map].name} · ${o.type}</small></span><b>${unlocked(g, o) ? medal(g.records[o.id].medal) : "6 ★ to enter"}</b>`,
          o.id === event,
        ),
      )
      .join("")}</div>
 <div class="sfsEvent">${minimap(road).html}<span>${e.laps} lap${e.laps > 1 ? "s" : ""} · ${((road.length * e.laps) / 1000).toFixed(2)} km <small>${e.goal ? (e.type === "Drift" ? "Gold · " + e.goal + " drift pts" : "Gold · " + e.goal + " seconds") : "Gold · Finish first"}<br>${r.ms ? "Best · " + (e.type === "Drift" ? r.points + " pts" : clock(r.ms / 1000)) : "Win · " + credit(e.prize)}${ghostFor(e) ? " · Ghost saved" : ""}</small></span></div>
 <div class="sfsGroup">${button("ghost", useGhost ? "Ghost · on" : "Ghost · off", useGhost)}</div>
 ${button("host", "Live Flock · Host race", false, !unlocked(g, e) || social.network.status !== "online")}
 <p>${ship ? "Steer to stay on the magnetic track." : "Steer through bends and drift with Space."} Hit Boost in the last half-second of the countdown. Flux pads restore charge and repair the hull.</p>
 <p>${social.network.status !== "online" ? "Connect in Live Flock to host. " : ""}Live races compare times or drift scores against friends. Solo events earn cup stars.</p>
 <h3>Fleece Speed Loop</h3>
 <div class="sfsRows">${button("free", `<span>Free drive<small>The connected district · ${ship ? "fly" : "drive"} anywhere, start any route on the way</small></span><b>Open</b>`)}${roadTrips
   .map((t) => {
     const rec = g.routes[t.id * 2 + Number(ship)];
     return button(
       "trip-" + t.id,
       `<span>${t.name}<small>Point to point · ${(circuit(tripEvent(t.id, ship)).length / 1000).toFixed(2)} km${rec.ms ? " · Best " + clock(rec.ms / 1000) : ""}</small></span><b>${rec.medal ? medal(rec.medal) : credit(t.prize)}</b>`,
     );
   })
   .join("")}</div>
 <p>Free drive has open island edges. Leave the road there and the twin rockets bring you back.</p>`;
  }
  function school() {
    const list = lessons
      .map((l, i) => [l, i])
      .filter(([l]) => l.ship === ship);
    if (!list.some(([, i]) => i === lesson)) lesson = list[0][1];
    const l = lessons[lesson],
      r = g.school[lesson];
    const best = (i) => {
      const rec = g.school[i],
        L = lessons[i];
      return L.measure === "time"
        ? rec.ms
          ? lessonText(i, rec.ms / 1000)
          : ""
        : rec.points
          ? lessonText(i, rec.points / 100)
          : "";
    };
    return `<div class="sfsTour"><b>${ship ? "Orbit" : "Street"} school</b> ${schoolStars(g, ship)} / ${list.length * 3} ★</div><div class="sfsRows">${list
      .map(([L, i]) =>
        button(
          "lesson-" + i,
          `<span>${L.name}<small>${best(i) ? "Best · " + best(i) : g.school[i].runs ? "No medal yet" : "Not tried"}</small></span><b>${g.school[i].medal ? medal(g.school[i].medal) : "Lesson " + (i % 6 + 1)}</b>`,
          i === lesson,
        ),
      )
      .join("")}</div>
 <div class="sfsLesson"><b>${l.name}</b><p>${l.teach}</p><small>${["Bronze", "Silver", "Gold"].map((m, k) => m + " · " + lessonText(lesson, l.goals[k])).join(" &nbsp; ")}</small>${r.runs ? "<small>Runs · " + r.runs + "</small>" : ""}</div>
 <p>Lessons use your active ${ship ? "SpaceSheep" : "car"} and the real race handling. A new medal pays a little Wool.</p>`;
  }
  function render(keep = false) {
    const scroll = keep ? $(".sfsScroll")?.scrollTop || 0 : 0;
    unpack();
    const e = calendar[event],
      price = car.cost,
      active = g.active[+ship] === id;
    let foot = !owned
      ? hot(
          "buy",
          toWool(price) > have()
            ? "Need " + (toWool(price) - have()).toLocaleString("en-GB") + " more Wool"
            : "Buy & equip · " + woolText(price),
          toWool(price) > have() && !wallet.signedIn(),
        )
      : !active
        ? hot("equip", "Equip " + car.name)
        : tab === 4
          ? hot("lessonstart", "Start lesson  /  " + lessons[lesson].name)
          : tab === 3
          ? hot(
              "start",
              unlocked(g, e)
                ? "Start  /  " + e.name
                : "Earn six stars to enter",
              !unlocked(g, e),
            )
          : hot("race", "Race calendar  →");
    if (!owned || !active) foot += button("race", "Race current ride");
    if (ship && active && tab !== 3)
      foot += button("flight", g.flight ? "Use jetpack" : "Equip for flight");
    ui.innerHTML = `<div class="sfsShop">
 <div class="sfsTop">${button("exit", "‹ Island")}<b>SHEEP <em>FOR</em> SPEED</b><strong>${have().toLocaleString("en-GB")} Wool</strong></div>
 <div class="sfsStage">
 <div class="sfsHero"><small>${ship ? "ORBIT" : "STREET"} &nbsp; / &nbsp; ${car.series} &nbsp; • &nbsp; #${String(draft.number).padStart(2, "0")}</small><h1>${car.name}</h1></div>
 <div id="sfsView" aria-label="Drag to rotate and tilt the vehicle"></div>
 <div class="sfsOrbit">${button("rotate", "360°", spin)}${button("cam-front", "Front")}${button("cam-side", "Side")}${button("cam-rear", "Rear")}${button("cam-top", "Top")}${button("cam-under", "Under")}${button("zoom", zoom < 0.95 ? "Wide" : "Zoom")}<span>Drag to orbit · wheel to zoom</span></div>
 <div id="sfsStats">${stats(draft)}</div></div>
 <div class="sfsSide">
 <div class="sfsGroup sfsClass">${button("road", "Cars", !ship)}${button("sky", "SpaceSheeps", ship)}</div>
 <div class="sfsGroup sfsTabs">${["Garage", "Style", "Tune", "Races", "School"].map((name, i) => button("tab-" + i, name, tab === i, (i === 1 || i === 2) && !owned)).join("")}</div>
 <div class="sfsScroll">${[lineup, design, shop, season, school][tab]()}</div>
 <div id="sfsFoot">${foot}</div></div></div><div id="sfsNotice"></div>`;
    $(".sfsScroll").scrollTop = scroll;
    canvasBox = $("#sfsView");
    statBox = $("#sfsStats");
    preview();
  }
  function hud() {
    ui.innerHTML = `<div class="sfsHud">
 <div id="sfsRaceTop"><span id="sfsPlace"></span><span id="sfsTime"></span>${button("camera", "Cam")}${button("pause", "Ⅱ", false, false, 'aria-label="Pause"')}</div>
 ${map.html}<div class="sfsLive"></div>
 <div class="sfsWord"></div>
 <div class="sfsSpeed"><strong></strong><b></b><small></small><div><i></i></div></div>
 <div class="sfsTele" hidden></div><div class="sfsPrompt"></div>
 <div class="sfsTouches"><div>${button("left", "◀︎")}${button("right", "▶︎")}${run.e.ship ? button("up", "▲", false, false, 'aria-label="Climb"') + button("down", "▼", false, false, 'aria-label="Dive"') : ""}</div><div>${button("drift", run.e.ship ? "Slide" : "Drift")}${button("boost", "Boost")}${button("brake", "Brake")}${button("gas", "Go")}</div></div>
 <div class="sfsKeys">${button("auto", "Auto gas", auto)}<span>W / S &nbsp; Gas / brake　 A / D &nbsp; Steer　 Space &nbsp; Drift　 Shift &nbsp; Boost${run.e.ship ? "　 E / Q &nbsp; Climb / dive" : ""}　 V &nbsp; View</span></div>
 <div class="sfsOverlay" hidden></div></div>`;
    ui.classList.toggle("touch", touched);
    keys = $(".sfsTouches");
  }
  // Every kind of run (cup event, lesson, route, free drive, test drive)
  // starts here.
  let kind = "cup",
    trip = 0;
  function begin(next) {
    heat.clear();
    motor();
    reset();
    held.clear();
    run = next;
    finish = null;
    paused = false;
    displayed = null;
    replay = null;
    summary = "";
    prompt = null;
    disposeScene();
    world = roadScene(run);
    map = minimap(run.road);
    ghostData = useGhost && !run.live && ghostKey(run.e) ? ghostFor(run.e) : null;
    tele = run.e.type === "Test drive" ? { speed: [], grip: [], clock: 0 } : null;
    hud();
    if (tele) $(".sfsTele").hidden = false;
  }
  function startOther(k, i = 0) {
    live = false;
    join = null;
    kind = k;
    const opts = { still };
    if (k === "lesson") {
      lesson = i;
      return begin(lessonRun(g, i, opts));
    }
    if (k === "trip") {
      trip = i;
      return begin(newRun(g, null, false, { ...opts, event: tripEvent(i, ship) }));
    }
    if (k === "free") return begin(newRun(g, null, false, { ...opts, event: freeEvent(ship) }));
    // Test drive: any car in this class, owned or not, on its first circuit.
    const e = {
      name: "Test drive",
      map: ship ? 0 : 1,
      type: "Test drive",
      laps: 1,
      prize: 0,
      id: "test",
      free: true,
      ship,
    };
    begin(newRun(g, null, false, { ...opts, event: e, car: owned || draft }));
  }
  function start(host = false) {
    if (kind !== "cup" && !host && !join) return startOther(kind, kind === "lesson" ? lesson : trip);
    const e = calendar[event];
    if (!unlocked(g, e)) {
      join = null;
      render();
      return;
    }
    kind = "cup";
    live = host || !!join;
    begin(newRun(g, event, live, { still }));
    if (live) {
      heat.start("circuit", +ship, 5 + event, false, join?.heat[4]);
      if (host || join?.heat[12] === 3) heat.lobby(join?.id || "");
    }
    join = null;
  }
  function disposeScene() {
    world?.dispose();
    show?.dispose();
    world = show = null;
  }
  function back() {
    disposeScene();
    heat.clear();
    motor();
    held.clear();
    reset();
    ui.classList.remove("touch");
    run = null;
    finish = null;
    paused = false;
    tab = kind === "lesson" ? 4 : kind === "test" ? 0 : 3;
    live = false;
    kind = "cup";
    replay = null;
    tele = null;
    choose(g.active[+ship]);
    render();
  }
  function pause() {
    if (!run || finish) return;
    reset();
    held.clear();
    motor();
    paused = !paused;
    const box = $(".sfsOverlay");
    box.hidden = !paused;
    const tip = kind === "lesson"
      ? lessons[lesson].teach
      : run.e.free
        ? "Drive anywhere on the loop. Near a route banner, press T or tap Race to start a point-to-point race from there. The open edges have no barrier."
        : "Brake before a bend, then turn: braking and steering hard together leaves no grip. Slide with Space while turning, then straighten up to bank points. Tuck in behind a rival to draft, or hit cyan pads to recharge. Boost in the last half-second of the countdown for a fast start.";
    if (paused)
      box.innerHTML = `<section><small>${run.e.name}　/　${run.road.theme.name}</small><h2>${live ? "Live race" : "Paused"}</h2><p>${tip}${run.e.ship ? " SpaceSheeps bank slowly and carry momentum: steer early, climb with E on straights and dive with Q into bends." : ""}</p>
 ${hot("pause", "Resume")}${button("auto", "Auto gas", auto)}${button("audio", "Toggle sound")}${live ? "" : button("retry", run.e.free ? "Back to start" : "Restart")}${button("back", "Workshop")}</section>`;
  }
  function results() {
    const lessonRun = kind === "lesson";
    finish = lessonRun ? settleLesson(g, lesson, run) : settleRace(g, run);
    if (!finish) return;
    motor();
    tone(1080);
    earn(finish.xp, finish.credits, 0, 0);
    const kept = !lessonRun && keepGhost(run);
    const box = $(".sfsOverlay");
    box.hidden = false;
    const e = run.e,
      n = kind === "cup" && event % 5 < 4 ? calendar[event + 1] : null;
    const facts = [
      "Top " + Math.round(run.topSpeed * 3.6) + " km/h",
      run.zeroTo100 ? "0–100 " + run.zeroTo100.toFixed(2) + " s" : "",
      run.contacts ? run.contacts + " contact" + (run.contacts > 1 ? "s" : "") : "No contact",
      run.pads ? run.pads + " flux pad" + (run.pads > 1 ? "s" : "") : "",
      run.bestDrift ? "Best drift " + run.bestDrift : "",
      run.draftTime > 0.5 ? "Drafted " + run.draftTime.toFixed(1) + " s" : "",
    ].filter(Boolean);
    const title = lessonRun
      ? finish.medal
        ? medal(finish.medal)
        : "Try again"
      : live
        ? "Live finish"
        : medal(finish.medal);
    const headline = lessonRun
      ? lessons[lesson].name + " · " + lessonText(lesson, finish.value) + (finish.best ? " · New best" : "")
      : (e.type === "Drift" ? run.score + " pts · " : run.rivals.length ? "P" + run.place + " · " : "") +
        clock(run.time) +
        (finish.pb ? " · New best" : "");
    const goals = lessonRun
      ? "<p>" + ["Bronze", "Silver", "Gold"].map((m, k) => m + " " + lessonText(lesson, lessons[lesson].goals[k])).join(" · ") + "</p>"
      : "";
    box.innerHTML = summary = `<section><small>${run.road.theme.name}　/　${e.name}</small>
 <h2>${title}</h2>
 <b>${headline}</b>${goals}
 <p>${e.laps > 1 ? run.splits.map((v, i) => "Lap " + (i + 1) + "　" + clock(v - (run.splits[i - 1] || 0))).join("<br>") + "<br>" : ""}<small>${facts.join(" · ")}</small>${kept ? "<br><small>Ghost saved · race it next time</small>" : ""}</p>
 <strong>+${credit(finish.credits)}　 +${finish.xp} XP</strong>
 <div id="sfsResults"></div>
 ${n && unlocked(g, n) && !live ? hot("next", "Next · " + n.name) : ""}${run.trace.length > 3 ? button("replay", "Watch replay") : ""}${button("retry", live ? "Race solo" : lessonRun ? "Try again" : "Race again")}${button("back", "Workshop")}</section>`;
    social.wake();
  }
  // Replays put the finished run back on the road from its samples.
  function stepReplay(dt) {
    replay.t += dt;
    const p = sampleAt(run.trace, replay.t);
    Object.assign(run, {
      distance: p.distance,
      lane: p.lane,
      speed: p.speed,
      turn: p.turn,
      boost: p.boost,
      burst: 0,
      chain: 0,
      fall: null,
      alt: run.e.ship ? p.alt : 0,
    });
    p.rivals.forEach((o, i) => run.rivals[i] && Object.assign(run.rivals[i], o));
    const shot = Math.floor(replay.t / 5) % 3;
    replay.view = [3, 0, 1][shot];
    const word = $(".sfsWord");
    if (word) word.textContent = "REPLAY  " + clock(Math.min(replay.t, run.time));
    if (p.done) endReplay();
  }
  function endReplay() {
    replay = null;
    const box = $(".sfsOverlay");
    box.hidden = false;
    box.innerHTML = summary;
    $(".sfsWord").textContent = "";
  }
  function drawHud(peers) {
    const r = run,
      drift = r.e.type === "Drift",
      gap = r.road.bend(r.distance + Math.max(14, r.speed * 0.77));
    const val = (q, text) => {
      const el = $(q);
      if (el.textContent !== text) el.textContent = text;
    };
    val("#sfsTime", clock(r.time));
    const behind = ghostData && ghostGap(ghostData.s, r.distance, r.time);
    val(
      "#sfsPlace",
      (drift
        ? r.score + " pts"
        : r.e.free
          ? (r.e.type === "Test drive" ? "Test drive" : "Free drive") + "  ·  Loop " + r.lap
          : kind === "lesson"
            ? lessons[lesson].name + "  ·  " + Math.min(100, Math.round((r.distance / r.finishAt) * 100)) + "%"
            : (r.rivals.length ? "P" + r.place + "/" + (r.rivals.length + 1) + "  ·  " : "") +
              (r.e.laps > 1 ? "Lap " + r.lap + "/" + r.e.laps : r.e.name)) +
        (behind !== null && behind !== undefined && r.time > 1
          ? "  ·  Ghost " + (behind > 0 ? "+" : "−") + Math.abs(behind).toFixed(2)
          : ""),
    );
    val(".sfsSpeed strong", Math.round(r.speed * 3.6));
    val(".sfsSpeed b", " km/h   " + (r.e.ship ? "ALT " + r.alt.toFixed(1) + " m" : "G" + r.gear));
    val(
      ".sfsSpeed small",
      (r.draft > 0.15 && !r.boost ? "Draft " + Math.round(r.draft * 100) + "%  ·  " : "") +
        (r.boost ? "Boost " : "Charge ") +
        Math.round(r.charge * 100) +
        "%  ·  Hull " +
        (100 - r.damage) +
        "%" +
        (r.traction < 0.95 ? "  ·  Grip " + Math.round(r.traction * 100) + "%" : "") +
        (r.wheelspin > 0.15 ? "  ·  Wheelspin" : ""),
    );
    $(".sfsSpeed i").style.width = r.charge * 100 + "%";
    const n = r.delay > 0 ? Math.ceil(r.delay) : 0;
    if (displayed !== n) {
      displayed = n;
      tone(n ? 400 : 900);
    }
    val(
      ".sfsWord",
      n
        ? String(n)
        : r.time < 0.72 && !r.e.free
          ? "GO!"
          : r.fall
            ? r.call
            : r.chain
            ? "SLIDE  +" + Math.round(r.drift)
            : r.notice
              ? r.call
              : !r.speed
                ? "Hold W or Go"
                : Math.abs(gap) > 0.009
                  ? gap < 0
                    ? "‹ LEFT"
                    : "RIGHT ›"
                  : "",
    );
    const dot = (d, color, size) => {
      const [x, y] = map.point(d);
      return `<circle cx="${x}" cy="${y}" r="${size}" fill="${color}"/>`;
    };
    if (tele) {
      tele.clock -= 1;
      if (tele.clock <= 0) {
        tele.clock = 6;
        tele.speed.push(r.speed * 3.6);
        tele.grip.push(Math.min(150, r.load * 100));
        if (tele.speed.length > 80) {
          tele.speed.shift();
          tele.grip.shift();
        }
        const g = (r.lateral * r.speed) / 9.8 / 12;
        $(".sfsTele").innerHTML = `<b>Telemetry · ${car.name}</b>${sparkline(tele.speed, Math.max(120, ...tele.speed), "#d5ff3b")}<small>Speed · peak ${Math.round(r.topSpeed * 3.6)} km/h</small>${sparkline(tele.grip, 150, "#56fff4")}<small>Grip in use · ${Math.round(r.load * 100)}%${r.load > 1 ? " · over the limit" : ""}</small>
 <dl><dt>0–100</dt><dd>${r.zeroTo100 ? r.zeroTo100.toFixed(2) + " s" : "—"}</dd><dt>100–0</dt><dd>${r.brakeTest ? r.brakeTest.toFixed(1) + " m" : "brake from 100"}</dd><dt>Slip</dt><dd>${Math.round((Math.abs(r.slip) * 180) / Math.PI)}°</dd><dt>Lateral</dt><dd>${Math.abs(g).toFixed(2)} g</dd><dt>Draft</dt><dd>${Math.round(r.draft * 100)}%</dd><dt>Last loop</dt><dd>${r.splits.length ? clock(r.splits.at(-1) - (r.splits.at(-2) || 0)) : "—"}</dd></dl>`;
      }
    }
    // Route banners in free drive: offer the race while you are near one.
    if (r.e.free && r.e.type !== "Test drive") {
      const here = r.distance % r.road.length;
      const st = r.road.starts.find((o) => here > o.d - 90 && here < o.d + 40);
      if ((st?.trip ?? null) !== prompt) {
        prompt = st?.trip ?? null;
        $(".sfsPrompt").innerHTML =
          prompt === null ? "" : hot("tripgo-" + prompt, "Race · " + roadTrips[prompt].name + " (T)");
      }
    }
    $(".sfsMap g").innerHTML =
      r.rivals.map((o) => dot(o.distance, "#ff6d8b", 3.9)).join("") +
      peers.map((p) => dot(p.heat[7], "#37ffdf", 4.4)).join("") +
      dot(r.distance, "#daff34", 6.4);
  }
  function packet() {
    if (!run || !live) return;
    return { x: run.lane, y: id, z: run.speed };
  }
  function draw(renderer, dt, t) {
    if (!run) {
      const liveHost = ui.querySelector('[data-pit="host"]');
      if (liveHost)
        liveHost.disabled =
          !unlocked(g, calendar[event]) || social.network.status !== "online";
      if (spin) angle += dt * 0.43;
      if (stale) preview();
      show.draw(
        renderer,
        canvasBox.getBoundingClientRect(),
        angle,
        rise,
        zoom,
        t,
      );
      $("#sfsNotice").textContent = performance.now() < notified ? notif : "";
      return;
    }
    const h = live && heat.snapshot(),
      peers = h
        ? social.peers().filter((p) => sameHeat(h, p.heat) && p.age < 4600)
        : [];
    if (replay && !paused) stepReplay(dt);
    if (!paused && !finish) {
      const pressed = new Set(held.values()),
        press = (k) => pressed.has(k);
      const input = {
        gas: auto || press("gas") || down("w") || down("arrowup"),
        brake: press("brake") || down("s") || down("arrowdown"),
        drift: press("drift") || down(" "),
        boost: press("boost") || down("shift"),
        lift:
          Number(press("up") || down("e")) - Number(press("down") || down("q")),
        turn:
          Number(press("right") || down("d") || down("arrowright")) -
          Number(press("left") || down("a") || down("arrowleft")),
      };
      run.brake = input.brake;
      stepRun(run, dt, input);
      drawHud(peers);
      if (run.finished) results();
      if (run.fall?.rockets && !run.fall.lit) {
        run.fall.lit = true;
        tone(260);
      }
      else motor({ ...run, speed: run.speed * 0.71 + (run.speed % 11) * 2.1 });
    }
    if (h) {
      const list = [
        { name: "You", h },
        ...peers.map((p) => ({ name: alias(p), h: p.heat })),
      ].sort((a, b) => compareHeats(a.h, b.h));
      const el = $(finish ? "#sfsResults" : ".sfsLive");
      el.textContent = list
        .slice(0, 5)
        .map((p, i) => i + 1 + "  " + p.name + "  " + line(p.h))
        .join("  •  ");
    }
    const ghostState =
      ghostData && !replay ? sampleAt(ghostData.s, run.time) : null;
    world.draw(renderer, paused ? 0 : dt, t, replay ? replay.view : view, still, peers, {
      ghost: ghostState && { state: ghostState, id: ghostData.car, paint: ghostData.paint },
    });
  }
  function command(cmd) {
    const [k, v] = cmd.split("-"),
      i = Number(v);
    if (k === "exit") return close();
    if (k === "pause") return pause();
    if (k === "audio") return document.querySelector("#audio").click();
    if (k === "auto") {
      auto = !auto;
      ui.querySelectorAll('[data-pit="auto"]').forEach((o) =>
        o.setAttribute("aria-pressed", auto),
      );
      return;
    }
    if (k === "camera") {
      view = (view + 1) % 3;
      return;
    }
    if (k === "back") return back();
    if (k === "retry" || k === "start" || k === "host")
      return start(k === "host");
    if (k === "next") {
      event++;
      return start();
    }
    if (k === "replay" && run?.finished) {
      replay = { t: 0, view: 3 };
      $(".sfsOverlay").hidden = true;
      return;
    }
    if (k === "tripgo" && run?.e.free) return startOther("trip", i);
    if (run) return;
    if (k === "lessonstart") return startOther("lesson", lesson);
    if (k === "trip") return startOther("trip", i);
    if (k === "free") return startOther("free");
    if (k === "testdrive") return startOther("test");
    if (k === "lesson") lesson = i;
    if (k === "ghost") useGhost = !useGhost;
    if (k === "sky" || k === "road") {
      ship = k === "sky";
      choose(g.active[+ship]);
      event = +ship * 5;
      paintKey = "paint";
    }
    if (k === "pick") choose(i);
    if (k === "tab" || k === "race") {
      tab = k === "race" ? 3 : i;
      if (tab === 3) choose(g.active[+ship]);
    }
    if (k === "event") event = i;
    if (k === "color") paintKey = v;
    if (k === "rotate") spin = !spin;
    if (k === "zoom") zoom = zoom < 0.95 ? 1 : 0.73;
    if (k === "cam") {
      // Selectable inspection cameras, including straight down and underneath.
      spin = false;
      [angle, rise] = {
        front: [-0.91, 0.34],
        side: [-Math.PI / 2, 0.12],
        rear: [2.42, 0.34],
        top: [-0.4, 1.45],
        under: [-0.7, -0.55],
      }[v];
    }
    if (k === "flight") {
      g.flight = !g.flight;
      change(g.flight ? "SpaceSheep ready · F to fly" : "Jetpack ready");
    }
    if (k === "buy" && buy(bag, id, payWool(vehicleItem(id)))) {
      choose(id);
      change("Purchased · " + car.name);
    }
    if (k === "equip" && equip(bag, id)) change("Equipped · " + car.name);
    if (owned) {
      if (k === "undo" && hist.undo(owned)) {
        stale = true;
        change("Undone");
      }
      if (k === "redo" && hist.redo(owned)) {
        stale = true;
        change("Redone");
      }
      if (k === "keep" && saveBuild(g, owned)) change("Build saved");
      if (k === "load") {
        hist.mark(owned);
        if (loadBuild(g, owned, i)) {
          stale = true;
          change("Build loaded · " + g.builds[car.key][i].name);
        }
      }
      if (k === "drop" && dropBuild(g, owned, i)) change("Build deleted");
      if (k === "swatch") hist.mark(owned);
      if (k === "swatch") {
        owned[paintKey] = swatches[i];
        stale = true;
        change();
      }
      if (k === "factory") {
        hist.mark(owned);
        const { rank, tune } = owned;
        Object.assign(owned, buildSpec(id), { rank, tune });
        stale = true;
        change("Factory appearance");
      }
      if (k === "stage" && owned && upgradePart(bag, id, i, payWool(partItem(id, owned, i))))
        change("Installed · " + parts[i][+ship]);
      if (k === "preset") {
        owned.tune = [
          [0, 0, 0, 0, 0, 0],
          [-2, 5, -4, 1, -1, 2],
          [-2, 1, 5, -4, 0, -1],
          [5, -4, -1, 3, 3, 2],
        ][i];
        change();
      }
    }
    if (k === "sky" || k === "road" || k === "pick") hist.clear();
    render(!["sky", "road", "tab", "race"].includes(k));
  }
  ui.onclick = (e) => {
    const b = e.target.closest("[data-pit]");
    if (b) command(b.dataset.pit);
  };
  // One undo step per field, so dragging a slider is a single step.
  function markOnce(field) {
    const now = performance.now();
    if (field !== lastMark[0] || now - lastMark[1] > 1200) hist.mark(owned);
    lastMark = [field, now];
  }
  ui.oninput = (e) => {
    const a = e.target;
    if (a.dataset.compare !== undefined) {
      compare = a.value;
      return render(true);
    }
    if (!owned || run) return;
    if (a.dataset.decal !== undefined) {
      markOnce("decal" + a.dataset.decal);
      owned.decal[+a.dataset.decal] = +a.value;
      if (a.type === "range") a.previousElementSibling.textContent = a.value;
      stale = true;
      change();
      const undo = $('[data-pit="undo"]');
      if (undo) undo.disabled = false;
      return;
    }
    if (a.dataset.tune !== undefined) {
      owned.tune[+a.dataset.tune] = +a.value;
      a.previousElementSibling.textContent = a.value;
      statBox.innerHTML = stats(draft);
    } else {
      markOnce(a.dataset.look ?? a.type);
      const undo = $('[data-pit="undo"]');
      if (undo) undo.disabled = false;
      if (a.dataset.look !== undefined) owned.look[+a.dataset.look] = +a.value;
      if (a.type === "color") owned[paintKey] = a.value;
      if (a.type === "number" && a.value !== "")
        owned.number = bound(Math.round(+a.value), 0, 99);
      stale = true;
    }
    change();
  };
  ui.onchange = (e) => {
    if (!run && ["color", "number"].includes(e.target.type)) render(true);
  };
  ui.onpointerdown = (e) => {
    if (!run && e.target === canvasBox) {
      spin = false;
      drag = [e.pointerId, e.clientX, e.clientY, angle, rise];
      canvasBox.setPointerCapture(e.pointerId);
    } else if (run && keys.contains(e.target)) {
      const b = e.target.closest("button");
      if (!b) return;
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      held.set(e.pointerId, b.dataset.pit);
      b.classList.add("held");
    }
  };
  ui.onpointermove = (e) => {
    if (drag?.[0] === e.pointerId) {
      angle = drag[3] - (e.clientX - drag[1]) * 0.012;
      rise = bound(drag[4] + (e.clientY - drag[2]) * 0.007, -0.6, 1.48);
    }
  };
  ui.onwheel = (e) => {
    if (run || e.target !== canvasBox) return;
    e.preventDefault();
    zoom = bound(zoom * Math.exp(e.deltaY * 0.0012), 0.45, 1.6);
  };
  ui.onlostpointercapture =
    ui.onpointerup =
    ui.onpointercancel =
      (e) => {
        held.delete(e.pointerId);
        e.target.classList.remove("held");
        if (drag?.[0] === e.pointerId) drag = null;
      };
  const onBlur = () => {
    held.clear();
    if (run && !finish && !paused && !document.querySelector("dialog").open)
      pause();
  };
  window.addEventListener("blur", onBlur);
  document.addEventListener("visibilitychange", onBlur);
  choose(id);
  if (join) start();
  else render();
  return {
    draw,
    packet,
    get challenge() {
      return run;
    },
    key(k) {
      if (k === "escape") {
        if (!run) return close();
        if (finish) return back();
        pause();
      }
      if (k === "v" && run) command("camera");
      if (k === "t" && run?.e.free && prompt !== null) command("tripgo-" + prompt);
      if (k === "r" && run && !live) start();
    },
    dispose() {
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("visibilitychange", onBlur);
      disposeScene();
      ui.remove();
      motor();
      heat.clear();
    },
  };
}
