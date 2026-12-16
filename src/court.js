import { piece } from "./atelier.js?v=04dc00b1f09e";
import { grandstand } from "./stadium.js?v=69a2f0627fcb";
import { opponentFor, intercept, points } from "./tennis.js?v=08b4d0f050f0";
import {
  T,
  group,
  ball,
  cyl,
  ring,
  box,
  sheep,
  batch,
  white,
  gold,
  star,
} from "./models.js?v=d9f1f303d1fb";
export function court(scene) {
  const root = group(scene, 0, 30, 0);
  const stadium = grandstand(root);
  const target = group(root);
  for (const [r, c] of [
    [1, "!#fcff5c"],
    [0.71, "!#fa4e83"],
    [0.38, "!#ffffff"],
  ])
    ring(target, c, 0, 0, 0, r, 0.097).rotation.x = Math.PI / 2;
  cyl(target, "!#ffd531", 0, 0, 0, 0.198, 0.03);
  const reticle = group(root);
  ring(reticle, "!#ff71ce", 0, 0, 0, 0.49, 0.038).rotation.x = Math.PI / 2;
  for (const s of [-1, 1])
    box(reticle, "!#ffffff", s * 0.4, 0.018, 0, 0.23, 0.022, 0.072);
  // Where the incoming ball will bounce: a gold ring with a centre dot, so
  // the player can read depth before the ball arrives.
  const landing = group(root);
  ring(landing, "!#ffd447", 0, 0, 0, 0.42, 0.035).rotation.x = Math.PI / 2;
  ring(landing, "!#ffffff", 0, 0, 0, 0.2, 0.03).rotation.x = Math.PI / 2;
  const team = new Map();
  let rival,
    last = -1;
  const halo = ring(root, "!#79ffec", 0, 0.043, 0, 0.46, 0.039);
  halo.rotation.x = Math.PI / 2;
  const glint = group(root);
  for (let i = 0; i < 8; i++) {
    const a = group(glint);
    a.rotation.z = (Math.PI * i) / 4;
    box(a, i % 2 ? "!#ffff97" : "!#fffdfd", 0, 0.57, 0, 0.056, 0.38, 0.064);
  }
  batch(glint);
  const proBall = piece(root, "TourBall", 0, 0, 0, 0.245, "stone");
  const orb = proBall || ball(root, "!#efff29", 0, 0, 0, 0.242);
  const tail = Array.from({ length: 8 }, (_, i) =>
    ball(root, "!#80fff7", 0, 0, 0, 0.17 - i * 0.019),
  );
  const charge = ring(root, "!#ffdf31", 0, 0.072, 5.8, 0.89, 0.047);
  charge.rotation.x = Math.PI / 2;
  // These two tints animate. Leave the global palette intact between events.
  charge.material = charge.material.clone();
  const trail = tail[0].material.clone();
  for (const dot of tail) dot.material = trail;
  if (!proBall) ring(orb, white, 0, 0, 0, 1, 0.05);
  const shade = ball(root, "#1c2358", 0, 0.052, 0, 0.22, 0.025, 0.22);
  const spot = ring(root, "!#ffe471", 0, 0.055, 0, 0.71, 0.05);
  spot.rotation.x = Math.PI / 2;
  const shadows = [1, -1].map((side) =>
    ball(root, "#1c2358", 0, 0.046, side * 5.8, 0.64, 0.018, 0.411),
  );
  const rackets = [1, -1].map((side) => {
    const r = group(root);
    if (!piece(r, "TourGrip", 0, 0, 0, 1, "metal"))
      cyl(r, gold, 0, 0.26, 0, 0.063, 0.62);
    const hoop = ring(
      r,
      side > 0 ? "#ff3883" : "#41fffa",
      0,
      1,
      0,
      0.51,
      0.077,
    );
    for (let i = -3; i <= 3; i++) {
      const h = 2 * Math.sqrt(0.25 - (i * 0.13) ** 2);
      box(r, white, i * 0.13, 1, 0, 0.024, h, 0.024);
      box(r, white, 0, 1 + i * 0.13, 0, h, 0.024, 0.024);
    }
    batch(r);
    hoop.material = hoop.material.clone();
    r.userData.hoop = hoop;
    return r;
  });
  return {
    root,
    draw(s, player, t, rank = 0) {
      const hoop = rackets[0].userData.hoop;
      hoop.material.color.set(
        ["#ff3883", "#8bff67", "#28fffa", "#ffbc22"][rank],
      );
      const b = s.ball,
        idx = opponentFor(s),
        z = s.z ?? 5.8,
        far = s.cpuZ ?? -5.8;
      if (last !== idx) {
        last = idx;
        const plan = idx;
        if (rival) rival.visible = false;
        if (!team.has(plan.pilot))
          team.set(plan.pilot, sheep(root, plan.pilot, true));
        rival = team.get(plan.pilot);
        rival.scale.setScalar(0.64);
        rival.visible = true;
      }
      stadium(s, t, !!player);
      target.visible = !!s.drill;
      if (s.target) {
        target.position.set(s.target.x, 0.071, s.target.z);
        target.scale.setScalar(s.target.r);
      }
      reticle.visible =
        !!player &&
        s.incoming &&
        s.phase === "play" &&
        !s.saving &&
        (s.charge > 0.07 || s.ready > 0);
      if (reticle.visible) reticle.position.set(s.previewX, 0.103, s.previewZ);
      if (
        player &&
        !s.drill &&
        !s.cpuServe &&
        (s.phase === "serve" || s.phase === "toss")
      ) {
        reticle.visible = true;
        reticle.position.set(s.serviceAim ?? -s.side * 1.67, 0.103, -3.24);
      }
      glint.visible = !!s.contact && Math.max(s.arm, s.other) > 0.122;
      if (glint.visible) {
        glint.position.copy(s.contact);
        glint.scale.setScalar((0.35 - Math.max(s.arm, s.other)) * 5.94);
      }
      landing.visible =
        !!player &&
        s.phase === "play" &&
        s.incoming &&
        !s.bounces &&
        s.landZ > 0 &&
        s.drill !== "volley";
      if (landing.visible) {
        landing.position.set(s.landX, 0.06, s.landZ);
        // Pulses faster as the bounce nears.
        landing.scale.setScalar(1 + 0.12 * Math.sin(t * (6 + 10 / (0.3 + (s.remaining || 0)))));
      }
      halo.visible = s.bounceTime > 0;
      if (halo.visible) {
        halo.position.set(s.bounceX, 0.05, s.bounceZ);
        halo.scale.setScalar(1.69 - 4 * s.bounceTime);
      }
      shadows[0].position.z = z;
      shadows[1].position.z = far;
      shadows[0].visible = !!player;
      shadows[0].position.x = s.x;
      shadows[1].position.x = s.cpu;
      if (player) {
        player.rotation.set(
          0.11 * s.charge,
          Math.PI - (0.15 * s.v) / 7 - 0.35 * s.hitSide * Math.sin(s.arm * 9),
          0.024 * s.v,
        );
        player.position.y =
          0.57 +
          (s.shot === "Star Smash" ? Math.sin(s.arm * 9) * 0.58 : 0) +
          0.07 *
            Math.abs(Math.sin(t * 16)) *
            Math.min(1, Math.hypot(s.v, s.vz) / 6);
        player.swing(
          t,
          s.arm * 2 + s.charge * 0.35,
          Math.hypot(s.v, s.vz) > 1 ? t * 16 : null,
          s.hitSide,
        );
      }
      rival.position.set(s.cpu, 0.56, far);
      rival.rotation.y = 0.27 * (s.otherSide || 1) * Math.sin(s.other * 9);
      rival.swing(t, s.other * 2);
      orb.position.set(b.x, b.y, b.z);
      orb.rotation.y = t * 8;
      orb.rotation.x = b.z * 1.1;
      charge.visible = !!player && (s.charge > 0.1 || s.saving || s.armed);
      charge.material.color.setHex(
        s.saving ? 0x42caff : s.armed ? 0xff61f3 : 0xffdf31,
      );
      charge.position.set(s.x, 0.072, z);
      charge.scale.setScalar(1.54 - (s.charge || 0) * 0.64);
      const tint =
        {
          Slice: 0x51fff3,
          Charged: 0xff65ae,
          Topspin: 0xff8522,
          Lob: 0xb873ff,
          "Orbit Save": 0x4adaff,
          Flat: 0xff3535,
          "Comet Drive": 0xff49b9,
          "Star Smash": 0xffce21,
        }[s.shot] || 0xe6ff80;
      trail.color.setHex(tint);
      tail.forEach((dot, i) => {
        dot.visible = s.phase === "play";
        if (!dot.visible) return;

        const dt = (i + 1) * (s.shot === "Star Smash" ? 0.032 : 0.019);
        dot.position.set(
          b.x - b.vx * dt + 0.5 * s.curve * dt * dt,
          Math.max(0.15, b.y - b.vy * dt - 0.5 * s.gravity * dt * dt),
          b.z - b.vz * dt,
        );
      });
      shade.position.set(b.x, 0.052, b.z);
      spot.visible = s.phase === "play" && s.incoming;
      if (spot.visible) {
        const line =
          s.shot === "Drop" ? 2.42 : Math.max(s.rally === 1 ? 4.22 : 1.04, z);
        spot.position.set(intercept(s, line), 0.056, line);
        spot.scale.setScalar(
          Math.min(1.39, 0.69 + Math.max(0, line - b.z) * 0.084),
        );
      }
      rackets.forEach((r, i) => {
        r.visible = !!player || i === 1;
        const side = i ? s.otherSide || -1 : s.hitSide || 1;
        const swing = Math.sin((i ? s.other : s.arm) * 9.24);
        r.position.set(
          (i ? s.cpu : s.x) +
            side * (0.59 + (!i && s.lunge ? s.lunge * 1.34 : 0)),
          0.54 + (i ? 0 : player?.position.y - 0.57 || 0),
          i ? far + 0.34 : z - 0.34,
        );
        const toss = s.phase === "toss" && s.cpuServe === !!i;
        r.rotation.set(
          (i ? 1 : -1) * (0.21 + swing * 0.97),
          side * swing * 1.54,
          -side * (toss ? 0.08 : 0.91 - swing * 0.47),
        );
      });
    },
  };
}

