import { power } from "./wild.js?v=065088391fbe";
import { charm, element } from "./charms.js?v=77fbe68f92ee";
import { bench, duel, preview } from "./arena.js?v=67fc712f171d";
import { viewport } from "./music.js?v=a063d3f50b45";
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
} from "./models.js?v=d9f1f303d1fb";
import { wildTip, duelLine } from "./activity-coach.js?v=773c25ba4054";
import { rocketBall, landmark } from "./habitats.js?v=a525cc81514f";
import { cast } from "./rules.js?v=b2eb0fcd8fb8";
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
} from "./wild.js?v=065088391fbe";

export function stage() {
  const scene = new T.Scene();
  const sun = new T.DirectionalLight("#fff5d5", 2.4),
    rim = new T.DirectionalLight("#4eefff", 2.8);
  sun.position.set(-5, 9, 6);
  rim.position.set(3, 5, -4);
  scene.add(sun, rim, new T.HemisphereLight("#fff8ff", "#e8aaef", 1.77));
  return scene;
}
export function wildBattle(ctx) {
  const {
    session,
    hints,
    fast,
    index,
    skills,
    bag,
    ui,
    close,
    tone,
    earn,
    save,
    still,
  } = ctx;
  const pvp = !!session,
    match = pvp
      ? duel(session, { p: index, gear: bag.pilots[index].carry })
      : null;
  const s = pvp
    ? match.s
    : battle(index, skills, ctx.w, bag.pilots[index].carry, bag.balls);
  const w = s.w,
    team = pvp ? null : bench(s, bag);
  const models = new Map();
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
    if (!i) {
      model.carry(s.gear);
      models.set(index, model);
    } else if (pvp) model.carry(session.peer.gear);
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
    message = pvp
      ? "Same level · No captures"
      : "Weaken " + w.name + " to " + catchLine(s) + " HP or less.",
    finished = false;
  ui.innerHTML =
    '<div class="duelTop"></div><div class="hpPair"></div><div class="floatPair"></div><div class="duelDeck"><button data-act="tag" class="tagBtn" hidden></button><div role="status" id="battleText"></div><div class="moveList"></div></div><div class="battleSheet" hidden></div>';
  const list = ui.querySelector(".moveList"),
    status = ui.querySelector("#battleText");
  const head = ui.querySelector(".duelTop"),
    bars = ui.querySelector(".hpPair");
  const bar = (i, value, max, rival = false) => {
    const spec = power(i),
      palette = ["sun", "ice", "mint"][spec.type];
    return `<div class="vital ${palette}"><img alt="" src="img/${cast[i][2]}"><div><div class="hpName"><b>${cast[i][1]}</b><span>${element(spec.type)}${elements[spec.type]}</span></div>
   <div class="lifeRail" role="meter" aria-label="${cast[i][1]} HP" aria-valuenow="${value}" aria-valuemin="0" aria-valuemax="${max}"><span style="width:${(100 * value) / max}%;--life:${value <= 0.3 * max ? "#ff6794" : value <= 0.55 * max ? "#ffc448" : "#43f3ba"}"></span>${rival && !pvp ? "<em></em>" : ""}</div>
   <div class="healthNotes"><span>${value} / ${max} HP</span><span>${pvp ? "" : rival ? (chance(s) ? "Catch now" : "Catch ≤ " + catchLine(s)) : "Lv " + s.stats.level}</span></div></div></div>`;
  };
  const powerEffects = {
    stun: "Daze",
    drain: "Drain",
    shield: "Guard",
    echo: "Charge",
    slow: "Weaken",
    burst: "Burst",
  };
  const activity = () => (pvp ? "Duel · " + session.name : w.place);
  const hasBackup = !!team?.slots.size;
  const actionIcon = {
    tag: "turn",
    tap: "spark",
    power: ["bolt", "mist", "leaf"][s.special.type],
    rest: "guard",
    catch: "ball",
    play: "play",
    guide: "guide",
    leave: "back",
    retry: "turn",
    refill: "ball",
  };
  const move = (act, name, hint, disabled = false) => {
    const key = { tap: 1, power: 2, rest: 3, catch: 4 }[act];
    return `<button ${disabled ? "disabled" : ""} data-act="${act}">${charm(act === "power" ? ["bolt", "mist", "leaf"][s.special.type] : actionIcon[act])}<span>${name}${hint ? `<small>${hint}</small>` : ""}</span>${key ? `<kbd>${key}</kbd>` : ""}</button>`;
  };
  function render() {
    head.innerHTML = `<button data-act="leave">${charm("back")}Exit</button><span>${activity()}</span><button aria-label="Battle guide" data-act="info">${charm("guide")}</button>`;
    bars.innerHTML =
      bar(s.i, s.hp, s.max) +
      '<span class="versus">VS</span>' +
      bar(w.index, s.foe, w.health, true);
    if (finished) {
      const label = {
        caught: w.name + " joined your flock!",
        win: "Victory!",
        draw: "Draw!",
        lost: pvp
          ? session.name + " wins!"
          : "Out of HP. Your pilot has recovered.",
        fainted: w.name + " fainted. Try Soft bop next time.",
      };
      status.innerHTML =
        "<strong>" +
        label[s.result] +
        "</strong>" +
        (pvp
          ? "<span>Friendly duel · " +
            duelLine(s.result === "win", s.turn - 1) +
            "</span>"
          : wildTip(s)
            ? '<span class="coachTip">' + wildTip(s) + "</span>"
            : "");
      list.innerHTML =
        (pvp
          ? ""
          : s.result === "caught"
            ? move("play", "Play as " + w.name, "+35 XP · +12 credits")
            : move("retry", "Try again")) +
        (pvp ? "" : move("guide", "Field guide")) +
        move("leave", pvp ? "Return to world" : "Explore");
      return;
    }
    const rival = pvp ? null : intent(s),
      rate = pvp ? 0 : chance(s);
    const powerHit = !pvp && hints && preview(s, "power");
    const soft = !pvp && hints && preview(s, "tap");
    const flags = [
      s.bonus ? "Charged" : null,
      s.weak ? "Rival weakened" : null,
      s.armour ? "Rival guarded" : null,
      s.fury ? "Rival charged" : null,
    ]
      .filter(Boolean)
      .join(" · ");
    const turnText = pvp
      ? match.waiting()
        ? "Waiting for " + session.name
        : "Pick your move"
      : (rival.big ? "★ " : "") + rival.name + " next";
    status.innerHTML = `<b>Turn ${s.turn} · ${turnText}</b><span>${flags || message}</span>`;
    const cool = (n) => "Ready in " + n + (n === 1 ? " turn" : " turns");
    const sp = s.special;
    const powerText = powerHit?.ko
      ? "Knockout!"
      : (powerHit ? powerHit.damage + " HP · " : "") +
        (advantage(sp.type, w.type) ? "Strong" : powerEffects[sp.effect]);
    list.innerHTML =
      move(
        "tap",
        pvp ? "Star bop" : "Soft bop",
        pvp
          ? "Steady attack"
          : soft
            ? soft.damage + " HP · Safe"
            : "Leaves 1 HP",
      ) +
      move("power", sp.move, s.cool ? cool(s.cool) : powerText, s.cool) +
      move(
        "rest",
        !pvp && rate && intent(s).big ? "Brace & focus" : "Brace & heal",
        s.rest
          ? cool(s.rest)
          : "Block · +" +
              (pvp
                ? [0, 3].includes(s.gear[1])
                  ? 18
                  : 13
                : s.gear[1] === 3
                  ? 32
                  : s.gear[1]
                    ? 18
                    : 28) +
              " HP",
        s.rest,
      ) +
      (pvp
        ? ""
        : s.balls
          ? move(
              "catch",
              "Rocket Ball ×" + s.balls,
              rate
                ? s.focus
                  ? "Focused · 100%"
                  : rate + "% chance"
                : "Needs ≤ " + catchLine(s) + " HP",
              !rate,
            )
          : move("refill", "Refill balls", "End battle"));
    list.querySelector("[data-act=power]").title = effects[sp.effect];
    if (hasBackup) {
      const swap = ui.querySelector(".tagBtn");
      swap.hidden = false;
      swap.disabled = !!s.swapWait;
      swap.innerHTML =
        charm("turn") + (s.swapWait ? "Tag in " + s.swapWait : "Switch");
    }
    if (pvp && match.waiting())
      list.querySelectorAll("button").forEach((el) => (el.disabled = true));
  }
  const sheet = ui.querySelector(".battleSheet");
  function hideSheet() {
    sheet.hidden = true;
    sheet.replaceChildren();
    delete ui.dataset.sheet;
  }
  function popup(what) {
    if (action || finished) return;
    if (!sheet.hidden) {
      hideSheet();
      return;
    }
    const info = what === "info";
    sheet.innerHTML = `<section><button class="dismiss" data-act="dismiss" aria-label="Close">${charm("close")}</button><h2>${info ? "Battle guide" : "Switch pilot"}</h2>${info ? `<p><b>${s.special.move}</b> · ${pvp ? "Your signature has a two-turn cooldown." : effects[s.special.effect]}</p><p><b>${w.name}</b> · ${w.move}</p><p>Spark beats Mist, Mist beats Bloom and Bloom beats Spark.</p><p>${pvp ? "Choose at the same time. Moves resolve together. Each pilot starts at 100 HP. Highest HP wins after 24 turns. No captures." : "Soft bop leaves at least 1 HP. The mark on the rival’s health bar shows when to throw. At 10% or less you always catch it. Brace against a strong hit while the rival is in catch range to guarantee your next throw."}</p>` : `<p>Bring up to two reserves. Switching takes a turn and blocks most of the next hit.</p>${[...team.slots].map(([i, v]) => `<button data-act="swap-${i}" ${team.allowed(i) ? "" : "disabled"}><img src="img/${cast[i][2]}" alt=""><span>${cast[i][1]} · ${v.hp} HP<small>${elements[v.special.type]} · ${v.special.move}</small></span></button>`).join("")}`}</section>`;
    sheet.hidden = false;
    ui.dataset.sheet = what;
  }
  function animate(event) {
    action = event;
    since = performance.now();
    const change = event.act === "tag";
    if (change) {
      const a = actors[0];
      a.model.visible = false;
      if (!models.has(s.i)) {
        const m = sheep(a.m, cast[s.i][0], true);
        m.rotation.y = 0.56;
        m.carry(s.gear);
        models.set(s.i, m);
      }
      a.model = models.get(s.i);
      a.model.visible = true;
    }
    hideSheet();
    if (event.act === "catch") {
      bag.balls = s.balls;
      save();
    }
    if (!pvp && recordCatch(bag, s)) earn(35, 12, 1, 1, s.i);
    list.querySelectorAll("button").forEach((el) => (el.disabled = true));
    ui.querySelector(".tagBtn").hidden = true;
    status.textContent = change
      ? cast[s.i][1] + " takes the lead!"
      : event.act === "catch"
        ? "Rocket Ball away!"
        : event.act === "rest"
          ? "Brace & heal!"
          : event.act === "power"
            ? s.special.move + "!"
            : pvp
              ? "Star bop!"
              : "Soft bop!";
    tone(event.act === "catch" ? 950 : event.act === "rest" ? 680 : 490);
    const float = ui.querySelector(".floatPair");
    float.innerHTML = still
      ? ""
      : `<b>${event.heal ? "+" + event.heal : ""}${event.loss ? " −" + event.loss : ""}</b><b>${event.damage ? "−" + event.damage : event.stun ? "Dazed" : ""}</b>`;
  }
  function choose(act) {
    if (!act) return;
    if (act === "dismiss" || (!sheet.hidden && act === "leave"))
      return hideSheet();
    if (act === "leave") {
      close();
      return;
    }
    if (action) return;
    if (finished) {
      if (act === "play") close("select-" + w.index);
      if (act === "guide") close("guide");
      if (act === "retry") close("wild-" + (w.index - 8));
      return;
    }
    if (act === "info") return popup(act);
    if (act === "tag") {
      if (hasBackup && !s.swapWait) popup(act);
      return;
    }
    if (act.startsWith("swap-") && team) {
      const event = team.swap(+act.slice(5));
      if (event) animate(event);
      return;
    }
    if (!sheet.hidden) return;
    if (pvp) {
      match.submit(act);
      render();
      return;
    }
    if (act === "refill") return close("refill-" + (w.index - 8));
    if (ready(s, act)) animate(turn(s, act));
  }
  ui.onclick = (e) => {
    const btn = e.target.closest("[data-act]");
    if (btn) choose(btn.dataset.act);
    else if (e.target === sheet) hideSheet();
  };
  render();
  return {
    finished: () => finished || !!s.result,
    challenge: s,
    dispose() {
      scene.traverse((o) => {
        if (o.isInstancedMesh) o.dispose();
      });
    },
    key(k) {
      choose(
        {
          1: "tap",
          2: "power",
          3: "rest",
          4: "catch",
          t: "tag",
          escape: "leave",
        }[k],
      );
    },
    draw(renderer, dt, t) {
      elapsed += dt;
      if (pvp && !action && !finished) {
        const event = match.read();
        if (event) animate(event);
      }
      const aspect = viewport.width / viewport.height;
      const distance = aspect < 0.75 ? 1.98 : 2.99;
      const top = ui.querySelector(".hpPair").getBoundingClientRect().bottom;
      const deck = ui.querySelector(".duelDeck").offsetHeight;
      const room = Math.max(100, viewport.height - top - deck - 14);
      const height = Math.max(
        7.6,
        (distance * 2 + 4.4) / aspect,
        (5.15 * viewport.height) / room,
      );
      cam.top = height / 2;
      cam.bottom = -height / 2;
      cam.left = -cam.top * aspect;
      cam.right = cam.top * aspect;
      cam.updateProjectionMatrix();
      const bias =
        (0.5 *
          (ui.querySelector(".duelDeck").offsetHeight -
            ui.querySelector(".hpPair").getBoundingClientRect().bottom)) /
        viewport.height;
      const y = 1.6 - height * bias;
      cam.position.set(0, y + 4.7, 18);
      cam.lookAt(0, y, 0);
      const k = action
        ? Math.min(
            1,
            (performance.now() - since) /
              (still
                ? 130
                : (action.act === "catch" ? 1450 : 960) * (fast ? 0.52 : 1)),
          )
        : 0;
      const throwing = action?.act === "catch",
        swing = Math.sin(Math.PI * Math.min(1, k * 2)),
        counter = Math.sin(Math.PI * Math.max(0, k * 2 - 1));
      const cp = s.result === "caught" && (!action || k > 0.48);
      const escaped = throwing && s.result !== "caught" && k > 0.43 && k < 0.75;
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
          i && cp
            ? Math.max(0, 1 - (action ? k - 0.48 : 1) * 6)
            : i && escaped
              ? Math.abs(Math.cos(((k - 0.43) * Math.PI) / 0.32))
              : 1,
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
        const strong = k < 0.5 ? action.act === "power" : action.rival.big;
        orb.scale.setScalar(strong ? 1.38 : 0.85);
        orb.rotation.y = t * 3;
        orb.position.lerpVectors(
          actors[0].m.position,
          actors[1].m.position,
          1 - Math.abs(2 * k - 1),
        );
        orb.position.y = 1.6 + 0.47 * Math.sin(k * 2 * Math.PI);
        orb.rotation.z = k * 9;
      }
      sparkles.forEach((star, i) => {
        star.visible =
          cp ||
          (!still &&
            !!action &&
            ((k > 0.32 && k < 0.53 && action.damage > 0) ||
              (k > 0.79 && k < 0.99 && action.loss > 0) ||
              (action.heal && k < 0.45)));
        const source = (action?.heal && k < 0.45) || (!cp && k > 0.79) ? 0 : 1;
        const a = i * 2.4 + t;
        star.position.copy(actors[source].m.position);
        star.position.x += 1.67 * Math.sin(a);
        star.position.y = 1.73 + 1.53 * Math.cos(a);
        star.rotation.z = t + i;
      });
      if (action && k === 1) {
        ui.querySelector(".floatPair").replaceChildren();
        s.result = s.result || action.result || "";
        message = [
          pvp ? action.rival.name : "",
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
        if (!pvp && !finished && chance(s)) message += " · Catch now!";
        tone(s.result === "caught" ? 1330 : 330);
        action = null;
        render();
      }
      renderer.render(scene, cam);
    },
  };
}
