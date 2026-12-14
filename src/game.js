import { T, group, ball, pilot, sheep } from "./models.js";
import { scenery, build } from "./world.js";
import { allowed, onPad, isles } from "./rules.js";
export function start({ $, visit, panel, tone, done, settings, initial }) {
  const canvas = $("#view"),
    renderer = new T.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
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
  let player = avatar(initial, true);
  walker.add(player);
  function equip(key) {
    hero.equip(avatar(key));
    const angle = player.rotation.y;
    player.removeFromParent();
    player = avatar(key, true);
    player.rotation.y = angle;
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
    height = 0,
    vy = 0,
    baseY,
    elapsed = 0,
    slow = 0,
    limit = 1.6;
  let dirty = true;
  function resize() {
    dirty = true;
    let w = innerWidth,
      h = innerHeight,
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
    keys.clear();
    joy = drag = null;
    dx = dz = 0;
    stick.firstElementChild.style.transform = "";
    canvas.style.cursor = "";
  }
  window.addEventListener("blur", reset);
  $("dialog").addEventListener("focusin", reset);
  function enter(i, side) {
    reset();
    room = i;
    delete $("#mission").dataset.place;
    angle = 0;
    pitch = 0.195;
    height = vy = 0;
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
    pos.set(0, 0, i ? 2.45 : 5);
    if (!i && side !== undefined) {
      const { x, z } = isles[side];
      pos.set(x, 0, z + 2.55);
    }
    player.rotation.y = Math.PI;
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
  function jump() {
    if (height === 0 && room >= 0) {
      vy = 5.8;
      tone(530);
    }
  }
  $("#jump").onclick = jump;
  action.onclick = () => target?.el.click();
  window.addEventListener("keydown", (e) => {
    if (room < 0 || $("dialog").open || e.altKey || e.ctrlKey || e.metaKey)
      return;
    let k = e.key.toLowerCase();
    keys.add(k);
    if (k === " ") {
      e.preventDefault();
      if (!e.repeat) jump();
    }
    if (k === "e" && !e.repeat && !action.hidden) action.click();
    if (k === "m") panel("map");
  });
  window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
  canvas.onpointerdown = (e) => {
    if (room < 0) return;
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
      k = Math.max(36, Math.hypot(x, z));
    dx = x / k;
    dz = z / k;
    stick.firstElementChild.style.transform =
      "translate(" + dx * 33 + "px," + dz * 33 + "px)";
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
      range = room ? 5.3 : 7;
    if (room)
      for (let [n, d] of [
        [pos.x, x],
        [pos.z, z],
      ])
        if (Math.abs(d) > 0.001)
          range = Math.min(range, (6.78 - Math.sign(d) * n) / Math.abs(d));
    goal.set(
      pos.x + x * range,
      1.56 + height * 0.38 + Math.sin(pitch) * range + Math.max(0, 3.8 - range),
      pos.z + z * range,
    );
    camera.position.lerp(goal, speed);
    camera.lookAt(pos.x - x * 0.94, 1.65 + height * 0.49, pos.z - z * 0.94);
    camera.updateMatrixWorld();
    if (current.exit)
      current.exit.visible =
        camera.position.z < 5.2 || Math.abs(camera.position.x) > 2.35;
  }
  function distance(item) {
    return Math.hypot(pos.x - item.x, pos.z - item.z);
  }
  function update(dt, t) {
    const down = (a, b) => Number(keys.has(a) || keys.has(b));
    let u = dx + down("d", "arrowright") - down("a", "arrowleft"),
      w = dz + down("s", "arrowdown") - down("w", "arrowup");
    let n = Math.hypot(u, w),
      step = (dt * 4.85) / Math.max(1, n),
      x = (u * Math.cos(angle) + w * Math.sin(angle)) * step,
      z = (w * Math.cos(angle) - u * Math.sin(angle)) * step;
    if (allowed(pos.x + x, pos.z, room, current.obstacles)) pos.x += x;
    if (allowed(pos.x, pos.z + z, room, current.obstacles)) pos.z += z;
    if (n > 0.01)
      player.rotation.y +=
        Math.atan2(
          Math.sin(Math.atan2(x, z) - player.rotation.y),
          Math.cos(Math.atan2(x, z) - player.rotation.y),
        ) *
        (1 - Math.exp(-dt * 17));
    if (!room) {
      const label =
        Math.abs(pos.x) > 18
          ? isles[pos.x < 0 ? 0 : 1].place
          : Math.abs(pos.x) > 11
            ? "Rainbow Bridge"
            : "Candy Kingdom";
      const mission = $("#mission");
      if (mission.dataset.place !== label) {
        mission.dataset.place = label;
        mission.textContent =
          mission.textContent.split(" · ")[0] + " · " + label;
      }
    }
    if (!room && onPad(pos.x, pos.z) && height === 0) {
      vy = 10.4;
      tone(820, -0.3);
    }
    vy -= dt * 15;
    height = Math.max(0, height + vy * dt);
    player.position.y =
      0.57 + height + (n ? Math.abs(Math.sin(elapsed * 11)) * 0.117 : 0);
    player.rotation.z = n ? 0.11 * Math.sin(elapsed * 11) : 0;
    player.animate(t, false, n ? elapsed * 11 : null);
    shadow.position.set(pos.x, 0.07, pos.z);
    trails.forEach((o, i) => {
      o.visible = n > 0.05 && !settings().still;
      if (o.visible) {
        let k = (i / 12 + elapsed * 1.6) % 1;
        o.material.color.set(
          ["#ff398e", "#00ffdc", "#ffdf36"][settings().trail],
        );
        o.position.set(
          pos.x -
            Math.sin(player.rotation.y) * k * 1.9 +
            0.2 * Math.sin(i * 12),
          0.23 + k * k,
          pos.z - Math.cos(player.rotation.y) * k * 1.9,
        );
        o.scale.setScalar(0.146 * (1 - k));
      }
    });
    follow(1 - Math.exp(-dt * 12));
    let got = done.has("star" + room);
    current.tick(t, pos, got);
    target = null;
    const rects = [];
    for (let item of current.targets) {
      let d = distance(item),
        el = item.el;
      el.hidden = true;
      if ((item.panel === "party" || item.panel === "crazy") && d > 11)
        continue;
      if (item.panel === "collect" && got) continue;
      if (item.dest !== undefined && d < 1.26) {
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
        b > innerHeight - 100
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
    if (document.hidden || $("dialog").open) return;
    let { still, eco } = settings();
    if (room < 0 && still && !dirty) return;
    if (now - last < (eco ? 32 : 15)) return;
    dirty = false;
    let dt = Math.min(0.058, (now - last) / 1000);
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
  renderer.setAnimationLoop(frame);
  return { visit: enter, resize, equip };
}
