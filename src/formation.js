import { cloud, byCloud, cloudWalk } from "./cloud-travel.js?v=29609b389777";
import { sheep, group, ball, T } from "./models.js?v=d9f1f303d1fb";
import { cast, allowed } from "./rules.js?v=b2eb0fcd8fb8";

// A local companion. It has its own articulated model and never occupies a multiplayer slot.
export function formation(scene) {
  const squad = group(scene),
    cache = new Map(),
    goal = new T.Vector3();
  const shadow = ball(
    squad,
    new T.MeshBasicMaterial({
      color: "#301655",
      transparent: true,
      opacity: 0.27,
      depthWrite: false,
    }),
    0,
    0,
    0,
    0.49,
    0.035,
    0.37,
  );
  let current,
    previous,
    steps = 0;
  squad.visible = false;
  return function follow(
    id,
    pos,
    motion,
    yaw,
    free,
    t,
    dt,
    settings,
    obstacles = [],
  ) {
    if (id == null || !cast[id]) {
      squad.visible = false;
      return;
    }
    const change = previous !== id || !squad.visible;
    if (change) {
      if (current) current.visible = false;
      if (!cache.has(id)) cache.set(id, sheep(squad, cast[id][0], true));
      current = cache.get(id);
      current.visible = true;
      current.scale.setScalar(0.41);
      current.rotation.order = "YXZ";
      previous = id;
    }
    squad.visible = true;
    const speed = Math.hypot(motion.vx, motion.vz),
      hover = free || !motion.ground;
    const offset = free ? 2.16 : 1.55;
    const lag = free ? -0.7 : 0.17;
    goal.set(
      pos.x + offset * Math.cos(yaw) + lag * Math.sin(yaw),
      pos.y + (free ? 1.24 : 0.37),
      pos.z - offset * Math.sin(yaw) + lag * Math.cos(yaw),
    );
    // Tuck in near walls and bridge edges so the companion stays beside its pilot.
    const island = byCloud(pos) && !free;
    if (!hover)
      for (
        let i = 0;
        i < 4 &&
        !(island
          ? cloudWalk(goal.x, goal.z)
          : allowed(goal.x, goal.z, 0, obstacles));
        i++
      ) {
        goal.x += (pos.x - goal.x) * 0.34;
        goal.z += (pos.z - goal.z) * 0.34;
      }
    const p = current.position;
    const d = goal.distanceTo(p);
    if (change || d > 6) p.copy(goal);
    else p.lerp(goal, 1 - Math.exp(-dt * (free ? 12 : 7)));
    const running = speed > 0.35,
      air = hover || p.y > (island ? cloud.y : 0) + 0.54;
    const facing =
      running || air ? Math.atan2(motion.vx, motion.vz) : yaw - 0.68;
    const a = facing - current.rotation.y;
    current.rotation.y +=
      Math.atan2(Math.sin(a), Math.cos(a)) * (1 - Math.exp(-dt * 9));
    current.rotation.x = air ? Math.min(0.69, speed * 0.031) : 0;
    current.rotation.z = free ? motion.bank * 0.69 : 0;
    if (air) current.fly(t, 1.14, current.rotation.z, settings.trail);
    else {
      steps += dt * speed * 2.9;
      current.animate(
        t,
        !running && Math.sin(t * 1.72) > 0.66,
        running ? steps : null,
      );
      p.y =
        goal.y +
        (settings.still
          ? 0
          : 0.028 * (running ? Math.abs(Math.sin(steps)) : Math.sin(t * 3)));
    }
    shadow.visible = !air;
    shadow.position.set(p.x, (island ? cloud.y : 0) + 0.056, p.z);
  };
}
