import { motors } from "./motors.js?v=39751817a394";
import {
  calendar,
  unlocked as eventOpen,
  activeSpec,
  flightSetup,
} from "./paddock.js?v=5be989b87c42";
import {
  vehicle,
  dispose as releaseVehicle,
} from "./motor-model.js?v=8e275e302cb5";
import { classicEvent } from "./live-heats.js?v=8d4c38727be2";
import {
  reportStart,
  reportProgress,
  reportFinish,
  reportLeave,
} from "./activity-feed.js?v=0f44afd7fdc8";
import { heats } from "./heat-view.js?v=1307f96ed3cf";
import {
  events as heatModes,
  makeSeed,
  forming,
} from "./heats.js?v=6219b7901173";
import {
  cloud,
  cloudWalk,
  byCloud,
  cloudPad,
  approachCloud,
  altitudeDistance,
  respectCloud,
} from "./cloud-travel.js?v=29609b389777";
import { leaveClub } from "./club.js?v=d64f96015773";
import { cloudspire } from "./cloudspire.js?v=9d8705f4aed5";
import { wonderland } from "./celestial.js?v=d9e00159d615";
import { artReady } from "./atelier.js?v=04dc00b1f09e";
import { studio } from "./studio.js?v=dc774ebe7abd";
import { formation } from "./formation.js?v=6f8823911f95";
import { wingView } from "./starwing-view.js?v=42e607582150";
import { courses, beginFlight, replay } from "./starwing.js?v=68db5bf9b1f2";
import {
  gameAt,
  openStage,
  medals,
  startEvent,
  guideAt,
  guides,
} from "./festival.js?v=853baad2ba69";
import { eventView } from "./festival-view.js?v=6b01e1ad7d99";
import { objective } from "./objectives.js?v=a594a26a4d4e";
import { sceneryDetail } from "./detail.js?v=2fe475c08b80";
import { computer } from "./computer.js?v=d67598f99f6b";
import { concert } from "./concert.js?v=d5d2f0994f6a";
import { viewport } from "./music.js?v=a063d3f50b45";
import { wild, shrine, havens, havenAt } from "./wild.js?v=065088391fbe";
import { habitats } from "./habitats.js?v=b35bfec147c7";
import { wildBattle } from "./wild-battle.js?v=3552da570d46";
import { lyra } from "./lyra.js?v=fe6a7c0013f0";
import { flock } from "./flock.js?v=fc49d9961057";
import { friendlyStep } from "./friendly.js?v=49012eca0e0a";
import { cast } from "./rules.js?v=b2eb0fcd8fb8";
import { adventure, capersStep, chapters } from "./capers.js?v=3b8a0a09c258";
import { capersView } from "./capers-view.js?v=f101e47f2bd9";
import {
  tracks as circuits,
  courts,
  portGames,
} from "./galaxy.js?v=d8a9d0622d9e";
import { useCandy } from "./candy-race.js?v=359421ba2426";
import { cosmos } from "./cosmos.js?v=22b5bdf4a73d";
import {
  worlds,
  approachVelocity,
  arrival,
  outpost,
  orbitAt,
  nearestMoon,
  cameraClearance,
  avoidBody,
} from "./space.js?v=44c72b99e580";
import { scoreboard } from "./court.js?v=616d29fe8026";
import {
  bearing,
  roll,
  bank,
  crossed,
  hoops,
} from "./aerobatics.js?v=82997ea70a2f";
import { airspace } from "./airspace.js?v=c8c1eb6b4259";
import {
  fresh,
  approach,
  flightMove,
  groundMove,
  rescue,
  boomRange,
  pads,
  padX,
  slalom,
  stickAxes,
  ease,
  clamp,
  hopCue,
  ringCue,
  rivalGap,
} from "./motion.js?v=621b9916d678";
import { districts } from "./districts.js?v=1f88bb4d05be";
import { raceStep, startRace, laps as circuitLaps } from "./aurora.js?v=45e47ad27097";
import { raceView } from "./race-view.js?v=42c1426f85c5";
import { venues } from "./rules.js?v=b2eb0fcd8fb8";
import { armDrive, match, tennisStep } from "./tennis.js?v=6b267296c705";
import { routes, beacon, steer, pointer } from "./routes.js?v=597eabb38dd4";
import { sparks, traffic, tracks } from "./skyways.js?v=9490e56266bb";
import { region, lands, items } from "./rules.js?v=b2eb0fcd8fb8";
import { T, group, ball, pilot, sheep } from "./models.js?v=0f7d92e42103";
import { scenery, build } from "./world.js?v=b0ec11998d56";
import { allowed, onPad, isles, atExchange } from "./rules.js?v=b2eb0fcd8fb8";
await artReady;
export function start({
  gl,
  bag,
  chosen,
  fail,
  motor,
  $,
  visit,
  panel,
  tone,
  done,
  settings,
  showPanel,
  initial,
  save,
  toast,
  report,
  skills,
  earn,
}) {
  const canvas = $("#view"),
    renderer = new T.WebGLRenderer({
      canvas,
      alpha: true,
      context: gl,
    });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(40, 1, 0.1, 110);
  const light = new T.DirectionalLight("#fff1dd", 2.45);
  light.position.set(-5, 9, 6);
  const rim = new T.DirectionalLight("#9cfaff", 3.3);
  rim.position.set(3, 4, -4);
  scene.add(light, rim, new T.HemisphereLight("#fff6ff", "#ffadff", 1.8));
  const haze = new T.FogExp2("#9172cc", 0.0046);
  const dusk = new T.Color("#ffb9be");
  const noon = new T.Color("#fff3e1");
  const cache = new Map();
  function avatar(key, walking = false) {
    const id = key + (walking ? "-walk" : "");
    if (!cache.has(id)) cache.set(id, sheep(new T.Group(), key, walking));
    return cache.get(id);
  }
  const home = group(scene),
    hero = pilot(home, avatar(initial)),
    decor = scenery(home);
  const dust = new T.BufferGeometry(),
    pts = [];
  for (let i = 0; i < 420; i++)
    pts.push(
      Math.random() * 42 - 21,
      Math.random() * 22 - 5,
      Math.random() * 42 - 21,
    );
  dust.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
  let particles = new T.Points(
    dust,
    new T.PointsMaterial({
      color: "#fff8b6",
      size: 0.062,
      transparent: true,
      opacity: 0.83,
    }),
  );
  scene.add(particles);
  const companion = formation(scene);
  const wishes = wonderland(scene);
  let spire,
    high = false,
    audience = false,
    lastWish = -100;
  const meetGuardian = () => room === 0 && mode === "walk" && high;
  function resetAudience() {
    if (!audience) return;
    audience = false;
    camera.clearViewOffset();
    walker.visible = shadow.visible = room >= 0;
    resize();
    if (room >= 0) follow(1);
  }
  const walker = group(scene),
    pos = walker.position;
  let player = avatar(initial, true),
    pilotKey = initial,
    speedway;
  walker.add(player);
  function equip(key) {
    pilotKey = key;
    hero.equip(avatar(key));
    ability = skills();
    const angle = player.rotation.y;
    player.removeFromParent();
    player = avatar(key, true);
    player.rotation.y = angle;
    player.rotation.order = "YXZ";
    player.rotation.x = player.rotation.z = 0;
    player.scale.setScalar(0.68);
    refreshKit();
    walker.add(player);
    dirty = true;
  }
  player.scale.setScalar(0.68);
  const shadow = ball(
    scene,
    new T.MeshBasicMaterial({
      color: "#2d115e",
      transparent: true,
      opacity: 0.28,
    }),
    0,
    0.051,
    0,
    0.62,
    0.017,
    0.45,
  );
  const trails = Array.from({ length: 12 }, () =>
    ball(scene, new T.MeshBasicMaterial(), 0, 0, 0, 0.09),
  );
  const rooms = [],
    keys = new Set(),
    stick = $("#stick"),
    action = $("#action");
  let room = -1,
    current,
    angle = 0,
    pitch = 0.195,
    drag,
    joy,
    dx = 0,
    dz = 0,
    target,
    time = 0,
    baseY,
    elapsed = 0,
    slow = 0,
    limit = 1.6;
  let dirty = true;
  function resize() {
    photos.invalidate();
    dirty = true;
    let w = Math.max(1, viewport.width),
      h = Math.max(1, viewport.height),
      a = w / h,
      m = a <= 0.8;
    renderer.setPixelRatio(
      Math.min(
        devicePixelRatio,
        settings().eco ? 0.79 : Math.max(w * h < 500000 ? 1 : 0, limit),
        Math.sqrt(2350000 / (w * h)),
      ),
    );
    renderer.setSize(w, h, false);
    camera.aspect = a;
    camera.fov = room < 0 ? 40 : a < 0.8 ? 73 : 57;
    camera.updateProjectionMatrix();
    light.intensity = room < 0 ? 2.45 : 1.55;
    rim.intensity = room < 0 ? 3.3 : 1.6;
    let H = 7.28,
      W = H * a,
      k = m ? Math.min(W * 0.169, 0.526) : Math.min(1.13, W * 0.091);
    hero.scale.setScalar(k);
    hero.position.set(m ? 0.24 : W * 0.232, (baseY = m ? -0.51 : -0.111), 0);
    hero.rotation.set(0.035, -0.31, 0.315);
    decor.layout(W, H, m);
  }
  let spinRequest = false;
  function reset() {
    spinRequest = false;
    swing = false;
    keys.clear();
    touch.clear();
    tap = null;
    joy = drag = null;
    dx = dz = 0;
    stick.firstElementChild.style.transform = "";
    canvas.style.cursor = "";
  }
  window.addEventListener("blur", reset);
  document.addEventListener("visibilitychange", reset);
  $("dialog").addEventListener("focusin", reset);
  $("dialog").addEventListener("close", resetAudience);
  $("dialog").addEventListener("close", () => (ability = skills()));
  let fieldLife, extra, watching, station;
  function stopStation() {
    if (!station) return;
    station.dispose();
    station = null;
    $("#broadcast").hidden = true;
  }
  function listen() {
    if (station || watching || room < 0) return;
    const ui = $("#broadcast");
    ui.hidden = false;
    station = concert(
      ui,
      social.network,
      () => (watching === station ? stationExit() : stopStation()),
      worlds.find((w) => w.type === "concert"),
      { compact: true, keep: () => stationExit(true) },
    );
  }
  let stationExit;

  function watch(stopMusic) {
    const w = outpost(pos.x, pos.z);
    if (
      !["concert", "computer"].includes(w?.type) ||
      extra ||
      watching ||
      mode !== "walk" ||
      room !== 0
    )
      return;
    reset();
    motor();
    social.cancel();
    stopMusic();
    const ui = w.type === "concert" ? $("#broadcast") : $("#expedition");
    ui.hidden = false;
    document.body.dataset.extra = w.type;
    const net = social.network;
    const seat = net.id ? (parseInt(net.id.slice(-2), 16) % 7) - 3 : 0;
    pos.set(w.x + 1.6 * seat, 0, w.z + (w.type === "computer" ? 2.4 : -1.6));
    player.rotation.y = Math.PI;
    shadow.position.set(pos.x, 0.07, pos.z);
    trails.forEach((o) => (o.visible = false));
    function leave(keep = false) {
      if (!watching) return;
      if (watching === station) {
        if (keep) station.setPortable(true);
        else stopStation();
      } else {
        watching.dispose();
        ui.hidden = true;
      }
      watching = null;
      delete document.body.dataset.extra;
      camera.clearViewOffset();
      resize();
      reset();
      follow(1);
      social.wake();
    }
    if (w.type === "concert") {
      stationExit = leave;
      if (!station)
        station = concert(
          ui,
          net,
          () => (watching === station ? stationExit() : stopStation()),
          w,
          { keep: () => stationExit(true) },
        );
      station.setPortable(false);
      watching = station;
    } else watching = computer(ui, net, leave, w);

    social.wake();
  }
  function refreshKit() {
    player.carry(
      room === 0 && mode === "walk" ? bag.pilots[chosen()].carry : null,
    );
  }
  const trip = (i) =>
    i === 12
      ? { ...shrine, z: shrine.z - 1 }
      : { ...wild[i], x: wild[i].x + 1.73, z: wild[i].z + 3.12 };
  const radius = (t) =>
    t.reach ??
    (["concert", "browse"].includes(t.panel)
      ? 17.65
      : t.wild || t.panel === "lyra"
        ? 4.1
        : t.panel?.startsWith("port-")
          ? 10.5
          : 2.65);
  let ride, flightMods;
  function resetShip() {
    releaseVehicle(ride?.root);
    ride = flightMods = null;
    player.visible = true;
  }
  function garage(openShip = false, join) {
    if (extra || watching || room !== 0 || mode !== "walk") return;
    $("dialog").close();
    reset();
    motor();
    heat.clear();
    document.body.dataset.extra = "speed";
    function close() {
      extra?.dispose();
      extra = null;
      delete document.body.dataset.extra;
      reset();
      ability = skills();
      social.wake();
      toast("");
    }
    extra = motors({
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
      still: settings().still,
      openShip,
      join,
    });
  }
  function encounter(i, session = null, seed) {
    const place = current?.targets.find(
      (t) => t.panel === (i === 12 ? "lyra" : "wild-" + i),
    );
    if (
      extra ||
      (!session &&
        (room !== 0 ||
          mode !== "walk" ||
          !place ||
          distance(place) > radius(place) ||
          (i !== 12 && bag.caught.includes(wild[i].key))))
    )
      return;
    const ui = $("#expedition");
    reset();
    motor();
    if (!session) social.cancel();
    ui.hidden = false;
    document.body.dataset.extra = i === 12 ? "shrine" : "wild";
    function close(next) {
      heat.clear();
      if (session) social.cancel(!!extra?.finished?.());
      delete ui.dataset.live;
      delete ui.dataset.sheet;
      extra?.dispose?.();
      extra = null;
      delete document.body.dataset.extra;
      ui.hidden = true;
      ui.onclick = ui.onpointerdown = null;
      ui.replaceChildren();
      reset();
      refreshKit();
      social.wake();
      target = null;
      action.hidden = true;
      if (next) panel(next);
    }
    if (session) ui.dataset.live = session.mode === 1 ? "battle" : "shrine";
    const ctx = {
      session,
      ui,
      w: wild[i],
      bag,
      index: chosen(),
      skills: skills(),
      close,
      tone,
      earn,
      save,
      still: settings().still,
      fast: settings().fast,
      hints: settings().hints,
      axes: () => [
        dx +
          Number(down("d") || down("arrowright")) -
          Number(down("a") || down("arrowleft")),
        dz +
          Number(down("s") || down("arrowdown")) -
          Number(down("w") || down("arrowup")),
        down(" "),
      ],
    };
    extra = (i === 12 ? lyra : wildBattle)(ctx);
    if (!session && i !== 12) heat.start("catch", i, 0, false, seed);
    if (session)
      session.left = () => {
        if (!extra || extra.finished?.()) return;
        close();
        toast("Partner left · Back to exploring");
      };
    social.wake();
  }
  let tracking, district;
  function track(id) {
    if (mode !== "walk" || !current) return;
    tracking = objective(id, room, district, current.targets, lands, worlds);
  }
  function compass() {
    const hud = $("#mission");
    if (tracking?.point && !done.has(tracking.flag) && mode === "walk") {
      const { point, label } = tracking;
      const direction = bearing(
        pos,
        { x: point.x, z: point.z, y: pos.y },
        angle,
      );
      const guidance = label + " " + direction;
      if (hud.dataset.bearing !== guidance) {
        hud.dataset.bearing = guidance;
        hud.setAttribute("aria-label", "Missions · " + guidance);
      }
    } else if (hud.hasAttribute("data-bearing")) {
      delete hud.dataset.bearing;
      hud.setAttribute("aria-label", "Missions and badges");
      tracking = null;
    }
  }
  function enter(i, side) {
    resetAudience();
    high = i === 0 && side === cloud.side;
    photos.close();
    if (room >= 0 && room !== i && !settings().still)
      canvas.animate?.([{ opacity: 0.55 }, { opacity: 1 }], {
        duration: 320,
        easing: "ease-out",
      });
    tracking = null;
    heat.clear();
    district = side;
    leaveClub();
    compass();
    watching?.leave();
    if (i < 0) stopStation();
    if (document.body.dataset.extra === "speed") {
      extra?.dispose();
      extra = null;
      delete document.body.dataset.extra;
    }
    if (extra) extra.key("escape");
    resetShip();
    if (run?.duel) social.cancel();
    reset();
    motor();
    room = i;
    mode = "walk";
    run = null;
    motion = fresh();
    landing = null;
    swing = false;
    controls();
    nav = null;
    if (i === 0) {
      universe ??= cosmos(scene);
      spire ??= cloudspire(scene);
      flyers ??= traffic(currentSky);
    }
    currentSky.visible = i === 0;

    delete $("#mission").dataset.place;
    angle = 0;
    pitch = 0.195;

    target = null;
    action.hidden = true;
    home.visible = i < 0;
    if (i < 0) social.toggle(false);
    shadow.visible = walker.visible = i >= 0;
    trails.forEach((o) => (o.visible = false));
    if (current) current.g.visible = false;
    $("#labels").replaceChildren();
    resize();
    if (i < 0) {
      camera.position.set(0, 0, 10);
      camera.lookAt(0, 0, 0);
      return;
    }
    current = rooms[i] ??= build(scene, i);
    current.g.visible = true;
    if (!i && !stadium) {
      stadium = districts(scene, current.g, current.targets, current.obstacles);
      fieldLife = habitats(scene, current, bag);
      for (const w of worlds)
        for (let j = 0; j < 28; j++) {
          if (j % 7 < 2) continue;
          const a = (j * 2 * Math.PI) / 28;
          current.obstacles.push([
            w.x + 16.3 * Math.sin(a),
            w.z + 16.3 * Math.cos(a),
            1.68,
          ]);
        }
      current.targets.push({
        x: cloud.x,
        y: cloud.y + 8.9,
        z: cloud.z - 1,
        name: "Talk to Aureus",
        panel: "aureus",
        reach: 12,
        high: true,
      });
      worlds.forEach((w, i) => {
        if (w.type === "speed") {
          for (let k = -10; k <= 10; k++)
            current.obstacles.push([w.x + k, w.z - 9.36, 1.3]);
          for (const s of [-1, 1])
            current.obstacles.push([w.x + s * 5, w.z - 4, 3.38]);
          current.targets.push({
            x: w.x,
            y: 2.1,
            z: w.z,
            name: "Race & tune",
            panel: "garage",
            reach: 15,
          });
          return;
        }
        if (w.type === "pool") {
          for (let k = -9; k <= 9; k++)
            current.obstacles.push([w.x + k, w.z - 8.4, 1.15]);
          for (let k = -2; k <= 2; k++)
            current.obstacles.push([w.x + k, w.z + 0.5, 1.46]);
          for (let sign of [-1, 1])
            current.obstacles.push(
              [w.x + sign * 7.7, w.z + 0.8, 1.6],
              [w.x + sign * 10, w.z - 6.5, 1.5],
            );
          current.obstacles.push([w.x - 4.9, w.z + 0.6, 1]);
          current.targets.push({
            x: w.x,
            y: 2.1,
            z: w.z,
            name: "Moonpool Club · Snooker & 8-ball",
            panel: "moonpool-hub",
            reach: 15,
          });
          return;
        }
        if (w.type === "vivapath") {
          for (let k = -8; k <= 8; k++)
            current.obstacles.push([w.x + k, w.z - 8.25, 1.1]);
          for (let k = -4; k <= 4; k++)
            current.obstacles.push([w.x + k, w.z - 4.9, 1.05]);
          current.obstacles.push([w.x - 3.68, w.z + 2.6, 1.05]);
          current.targets.push(
            {
              x: w.x - 3.68,
              z: w.z + 2.6,
              y: 4.7,
              name: "Meet Mahdiya",
              panel: "viva",
              reach: 10,
            },
            {
              x: w.x + 2.6,
              z: w.z - 2.8,
              y: 4.7,
              name: "Try VivaPath",
              panel: "viva-app",
              reach: 14,
            },
          );
          return;
        }
        if (["concert", "computer"].includes(w.type)) {
          for (let k = -9; k <= 9; k++)
            current.obstacles.push([w.x + k, w.z - 8.25, 1.14]);
          if (w.type === "computer")
            for (let k = -5; k <= 5; k++)
              for (let n = 2; n <= 4; n += 2)
                current.obstacles.push([w.x + k, w.z - n, 1.12]);
          current.targets.push({
            x: w.x,
            z: w.z,
            y: 2.1,
            name: w.type === "concert" ? "Join big screen" : "Use computer",
            panel: w.type === "concert" ? "concert" : "browse",
          });
          return;
        }
        if (w.festival !== undefined) {
          const spot = guideAt(w);
          current.targets.push({
            ...spot,
            y: 3.26,
            name: "Meet " + guides[w.festival][0],
            panel: "mentor-" + w.festival,
            reach: 7.25,
          });
          current.obstacles.push([spot.x, spot.z, 0.96]);
          for (let x = -6; x <= 6; x += 1.35)
            current.obstacles.push([w.x + x, w.z - 13.6, 1.51]);
        }
        const games = portGames(i);
        current.targets.push({
          x: w.x + 5,
          z: w.z - 4,
          y: 4,
          name: games.length > 1 ? "Comet games" : games[0].name,
          panel: "port-" + i,
        });
      });
      field = stadium.field;
      stadium.display("walk");
    }
    pos.set(0, 0, i ? 2.45 : 5);
    if (high) {
      pos.set(cloudPad.x, cloudPad.y, cloudPad.z);
      pitch = cloudPad.pitch;
    } else if (!i && side >= 100) {
      const p = trip(side - 100);
      pos.set(p.x, 0, p.z);
    } else if (!i && side >= 10) {
      const pad = arrival(side - 10);
      pos.set(pad.x, 0, pad.z);
      pitch = pad.pitch;
    } else if (!i && side !== undefined) {
      const { x, z } = [...isles, ...lands, ...venues][side];
      pos.set(x, 0, z + (side === 6 ? -1.39 : side === 4 ? 1.39 : 2.55));
      if (side === 6) {
        angle = Math.PI;
        pos.z = 20.21;
        pitch = 0.1;
      }
      if (side === 8) pos.set(-48, 0, 11.3);
      if (side === 9) pos.set(66, 0, 1.58);
      if (side === 5 || side === 7) pos.set(x, 0, z + 1.35);
    }
    player.rotation.y = Math.PI + angle;
    social.toggle(true);
    social.wake();
    current.targets.forEach((item) => {
      let el = document.createElement("button");
      el.textContent = item.name;
      if (item.wild) el.className = "wildTag";
      item.el = el;
      el.hidden = true;
      el.onclick = () => {
        if (item.dest !== undefined) visit(item.dest);
        else if (distance(item) < radius(item)) panel(item.panel);
        else {
          angle = Math.atan2(pos.x - item.x, pos.z - item.z);
          $("#toast").textContent = "Move closer to " + item.name;
          setTimeout(() => {
            if ($("#toast").textContent.startsWith("Move closer"))
              $("#toast").textContent = "";
          }, 1700);
        }
      };
      $("#labels").append(el);
    });
    follow(1);
  }
  const currentSky = group(scene),
    fx = sparks(scene);
  let orbits = orbitAt(0),
    centers = [...orbits.map((o) => o.center), [0, 43, 323, 21]];
  let skyCourse,
    universe,
    nav,
    gateIndex = hoops.findIndex((_, i) => !done.has("hoop" + i)),
    landing,
    field,
    capers,
    festival,
    wings,
    marker,
    arrow,
    swing = false,
    stadium,
    ability = skills();
  const touch = new Map();
  let mode = "walk",
    motion = fresh(),
    run,
    course,
    flyers,
    heldItem = -1,
    active = -1,
    expires = 0,
    clock = 0;
  if (gateIndex < 0) gateIndex = 0;
  const airborne = () => mode === "fly" || mode === "race" || !!routes[mode];
  const inTrial = () => mode !== "walk" && mode !== "fly";
  const photos = studio({
    renderer,
    scene,
    camera,
    canvas,
    pos,
    reset,
    tone,
    read: () => ({
      room,
      angle,
      player,
      obstacles: current?.obstacles || [],
      fly: mode === "fly",
      centers,
      exit: current?.exit,
      time,
      trail: settings().trail,
      ready:
        room >= 0 && !watching && !extra && !inTrial() && !$("dialog").open,
    }),
  });
  $("dialog").addEventListener("focusin", photos.close);
  const round = (n) => Math.round(n * 100) / 100;
  const labels = [];
  const heat = heats(scene, showPanel, () => ({
    run: extra?.challenge || run,
    pos:
      extra?.packet?.() ??
      (mode === "circuit" ? { x: run.lane, y: run.air, z: 0 } : pos),
    yaw: extra?.challenge?.e ? extra.challenge.turn : player.rotation.y,
  }));
  const social = flock({
    heatRefresh: heat.refresh,
    joinHeat(p) {
      const [id, level, venue, drill, seed] = p.heat,
        name = heatModes[id];
      if (id === 0 && venue >= 5) {
        if (!eventOpen(bag.garage, calendar[venue - 5]))
          return toast("Earn six stars in this cup first");
        visit(0, 27);
        garage(!!level, p);
        return;
      }
      if (name === "catch") {
        if (bag.caught.includes(wild[level].key))
          return toast("Already caught · Try a Flock Duel");
        visit(0, 100 + level);
        encounter(level, null, seed);
        return;
      }
      if (
        (name === "comet" && level > 0 && !done.has("chapter" + (level - 1))) ||
        (gameAt(name) && !venue && !openStage(gameAt(name), level, done))
      )
        return toast("Clear the previous stage to join");
      trial(name, level, venue, !!drill, null, seed);
      if (forming(p.heat)) heat.lobby(p.id);
    },
    showPanel,
    changeNetwork() {
      if (station) {
        stopStation();
        listen();
      }
    },
    $,
    scene,
    camera,
    toast,
    tone,
    pair(session) {
      if (session.mode === 2) visit(0, 112);
      encounter(session.mode === 2 ? 12 : 0, session);
    },
    celebrate() {
      if (!settings().still) fx.fire(pos);
    },
    read() {
      if (room < 0) return null;
      const busy = inTrial() || !!extra;
      return {
        heat: heat.snapshot(),
        p: cast.findIndex(([id]) => id === pilotKey),
        gear: bag.pilots[chosen()].carry,
        zone: busy ? 4 : room,
        x: busy ? 0 : round(pos.x),
        y: busy ? 0 : round(pos.y),
        z: busy ? 0 : round(pos.z),
        yaw: round(
          Math.atan2(Math.sin(player.rotation.y), Math.cos(player.rotation.y)),
        ),
        lean: round(clamp(motion.bank, -1.6, 1.6)),
        trail: settings().trail,
        pose: busy
          ? 0
          : mode === "fly"
            ? 2
            : motion.flare || motion.ignited
              ? 4
              : !motion.ground
                ? 3
                : Math.hypot(motion.vx, motion.vz) > 0.2
                  ? 1
                  : 0,
      };
    },
    meet(p, name) {
      if (!p.zone && p.pose !== 2 && byCloud(p)) return visit(0, cloud.side);
      visit(p.zone);
      if (!p.zone && p.pose === 2) {
        changeFlight();
        pos.set(p.x, Math.max(7, p.y), p.z);
        motion.altitude = pos.y;
        angle = p.yaw + Math.PI;
        pos.x = clamp(pos.x + 4 * Math.sin(angle), -338, 338);
        pos.z = clamp(pos.z + 4 * Math.cos(angle), -338, 338);
      } else {
        let found = false;
        search: for (const radius of [3.1, 2.4, 1.55, 3.8])
          for (let n = 0; n < 16; n++) {
            const x = p.x + radius * Math.sin((n * Math.PI) / 8),
              z = p.z + radius * Math.cos((n * Math.PI) / 8);
            if (
              allowed(x, z, room, current.obstacles) &&
              !onPad(x, z) &&
              !current.targets.some(
                (o) =>
                  o.dest !== undefined && Math.hypot(x - o.x, z - o.z) < 1.9,
              )
            ) {
              pos.set(x, 0, z);
              found = true;
              break search;
            }
          }
        if (!found) {
          toast("No clear space nearby. Try again in a moment.");
          return;
        }
        angle = Math.atan2(pos.x - p.x, pos.z - p.z);
      }
      player.rotation.y = angle + Math.PI;
      follow(1);
      social.wake();
      toast("Together with " + name);
    },
    start(s) {
      visit(0);
      trial("tennis", 0, 0, false, s);
    },
    finish(s, reason) {
      visit(0);
      const title =
        reason ||
        (s.score > s.opponent ? "You won!" : s.duel.plan.name + " won!");
      showPanel(
        "finish",
        title,
        "<strong>You " +
          s.score +
          " – " +
          s.opponent +
          " " +
          s.duel.plan.name +
          "</strong><p>Live friendly · Longest rally " +
          s.longest +
          "</p>" +
          '<button id="returnPlayers">Live Flock</button><button id="backHome">Back to the plaza</button>',
      );
      $("#returnPlayers").onclick = () => $("#live").click();
      $("#backHome").onclick = () => $("dialog").close();
    },
  });
  const button = (id, key) => {
    const el = $(id);
    el.onpointerdown = (e) => {
      e.preventDefault();
      if (touch.has(key)) return;
      el.setPointerCapture(e.pointerId);
      touch.set(key, e.pointerId);
      if (key === " ") jump();
      if (key === "z") spinRequest = true;
      if (key === "x" && mode === "tennis") swing = "slice";
    };
    el.onlostpointercapture = el.onpointercancel = (e) => {
      if (touch.get(key) === e.pointerId) touch.delete(key);
    };
  };
  button("#grabTrick", "x");
  button("#spinTrick", "z");
  button("#slice", "x");
  button("#brake", "b");
  button("#jump", " ");
  button("#lower", "q");
  button("#boost", "shift");
  const down = (k) => keys.has(k) || touch.has(k);
  const jumpIcon = $("#jump").innerHTML;
  function controls() {
    if (mode !== "fly" && ride) resetShip();
    stadium?.display(mode);
    refreshKit();
    if (mode === "fly") skyCourse ??= airspace(scene, $);
    skyCourse?.toggle(mode === "fly");
    if (mode !== "fly") camera.up.set(0, 1, 0);
    speedway?.toggle(mode === "circuit" ? run : null);
    if (mode !== "circuit")
      scene.fog = room === 0 && ["walk", "fly"].includes(mode) ? haze : null;
    if (scene.fog !== haze) {
      light.color.set("#fff1dd");
      light.position.set(-5, 9, 6);
      rim.color.set("#9cfaff");
    }
    particles.visible =
      mode !== "wing" &&
      !gameAt(mode) &&
      mode !== "circuit" &&
      mode !== "comet";
    capers?.toggle(mode === "comet" ? run : null);
    $("#drive").hidden = mode !== "tennis" || !!run?.drill;
    $("#game").dataset.venue = run?.venue || 0;
    if (marker) marker.visible = !!routes[mode];
    if (arrow) arrow.visible = !!routes[mode];
    $("#jump").innerHTML =
      mode === "tennis" ? "Hit" : mode === "circuit" ? "Brake" : jumpIcon;
    $("#boost").hidden = false;
    $("#slice").hidden = mode !== "tennis";
    $("#game").style.removeProperty("--charge");

    $("#jump").classList.remove("pack");
    $("#game").dataset.mode = mode;
    $("#game").dataset.stage = run?.stage || 0;
    $("#game").dataset.freestyle = run?.practice
      ? "practice"
      : run?.freestyle
        ? "yes"
        : "no";
    $("#launch").hidden = room !== 0 || inTrial();
    $("#launch").textContent = mode === "fly" ? "Land · F" : "Fly · F";
    $("#lower").hidden = mode !== "fly" && !routes[mode];
    $("#boost").textContent =
      mode === "tennis"
        ? "Dash"
        : airborne() || mode === "circuit"
          ? "Boost"
          : "Run";
    $("#jump").ariaLabel =
      mode === "tennis"
        ? "Swing"
        : mode === "circuit"
          ? "Brake"
          : airborne()
            ? "Climb"
            : "Jump";
    $("#bag").hidden = room !== 0 || mode !== "walk";
    $("#exitRun").hidden = !inTrial();
    $("#exitRun").textContent = run?.duel ? "Leave" : "Pause";
    $("#score").hidden = !inTrial() || mode === "circuit";
    $("#mission").hidden = inTrial();
    $("#labels").hidden = mode !== "walk";
    action.hidden = true;
    target = null;
    if (mode !== "walk") player.rotation.y = Math.PI + angle;
    player.rotation.order = "YXZ";
    player.rotation.x = player.rotation.z = 0;
    shadow.visible = mode === "walk" || mode === "hop";
    player.scale.setScalar(0.68);
    player.position.y = 0.588;
    festival?.toggle(gameAt(mode) ? run : null);
    wings?.toggle(mode === "wing" ? run : null);
    if (mode === "wing") {
      $("#jump").textContent = "Brake";
      $("#jump").ariaLabel = "Air brake";
      $("#score").hidden = true;
      $("#boost").textContent = "Boost";
    }
    if (gameAt(mode)) {
      $("#exitRun").textContent = "Pause";
      $("#score").hidden = true;
      $("#boost").textContent =
        mode === "surf" ? "Pump" : mode === "snow" ? "Tuck" : "Sprint";
    }
    if (course) course(mode, run, time);
  }
  function navigate(i) {
    if (room !== 0 || inTrial()) visit(0);
    if (landing) changeFlight();
    if (mode === "walk") changeFlight();
    nav = i === cloud.side ? cloudPad : i >= 100 ? trip(i - 100) : arrival(i);
    motion.cruise = false;
    pitch = -0.12;
    toast(nav.name + " · Steer to take control");
  }
  function changeFlight(guided = null) {
    nav = null;
    if (room !== 0 || inTrial()) return;
    if (mode === "walk") {
      mode = "fly";
      if (bag.garage.flight) {
        resetShip();
        const spec = activeSpec(bag.garage, true);
        ride = vehicle(walker, spec, true);
        ride.root.scale.setScalar(0.6);
        flightMods = flightSetup(spec);
        player.visible = false;
      }
      if (motion.dive) {
        motion.dive = 0;
        motion.ignited = false;
        player.rotation.x = 0;
        motion.thrust = 2;
      }
      motion.altitude = high ? cloud.y + 6 : Math.max(6, pos.y);
      high = false;
      motion.vy = Math.max(0, motion.vy);
      pitch = 0.26;
      controls();
      toast("Fly through the star gates · G to cruise");
    } else if (landing) {
      landing = null;
      motion.altitude = Math.max(pos.y, 5);
      controls();
      toast("Landing cancelled");
    } else {
      const safe = (x, z) =>
        allowed(x, z, 0, current.obstacles) &&
        !onPad(x, z) &&
        !current.targets.some(
          (o) => o.dest !== undefined && Math.hypot(x - o.x, z - o.z) < 1.9,
        );
      const choices = [
        { x: 0, z: 5 },
        ...isles,
        ...worlds,
        ...havens,
        ...lands,
        { x: -48, z: 8.75 },
        { x: 66, z: -1 },
      ].map((a) => ({ x: a.x, z: a.z + (a.z === 5 ? 0 : 2.55) }));
      search: for (let radius = 0; radius <= 8; radius += 0.65) {
        for (let i = 0; i < 24; i++) {
          const x = pos.x + radius * Math.cos((i * Math.PI) / 12),
            z = pos.z + radius * Math.sin((i * Math.PI) / 12);
          if (safe(x, z)) {
            choices.push({ x, z });
            break search;
          }
        }
      }
      const d = (o) => Math.hypot(o.x - pos.x, o.z - pos.z);
      const pad =
        guided === cloudPad || (!guided && approachCloud(pos))
          ? cloudPad
          : guided && safe(guided.x, guided.z)
            ? guided
            : choices
                .filter((o) => safe(o.x, o.z))
                .sort((a, b) => d(a) - d(b))[0];
      landing = {
        ...pad,
        clearance:
          pad === cloudPad
            ? Math.max(cloud.y + 5, pos.y)
            : d(pad) > 3
              ? Math.max(14, pos.y)
              : Math.max(2, pos.y),
      };
      motion.dash = motion.rollTime = motion.turn = 0;
      motion.cruise = motion.brake = false;
      $("#launch").textContent = "Cancel · F";
      toast(
        "Landing · " + (pad === cloudPad ? cloud.name : region(pad.x, pad.z)),
      );
    }
    tone(690);
  }
  function flightCommand(key) {
    if (mode !== "fly" || landing) return;
    if (key === "g") {
      nav = null;
      motion.cruise = !motion.cruise;
      toast(
        motion.cruise
          ? "Cruise · steer to bank · B to brake"
          : "Hover controls",
      );
    }
    if (key === "v") {
      motion.wide = !motion.wide;
      toast(motion.wide ? "Wide camera" : "Chase camera");
    }
    if (key === "e") {
      const side =
        dx +
        Number(down("d") || down("arrowright")) -
        Number(down("a") || down("arrowleft"));
      if (roll(motion, side, pos.y)) tone(970, side);
    }
  }
  $("#cruise").onclick = () => flightCommand("g");
  $("#roll").onclick = () => flightCommand("e");
  $("#viewMode").onclick = () => flightCommand("v");
  $("#raceItem").onclick = () => {
    if (mode === "circuit" && useCandy(run)) tone(1190);
  };
  $("#drive").onclick = () => {
    if (mode === "tennis" && armDrive(run)) tone(run.armed ? 1310 : 460);
  };
  $("#launch").onclick = () => changeFlight();
  const port = () =>
    (mode === "wing" ? courses[run.stage].world : gameAt(mode)?.host) ??
    (mode === "circuit"
      ? circuits[run.venue].port
      : mode === "tennis"
        ? (courts[run.venue]?.port ?? -1)
        : mode === "comet"
          ? (chapters[run.stage].port ?? 3)
          : -1);
  const exitTrial = () => visit(0, port() >= 0 ? 10 + port() : undefined);

  heat.attach(social);
  function pauseTrial() {
    if (
      !inTrial() ||
      room < 0 ||
      run?.duel ||
      $("dialog").open ||
      watching ||
      extra
    )
      return;
    panel(
      gameAt(mode)
        ? "eventpause"
        : mode === "circuit"
          ? "race-pause"
          : "solo-pause",
    );
    if (social.network.status === "online") {
      const btn = document.createElement("button");
      btn.textContent = "Restart as live challenge";
      btn.id = "heatHost";
      $("dialog article h2").after(btn);
      btn.onclick = () => {
        const h = heat.snapshot();
        if (!h) return;
        trial(mode, h[1], h[2], !!h[3]);
        heat.lobby("");
      };
    }
  }
  $("#exitRun").onclick = () => (run?.duel ? exitTrial() : pauseTrial());
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pauseTrial();
  });
  function useItem() {
    if (room !== 0 || mode !== "walk") return;
    if (heldItem < 0) {
      panel("gear");
      return;
    }
    active = heldItem;
    heldItem = -1;
    expires = clock + 22;
    tone(860);
    toast(items[active] + " · 22s");
    if (!settings().still) fx.fire(pos);
  }
  $("#bag").onclick = useItem;
  function grab(kind, i, d) {
    if (kind === "item") {
      if (heldItem !== -1) return false;
      heldItem = i;
      toast(items[i] + " picked up · tap bag or B");
      tone(735);
      return true;
    }
    if (d > (active === 2 ? 7 : settings().buddy != null ? 3 : 1.45)) return;
    done.add("relic" + i);
    if (i === 5) bag.blades[1] = Math.max(bag.blades[1], 1);
    earn(20, 12, 2, 2);
    ability = skills();
    save();
    tone(1040);
    if (!settings().still) fx.fire(pos);
    const total = lands.filter((_, k) => done.has("relic" + k)).length;
    toast(
      i === 5
        ? "Crystal sword found · Equip it in Gear"
        : total === 6
          ? "Island Collector unlocked!"
          : "Sun crystal · " + total + "/6",
    );
  }
  function trial(
    name,
    stage = 0,
    venue = 0,
    drill = false,
    friendly = null,
    seed = makeSeed(),
  ) {
    if (!friendly) social.cancel();
    enter(0);
    if (name === "race" || name === "hop") course ??= tracks(scene);
    mode = name;
    run = {
      next: 0,
      score: 0,
      checkpoint: 0,
      time: 0,
      delay: 1.8,
      penalty: 0,
      standing: 0,
    };
    ability = skills();
    if (name === "wing") {
      wings ??= wingView(scene, camera, walker, $("#wingHUD"), tone);
      run = beginFlight(stage, ability);
      if (settings().ghost)
        run.ghost = replay(stage, settings().flightRecord(stage));
      current.g.visible = currentSky.visible = false;
      pos.set(0, 0, 0);
      fx.tick(1);
    } else if (gameAt(name)) {
      festival ??= eventView(scene, camera, walker, $("#eventHUD"), tone);
      run = startEvent(name, stage, seed, ability, venue === 1, venue === 2);
      current.g.visible = currentSky.visible = false;
      pos.set(0, 0, 0);
    } else if (name === "circuit") {
      speedway ??= raceView(scene, walker, camera);
      run = startRace(ability, pilotKey, stage, venue);
      current.g.visible = currentSky.visible = false;
      fx.tick(1);
    } else if (name === "tennis") {
      run = friendly || match(stage, 0, 0, venue, drill);
      current.g.visible = currentSky.visible = false;
      pos.set(0, 30, 5.8);
    } else if (name === "comet") {
      capers ??= capersView(scene, camera, walker);
      run = adventure(stage, 3 + Math.floor(Math.max(0, ability.Life - 4) / 3));
      run.springs = ability.Spring;
      current.g.visible = currentSky.visible = false;
      pos.set(0, 0, 0);
      fx.tick(1);
    } else if (routes[name]) {
      marker ??= beacon(scene);
      arrow ??= pointer(scene);
      pos.set(0, 15, 3);
      motion.altitude = 15;
      pitch = 0.29;
    } else if (name === "race") {
      pos.set(0, 17, 20);
      pitch = 0.11;
    } else {
      pos.set(0, 15, 20);
      pitch = 0.54;
    }
    if (!friendly) heat.start(name, stage, venue, drill, seed);
    // The activity feed (E20): live heats follow the run through it.
    activity = friendly ? null : classicEvent(name, stage, venue, { drill });
    if (activity) reportStart(activity);
    controls();
    if (
      name !== "wing" &&
      !gameAt(name) &&
      name !== "tennis" &&
      name !== "circuit" &&
      name !== "comet"
    )
      follow(1);
    $("#toast").textContent = "";
  }
  // How much of the course this run has behind it, from 0 to 1, for the
  // activity feed. Each mode measures its own course.
  let activity = null;
  function runProgress() {
    if (!run) return 0;
    const of = (a, b) => (b > 0 ? a / b : 0);
    if (mode === "wing") return of(run.next, run.gates?.length);
    if (mode === "surf" || mode === "snow") return of(run.d, run.end);
    if (gameAt(mode)) return of(run.score, run.goal);
    if (mode === "circuit")
      return of(run.distance, (run.course?.length || 1) * circuitLaps);
    if (mode === "comet") return of(run.x, run.goal);
    if (mode === "race") return of(run.next, slalom.length);
    if (mode === "hop") return of(run.score, pads.length - 1);
    if (routes[mode]) return of(run.score, routes[mode].points.length);
    return 0;
  }
  function finish() {
    const result = {
      mode,
      score: run.score,
      goal: run.goal,
      style: run.style,
      freestyle: run.freestyle,
      styleGoal: run.styleGoal,
      peak: run.peak,
      barrelTime: run.barrelTime,
      grindTime: run.grindTime,
      stars: mode === "wing" ? run.stars : gameAt(mode) ? medals(run) : 0,
      trace: run.trace,
      penalty: run.penalty || 0,
      venue: run.venue,
      drill: run.drill,
      drives: run.drives,
      saves: run.saves,
      cleared: run.cleared,
      stomps: run.stomps,
      life: run.life,
      place: run.place,
      pads: run.pads,
      splits: run.splits,
      rolls: run.rolls,
      hits: run.hits,
      used: run.used,
      opponent: run.opponent,
      longest: run.longest,
      stage: run.stage,
      perfect: run.perfect,
      volleys: run.volleys,
      aces: run.aces,
      smashes: run.smashes,
      clean: run.clean,
      mishits: run.mishits,
      fastest: run.fastest,
      practice: run.practice,
      learned: run.learned ? [...run.learned] : undefined,
      pops: run.pops,
      cleanExits: run.cleanExits,
      seconds: run.time + (run.penalty || 0),
      // Coaching inputs: stars on offer, progress reached and hearts at start.
      total: mode === "comet" ? run.pickups.length : undefined,
      reach: mode === "comet" ? run.x / run.goal : undefined,
      full: mode === "comet" ? run.full : undefined,
      falls: mode === "hop" ? Math.round((run.penalty || 0) / 3) : undefined,
    };
    const won =
      mode === "circuit"
        ? run.life > 0
        : mode === "tennis"
          ? run.drill
            ? run.score >= 3
            : run.score > run.opponent
          : (run.cleared ??
            run.score >= ({ mail: 4, dash: 7, race: 8, hop: 7 }[mode] || 1));
    const publish = heat.finish(won);
    if (activity) {
      reportProgress(activity, won ? 1 : runProgress());
      reportFinish(activity, { won });
      activity = null;
    }
    exitTrial();
    report(result);
    publish?.();
  }
  function jump() {
    if (gameAt(mode) || mode === "comet") {
      swing = true;
      return;
    }
    if (mode === "tennis") {
      swing = true;
      return;
    }
    if (mode === "circuit") return;
    if (room < 0 || airborne()) return;
    motion.buffer = 0.17;
  }
  action.onclick = () => target?.el.click();
  window.addEventListener("keydown", (e) => {
    if (room < 0 || $("dialog").open || e.altKey || e.ctrlKey || e.metaKey)
      return;
    const k = e.key.toLowerCase();
    if (watching) {
      if (k === "escape") watching.leave();
      return;
    }
    if (
      extra &&
      k !== "escape" &&
      e.target?.matches?.("#sfs input, #sfs select")
    )
      return;
    if (k === " " || k.startsWith("arrow")) e.preventDefault();
    if (e.repeat) return;
    if (k === "p" && !inTrial() && !extra) {
      e.preventDefault();
      photos.open();
      return;
    }
    keys.add(k);
    if (extra) {
      extra.key(k);
      return;
    }
    if (k === "h" && !inTrial()) panel("guide");
    if (mode === "bloom" && /^[1-4]$/.test(k)) festival.press(Number(k) - 1);
    if (k === " ") jump();
    if (k === "z" && (mode === "snow" || mode === "surf")) spinRequest = true;
    if (k === "x" && mode === "tennis") swing = "slice";
    if (k === "e" && mode === "tennis") $("#drive").click();
    if (k === "e" && mode === "circuit") $("#raceItem").click();
    if (k === "e" && !action.hidden) action.click();
    if (k === "m" && !run?.duel) panel("map");
    if (k === "f") changeFlight();
    if (k === "b" && mode === "walk") useItem();
    if (mode === "fly") flightCommand(k);
    if (k === "r" && inTrial() && !run?.duel)
      trial(mode, run.stage, run.venue, run.drill);
    if (k === "c" && !inTrial()) {
      nav = null;
      angle = 0;
      pitch = 0.24;
    }
    if ((k === "escape" || k === "p") && inTrial() && !run?.duel) {
      e.preventDefault();
      pauseTrial();
    }
  });
  window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
  let tap, lastPoint;
  const gaze = { x: 0, y: 0 };
  window.addEventListener("pointermove", (e) => {
    if (room < 0 && e.pointerType === "mouse") {
      gaze.x = (2 * e.clientX) / innerWidth - 1;
      gaze.y = (2 * e.clientY) / innerHeight - 1;
    }
  });
  canvas.onpointerup = (e) => {
    if (
      !tap ||
      drag !== e.pointerId ||
      mode !== "walk" ||
      room !== 0 ||
      watching ||
      extra ||
      Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 8
    )
      return;
    const w = outpost(pos.x, pos.z);
    if (w?.type !== "vivapath") return;
    const ray = new T.Raycaster(),
      rect = canvas.getBoundingClientRect();
    ray.setFromCamera(
      {
        x: (2 * (e.clientX - rect.x)) / rect.width - 1,
        y: 1 - (2 * (e.clientY - rect.y)) / rect.height,
      },
      camera,
    );
    const hit = ray.ray.intersectPlane(
      new T.Plane(new T.Vector3(0, 0, 1), 7.97 - w.z),
      new T.Vector3(),
    );
    if (
      hit &&
      ray.ray.direction.z < 0 &&
      Math.abs(hit.x - w.x) < 7.2 &&
      Math.abs(hit.y - 5.45) < 4.05
    )
      panel("viva-app");
  };
  canvas.onpointerdown = (e) => {
    if (photos.active || room < 0 || inTrial() || extra || watching) return;
    if (drag != null) return;
    lastPoint = tap = { x: e.clientX, y: e.clientY };
    drag = e.pointerId;
    canvas.setPointerCapture(drag);
    canvas.style.cursor = "grabbing";
  };
  canvas.onpointermove = (e) => {
    if (e.pointerId === drag) {
      if (tap && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) <= 8) return;
      tap = null;
      nav = null;
      const dx = e.clientX - lastPoint.x,
        dy = e.clientY - lastPoint.y;
      lastPoint = { x: e.clientX, y: e.clientY };
      angle -= dx * 0.006 * settings().sensitivity;
      pitch = T.MathUtils.clamp(
        pitch + dy * 0.004 * settings().sensitivity,
        mode === "fly" ? -1.42 : room ? 0.16 : -0.12,
        mode === "fly" ? 1.42 : 0.91,
      );
    }
  };
  canvas.onlostpointercapture = canvas.onpointercancel = (e) => {
    if (drag !== e.pointerId) return;
    tap = null;
    drag = null;
    canvas.style.cursor = "";
  };
  stick.onpointerdown = (e) => {
    if (joy != null) return;
    joy = e.pointerId;
    stick.setPointerCapture(joy);
    stick.onpointermove(e);
  };
  stick.onpointermove = (e) => {
    if (e.pointerId !== joy) return;
    let r = stick.getBoundingClientRect(),
      x = e.clientX - r.left - r.width / 2,
      z = e.clientY - r.top - r.height / 2,
      span = Math.min(33, r.width * 0.29),
      k = Math.max(span + 3, Math.hypot(x, z));
    [dx, dz] = stickAxes(x, z, span + 3);
    stick.firstElementChild.style.transform =
      "translate(" + (x / k) * span + "px," + (z / k) * span + "px)";
  };
  stick.onlostpointercapture = stick.onpointercancel = (e) => {
    if (joy !== e.pointerId) return;
    joy = null;
    dx = dz = 0;
    stick.firstElementChild.style.transform = "";
  };
  const goal = new T.Vector3(),
    v = new T.Vector3();
  const focal = new T.Vector3(),
    focusGoal = new T.Vector3();
  function follow(speed) {
    const flight = mode === "fly";
    if (motion.dive && !settings().still) {
      const direction = Math.atan2(motion.vx, motion.vz);
      goal.set(
        pos.x + Math.sin(direction + 0.67) * 3.42,
        pos.y + 6.6,
        pos.z + Math.cos(direction + 0.67) * 3.42,
      );
      camera.position.lerp(goal, speed * 0.66);
      focusGoal.set(pos.x, pos.y + 0.87, pos.z);
      camera.lookAt(focusGoal);
      return;
    }
    const velocity = flight ? Math.hypot(motion.vx, motion.vz) : 0;
    const wide = flight && motion.wide;
    const wall = mode === "walk" && !room && atExchange(pos.x, pos.z);
    const atClub =
      wall ||
      (mode === "walk" &&
        !room &&
        ["speed", "pool"].includes(outpost(pos.x, pos.z)?.type));
    const atProject =
      wall ||
      (mode === "walk" &&
        !room &&
        ["speed", "pool", "vivapath"].includes(outpost(pos.x, pos.z)?.type));
    const atScreen =
      wall ||
      (mode === "walk" &&
        !room &&
        ["speed", "concert", "computer", "vivapath", "pool"].includes(
          outpost(pos.x, pos.z)?.type,
        ));
    const tilt = flight
      ? clamp(pitch + (wide ? 0.34 : 0) - motion.vy * 0.012, -1.42, 1.42)
      : pitch;
    let x = Math.sin(angle) * Math.cos(tilt),
      z = Math.cos(angle) * Math.cos(tilt),
      range = high
        ? camera.aspect < 0.8
          ? 10.3
          : 8.6
        : room
          ? 5.3
          : flight
            ? (wide ? 13 : 7.25) + velocity * 0.053
            : airborne()
              ? 7.55
              : mode === "hop"
                ? 6.8
                : atScreen
                  ? atProject
                    ? camera.aspect < 0.8
                      ? 12.4
                      : 10.4
                    : 8.6
                  : 7;
    if (room)
      for (let [n, d] of [
        [pos.x, x],
        [pos.z, z],
      ])
        if (Math.abs(d) > 0.001)
          range = Math.min(range, (6.78 - Math.sign(d) * n) / Math.abs(d));
    if (high)
      range = boomRange(pos.x, pos.z, x, z, range, [
        [cloud.x, cloud.z - 1, 2.4],
      ]);
    else if (!room && mode === "walk")
      range = boomRange(pos.x, pos.z, x, z, range, current.obstacles);
    goal.set(
      pos.x + x * range,
      pos.y +
        (high ? 2.64 : airborne() ? 1.84 : atClub ? 4.02 : 1.56) +
        Math.sin(tilt) * range +
        Math.max(0, 3.8 - range),
      pos.z + z * range,
    );
    if (wall) goal.y += 0.51;
    if (!room && !motion.dive)
      goal.y = Math.max(high ? cloud.y + 1.23 : 0.65, goal.y);
    camera.position.lerp(goal, speed);
    if (flight) cameraClearance(pos, camera.position, centers);
    if (!room) {
      const base = camera.aspect < 0.8 ? 73 : 57;
      const extra = settings().still
        ? 0
        : Math.min(11, velocity * 0.32) + (flight && motion.dash ? 4 : 0);
      camera.fov += (base + extra - camera.fov) * speed * 0.57;
      camera.updateProjectionMatrix();
      const bankAngle = flight && !settings().still ? motion.bank * 0.21 : 0;
      camera.up
        .set(Math.cos(angle) * bankAngle, 1, -Math.sin(angle) * bankAngle)
        .normalize();
    }
    const ahead = airborne() ? 2.8 : mode === "hop" ? 2.24 : 0.94;
    focusGoal.set(
      pos.x - x * ahead,
      pos.y +
        (high
          ? 3.05
          : airborne()
            ? 0.72
            : mode === "hop"
              ? 0.48
              : atClub
                ? 3.15
                : atScreen
                  ? 2.45
                  : viewport.height <= 620 && viewport.width < 390
                    ? 1.19
                    : 1.65),
      pos.z - z * ahead,
    );
    focal.lerp(focusGoal, Math.min(1, speed * 1.7));
    camera.lookAt(focal);
    camera.updateMatrixWorld();
    if (current.exit)
      current.exit.visible =
        camera.position.z < 5.2 || Math.abs(camera.position.x) > 2.35;
  }
  function distance(item) {
    return Math.hypot(pos.x - item.x, pos.z - item.z);
  }
  function update(dt, t) {
    clock += dt;
    if (clock >= expires) active = -1;
    let u =
      dx +
      Number(down("d") || down("arrowright")) -
      Number(down("a") || down("arrowleft"));
    let w =
      dz +
      Number(down("s") || down("arrowdown")) -
      Number(down("w") || down("arrowup"));
    if (mode === "wing") {
      if (
        wings.frame(
          run,
          player,
          dt,
          t,
          u,
          -w,
          down("shift"),
          down(" "),
          settings().still,
          settings().trail,
        )
      )
        finish();
      return;
    }
    if (gameAt(mode)) {
      const complete = festival.frame(
        run,
        player,
        dt,
        t,
        u,
        w,
        swing,
        down("shift"),
        settings().still,
        down("x"),
        spinRequest || down("z"),
      );
      swing = false;
      spinRequest = false;
      if (complete) finish();
      return;
    }
    if (mode === "comet") {
      const steps = Math.ceil(dt * 120);
      for (let j = 0; j < steps; j++) {
        const e = capersStep(
          run,
          dt / steps,
          clamp(u, -1, 1),
          swing,
          down(" "),
          down("shift"),
        );
        swing = false;
        if (e === "finish") {
          finish();
          return;
        }
        if (e) {
          tone(
            {
              jump: 510,
              pack: 735,
              spring: 795,
              flag: 953,
              spark: 1225,
              shield: 1490,
              bounce: 910,
              respawn: 224,
              block: 445,
            }[e],
          );
          if (e === "flag" || e === "shield" || e === "respawn")
            toast(
              {
                flag: "Checkpoint!",
                shield: "Star shield!",
                respawn: "Back in action",
              }[e],
            );
        }
      }
      capers.draw(run, player, dt, t);
      $("#score").textContent =
        "♥ " +
        run.life +
        "   ★ " +
        run.score +
        "   ·   " +
        Math.min(100, Math.max(0, Math.floor((run.x / run.goal) * 100))) +
        "%";
      $("#jump").classList.toggle("pack", run.floor < 0 && run.charge);
      return;
    }
    if (mode === "circuit") {
      const steps = Math.ceil(dt * 120);
      for (let j = 0; j < steps; j++) {
        const event = raceStep(
          run,
          dt / steps,
          clamp(u + Number(down("x")) - Number(down("z")), -1, 1),
          down("shift") || w < -0.6,
          down(" ") || down("z") || down("x") || w > 0.62,
        );
        if (event === "finish") {
          finish();
          return;
        }
        if (event)
          tone(
            {
              tick: 500,
              go: 920,
              boost: 665,
              cell: 1120,
              wall: 170,
              pad: 1030,
              roll: 1230,
              ramp: 850,
              lap: 1300,
            }[event],
            run.lane / 8,
          );
      }
      speedway.draw(run, player, dt, t, settings());
      motor(run);
      return;
    }
    if (mode === "tennis") {
      const steps = Math.ceil(dt * 120);
      for (let j = 0; j < steps; j++) {
        const event = (run.duel ? friendlyStep : tennisStep)(
          run,
          dt / steps,
          clamp(u, -1, 1),
          swing,
          {
            held: down(" ") || down("x"),
            slice: down("x") || swing === "slice",
            dash: down("shift"),
            spin: w,
            ability,
          },
        );
        if (run.duel) {
          if (event === "finish" || event === "timeout") {
            social.end(event === "timeout" ? "Match timed out" : null);
            return;
          }
          if (event === "hit" || event === "won" || event === "lost")
            social.wake();
        }
        swing = false;
        if (event === "finish") {
          finish();
          return;
        }
        if (event)
          tone(
            {
              toss: 510,
              hit:
                run.shot === "Comet Drive"
                  ? 1370
                  : run.shot === "Orbit Save"
                    ? 1050
                    : run.shot === "Star Smash"
                      ? 1210
                      : run.incoming
                        ? 585
                        : 800,
              bounce: 340,
              won: 988,
              lost: 230,
            }[event],
            run.ball.x / 5,
          );
      }
      pos.x = run.x;
      pos.z = run.z;
      const tool = bag.pilots[chosen()].slots.Tool;
      field.draw(
        run,
        player,
        t,
        [1, 6, 11].includes(tool) ? bag.ranks[tool] : 0,
      );
      const desired = run.x * 0.087 + run.ball.x * 0.041;
      run.pan = settings().still ? 0 : ease(run.pan || 0, desired, 5.4, dt);
      const pan = run.pan;
      camera.position.set(pan, 30 + 12.9, 14.4);
      camera.lookAt(pan, 30.58, 0.92);
      const fov = Math.max(
        viewport.height < 490 ? 65 : 56,
        (2 * Math.atan(6.08 / (camera.aspect * 14.6)) * 180) / Math.PI,
      );
      if (camera.fov !== fov) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
      scoreboard(run, $);
      return;
    }
    const route = routes[mode];
    const air = airborne(),
      hop = mode === "hop",
      race = mode === "race";
    const free = mode === "fly";
    if (free) {
      if (nav && !down("j") && !down("i")) {
        const distance = Math.hypot(pos.x - nav.x, pos.z - nav.z);
        pitch = ease(pitch, distance > 39 ? -0.18 : 0.32, 1.9, dt);
      } else
        pitch = clamp(
          pitch + (Number(down("j")) - Number(down("i"))) * dt * 1.25,
          -1.42,
          1.42,
        );
    }
    const yaw = Number(down("x")) - Number(down("z"));
    if (free) {
      if (
        u ||
        w ||
        yaw ||
        down("b") ||
        down(" ") ||
        down("q") ||
        motion.rollTime
      )
        nav = null;
      angle -= bank(motion, landing ? 0 : yaw + (motion.cruise ? u : 0), dt);
      if (w > 0.45 || down("b")) motion.cruise = false;
      if (motion.cruise) {
        w = -1;
        u = 0;
      }
    } else if (!inTrial()) angle -= yaw * dt * 2.3;
    const input = {
      x: race || free ? u : u * Math.cos(angle) + w * Math.sin(angle),
      z: race || free ? w : w * Math.cos(angle) - u * Math.sin(angle),
      held: down(" "),
      jet: mode === "walk" && !room,
      surface: high ? cloud.y : 0,
      obstacles: hop || high ? [] : current.obstacles,
      fast: down("shift"),
      lift: Number(down(" ")) - Number(down("q")),
      angle: free ? angle : 0,
      brake: free && down("b"),
      space: free,
      centers,
      pace: 1 + 0.018 * (ability.Speed - 5),
      aim: (ability.Accuracy - 4) * 0.06,
      recharge: 2.8 - 0.083 * (ability.Boost - 5),
      jumpBonus: (ability.Jump - 3) * 0.07,
    };
    if (free && ride && !nav && !landing) {
      input.drive = flightMods;
      input.pace *= flightMods.pace;
      input.recharge /= flightMods.recovery;
    }
    if (!room && !air && !hop)
      input.support = high
        ? (x, z) => altitudeDistance(x, z) < 14.6
        : (x, z) => allowed(x, z, 0, []);
    if (!room && !air && !hop && active === 0) input.fast = true;
    const m = motion;
    const wait = inTrial() && run.delay > 0;
    if (wait) {
      run.delay -= dt;
      m.buffer = 0;
    }
    const parts = Math.ceil(dt * 90);
    for (let i = 0; i < parts && !wait; i++) {
      const h = dt / parts;
      if (inTrial()) run.time += h;
      if (air) {
        if (landing) {
          if (landing.pitch != null) {
            const turn = Math.atan2(-Math.sin(angle), Math.cos(angle));
            angle += clamp(turn * 4, -3.6, 3.6) * h;
            pitch = ease(pitch, landing.pitch, 3.5, h);
          }
          const grounded = approach(m, pos, landing, h);
          avoidBody(pos, m, centers);
          if (grounded) {
            if (
              landing.y !== cloud.y &&
              !allowed(pos.x, pos.z, 0, current.obstacles)
            ) {
              landing = null;
              changeFlight();
              return;
            }
            high = landing.y === cloud.y;
            pitch = landing.pitch ?? 0.235;
            landing = null;
            mode = "walk";
            motor();
            motion = fresh();
            motion.impact = 0.85;
            controls();
            tone(370);
            return;
          }
          continue;
        }
        if (free && nav) {
          const { turn, d, x, z } = approachVelocity(nav, pos, angle);
          angle += clamp(turn * 6, -3.3, 3.3) * h;
          input.x = x;
          input.z = z;
          input.angle = 0;
          input.fast = d > 42;
          m.altitude = nav === cloudPad ? cloud.y + 6 : d > 35 ? 18 : 12;
          if (
            nav === cloudPad &&
            pos.y < cloud.y - 5 &&
            altitudeDistance(pos.x, pos.z) < 18.4
          ) {
            // Exit from below the hull before trying to climb through the deck.
            input.x = 0;
            input.z = 1;
          } else if (
            (nav === cloudPad && pos.y < cloud.y + 3 && d < 25) ||
            (pos.y < 13 && d > 35) ||
            Math.abs(turn) > 0.92
          ) {
            input.x = 0;
            input.z = 0;
          }
          if (d < 3.12 && (nav !== cloudPad || pos.y >= cloud.y + 2)) {
            changeFlight(nav);
            continue;
          }
        }
        if (!race) {
          // Raise the target before crossing the skyline instead of snapping the pilot up.
          const x = pos.x + m.vx * 0.48,
            z = pos.z + m.vz * 0.48;
          let floor = 4.2;
          for (const l of lands)
            floor = Math.max(
              floor,
              (l.name === "Crown Keep" ? 12 : 9) +
                Math.min(0, 9 - Math.hypot(l.x - x, l.z - z)),
            );
          const ridge = Math.min(
            Math.abs(z + 15),
            Math.abs(z - 44),
            Math.abs(Math.abs(x) - 34),
          );
          const station = outpost(x, z) || havenAt(x, z);
          input.floor = Math.max(
            pos.y > cloud.y - 4 && altitudeDistance(x, z) < 18
              ? cloud.y + 5
              : station
                ? 11
                : floor,
            Math.min(8, 27 - Math.hypot(x - 53, z - 2)),
            Math.hypot(x, z) < 77 ? clamp(16 - ridge, 4.2, 13.2) : 4.2,
            Math.min(8.5, 14.5 - Math.hypot(x - 25, z)),
          );
        }
        if (!race && pos.y < 2) {
          // Hold a vertical launch until the pilot clears nearby obstacles.
          input.x = input.z = 0;
        }
        const before = free ? { x: pos.x, y: pos.y, z: pos.z } : null;
        const event = flightMove(m, pos, h, input, race ? run : null);
        if (free) respectCloud(pos, m, before);
        if (free && crossed(before, pos, hoops[gateIndex])) {
          const key = "hoop" + gateIndex;
          const first = !done.has(key);
          if (first) {
            done.add(key);
            earn(12, 6, 1, 0);
            ability = skills();
          }
          gateIndex = (gateIndex + 1) % hoops.length;
          m.cool = 0;
          if (!settings().still) fx.fire(pos);
          tone(1060);
          toast(
            !gateIndex
              ? "Skyway complete!"
              : first
                ? "Gate cleared · +12 XP · Boost ready"
                : "Gate cleared · Boost ready",
          );
        }
        if (route) {
          const [x, z, y] = route.points[run.score];
          if (Math.hypot(x - pos.x, z - pos.z, y - pos.y) < 2.65) {
            run.score++;
            tone(990);
            if (!settings().still) fx.fire(pos);
          }
          if (run.score === route.points.length || run.time >= route.limit) {
            finish();
            return;
          }
        }
        if (event) {
          tone(event === "hit" ? 880 : 245);
          if (event === "hit" && !settings().still) fx.fire(pos);
          if (run.next === slalom.length) {
            finish();
            return;
          }
        }
      } else {
        if (m.dive) {
          const step = rescue(m, pos, h, input.surface);
          if (step.ignition) {
            tone(820);
            if (!settings().still) fx.fire(pos);
            social.wake();
          }
          if (step.clear) {
            changeFlight();
            toast("Rocket recovery · F to land");
            social.wake();
            return;
          }
          player.rotation.x = settings().still ? 0 : step.flip;
          player.rotation.z = settings().still ? 0 : 0.74 * Math.sin(step.flip);
          continue;
        }
        if (hop && m.ground && run.standing >= 0)
          pos.x +=
            padX(run.standing, run.time) - padX(run.standing, run.time - h);
        if (!room && !hop && m.ground && onPad(pos.x, pos.z)) {
          m.vy = 11.4;
          m.ground = false;
          m.spring = true;
          m.grace = 0;
          m.buffer = 0;
          tone(820);
        }
        const event = groundMove(
          m,
          pos,
          h,
          input,
          (x, z) =>
            high
              ? cloudWalk(x, z) || altitudeDistance(x, z) >= 14.6
              : hop ||
                (room
                  ? allowed(x, z, room, current.obstacles)
                  : !current.obstacles.some(
                      ([a, b, r]) => Math.hypot(x - a, z - b) < r + 0.42,
                    )),
          hop ? run : null,
        );
        if (event.pulse) {
          tone(980);
          if (!settings().still) fx.fire(pos);
          social.wake();
        }
        if (event.jump) {
          if (!room && !hop && active === 1) {
            m.vy = 13;
            m.spring = true;
          }
          tone(530);
        }
        if (hop) {
          run.standing = event.index;
          if (event.index === run.score + 1) {
            run.score++;
            if (run.score === 3) run.checkpoint = 3;
            if (!settings().still) fx.fire(pos);
            tone(570 + run.score * 62);
            if (run.score === pads.length - 1) {
              finish();
              return;
            }
          }
          if (pos.y < 11) {
            const a = pads[run.checkpoint];
            pos.set(a.x, a.y, a.z);
            motion = fresh();
            run.penalty += 3;
            run.standing = run.checkpoint;
            run.score = run.checkpoint;
            run.delay = 0.68;
            toast("Checkpoint · +3 seconds");
            follow(1);
            return;
          }
        }
      }
    }
    const speed = Math.hypot(m.vx, m.vz);
    if (m.dive) {
      walker.position.copy(pos);
      player.position.y = 0.74;
      if (m.ignited) player.fly(t, 2.1, 0, settings().trail);
      else player.animate(t, true, 1.26);
      shadow.visible = false;
      target = null;
      action.hidden = true;
      trails.forEach((o) => (o.visible = false));
      current.targets.forEach((item) => {
        item.el.hidden = true;
      });
      $("#mission").textContent = m.ignited ? "Rocket recovery" : "Free fall";
      fx.tick(dt);
      follow(1 - Math.exp(-dt * 12));
      return;
    }
    if (air) {
      const desired =
        !race && speed > 1
          ? Math.atan2(m.vx, m.vz)
          : angle + Math.PI - clamp(u * 0.65, -0.65, 0.65);
      const delta = desired - player.rotation.y;
      player.rotation.y +=
        Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-9 * dt));
      player.rotation.z = free
        ? m.bank +
          (settings().still || !m.rollTime
            ? 0
            : m.rollSide * 2 * Math.PI * (1 - m.rollTime / 0.69))
        : ease(
            player.rotation.z,
            clamp(0.37 * Math.sin(delta) + 0.27 * u, -0.56, 0.56),
            8,
            dt,
          );
      player.rotation.x = ease(
        player.rotation.x,
        clamp(speed * 0.043 - m.vy * 0.012, 0.025, 0.79),
        8,
        dt,
      );
      player.position.y = 0.588 + 0.036 * Math.sin(t * 5);
      const power = clamp(
        (0.59 * m.thrust + 0.39 + speed * 0.024 + (m.dash ? 0.48 : 0)) *
          Math.min(1, 0.12 + pos.y),
        0.1,
        2.15,
      );
      player.fly(t, power, free ? m.bank : player.rotation.z, settings().trail);
      if (free) {
        if (ride) {
          ride.root.rotation.set(
            clamp(-m.vy * 0.024, -0.36, 0.36),
            player.rotation.y + Math.PI,
            player.rotation.z,
            "YXZ",
          );
          ride.drive({ speed, turn: 0, boost: m.dash }, dt, t);
        }
        const moon =
          !landing && !nav && (pos.y > 31 || Math.hypot(pos.x, pos.z) > 111)
            ? nearestMoon(orbits, pos, done)
            : null;
        if (
          moon &&
          Math.hypot(pos.x - moon.x, pos.y - moon.y, pos.z - moon.z) < 5.2
        ) {
          done.add("moon" + moon.index);
          earn(60, 25, 2, 3);
          ability = skills();
          tone(1370);
          if (!settings().still) fx.fire(pos);
          toast("Moon signal · +60 XP · +25 credits");
        }
        skyCourse.tick(
          pos,
          m,
          angle,
          player,
          t,
          gateIndex,
          landing,
          settings(),
          nav,
          moon,
        );
        motor({ speed: speed * 2.45, boost: m.dash, turn: m.bank });
      }
      $("#game").style.setProperty(
        "--charge",
        100 * (1 - m.cool / input.recharge) + "%",
      );
      if (!race) shadow.visible = pos.y < 8 && allowed(pos.x, pos.z, 0, []);
    } else {
      if (speed > 0.14)
        player.rotation.y +=
          Math.atan2(
            Math.sin(Math.atan2(m.vx, m.vz) - player.rotation.y),
            Math.cos(Math.atan2(m.vx, m.vz) - player.rotation.y),
          ) *
          (1 - Math.exp(-dt * 17));
      player.position.y =
        0.588 -
        m.impact * 0.116 +
        (m.ground
          ? 0.075 * Math.min(1, speed / 3) * Math.abs(Math.sin(m.steps))
          : 0);
      player.rotation.z = m.ground
        ? 0.086 * Math.min(1, speed / 4) * Math.sin(m.steps)
        : -0.09 * u;
      const pack =
        mode === "walk" &&
        !room &&
        m.packReady &&
        !m.ground &&
        pos.y > (high ? cloud.y : 0) + 0.24;
      $("#jump").classList.toggle("pack", pack);
      if (!hop) $("#jump").ariaLabel = pack ? "Jet jump" : "Jump";
      player.rotation.x = ease(
        player.rotation.x,
        settings().still
          ? 0
          : Math.min(0.18, speed * 0.017) +
              m.impact * 0.14 -
              (m.ground ? 0 : clamp(m.vy * 0.02, -0.16, 0.16)),
        14,
        dt,
      );
      if (m.flare) player.fly(t, 0.39 + 3 * m.flare, 0, settings().trail);
      else
        player.animate(
          t,
          !m.ground,
          m.ground ? (speed < 0.1 ? 0 : m.steps) : 1.25,
        );
    }
    let floor = high ? cloud.y : 0;
    if (hop) {
      const beneath = pads.findIndex(
        (a, i) =>
          Math.hypot(pos.x - padX(i, run.time), pos.z - a.z) < a.r + 0.06 &&
          pos.y >= a.y,
      );
      shadow.visible = beneath >= 0;
      if (shadow.visible) floor = pads[beneath].y;
    }
    shadow.position.set(pos.x, floor + 0.068, pos.z);
    shadow.material.opacity = 0.28 / (1 + Math.max(0, pos.y - floor) * 0.39);
    trails.forEach((o, i) => {
      o.visible = speed > 0.55 && !air && !settings().still;
      if (!o.visible) return;
      const k = (i / 12 + elapsed * 1.6) % 1,
        dist = k * 1.85;
      o.material.color.set(["#ff398e", "#00ffdc", "#ffdf36"][settings().trail]);
      o.position.set(
        pos.x - Math.sin(player.rotation.y) * dist + 0.143 * Math.sin(i * 12),
        pos.y + 0.23 + k * k * 0.72,
        pos.z - Math.cos(player.rotation.y) * dist,
      );
      o.scale.setScalar(0.132 * (1 - k));
    });
    if (!room) {
      if (mode === "walk" || air)
        current.g.visible = Math.hypot(pos.x, pos.z) < 146;
      stadium.tick(pos, t, done, mode === "walk", (id) => {
        done.add("egg" + id);
        earn(25, 15, 2, 2);
        ability = skills();
        tone(1100);
        fx.fire(pos);
        toast("Secret egg · +25 XP · +15 credits · +2 wool & ore");
      });
      flyers(t, pos, mode, run?.time || 0, camera);
      current.expand(clock, pos, mode === "walk", done, grab);
      if (course) course(mode, run, t);
      if (route) {
        const point = route.points[run.score];
        marker.position.set(point[0], point[2], point[1]);
        marker.rotation.y = t * 1.7;
        // The chevron over the pilot and the HUD arrow both point at the
        // next beacon relative to the camera, not the compass.
        arrow.position.set(pos.x, pos.y + 1.9, pos.z);
        arrow.lookAt(point[0], point[2], point[1]);
        arrow.scale.setScalar(1 + 0.08 * Math.sin(t * 6));
        $("#score").textContent = wait
          ? "Ready · " + Math.ceil(run.delay)
          : run.score +
            "/" +
            route.points.length +
            " · " +
            steer(pos, point, angle) +
            " · " +
            Math.ceil(route.limit - run.time) +
            "s";
      } else if (inTrial()) {
        $("#score").textContent = wait
          ? "Ready · " + Math.ceil(run.delay)
          : (race
              ? "◯ " + run.score + "/10 " + ringCue(pos, run.next)
              : "★ " + run.score + "/7" +
                (motion.ground && hopCue(run.standing, run.time)
                  ? " · " + hopCue(run.standing, run.time)
                  : "")) +
            // Phones drop the clock in Ring Rally to keep the Party Sheep gap.
            (race && viewport.width < 560 && run.next < slalom.length
              ? ""
              : "   ·   " + (run.time + run.penalty).toFixed(1) + "s") +
            (race && run.next < slalom.length
              ? (() => {
                  const g = rivalGap(pos.z, run.time);
                  return "   ·   Party " + (g > 0 ? "+" : "−") + Math.abs(g).toFixed(1) + "s";
                })()
              : "");
      } else {
        const label = air
          ? "Flying · " + Math.round(pos.y) + " m"
          : high
            ? cloud.name
            : region(pos.x, pos.z);
        const title =
          "★ " +
          [1, 2, 3].filter((i) => done.has("star" + i)).length +
          "/3 · " +
          label;
        if ($("#mission").textContent !== title)
          $("#mission").textContent = title;
        const bag =
          (heldItem >= 0 ? "Use " + items[heldItem] : "Bag") +
          (active >= 0 && heldItem < 0
            ? " · " + Math.ceil(expires - clock) + "s"
            : "");
        if ($("#bag").textContent !== bag) $("#bag").textContent = bag;
      }
    }
    fx.tick(dt);
    follow(1 - Math.exp(-dt * 12));
    if (!room) fieldLife.update(pos, t, mode);
    const got = done.has("star" + room);
    current.tick(t, pos, got, settings().still ? 0 : dt);
    if (tracking) compass();
    if (mode !== "walk") return;
    target = null;
    const rects = labels;
    rects.length = 0;
    const reserve =
      viewport.height < 540 ? 125 : viewport.width < 660 ? 237 : 122;
    for (let item of current.targets) {
      item.displayed = false;
      let d = distance(item),
        el = item.el;
      if (!!item.high !== high || item.gone || (!room && d > 17)) continue;
      if (
        d < 2.64 &&
        ["token", "jupiter", "grid", "serve", "shop", "craft"].includes(
          item.panel,
        )
      ) {
        if (!target || d < distance(target)) target = item;
        continue;
      }
      if ((item.panel === "party" || item.panel === "crazy") && d > 11)
        continue;
      if (item.panel === "collect" && got) continue;
      if (item.dest !== undefined && pos.y < 1.7 && d < 1.26) {
        tone(865, item.x / 7);
        visit(item.dest);
        return;
      }
      // Give the gate priority on arrival unless the player is following a coach mission.
      const preferGate =
        target?.panel?.startsWith("mentor-") &&
        item.panel?.startsWith("port-") &&
        distance(target) > 3.8 &&
        tracking?.point !== target;
      if (d < radius(item) && (!target || d < distance(target) || preferGate))
        target = item;
      if (
        [
          "aureus",
          "garage",
          "moonpool",
          "viva",
          "viva-app",
          "browse",
          "concert",
        ].includes(item.panel)
      )
        continue;
      v.set(item.x, item.y, item.z).project(camera);
      let a = ((v.x + 1) * viewport.width) / 2,
        b = ((1 - v.y) * viewport.height) / 2;
      if (item.dest === 0 && !current.exit.visible) continue;
      if (
        ["pump", "pancake", "meteora"].includes(item.panel) ||
        (item.panel === "jupiter" && item.z > 0)
      )
        continue;
      if (
        v.z > 1 ||
        v.z < 0 ||
        a < 0 ||
        a > viewport.width ||
        b < 75 ||
        b > viewport.height - 115
      )
        continue;
      const half = Math.min(
        viewport.width * 0.5 - 5,
        Math.max(item.name.length, el.textContent.length) * 5.35 + 19,
      );
      // Label anchors sit at the bottom of the tag. Reserve both top HUD rows.
      const narrow = viewport.width < 681;
      const underHud = a - half < 166 || a + half > viewport.width - 159;
      b = Math.max(
        viewport.height <= 520
          ? 136
          : underHud
            ? Math.max(201, viewport.height * 0.036 + (narrow ? 179 : 195))
            : 160,
        b,
      );
      a = Math.max(half + 4, Math.min(viewport.width - half - 4, a));
      for (let [left, right, y] of rects)
        if (a + half > left && a - half < right && Math.abs(b - y) < 40)
          b = y + 41;
      if (
        rects.some(
          ([left, right, y]) =>
            a + half > left && a - half < right && Math.abs(b - y) < 40,
        ) ||
        b > viewport.height - reserve
      )
        continue;
      rects.push([a - half, a + half, b]);
      const left = Math.round(a) + "px",
        top = Math.round(b) + "px";
      if (el.style.left !== left) el.style.left = left;
      if (el.style.top !== top) el.style.top = top;
      item.displayed = true;
    }
    if (
      ["token", "pump", "meteora", "pancake", "jupiter"].includes(target?.panel)
    )
      target.displayed = false;
    if (target?.panel?.startsWith("port-")) target.displayed = false;
    for (const item of current.targets) {
      if (item.el.hidden === item.displayed) item.el.hidden = !item.displayed;
    }
    action.hidden = !target;
    if (target) {
      let title =
        target.dest !== undefined
          ? "Enter " + target.name
          : target.panel === "talk"
            ? "Talk to " + target.name
            : target.panel?.startsWith("port-")
              ? "Play " + target.name
              : target.name;
      const text = target.wild ? "Battle " + target.wild.name : title;
      if (action.textContent !== text) action.textContent = text;
    }
  }
  let last = 0;
  function frame(now) {
    if (activity) {
      if (inTrial()) reportProgress(activity, runProgress());
      else {
        reportLeave(activity);
        activity = null;
      }
    }
    const talking =
      $("dialog").open &&
      $("dialog").dataset.page === "aureus" &&
      meetGuardian();
    if (audience && !talking) resetAudience();
    if (document.hidden || ($("dialog").open && !talking)) {
      last = now;
      return;
    }
    if (photos.active) {
      last = now;
      photos.frame();
      return;
    }
    let { still, eco } = settings();
    if (room < 0 && still && !dirty) return;
    if (now - last < (eco ? 32 : 15)) return;
    dirty = false;
    let dt = Math.min(0.118, (now - last) / 1000);
    last = now;
    elapsed += dt;
    slow = dt > 0.045 ? slow + 1 : Math.max(0, slow - 1);
    if (slow >= 24 && limit > 0.75) {
      slow = 0;
      limit = limit > 1 ? 1 : 0.75;
      resize();
    }
    if (!still) {
      time += dt;
      dirty = true;
    }
    if (extra) {
      if (document.body.dataset.extra !== "speed") heat.draw(dt, time, still);
      extra.draw(renderer, dt, time);
      return;
    }
    if (fieldLife)
      fieldLife.root.visible = room === 0 && ["walk", "fly"].includes(mode);
    particles.rotation.y = time * 0.024;
    if (room < 0) {
      const ease = still ? 1 : 1 - Math.exp(-dt * 5);
      hero.rotation.y +=
        (-0.31 + (still ? 0 : gaze.x * 0.16) - hero.rotation.y) * ease;
      hero.rotation.x +=
        (0.035 + (still ? 0 : gaze.y * 0.1) - hero.rotation.x) * ease;
      hero.position.y = baseY + 0.079 * Math.sin(time * 1.74);
      hero.animate(time);
      decor.tick(time);
    } else {
      if (!room && !still) {
        // Pilots who joined at different times can fly to the same moving moon.
        orbits = orbitAt(Date.now() / 1000);
        centers = [...orbits.map((o) => o.center), [0, 43, 323, 21]];
      }
      if (scene.fog === haze) {
        const noonFactor = 0.64 + 0.36 * Math.cos(time * 0.038);
        light.position.set(-5 * Math.cos(time * 0.024), 7 + 2 * noonFactor, 6);
        light.color.copy(dusk).lerp(noon, noonFactor);
        rim.color.setRGB(0.69 - 0.34 * noonFactor, 0.52 + 0.45 * noonFactor, 1);
        haze.density = 0.0046 / (1 + 0.012 * pos.y);
      }
      if (talking) {
        audience = true;
        const w = viewport.width,
          h = viewport.height,
          vertical = w < 699 && h > 540;
        const pane = $("dialog").getBoundingClientRect();
        const fraction = vertical
          ? Math.max(0.26, (h - pane.height) / h)
          : Math.max(0.38, (w - pane.width) / w);
        const scale = vertical
          ? Math.min(fraction, w / h)
          : Math.min(1, (fraction * w) / h);
        camera.fov = (2 * Math.atan(0.41 / scale) * 180) / Math.PI;
        camera.position.set(cloud.x, cloud.y + 4.41, cloud.z + 11.5);
        camera.lookAt(cloud.x, cloud.y + 4.04, cloud.z - 1);
        camera.setViewOffset(
          w,
          h,
          vertical ? 0 : (pane.width + 12) / 2,
          vertical ? pane.height / 2 : 0,
          w,
          h,
        );
        walker.visible = shadow.visible = false;
      } else if (watching) {
        watching.frame(camera);
        player.animate(time);
        player.position.y =
          0.6 + (still ? 0 : 0.094 * Math.abs(Math.sin(time * 5)));
      } else update(dt, time);
    }
    const openWorld = room === 0 && !inTrial() && !watching;
    if (!openWorld || mode !== "walk" || outpost(pos.x, pos.z)?.type !== "pool")
      leaveClub();
    const pulse = still ? 0 : Math.max(0, 1 - (time - lastWish) / 1.31);
    spire?.(time, pos, openWorld, talking, pulse);
    wishes.update(openWorld, pos, time, eco);
    universe?.(
      mode,
      room,
      camera,
      pos,
      time,
      orbits,
      done,
      (i) => {
        done.add("port" + i);
        earn(32, 16, 2, 2);
        ability = skills();
        tone(1180);
        if (!still) fx.fire(pos);
        toast(worlds[i].name + " · +32 XP · +16 credits");
      },
      port(),
      openWorld ? wishes.book.current().sky : "cosmic",
      high,
    );
    companion(
      room === 0 && !watching && !inTrial() ? settings().buddy : null,
      pos,
      motion,
      angle,
      mode === "fly",
      time,
      dt,
      settings(),
      current?.obstacles,
    );
    heat.draw(dt, time, still);
    social.draw(dt, time, still, player, mode === "walk" ? labels : []);
    renderer.render(scene, camera);
  }
  sceneryDetail(scene, () =>
    room < 0
      ? "home"
      : !room && (mode === "walk" || airborne())
        ? "world"
        : "close",
  );
  enter(-1);
  renderer.setAnimationLoop((now) => {
    if (gl.isContextLost()) return;
    try {
      frame(now);
    } catch (error) {
      renderer.setAnimationLoop(null);
      fail("scene", error);
    }
  });
  return {
    watch,
    listen,
    stopStation,
    community: social,
    garage,
    desk(key) {
      const counter = current.targets.find((o) => o.panel === key && o.z > 20);
      if (!counter) return;
      pos.set(counter.x, 0, counter.z - 0.82);
      angle = Math.PI;
      pitch = 0.11;
      follow(1);
      social.wake();
      toast(counter.name);
    },
    shutdown() {
      if (document.body.dataset.extra === "speed") {
        extra?.dispose();
        delete document.body.dataset.extra;
      }
      photos.close();
      watching?.leave();
      stopStation();
      social.toggle(false);
    },
    visit: enter,
    resize,
    equip,
    trial,
    changeFlight,
    navigate,
    encounter,
    refreshKit,
    progress: () => (activity && inTrial() ? { event: activity, fraction: runProgress() } : null),
    leaveTrial: () => {
      if (inTrial() && !run?.duel) exitTrial();
    },
    restartTrial: () => {
      if (inTrial() && !run?.duel) trial(mode, run.stage, run.venue, run.drill);
    },
    track,
    where: () => pos,
    atCloud: meetGuardian,
    book: wishes.book,
    bless() {
      lastWish = time;
      tone(862);
    },
  };
}
