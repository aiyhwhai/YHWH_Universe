import {
  T,
  ball,
  cyl,
  ring,
  star,
  group,
  sheep,
  batch,
  white,
  gold,
} from "./models.js?v=4aa1b6a19dae";
import { rocketBall, landmark } from "./habitats.js?v=829213b9be9e";
import { cast } from "./rules.js?v=25031d1589b5";
import {
  battle,
  turn,
  chance,
  catchLine,
  ready,
  recordCatch,
  elements,
  effects,
  intent,
  advantage,
} from "./wild.js?v=05e3235bd6a3";

export function stage() {
  const scene = new T.Scene();
  const sun = new T.DirectionalLight("#fff5d5", 2.4),
    rim = new T.DirectionalLight("#4eefff", 2.8);
  sun.position.set(-5, 9, 6);
  rim.position.set(3, 5, -4);
  scene.add(sun, rim, new T.HemisphereLight("#fff8ff", "#e8aaef", 1.77));
  return scene;
}
const hp = (name, type, n, max) =>
  '<div class="hpCard"><b>' +
  name +
  "</b><small>" +
  elements[type] +
  '</small><meter min="0" max="' +
  max +
  '" value="' +
  n +
  '" low="' +
  max * 0.31 +
  '" high="' +
  max * 0.56 +
  '" optimum="' +
  max +
  '"></meter><span>' +
  n +
  " / " +
  max +
  " HP</span></div>";