// Keep the rally count in one place. The main call gives the player a
// timely cue even after the initial contact announcement has faded.
export function courtCue(s) {
  const count = "RALLY " + s.rally;
  if (s.phase === "wait") return ["Their return", count];
  const direction = s.target?.x > 0 ? "RIGHT" : "LEFT";
  if (s.phase === "point") {
    const deuce = s.stage && s.score === s.opponent && s.score >= 3;
    return [
      s.call,
      s.drill
        ? "BALL " + (s.score + s.opponent) + "/10"
        : deuce
          ? "DEUCE"
          : count,
    ];
  }
  if (s.drill === "serve" && (s.phase === "serve" || s.phase === "toss")) {
    const spot = Math.abs(s.target.x) > 2 ? "WIDE" : "THE T";
    if (s.phase === "toss")
      return [Math.abs(s.timer - 0.39) < 0.115 ? "Now!" : "Toss", "AIM FOR " + spot];
    return ["Serve", "STEER TO " + spot + " · BALL " + (s.score + s.opponent + 1) + "/10"];
  }
  if (s.drill === "volley" && s.phase !== "point")
    return [s.callTime ? s.call : s.incoming ? "Volley!" : "Ready", "STAY AT THE NET · AIM " + direction];
  if (s.phase === "serve" && !s.drill) {
    const high = Math.max(s.score, s.opponent);
    const decider =
      !s.stage && s.score === (s.duel ? 2 : 4) && s.opponent === s.score;
    const matchPoint =
      high >= (s.duel ? 2 : s.stage ? 3 : 4) && s.score !== s.opponent;
    return [
      s.cpuServe ? "Receive" : "Serve",
      decider
        ? "DECIDING POINT"
        : matchPoint
          ? "MATCH POINT"
          : s.cpuServe
            ? "WATCH THE TOSS"
            : "TAP TWICE",
    ];
  }
  if (s.phase === "toss") {
    if (s.cpuServe) return ["Ready", "WATCH THE BALL"];
    return [Math.abs(s.timer - 0.39) < 0.115 ? "Now!" : "Toss", "TAP IN GREEN"];
  }
  const cue = s.incoming
    ? s.ball.z > s.z - 2.1
      ? "Hit!"
      : s.shot === "Drop" && s.z > 3.4
        ? "Move in"
        : s.shot === "Lob" && s.z < 4
          ? "Step back"
          : "Get ready"
    : "Recover";
  const call = s.phase === "serve" ? "Receive" : s.callTime ? s.call : cue;
  if (s.drill)
    return [
      call,
      s.target.short ? direction + " · BACK + SLICE" : "AIM " + direction,
    ];
  if (s.saving) return [call, "RESCUE"];
  if (s.armed) return [call, "DRIVE OR SAVE"];
  if (s.combo) return [call, s.combo.toUpperCase()];
  if (s.power === 3) return [call, "SMASH READY"];
  if (s.charge > 0.12)
    return [call, "CHARGE " + Math.floor(s.charge * 100) + "%"];
  return [call, count];
}

