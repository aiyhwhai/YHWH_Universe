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
} from "./paddock.js?v=8331fb8f8b4e";
import { roadScene, showroom } from "./motor-view.js?v=cda5a5c4a9a2";
import {
  newRun,
  stepRun,
  settleRace,
  circuit,
} from "./velocity.js?v=2cd2a85aac3d";
import { alias } from "./room.js?v=a663037fcb32";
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
    stale = false;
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
          `<i style="background:${spec?.paint || v.paint}"></i><span>${v.name}<small>${v.series} · ${Math.round(handling(spec || buildSpec(v.id)).top)} km/h</small></span><b>${g.active[+ship] === v.id ? "Active" : spec ? "Owned" : v.cost + " cr"}</b>`,
          v.id === id,
        );
      })
      .join(
        "",
      )}</div><p>Finish events to earn candy credits. Your purchases and tuning stay with your pilot save.</p>`;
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
   .join("")}${button("factory", "Reset appearance")}`;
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
          `<span>${p[+ship]} · ${lvl}/3<small>${p[2]} &nbsp; ${val(h)}${cost ? " → " + val(handling(next)) : ""}</small></span><b>${cost ? "Fit · " + cost + " cr" : "Max"}</b>`,
          false,
          !cost || cost > bag.credits,
        );
      })
      .join("")}</div>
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
 <div class="sfsEvent">${minimap(road).html}<span>${e.laps} lap${e.laps > 1 ? "s" : ""} · ${((road.length * e.laps) / 1000).toFixed(2)} km <small>${e.goal ? (e.type === "Drift" ? "Gold · " + e.goal + " drift pts" : "Gold · " + e.goal + " seconds") : "Gold · Finish first"}<br>${r.ms ? "Best · " + (e.type === "Drift" ? r.points + " pts" : clock(r.ms / 1000)) : "Win · " + e.prize + " cr"}</small></span></div>
 ${button("host", "Live Flock · Host race", false, !unlocked(g, e) || social.network.status !== "online")}
 <p>${ship ? "Steer to stay on the magnetic track." : "Steer through bends and drift with Space."} Hit Boost in the last half-second of the countdown. Flux pads restore charge and repair the hull.</p>
 <p>${social.network.status !== "online" ? "Connect in Live Flock to host. " : ""}Live races compare times or drift scores against friends. Solo events earn cup stars.</p>`;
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
          bag.credits < price
            ? "Need " + (price - bag.credits) + " more credits"
            : "Buy & equip · " + price + " cr",
          bag.credits < price,
        )
      : !active
        ? hot("equip", "Equip " + car.name)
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
 <div class="sfsTop">${button("exit", "‹ Island")}<b>SHEEP <em>FOR</em> SPEED</b><strong>★ ${bag.credits} cr</strong></div>
 <div class="sfsStage">
 <div class="sfsHero"><small>${ship ? "ORBIT" : "STREET"} &nbsp; / &nbsp; ${car.series} &nbsp; • &nbsp; #${String(draft.number).padStart(2, "0")}</small><h1>${car.name}</h1></div>
 <div id="sfsView" aria-label="Drag to rotate and tilt the vehicle"></div>
 <div class="sfsOrbit">${button("rotate", "360°", spin)}${button("front", "Front")}${button("rear", "Rear")}${button("zoom", zoom === 1 ? "Zoom" : "Wide")}<span>Drag to rotate</span></div>
 <div id="sfsStats">${stats(draft)}</div></div>
 <div class="sfsSide">
 <div class="sfsGroup sfsClass">${button("road", "Cars", !ship)}${button("sky", "SpaceSheeps", ship)}</div>
 <div class="sfsGroup sfsTabs">${["Garage", "Style", "Tune", "Races"].map((name, i) => button("tab-" + i, name, tab === i, (i === 1 || i === 2) && !owned)).join("")}</div>
 <div class="sfsScroll">${[lineup, design, shop, season][tab]()}</div>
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
 <div class="sfsTouches"><div>${button("left", "◀︎")}${button("right", "▶︎")}</div><div>${button("drift", ship ? "Slide" : "Drift")}${button("boost", "Boost")}${button("brake", "Brake")}${button("gas", "Go")}</div></div>
 <div class="sfsKeys">${button("auto", "Auto gas", auto)}<span>W / S &nbsp; Gas / brake　 A / D &nbsp; Steer　 Space &nbsp; Drift　 Shift &nbsp; Boost　 V &nbsp; View</span></div>
 <div class="sfsOverlay" hidden></div></div>`;
    ui.classList.toggle("touch", touched);
    keys = $(".sfsTouches");
  }
  function start(host = false) {
    const e = calendar[event];
    if (!unlocked(g, e)) {
      join = null;
      render();
      return;
    }
    heat.clear();
    motor();
    reset();
    held.clear();
    live = host || !!join;
    run = newRun(g, event, live);
    finish = null;
    paused = false;
    displayed = null;
    disposeScene();
    world = roadScene(run);
    map = minimap(run.road);
    hud();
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
    tab = 3;
    live = false;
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
    if (paused)
      box.innerHTML = `<section><small>${run.e.name}　/　${run.road.theme.name}</small><h2>${live ? "Live race" : "Paused"}</h2><p>Steer into bends. Slide with Space while turning, then straighten up to bank points. Draft a rival or hit cyan pads to recharge. Boost in the last half-second of the countdown for a fast start.</p>
 ${hot("pause", "Resume")}${button("auto", "Auto gas", auto)}${button("audio", "Toggle sound")}${live ? "" : button("retry", "Restart")}${button("back", "Workshop")}</section>`;
  }
  function results() {
    finish = settleRace(g, run);
    if (!finish) return;
    motor();
    tone(1080);
    earn(finish.xp, finish.credits, 0, 0);
    const box = $(".sfsOverlay");
    box.hidden = false;
    const e = run.e,
      n = event % 5 < 4 ? calendar[event + 1] : null;
    box.innerHTML = `<section><small>${run.road.theme.name}　/　${e.name}</small>
 <h2>${live ? "Live finish" : medal(finish.medal)}</h2>
 <b>${e.type === "Drift" ? run.score + " pts · " : run.rivals.length ? "P" + run.place + " · " : ""}${clock(run.time)} ${finish.pb ? "· New best" : ""}</b>
 <p>${run.splits.map((v, i) => "Lap " + (i + 1) + "　" + clock(v - (run.splits[i - 1] || 0))).join("<br>")}</p>
 <strong>+${finish.credits} cr　 +${finish.xp} XP</strong>
 <div id="sfsResults"></div>
 ${n && unlocked(g, n) && !live ? hot("next", "Next · " + n.name) : ""}${button("retry", live ? "Race solo" : "Race again")}${button("back", "Workshop")}</section>`;
    social.wake();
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
    val(
      "#sfsPlace",
      drift
        ? r.score + " pts"
        : (r.rivals.length ? "P" + r.place + "/6  ·  " : "") +
            "Lap " +
            r.lap +
            "/" +
            r.e.laps,
    );
    val(".sfsSpeed strong", Math.round(r.speed * 3.6));
    val(".sfsSpeed b", " km/h   " + (ship ? "ION" : "G" + r.gear));
    val(
      ".sfsSpeed small",
      (r.boost ? "Boost" : r.draft ? "Draft" : "Charge") +
        " " +
        Math.round(r.charge * 100) +
        "%  ·  Hull " +
        (100 - r.damage) +
        "%",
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
        : r.time < 0.72
          ? "GO!"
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
    if (!paused && !finish) {
      const pressed = new Set(held.values()),
        press = (k) => pressed.has(k);
      const input = {
        gas: auto || press("gas") || down("w") || down("arrowup"),
        brake: press("brake") || down("s") || down("arrowdown"),
        drift: press("drift") || down(" "),
        boost: press("boost") || down("shift"),
        turn:
          Number(press("right") || down("d") || down("arrowright")) -
          Number(press("left") || down("a") || down("arrowleft")),
      };
      run.brake = input.brake;
      stepRun(run, dt, input);
      drawHud(peers);
      if (run.finished) results();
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
    world.draw(renderer, paused ? 0 : dt, t, view, still, peers);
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
    if (run) return;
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
    if (k === "zoom") zoom = zoom === 1 ? 0.73 : 1;
    if (k === "front" || k === "rear") {
      spin = false;
      angle = k === "rear" ? 2.42 : -0.91;
      rise = 0.34;
    }
    if (k === "flight") {
      g.flight = !g.flight;
      change(g.flight ? "SpaceSheep ready · F to fly" : "Jetpack ready");
    }
    if (k === "buy" && buy(bag, id)) {
      choose(id);
      change("Purchased · " + car.name);
    }
    if (k === "equip" && equip(bag, id)) change("Equipped · " + car.name);
    if (owned) {
      if (k === "swatch") {
        owned[paintKey] = swatches[i];
        stale = true;
        change();
      }
      if (k === "factory") {
        const { rank, tune } = owned;
        Object.assign(owned, buildSpec(id), { rank, tune });
        stale = true;
        change("Factory appearance");
      }
      if (k === "stage" && upgradePart(bag, id, i))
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
    render(!["sky", "road", "tab", "race"].includes(k));
  }
  ui.onclick = (e) => {
    const b = e.target.closest("[data-pit]");
    if (b) command(b.dataset.pit);
  };
  ui.oninput = (e) => {
    const a = e.target;
    if (!owned || run) return;
    if (a.dataset.tune !== undefined) {
      owned.tune[+a.dataset.tune] = +a.value;
      a.previousElementSibling.textContent = a.value;
      statBox.innerHTML = stats(draft);
    } else {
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
      rise = bound(drag[4] + (e.clientY - drag[2]) * 0.007, 0.045, 1.43);
    }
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
