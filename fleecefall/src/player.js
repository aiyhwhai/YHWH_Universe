// The sheep on foot: generous, floaty movement, a jump, a twin-rocket jetpack
// and the edge recovery (a fall, a backflip and a rocket boost back to land).
import { T, make, swishTail } from "./models.js?v=f12e974fdd9d";

const GRAVITY = 24;
const JUMP = 8.2;
const THRUST = 37;
const FUEL = 1.15;
const SPEED = 6.4;
const SPRINT = 9.2;
const RADIUS = 0.45;

export function createPlayer(scene, look) {
  const root = new T.Group();
  scene.add(root);
  let model;
  function dress(id) {
    if (model) root.remove(model);
    model = make("ff.sheep", { look: id });
    root.add(model);
  }
  dress(look);
  // A soft blob shadow that always shows, even on the phone renderer.
  const blob = new T.Mesh(
    new T.CircleGeometry(0.55, 20),
    new T.MeshBasicMaterial({ color: "#1a0b3a", transparent: true, opacity: 0.35, depthWrite: false }),
  );
  blob.rotation.x = -Math.PI / 2;
  scene.add(blob);

  const p = {
    root,
    pos: root.position,
    vel: new T.Vector3(),
    yaw: 0,
    grounded: true,
    fuel: FUEL,
    thrusting: false,
    recovering: null,
    frozen: false,
    jumps: 0,
    jets: 0,
    world: null,
    dress,
    get model() {
      return model;
    },
    place(x, y, z, yaw = 0) {
      root.position.set(x, y, z);
      p.vel.set(0, 0, 0);
      p.yaw = yaw;
      root.rotation.set(0, yaw, 0);
      p.recovering = null;
    },
  };

  // Ground under a point: island top, or a platform the sheep is above.
  function groundAt(x, z, y) {
    const w = p.world;
    if (!w) return 0;
    let g = Math.hypot(x, z) <= w.radius ? 0 : -Infinity;
    for (const c of w.colliders) {
      if (c.top === undefined) continue;
      const d = Math.hypot(x - c.x, z - c.z);
      if (d < c.r + RADIUS * 0.5 && y >= c.top - 0.35 && c.top > g) g = c.top;
    }
    return g;
  }

  let walkT = 0,
    idleT = 0;
  p.update = function (dt, input, camYaw, { reducedMotion, sfx, fx }) {
    const w = p.world;
    const rig = model.userData.rig;
    if (p.recovering) return recover(dt, reducedMotion, fx);
    let mx = p.frozen ? 0 : input.move.x,
      my = p.frozen ? 0 : input.move.y;
    const len = Math.hypot(mx, my);
    if (len > 1) (mx /= len), (my /= len);
    // Camera-relative direction.
    const sin = Math.sin(camYaw), cos = Math.cos(camYaw);
    // Forward is where the camera looks; right is the camera's right hand.
    const dx = -mx * cos + my * sin;
    const dz = mx * sin + my * cos;
    const speed = input.sprint ? SPRINT : SPEED;
    const target = new T.Vector3(dx * speed, 0, dz * speed);
    const accel = p.grounded ? 14 : 5;
    p.vel.x += (target.x - p.vel.x) * Math.min(1, accel * dt);
    p.vel.z += (target.z - p.vel.z) * Math.min(1, accel * dt);
    if (Math.hypot(dx, dz) > 0.05) {
      const want = Math.atan2(dx, dz);
      let d = want - p.yaw;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      p.yaw += d * Math.min(1, 12 * dt);
    }
    // Jump, then hold for the jetpack.
    const pressed = input.jumpPressed;
    input.jumpPressed = false;
    if (!p.frozen && pressed && p.grounded) {
      p.vel.y = JUMP;
      p.grounded = false;
      p.jumps++;
      sfx?.("jump");
    }
    p.thrusting = !p.frozen && !p.grounded && input.jump && p.fuel > 0 && (p.vel.y < JUMP * 0.55 || p.thrusting);
    if (p.thrusting) {
      p.vel.y += THRUST * dt;
      p.vel.y = Math.min(p.vel.y, 9);
      p.fuel -= dt;
      p.jets += dt;
      if (Math.random() < 0.6)
        for (const s of [-1, 1])
          fx?.emit(root.localToWorld(new T.Vector3(s * 0.15, 0.4, -0.56)), { color: "#ffb347", v: [0, -3, 0], spread: 0.6, life: 0.35, size: 0.25, glow: true });
    }
    p.vel.y -= GRAVITY * dt;
    const next = root.position.clone().addScaledVector(p.vel, dt);
    // Bounce pads and solid pieces push the sheep out.
    if (w)
      for (const c of w.colliders) {
        if (c.float) continue;
        const ddx = next.x - c.x, ddz = next.z - c.z;
        const d = Math.hypot(ddx, ddz);
        const min = c.r + RADIUS;
        const above = c.top !== undefined && next.y >= c.top - 0.35;
        if (d < min && !above && d > 1e-4) {
          next.x = c.x + (ddx / d) * min;
          next.z = c.z + (ddz / d) * min;
        }
      }
    const g = groundAt(next.x, next.z, Math.max(next.y, root.position.y));
    if (next.y <= g && p.vel.y <= 0) {
      if (!p.grounded && p.vel.y < -9) sfx?.("land");
      next.y = g;
      // A trampoline under the sheep sends it back up.
      const tramp = w?.colliders.find((c) => c.bounce && c.top === g && Math.hypot(next.x - c.x, next.z - c.z) < c.r);
      if (tramp && !p.frozen) {
        p.vel.y = tramp.bounce;
        p.grounded = false;
        sfx?.("boing");
      } else {
        p.vel.y = 0;
        p.grounded = true;
        p.fuel = Math.min(FUEL, p.fuel + dt * 4);
      }
    } else p.grounded = false;
    if (p.grounded) p.fuel = FUEL;
    root.position.copy(next);
    root.rotation.set(0, p.yaw, 0);
    // Off the edge: the signature fall and rocket recovery.
    if (root.position.y < -5 && w) startRecovery(reducedMotion, sfx);
    // Walk cycle and flames.
    const moving = Math.hypot(p.vel.x, p.vel.z);
    walkT += dt * moving * 2.2;
    rig.legs?.forEach((leg, i) => (leg.rotation.x = p.grounded ? Math.sin(walkT + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI : 0)) * Math.min(0.7, moving * 0.1) : -0.4));
    if (rig.body) {
      rig.body.position.y = p.grounded ? Math.abs(Math.sin(walkT)) * Math.min(0.08, moving * 0.012) : 0;
      rig.body.rotation.x = p.grounded ? 0 : Math.max(-0.3, Math.min(0.3, -p.vel.y * 0.03));
      // Pilots without leg joints (the Blender cast) waddle from foot to foot.
      rig.body.rotation.z = !rig.legs?.length && p.grounded ? Math.sin(walkT) * Math.min(0.09, moving * 0.014) : 0;
    }
    // A slow breath of a nod, so a pilot standing still is not a statue.
    idleT += dt;
    if (rig.head) rig.head.rotation.x = reducedMotion ? 0 : Math.sin(idleT * 1.6) * 0.035 - (p.grounded ? 0 : 0.12);
    swishTail(rig, idleT, walkT, p.grounded ? moving : 0, reducedMotion);
    rig.flames?.forEach((f) => {
      f.visible = p.thrusting;
      f.scale.y = 0.7 + Math.random() * 0.6;
    });
    const gy = groundAt(root.position.x, root.position.z, root.position.y + 0.1);
    blob.visible = gy > -Infinity;
    if (blob.visible) {
      blob.position.set(root.position.x, gy + 0.02, root.position.z);
      const h = Math.max(0, root.position.y - gy);
      blob.scale.setScalar(Math.max(0.3, 1 - h * 0.08));
      blob.material.opacity = Math.max(0.08, 0.35 - h * 0.03);
    }
  };

  function startRecovery(reducedMotion, sfx) {
    const w = p.world;
    const from = root.position.clone();
    // Land back on the island, a few metres in from where the sheep fell.
    const a = Math.atan2(from.z, from.x);
    const d = Math.max(2, Math.min(w.radius - 3, Math.hypot(from.x, from.z) - 4));
    let to = new T.Vector3(Math.cos(a) * d, 0, Math.sin(a) * d);
    for (let k = 0; k < 8 && w.colliders.some((c) => !c.float && Math.hypot(to.x - c.x, to.z - c.z) < c.r + 0.6); k++)
      to.multiplyScalar(0.8);
    p.recovering = { t: 0, from, to, spin: reducedMotion ? 0 : 1, fired: false };
    sfx?.("whoosh");
  }
  function recover(dt, reducedMotion, fx) {
    const r = p.recovering;
    r.t += dt;
    const rig = model.userData.rig;
    const fall = 0.45, total = 1.9;
    if (r.t < fall) {
      // Keep falling for a beat with the momentum it had.
      p.vel.y -= GRAVITY * dt;
      root.position.addScaledVector(p.vel, dt);
      rig.body.rotation.x = r.spin ? (-r.t / fall) * Math.PI * 1.1 : 0;
      return;
    }
    if (!r.fired) {
      r.fired = true;
      r.start = root.position.clone();
    }
    const k = Math.min(1, (r.t - fall) / (total - fall));
    const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    const mid = r.start.clone().lerp(r.to, 0.5);
    mid.y = Math.max(r.start.y, 0) + 7;
    // Quadratic arc from the fall point, over the rim, down to the landing.
    const a = r.start.clone().lerp(mid, e), b = mid.clone().lerp(r.to, e);
    root.position.copy(a.lerp(b, e));
    rig.body.rotation.x = r.spin ? -Math.PI * 1.1 - e * Math.PI * 0.9 : 0;
    rig.body.rotation.z = r.spin ? Math.sin(e * Math.PI) * 0.5 : 0;
    rig.flames.forEach((f) => (f.visible = k < 0.85));
    if (fx && Math.random() < 0.8)
      fx.emit(root.localToWorld(new T.Vector3(0, 0.4, -0.6)), { color: "#ffb347", v: [0, -2, 0], spread: 1, life: 0.5, size: 0.35, glow: true });
    p.yaw = Math.atan2(r.to.x - r.start.x, r.to.z - r.start.z);
    root.rotation.y = p.yaw;
    if (k >= 1) {
      rig.body.rotation.set(0, 0, 0);
      rig.flames.forEach((f) => (f.visible = false));
      root.position.copy(r.to);
      p.vel.set(0, 0, 0);
      p.recovering = null;
      p.grounded = true;
      p.recoveries = (p.recoveries || 0) + 1;
    }
  }
  return p;
}