export function wildBattle(ctx) {
  const { w, index, skills, bag, ui, close, tone, earn, save, still } = ctx;
  const s = battle(index, skills, w, bag.pilots[index].carry, bag.balls);
  const scene = stage(),
    cam = new T.OrthographicCamera(-6, 6, 4, -4, 0.1, 80);
  const actors = [index, w.index].map((id, i) => {
    const m = group(scene);
    const pad = group(m);
    cyl(pad, "#6641c9", 0, -0.55, 0, 2.1, 1.08, 0.56);
    cyl(pad, i ? w.wool : "#73f0fa", 0, 0, 0, 2.08, 0.17, 2.1);
    ring(pad, gold, 0, 0.09, 0, 1.91, 0.068).rotation.x = Math.PI / 2;
    ring(pad, white, 0, 0.09, 0, 1.47, 0.038).rotation.x = Math.PI / 2;
    ball(
      pad,
      new T.MeshBasicMaterial({
        transparent: true,
        opacity: 0.32,
        color: "#30165c",
      }),
      0,
      0.117,
      0,
      1.01,
      0.021,
      0.64,
    );
    const model = sheep(m, cast[id][0], true);
    model.rotation.y = i ? -0.56 : 0.56;
    if (!i) model.carry(s.gear);
    batch(pad);
    return { m, model };
  });
  const vista = group(scene);
  for (let i = 0; i < 14; i++) {
    const k = i % 2 ? -1 : 1,
      x = k * (3.9 + i * 0.47),
      y = -2 + 0.7 * Math.sin(i * 7),
      z = -6 - i * 0.2;
    ball(vista, i % 2 ? w.wool : "#fff3ff", x, y, z, 1.87, 1.45, 2);
    if (i % 3 === 0)
      landmark(
        vista,
        ["flame", "moon", "bud"][w.type],
        x,
        y === 0 ? 0 : z,
        0.75,
      );
  }
  batch(vista);
  const rocket = rocketBall(scene),
    orb = star(scene, 0, 0, 0, 0.551, "!#ffee67"),
    sparkles = Array.from({ length: 14 }, (_, k) =>
      star(scene, 0, 0, 0, 0.143, k % 2 ? "!#fffbd9" : gold),
    );
  let elapsed = 0,
    action = null,
    since = 0,
    message = "Weaken " + w.name + " to " + catchLine(s) + " HP or less.",
    finished = false;
  ui.innerHTML =
    '<div class="duelTop"><button data-act="leave">‹ Exit</button><span>Wild encounter · ' +
    w.place +
    '</span></div><div class="hpPair"></div><div class="duelDeck"><div role="status" id="battleText"></div><div class="moveList"></div></div>';
  const list = ui.querySelector(".moveList"),
    status = ui.querySelector("#battleText");
  function button(act, title, hint = "", disabled = false) {
    return (
      "<button " +
      (disabled ? "disabled" : "") +
      ' data-act="' +
      act +
      '">' +
      title +
      (hint ? "<small>" + hint + "</small>" : "") +
      "</button>"
    );
  }
  function render() {
    ui.querySelector(".hpPair").innerHTML =
      hp(cast[index][1], s.special.type, s.hp, s.max) +
      hp(w.name, w.type, s.foe, w.health);
    if (finished) {
      status.innerHTML =
        "<strong>" +
        (s.result === "caught"
          ? w.name + " joined your flock!"
          : s.result === "fainted"
            ? w.name + " fainted. Try Soft bop next time."
            : "Out of HP. Your pilot has recovered.") +
        "</strong>";
      list.innerHTML =
        (s.result === "caught"
          ? button("play", "Play as " + w.name, "+35 XP · +12 credits")
          : button("retry", "Try again")) +
        button("guide", "Field guide") +
        button("leave", "Explore");
      return;
    }
    const attack = intent(s),
      rate = chance(s);
    status.innerHTML =
      "<b>Turn " +
      s.turn +
      " · " +
      (attack.big ? "★ " : "") +
      attack.name +
      " next</b><span>" +
      message +
      "</span>";
    const sp = s.special;
    list.innerHTML =
      button("tap", "Soft bop", "Leaves at least 1 HP") +
      button(
        "power",
        sp.move,
        s.cool
          ? "Ready in " + s.cool + (s.cool === 1 ? " turn" : " turns")
          : (advantage(sp.type, w.type) ? "Strong · " : "") +
              ["Stun", "Drain", "Guard", "Burst", "Power up", "Weaken"][
                ["stun", "drain", "shield", "burst", "echo", "slow"].indexOf(
                  sp.effect,
                )
              ],
        s.cool,
      ) +
      button(
        "rest",
        "Brace & heal",
        s.rest
          ? "Ready in " + s.rest + " turns"
          : "Block · +" + (s.gear[1] === 0 ? 28 : 18) + " HP",
        s.rest,
      ) +
      (s.balls
        ? button(
            "catch",
            "Rocket Ball ×" + s.balls,
            rate ? rate + "% chance" : "Needs ≤ " + catchLine(s) + " HP",
            !rate,
          )
        : button("refill", "Refill balls", "End this battle"));
    list.querySelector("[data-act=power]").title = effects[sp.effect];
  }
  function choose(act) {
    if (act === "leave") {
      close();
      return;
    }
    if (action) return;
    if (act === "refill") return close("refill-" + (w.index - 8));
    if (finished) {
      if (act === "play") close("select-" + w.index);
      else if (act === "guide") close("guide");
      else if (act === "retry") close("wild-" + (w.index - 8));
      return;
    }
    if (!ready(s, act)) return;
    action = turn(s, act);
    since = performance.now();
    if (act === "catch") {
      bag.balls = s.balls;
      save();
    }
    if (recordCatch(bag, s)) earn(35, 12, 1, 1);
    list.querySelectorAll("button").forEach((el) => (el.disabled = true));
    status.textContent =
      act === "catch"
        ? "Rocket Ball away!"
        : act === "rest"
          ? "Brace & heal!"
          : act === "power"
            ? s.special.move + "!"
            : "Soft bop!";
    tone(act === "catch" ? 950 : act === "rest" ? 680 : 490);
  }
  ui.onclick = (e) => {
    const a = e.target.closest("[data-act]");
    if (a) choose(a.dataset.act);
  };
  render();
  return {
    dispose() {
      scene.traverse((o) => {
        if (o.isInstancedMesh) o.dispose();
      });
    },
    key(k) {
      choose(
        { 1: "tap", 2: "power", 3: "rest", 4: "catch", escape: "leave" }[k],
      );
    },
    draw(renderer, dt, t) {
      elapsed += dt;
      const aspect = innerWidth / innerHeight;
      const distance = aspect < 0.75 ? 1.98 : 2.99;
      const height = Math.max(7.7, (distance * 2 + 4.4) / aspect);
      cam.top = height / 2;
      cam.bottom = -height / 2;
      cam.left = -cam.top * aspect;
      cam.right = cam.top * aspect;
      cam.updateProjectionMatrix();
      const bias =
        (0.5 *
          (ui.querySelector(".duelDeck").offsetHeight -
            ui.querySelector(".hpPair").getBoundingClientRect().bottom)) /
        innerHeight;
      const y = 1.6 - height * bias;
      cam.position.set(0, y + 4.7, 18);
      cam.lookAt(0, y, 0);
      const k = action
        ? Math.min(
            1,
            (performance.now() - since) /
              (still ? 160 : action.act === "catch" ? 1550 : 1040),
          )
        : 0;
      const throwing = action?.act === "catch",
        swing = Math.sin(Math.PI * Math.min(1, k * 2)),
        counter = Math.sin(Math.PI * Math.max(0, k * 2 - 1));
      const cp = s.result === "caught" && (!action || k > 0.48);
      actors.forEach(({ m, model }, i) => {
        m.position.set(
          i ? distance : -distance,
          0,
          (i ? -1 : 1) * (aspect < 0.75 ? 2.54 : 1.55),
        );
        model.position.y = 1 + 0.051 * Math.sin(t * 3 + i);
        model.position.x = still ? 0 : i ? -0.48 * counter : 0.51 * swing;
        model.rotation.z = still ? 0 : i ? -0.14 * swing : 0.18 * counter;
        model.animate(t, !!(i ? counter : swing));
        model.scale.setScalar(
          i && cp ? Math.max(0, 1 - (action ? k - 0.48 : 1) * 6) : 1,
        );
      });
      rocket.visible = throwing || cp;
      if (rocket.visible) {
        const u = still || !action ? 1 : Math.min(1, k * 2.08);
        rocket.position.lerpVectors(
          actors[0].m.position,
          actors[1].m.position,
          u,
        );
        rocket.position.y = 1.44 + Math.sin(u * Math.PI) * 2.21;
        rocket.rotation.z =
          (u - 1) * Math.PI * 2 + (still ? 0 : 0.24 * Math.sin(k * 32));
        rocket.scale.setScalar(cp ? 1.73 : 1);
      }
      orb.visible =
        !!action &&
        !throwing &&
        !still &&
        !(k < 0.5 && action.act === "rest") &&
        !(k >= 0.5 && (action.stun || s.result));
      if (orb.visible) {
        orb.position.lerpVectors(
          actors[0].m.position,
          actors[1].m.position,
          1 - Math.abs(2 * k - 1),
        );
        orb.position.y = 1.6 + 0.47 * Math.sin(k * 2 * Math.PI);
        orb.rotation.z = k * 9;
      }
      sparkles.forEach((star, i) => {
        star.visible = cp || (!!action && !still && k > 0.31 && k < 0.54);
        const a = i * 2.4 + t;
        star.position.copy(actors[1].m.position);
        star.position.x += 1.67 * Math.sin(a);
        star.position.y = 1.73 + 1.53 * Math.cos(a);
        star.rotation.z = t + i;
      });
      if (action && k === 1) {
        message = [
          action.damage ? "−" + action.damage + " rival HP" : "",
          action.heal ? "+" + action.heal + " HP" : "",
          action.stun
            ? "Stunned"
            : action.loss
              ? "−" + action.loss + " HP"
              : "",
          action.note,
        ]
          .filter(Boolean)
          .join(" · ");
        finished = !!s.result;
        if (!finished && chance(s)) message += " · Catch now!";
        tone(s.result === "caught" ? 1330 : 330);
        action = null;
        render();
      }
      renderer.render(scene, cam);
    },
  };
}
