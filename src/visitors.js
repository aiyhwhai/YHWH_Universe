import { viewport } from "./music.js?v=4a3350e75a87";
import { T, group, ring, sheep } from "./models.js?v=2fa8b858044c";
import { cast } from "./rules.js?v=095544fbc059";
import { alias } from "./room.js?v=21aa0cda8b34";
export const greetings = ["Wave", "Dance", "Cheer", "High five"];
// Keep a small pool of articulated pilots and draw a single selectable tag
// for each nearby guest. Distant players remain accessible from the roster.
export function visitors(scene, camera, open) {
  const root = group(scene),
    bodies = new Map(),
    cache = [];
  const cursor = new T.Vector3(),
    goal = new T.Vector3();
  const tags = document.getElementById("guestTags");
  function release(b) {
    b.tag.remove();
    b.root.visible = false;
    cache.push(b);
  }
  function allocate(p) {
    let index = cache.findIndex((b) => b.p === p.p);
    if (index >= 0) {
      const b = cache.splice(index, 1)[0];
      b.root.visible = true;
      return b;
    }
    const g = group(root),
      model = sheep(g, cast[p.p][0], true);
    model.scale.setScalar(0.68);
    model.rotation.order = "YXZ";
    const mark = ring(g, "!#57ffeb", 0, 0.06, 0, 0.72, 0.034);
    mark.rotation.x = Math.PI / 2;
    const tag = document.createElement("button");
    tag.type = "button";
    tag.className = "guestName";
    return { root: g, model, mark, p: p.p, tag };
  }
  function remove(id, b) {
    bodies.delete(id);
    release(b);
    if (cache.length > 12) {
      const old = cache.shift();
      old.root.removeFromParent();
      old.root.traverse((m) => {
        if (m.isInstancedMesh) m.dispose();
      });
    }
  }
  function update(peers, me, dt, t, still, reserved) {
    const drawn = new Set(),
      boxes = [];
    for (const [i, p] of peers.entries()) {
      if (
        p.zone !== me.zone ||
        p.zone > 3 ||
        Math.hypot(me.x - p.x, me.z - p.z, me.y - p.y) > 62
      )
        continue;
      drawn.add(p.id);
      let b = bodies.get(p.id);
      if (b && b.p !== p.p) {
        remove(p.id, b);
        b = null;
      }
      if (!b) {
        b = allocate(p);
        b.root.position.set(p.x, p.y, p.z);
        b.model.rotation.y = p.yaw;
        b.steps = 0;
        b.seq = -1;
        b.last = null;
        b.tag.onclick = () => open(p.id);
        b.tag.dataset.guest = p.id;
        tags.append(b.tag);
        bodies.set(p.id, b);
      }
      const { root: g, model, mark, tag } = b;
      const equipment = p.gear?.join("-") || "";
      if (b.gear !== equipment) {
        model.carry(p.gear);
        b.gear = equipment;
      }
      if (b.seq !== p.seq) {
        const seconds = (performance.now() - (b.lastAt || 0)) / 1000;
        b.velocity ??= new T.Vector3();
        b.velocity.set(0, 0, 0);
        if (b.last && seconds > 0.065 && seconds < 1 && p.pose) {
          b.velocity
            .set(p.x - b.last.x, p.y - b.last.y, p.z - b.last.z)
            .multiplyScalar(1 / seconds)
            .clampLength(0, p.pose === 2 ? 40 : 9);
        }
        b.seq = p.seq;
        b.last = p;
        b.lastAt = performance.now();
      }
      goal
        .set(p.x, p.y, p.z)
        .addScaledVector(
          b.velocity,
          Math.min(0.24, (performance.now() - b.lastAt) / 1000),
        );
      goal.y = Math.max(0, goal.y);
      // Separate avatars if two guests occupy exactly the same spawn point.
      const stacked = Math.hypot(p.x - me.x, p.z - me.z, p.y - me.y) < 1.02;
      if (stacked) {
        goal.x += 1.84 * (i % 2 ? 1 : -1);
        goal.z -= 1.15 + 1.5 * Math.floor(i / 2);
      }
      const distance = g.position.distanceTo(goal);
      if (distance > 12) g.position.copy(goal);
      else g.position.lerp(goal, 1 - Math.exp(-dt * 11));
      const turn =
        (stacked && !p.pose
          ? Math.atan2(me.x - goal.x, me.z - goal.z)
          : p.yaw) - model.rotation.y;
      model.rotation.y +=
        Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 14));
      const moving = p.pose === 1 || distance > 0.15,
        flying = p.pose === 2 || p.pose === 4;
      const gesture = p.g?.[0];
      const dance = !still && gesture === 1;
      if (moving || dance) b.steps += dt * (dance ? 19 : 13);
      mark.visible = g.position.y < 0.13;
      model.position.y =
        0.589 +
        (moving ? 0.056 * Math.abs(Math.sin(b.steps)) : 0) +
        (dance ? 0.23 * Math.abs(Math.sin(t * 7)) : 0);
      model.rotation.z = flying ? p.lean : dance ? 0.31 * Math.sin(t * 8) : 0;
      model.rotation.x = flying ? 0.46 : 0;
      if (flying) model.fly(t, 1.14, p.lean, p.trail);
      else
        model.animate(
          t,
          gesture !== undefined || p.pose === 3,
          moving || dance ? b.steps : 0,
        );
      cursor.copy(g.position);
      cursor.y += 2.34;
      cursor.project(camera);
      let x = ((1 + cursor.x) * viewport.width) / 2,
        y = ((1 - cursor.y) * viewport.height) / 2;
      const w = gesture === undefined ? 58 : 93;
      if (
        cursor.z < 0 ||
        cursor.z > 1 ||
        x < 0 ||
        x > viewport.width ||
        y < 85 ||
        y > viewport.height - 115
      ) {
        tag.hidden = true;
        continue;
      }
      x = Math.max(w + 6, Math.min(viewport.width - w - 6, x));
      const lower =
        viewport.height < 501 ? 130 : viewport.width <= 485 ? 191 : 160;
      const top = Math.max(lower, y);
      y = [0, -40, 40, -80, 80]
        .map((d) => top + d)
        .find(
          (value) =>
            value >= lower &&
            value < viewport.height - 110 &&
            !reserved.some(
              ([a, b, h]) => a < x + w && b > x - w && Math.abs(value - h) < 39,
            ) &&
            !boxes.some(
              ([a, b, h]) => a < x + w && b > x - w && Math.abs(value - h) < 35,
            ),
        );
      if (y === undefined) {
        tag.hidden = true;
        continue;
      }
      boxes.push([x - w, x + w, y]);
      tag.hidden = false;
      const word =
        alias(p) + (gesture === undefined ? "" : " · " + greetings[gesture]);
      if (tag.textContent !== word) tag.textContent = word;
      tag.classList.toggle("greet", gesture !== undefined);
      tag.style.left = x + "px";
      tag.style.top = y + "px";
    }
    for (const [id, b] of bodies) if (!drawn.has(id)) remove(id, b);
  }
  return update;
}