export function scoreboard(s, $) {
  const [a, b] = points(s);
  const text = (id, v) => {
    const el = $(id);
    if (el.textContent !== String(v)) el.textContent = v;
  };
  text("#homePoints", a);
  text("#awayPoints", b);
  text("#opponent", s.drill ? "Ball" : opponentFor(s).name);
  text("#homeLabel", s.drill ? "Hits" : "You");
  const drive = $("#drive");
  drive.hidden = !!s.drill;
  drive.disabled = s.drive < 100 || s.phase === "point";
  text("#slice", s.armed ? "Save" : "Slice");
  const timing = $("#timing");
  timing.hidden = s.phase !== "toss" || s.cpuServe;
  if (!timing.hidden)
    timing.style.setProperty("--toss", Math.min(s.timer / 0.54, 1) * 100 + "%");
  drive.style.setProperty("--drive", s.drive + "%");
  drive.setAttribute("aria-pressed", !!s.armed);
  text(
    "#drive",
    s.armed
      ? "Armed"
      : s.drive === 100
        ? "Drive · E"
        : "Drive " + s.drive + "%",
  );
  text(
    "#leagueName",
    s.duel
      ? "LIVE · TO 3"
      : s.drill
        ? "TRAINING"
        : s.venue
          ? opponentFor(s).court.toUpperCase()
          : s.stage
            ? "CUP " + s.stage + " / 3"
            : "QUICK PLAY",
  );
  const [call, note] = courtCue(s);
  text("#courtCall", call);
  text("#courtNote", note);
  text(
    "#score",
    a +
      " – " +
      b +
      " · " +
      (s.phase === "serve"
        ? s.cpuServe
          ? "Receive"
          : "Serve"
        : s.phase === "point"
          ? "Point"
          : "Rally " + s.rally),
  );
  text(
    "#jump",
    s.phase === "serve" && !s.cpuServe
      ? "Serve"
      : s.phase === "toss"
        ? "Hit"
        : s.armed
          ? "Drive"
          : s.power === 3
            ? "Smash"
            : "Hit",
  );
  text("#boost", s.cool > 0 ? s.cool.toFixed(1) : "Dash");
  $("#tennisHUD").style.setProperty("--star", (s.power / 3) * 100 + "%");
}
