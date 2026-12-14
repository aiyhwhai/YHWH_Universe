import {
  fresh,
  approach,
  flightMove,
  groundMove,
  pads,
  padX,
  slalom,
  ease,
  clamp,
} from "./motion.js?v=273c7809ff18";
import { districts } from "./districts.js?v=44f5883d1aee";
import { raceStep, startRace } from "./aurora.js?v=eb45f52a8dd9";
import { raceView } from "./race-view.js?v=23a2b70e23f6";
import { venues } from "./rules.js?v=0400d578adee";
import { match, tennisStep } from "./tennis.js?v=1a41368e265c";
import { routes, beacon, direction } from "./routes.js?v=39623e2ff81b";
import { sparks, traffic, tracks } from "./skyways.js?v=de3987ad3b77";
import { region, lands, items } from "./rules.js?v=0400d578adee";
import { T, group, ball, pilot, sheep } from "./models.js?v=fe71fea0ae1a";
import { scenery, build } from "./world.js?v=0f0d2f3749c9";
import { allowed, onPad, isles } from "./rules.js?v=0400d578adee";
export function start({
  gl,
  fail,
  motor,
  $,
  visit,
  panel,
  tone,
  done,
  settings,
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
    dirty = true;
    let w = Math.max(1, innerWidth),
      h = Math.max(1, innerHeight),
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
  function reset() {
    swing = false;
    keys.clear();
    touch.clear();
    joy = drag = null;
    dx = dz = 0;
    stick.firstElementChild.style.transform = "";
    canvas.style.cursor = "";
  }
  window.addEventListener("blur", reset);
  $("dialog").addEventListener("focusin", reset);
  $("dialog").addEventListener("close", () => (ability = skills()));
  function enter(i, side) {
    reset();
    motor();
    room = i;
    mode = "walk";
    run = null;
    motion = fresh();
    landing = null;
    swing = false;
    controls();
    if (i === 0) flyers ??= traffic(currentSky);
    currentSky.visible = i === 0;

    delete $("#mission").dataset.place;
    angle = 0;
    pitch = 0.195;

    target = null;
    action.hidden = true;
    home.visible = i < 0;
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
      field = stadium.field;
      stadium.display("walk");
    }
    pos.set(0, 0, i ? 2.45 : 5);
    if (!i && side !== undefined) {
      const { x, z } = [...isles, ...lands, ...venues][side];
      pos.set(x, 0, z + (side === 6 ? -1.39 : side === 4 ? 1.39 : 2.55));
      if (side === 6) angle = Math.PI;
      if (side === 8) pos.set(-48, 0, 11.3);
      if (side === 9) pos.set(66, 0, 1.58);
      if (side === 5 || side === 7) pos.set(x, 0, z + 1.35);
    }
    player.rotation.y = Math.PI + angle;
    current.targets.forEach((item) => {
      let el = document.createElement("button");
      el.textContent = item.name;
      item.el = el;
      el.hidden = true;
      el.onclick = () => {
        if (item.dest !== undefined) visit(item.dest);
        else if (distance(item) < 2.65) panel(item.panel);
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
  let landing,
    field,
    marker,
    swing = false,
    stadium,
    ability = skills();
  const touch = new Set();
  let mode = "walk",
    motion = fresh(),
    run,
    course,
    flyers,
    heldItem = -1,
    active = -1,
    expires = 0,
    clock = 0;
  const airborne = () => mode === "fly" || mode === "race" || !!routes[mode];
  const inTrial = () => mode !== "walk" && mode !== "fly";
  const button = (id, key) => {
    const el = $(id);
    el.onpointerdown = (e) => {
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      touch.add(key);
      if (key === " ") jump();
    };
    el.onlostpointercapture = el.onpointercancel = () => touch.delete(key);
  };
  button("#jump", " ");
  button("#lower", "q");
  button("#boost", "shift");
  const down = (k) => keys.has(k) || touch.has(k);
  const jumpIcon = $("#jump").innerHTML;
  function controls() {
    stadium?.display(mode);
    speedway?.toggle(mode === "circuit" ? run : null);
    particles.visible = mode !== "circuit";
    if (marker) marker.visible = !!routes[mode];
    $("#jump").innerHTML =
      mode === "tennis" ? "Hit" : mode === "circuit" ? "Brake" : jumpIcon;
    $("#boost").hidden = false;
    $("#game").style.removeProperty("--charge");

    $("#game").dataset.mode = mode;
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
    $("#exitRun").textContent = mode === "circuit" ? "Pause" : "Exit";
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
    if (course) course(mode, run, time);
  }
  function changeFlight() {
    if (room !== 0 || inTrial()) return;
    if (mode === "walk") {
      mode = "fly";
      motion.altitude = Math.max(6, pos.y);
      motion.vy = Math.max(0, motion.vy);
      pitch = 0.26;
      controls();
      toast("Jetpack · climb, descend or boost");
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
      const pad = choices
        .filter((o) => safe(o.x, o.z))
        .sort((a, b) => d(a) - d(b))[0];
      landing = {
        ...pad,
        clearance: d(pad) > 3 ? Math.max(14, pos.y) : Math.max(2, pos.y),
      };
      motion.dash = 0;
      $("#launch").textContent = "Cancel · F";
      toast("Landing · " + region(pad.x, pad.z));
    }
    tone(690);
  }
  $("#launch").onclick = changeFlight;
  $("#exitRun").onclick = () =>
    mode === "circuit" ? panel("race-pause") : visit(0);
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
    if (d > (active === 2 ? 7 : 1.45)) return;
    done.add("relic" + i);
    earn(20, 12, 2, 2);
    ability = skills();
    save();
    tone(1040);
    if (!settings().still) fx.fire(pos);
    const total = lands.filter((_, k) => done.has("relic" + k)).length;
    toast(
      total === 6
        ? "Island Collector unlocked!"
        : "Sun crystal · " + total + "/6",
    );
  }
  function trial(name) {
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
    if (name === "circuit") {
      speedway ??= raceView(scene, walker, camera);
      run = startRace(ability, pilotKey);
      current.g.visible = currentSky.visible = false;
      fx.tick(1);
    } else if (name === "tennis") {
      run = match();
      current.g.visible = currentSky.visible = false;
      pos.set(0, 30, 5.8);
    } else if (routes[name]) {
      marker ??= beacon(scene);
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
    controls();
    if (name !== "tennis" && name !== "circuit") follow(1);
    $("#toast").textContent = "";
  }
  function finish() {
    const result = {
      mode,
      score: run.score,
      life: run.life,
      place: run.place,
      pads: run.pads,
      splits: run.splits,
      rolls: run.rolls,
      opponent: run.opponent,
      longest: run.longest,
      seconds: run.time + (run.penalty || 0),
    };
    visit(0);
    report(result);
  }
  function jump() {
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
    if (k === " " || k.startsWith("arrow")) e.preventDefault();
    if (e.repeat) return;
    keys.add(k);
    if (k === " ") jump();
    if (k === "e" && !action.hidden) action.click();
    if (k === "m") panel("map");
    if (k === "f") changeFlight();
    if (k === "b") useItem();
    if (k === "r" && inTrial()) trial(mode);
    if (k === "c" && !inTrial()) {
      angle = 0;
      pitch = 0.24;
    }
    if (k === "escape" && inTrial()) $("#exitRun").click();
  });
  window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
  canvas.onpointerdown = (e) => {
    if (room < 0 || inTrial()) return;
    drag = e.pointerId;
    canvas.setPointerCapture(drag);
    canvas.style.cursor = "grabbing";
  };
  canvas.onpointermove = (e) => {
    if (e.pointerId === drag) {
      angle -= e.movementX * 0.006;
      pitch = T.MathUtils.clamp(pitch + e.movementY * 0.004, 0.16, 0.91);
    }
  };
  canvas.onlostpointercapture = () => {
    drag = null;
    canvas.style.cursor = "";
  };
  stick.onpointerdown = (e) => {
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
    dx = x / k;
    dz = z / k;
    stick.firstElementChild.style.transform =
      "translate(" + dx * span + "px," + dz * span + "px)";
  };
  stick.onlostpointercapture = () => {
    joy = null;
    dx = dz = 0;
    stick.firstElementChild.style.transform = "";
  };
  const goal = new T.Vector3(),
    v = new T.Vector3();
  function follow(speed) {
    let x = Math.sin(angle) * Math.cos(pitch),
      z = Math.cos(angle) * Math.cos(pitch),
      range = room ? 5.3 : airborne() ? 7.55 : mode === "hop" ? 6.8 : 7;
    if (room)
      for (let [n, d] of [
        [pos.x, x],
        [pos.z, z],
      ])
        if (Math.abs(d) > 0.001)
          range = Math.min(range, (6.78 - Math.sign(d) * n) / Math.abs(d));
    goal.set(
      pos.x + x * range,
      pos.y +
        (airborne() ? 1.84 : 1.56) +
        Math.sin(pitch) * range +
        Math.max(0, 3.8 - range),
      pos.z + z * range,
    );
    camera.position.lerp(goal, speed);
    const ahead = airborne() ? 2.8 : mode === "hop" ? 2.24 : 0.94;
    camera.lookAt(
      pos.x - x * ahead,
      pos.y + (airborne() ? 0.72 : mode === "hop" ? 0.48 : 1.65),
      pos.z - z * ahead,
    );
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
    if (Math.hypot(u, w) < 0.115) u = w = 0;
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
        const event = tennisStep(run, dt / steps, clamp(u, -1, 1), swing, {
          held: down(" "),
          dash: down("shift"),
          spin: w,
          ability,
        });
        swing = false;
        if (event === "finish") {
          finish();
          return;
        }
        if (event) tone({ hit: 720, bounce: 415, won: 988, lost: 230 }[event]);
      }
      pos.x = run.x;
      field.draw(run, player, t);
      camera.position.set(0, 30 + 10.7, 14.4);
      camera.lookAt(0, 30, 1.2);
      const fov = Math.max(
        innerHeight < 490 ? 68 : 57,
        (2 * Math.atan(5.85 / (camera.aspect * 13)) * 180) / Math.PI,
      );
      if (camera.fov !== fov) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
      $("#game").style.setProperty("--charge", (100 * run.power) / 3 + "%");
      const dashLabel = run.cool > 0 ? run.cool.toFixed(1) : "Dash";
      if ($("#boost").textContent !== dashLabel)
        $("#boost").textContent = dashLabel;
      const hitLabel =
        run.phase === "serve" ? "Serve" : run.power === 3 ? "Smash" : "Hit";
      if ($("#jump").textContent !== hitLabel)
        $("#jump").textContent = hitLabel;
      $("#score").textContent =
        run.score +
        " – " +
        run.opponent +
        "  ·  " +
        (run.phase === "serve"
          ? "Serve"
          : run.phase === "point"
            ? run.incoming
              ? "Sunny"
              : "You!"
            : run.incoming && run.ball.z > 3
              ? "Hit!"
              : run.shot || "Rally " + run.rally);
      return;
    }
    const route = routes[mode];
    const air = airborne(),
      hop = mode === "hop",
      race = mode === "race";
    if (!inTrial()) angle += (Number(down("z")) - Number(down("x"))) * dt * 2.3;
    const input = {
      x: race ? u : u * Math.cos(angle) + w * Math.sin(angle),
      z: race ? w : w * Math.cos(angle) - u * Math.sin(angle),
      held: down(" "),
      fast: down("shift"),
      lift: Number(down(" ")) - Number(down("q")),
      angle: 0,
      pace: 1 + 0.018 * (ability.Speed - 5),
      aim: (ability.Accuracy - 4) * 0.06,
      recharge: 2.8 - 0.083 * (ability.Boost - 5),
      jumpBonus: (ability.Jump - 3) * 0.07,
    };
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
          if (approach(m, pos, landing, h)) {
            if (!allowed(pos.x, pos.z, 0, current.obstacles)) {
              landing = null;
              changeFlight();
              return;
            }
            landing = null;
            mode = "walk";
            pitch = 0.235;
            motion = fresh();
            motion.impact = 0.85;
            controls();
            tone(370);
            return;
          }
          continue;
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
          input.floor = Math.max(
            floor,
            Math.min(8, 27 - Math.hypot(x - 53, z - 2)),
            clamp(16 - ridge, 4.2, 13.2),
            Math.min(8.5, 14.5 - Math.hypot(x - 25, z)),
          );
        }
        if (!race && pos.y < 2) {
          // Hold a vertical launch until the pilot clears nearby obstacles.
          input.x = input.z = 0;
        }
        const event = flightMove(m, pos, h, input, race ? run : null);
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
          (x, z) => hop || allowed(x, z, room, current.obstacles),
          hop ? run : null,
        );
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
    if (air) {
      const desired =
        !race && speed > 1
          ? Math.atan2(m.vx, m.vz)
          : angle + Math.PI - clamp(u * 0.65, -0.65, 0.65);
      const delta = desired - player.rotation.y;
      player.rotation.y +=
        Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-9 * dt));
      player.rotation.z = ease(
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
      player.fly(t, power, player.rotation.z, settings().trail);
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
      player.animate(
        t,
        !m.ground,
        m.ground ? (speed < 0.1 ? 0 : m.steps) : 1.25,
      );
    }
    let floor = 0;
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
      stadium.tick(pos, t, done, mode === "walk", (id) => {
        done.add("egg" + id);
        earn(25, 15, 2, 2);
        ability = skills();
        tone(1100);
        fx.fire(pos);
        toast("Secret egg · +25 XP · +15 credits · +2 wool & ore");
      });
      flyers(t, pos, mode, run?.time || 0);
      current.expand(clock, pos, mode === "walk", done, grab);
      if (course) course(mode, run, t);
      if (route) {
        const point = route.points[run.score];
        marker.position.set(point[0], point[2], point[1]);
        marker.rotation.y = t * 1.7;
        $("#score").textContent = wait
          ? "Ready · " + Math.ceil(run.delay)
          : run.score +
            "/" +
            route.points.length +
            " · " +
            direction(pos, point) +
            " · " +
            Math.ceil(route.limit - run.time) +
            "s";
      } else if (inTrial()) {
        $("#score").textContent = wait
          ? "Ready · " + Math.ceil(run.delay)
          : (race ? "◯ " + run.score + "/10" : "★ " + run.score + "/7") +
            "   ·   " +
            (run.time + run.penalty).toFixed(1) +
            "s";
      } else {
        const label = air
          ? "Flying · " + Math.round(pos.y) + " m"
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
    const got = done.has("star" + room);
    current.tick(t, pos, got, settings().still ? 0 : dt);
    if (mode !== "walk") return;
    target = null;
    const rects = [];
    const reserve = innerHeight < 540 ? 125 : innerWidth < 660 ? 237 : 122;
    for (let item of current.targets) {
      let d = distance(item),
        el = item.el;
      el.hidden = true;
      if (!room && d > 17) continue;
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
      if (d < 2.64 && (!target || d < distance(target))) target = item;
      v.set(item.x, item.y, item.z).project(camera);
      let a = ((v.x + 1) * innerWidth) / 2,
        b = ((1 - v.y) * innerHeight) / 2;
      if (item.dest === 0 && !current.exit.visible) continue;
      if (
        v.z > 1 ||
        v.z < 0 ||
        a < 0 ||
        a > innerWidth ||
        b < 75 ||
        b > innerHeight - 115
      )
        continue;
      b = Math.max(innerHeight < 500 ? 136 : 164, b);
      let half = item.name.length * 5.25 + 18;
      a = Math.max(half + 4, Math.min(innerWidth - half - 4, a));
      for (let [left, right, y] of rects)
        if (a + half > left && a - half < right && Math.abs(b - y) < 40)
          b = y + 41;
      if (
        rects.some(
          ([left, right, y]) =>
            a + half > left && a - half < right && Math.abs(b - y) < 40,
        ) ||
        b > innerHeight - reserve
      )
        continue;
      rects.push([a - half, a + half, b]);
      el.style.left = a + "px";
      el.style.top = b + "px";
      el.hidden = false;
    }
    action.hidden = !target;
    if (target) {
      let title =
        target.dest !== undefined
          ? "Enter " + target.name
          : target.panel === "talk"
            ? "Talk to " + target.name
            : target.name;
      if (action.textContent !== title) action.textContent = title;
    }
  }
  let last = 0;
  function frame(now) {
    if (document.hidden || $("dialog").open) {
      last = now;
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
    particles.rotation.y = time * 0.024;
    if (room < 0) {
      hero.position.y = baseY + 0.079 * Math.sin(time * 1.74);
      hero.animate(time);
      decor.tick(time);
    } else update(dt, time);
    renderer.render(scene, camera);
  }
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
  return { visit: enter, resize, equip, trial, changeFlight };
}
