// Wild Flock and Flock Duel inside Fleecefall (E25).
//
// Wild Flock: four trails of three wild sheep each, then two longer trails of
// five with the ten newer wild sheep (fleecefall/src/pilots.js). Battles use
// the classic turn rules (src/wild.js): Bop, your sheep's Power, Brace and a
// Star ball throw once the rival is under its catch line. Your HP carries from one
// battle to the next, with a short breather between. A caught sheep joins
// your flock for good and can be worn as a pilot. Star balls are kept in the
// save (progress["wild-flock"].balls, as in the classic game); every trail
// you finish gives two back.
//
// Flock Duel: the classic simultaneous duel (src/arena.js) against a
// computer rival, both sides choosing at once. Any of the hundred pilots can
// fight: the classic twenty keep their classic powers, the eighty newer ones
// bring theirs (pilotPower).
import { wild, creature, battle, turn, chance, intent, ready, catchLine, power, elements, advantage, ballMax } from "../../src/wild.js?v=065088391fbe";
import { friendlyTeam, resolve } from "../../src/arena.js?v=b54300f69025";
import { sheep as sheepIds, wildFlock } from "../../src/save/catalog.js?v=60b0d54eee84";
import { sheep, group } from "./classic-sheep.js?v=0b225b89d506";
import { skyDome, starField } from "./engine.js?v=bf1f8d48d065";
import { stepBonuses } from "./steps.js?v=360c6fc33264";
import { sheepLooks } from "./models.js?v=792acada311a";
import { wildTier, duelTier } from "./play-events.js?v=daad42155dfe";
import { powers, wildLevels } from "./pilots.js?v=4cab84634d8c";
import { t, N_ } from "./strings.js?v=3503204c4125";

const css = `
#play .wildUi{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(14px + env(safe-area-inset-bottom));width:min(720px,96vw);pointer-events:auto;background:rgba(20,10,60,.82);border:2px solid rgba(255,255,255,.18);border-radius:18px;padding:12px 14px;color:#fff;font-size:14px}
#play .wildUi .side{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:8px}
#play .wildUi .who b{display:block;font-size:15px}
#play .wildUi .who small{opacity:.8}
#play .wildUi .hp{height:10px;border-radius:6px;background:rgba(255,255,255,.18);overflow:hidden;margin-top:4px;position:relative}
#play .wildUi .hp i{display:block;height:100%;background:linear-gradient(90deg,#7cf08a,#2fd6a0);transform-origin:left;transition:transform .35s}
#play .wildUi .hp.low i{background:linear-gradient(90deg,#ff6a3d,#ffb347)}
#play .wildUi .hp em{position:absolute;top:-2px;bottom:-2px;width:2px;background:#ffd23f}
#play .wildUi .line{min-height:20px;margin:6px 0;opacity:.95}
#play .wildUi .acts{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
#play .wildUi .acts button{min-height:52px;border-radius:12px;border:2px solid rgba(255,255,255,.3);background:#2a1a6a;color:#fff;font-weight:800;font-size:14px;line-height:1.15;padding:4px}
#play .wildUi .acts button small{display:block;font-weight:600;font-size:11px;opacity:.85}
#play .wildUi .acts button:disabled{opacity:.4}
#play .wildUi .acts button.power{background:linear-gradient(#ff6994,#dc1763)}
#play .wildUi .acts button.catch{background:linear-gradient(#ffd23f,#f39c12);color:#2a1640}
#play .wildUi .acts kbd{font-size:10px;opacity:.7;margin-right:4px}
@media (max-width:520px){#play .wildUi .acts{grid-template-columns:repeat(2,1fr)}}
`;

/** A wild sheep in the classic creature shape: the first twelve from src/wild.js, the ten newer ones from pilots.js. */
export function creatureOf(key) {
  if (creature[key]) return creature[key];
  const [level, stats] = wildLevels[key] || [];
  const look = sheepLooks[key];
  if (!level || !look) return null;
  const [type, move, effect] = powers[key];
  return { key, name: look.name, place: "", wool: look.wool, color: look.horn, look: look.ornament || "", type, move, effect, level, stats, index: sheepIds.indexOf(key), health: 52 + level * 9 };
}
/** A pilot's battle power: the classic table for the first twenty, pilots.js for the rest. */
export function pilotPower(key) {
  const i = sheepIds.indexOf(key);
  if (i >= 0 && i < 20) return power(i);
  const p = powers[key];
  return p ? { type: p[0], move: p[1], effect: p[2] } : power(0);
}
const nameOf = (key) => sheepLooks[key]?.name || creatureOf(key)?.name || key;
const elementName = [N_("Spark"), N_("Mist"), N_("Bloom")];
// Notes the classic rules return, marked for translation.
N_("Element bonus!");
N_("Broke free! Next throw is certain.");
N_("Perfect brace · next throw 100%");
const moveText = { tap: N_("Bop"), power: "", rest: N_("Brace"), catch: N_("Throw") };

/** The pilot's battle stats grow with the flock (one level per sheep caught)
 * and with pocket training steps (My activity), as in the classic game. */
export function pilotStats(save, boost = {}) {
  const level = Math.min(10, 1 + (save.pilot.flock?.length || 0));
  return {
    level,
    Life: 5 + Math.floor(level / 3) + (boost.Life || 0),
    Speed: 5 + Math.floor(level / 2) + (boost.Speed || 0),
    Accuracy: 5 + Math.floor(level / 3) + (boost.Accuracy || 0),
    sword: 0,
  };
}
/** A pilot's catalog index, for the classic battle state. Past the first
 * twenty the classic power table has no entry, so the game sets the power
 * itself (pilotPower). */
export const pilotIndex = (key) => Math.max(0, sheepIds.indexOf(key));

/** A computer duel rival's choice: power when ready, brace when low, else bop. */
export function duelChoice(me, them, round, random = Math.random) {
  if (!me.cool && (advantage(me.sp.type, them.sp.type) || random() < 0.6)) return 1;
  if (!me.rest && me.hp < 45 && random() < 0.7) return 2;
  return 0;
}

export async function create(api, start) {
  const { T, control } = api;
  const duel = !!start.duel;
  const foes = duel ? [] : start.foes.map(creatureOf);
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(46, 1, 0.1, 400);
  const sky = skyDome();
  sky.scale.setScalar(0.4);
  scene.add(sky, starField(api.phone ? 300 : 700, 300));
  scene.add(new T.HemisphereLight("#fff6ff", "#6e4ad8", 1.9));
  const sun = new T.DirectionalLight("#fff1dd", 2.6);
  sun.position.set(-4, 9, 6);
  scene.add(sun);
  const tint = start.tint || "#7ce08a";
  const ground = new T.Mesh(new T.CylinderGeometry(9, 7.5, 1.6, 48), new T.MeshStandardMaterial({ color: tint, roughness: 0.9 }));
  ground.position.y = -0.8;
  scene.add(ground);
  const rimMesh = new T.Mesh(new T.TorusGeometry(9, 0.18, 8, 64), new T.MeshStandardMaterial({ color: "#ffffff", emissive: "#ffffff", emissiveIntensity: 0.25 }));
  rimMesh.rotation.x = Math.PI / 2;
  scene.add(rimMesh);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const tuft = new T.Mesh(new T.SphereGeometry(0.5 + (i % 3) * 0.15, 12, 8), new T.MeshStandardMaterial({ color: i % 2 ? "#ffffff" : tint }));
    tuft.position.set(Math.cos(a) * 7.6, 0.1, Math.sin(a) * 7.6 - 0.5);
    scene.add(tuft);
  }
  const mine = group(scene);
  mine.position.set(-2.6, 0, 0.6);
  mine.rotation.y = Math.PI / 2 - 0.35;
  const theirs = group(scene);
  theirs.position.set(2.6, 0, -0.2);
  theirs.rotation.y = -Math.PI / 2 + 0.35;
  mine.scale.setScalar(0.62);
  theirs.scale.setScalar(0.62);
  const me = sheep(mine, api.pilot || "god", true);
  let foeModel = null;
  const showFoe = (key) => {
    if (foeModel) theirs.remove(foeModel);
    foeModel = sheep(theirs, key, true);
  };
  camera.position.set(0, 3.2, 10.5);
  camera.lookAt(0, 0.4, 0);
  api.show(scene, camera, { classic: true });

  const ui = document.createElement("div");
  ui.className = "wildUi";
  const style = document.createElement("style");
  style.textContent = css;
  document.getElementById("play").append(style, ui);
  ui.addEventListener("click", (e) => {
    const b = e.target.closest("[data-act]");
    if (b && !b.disabled) act(b.dataset.act);
  });

  const stats = pilotStats(api.save, stepBonuses(api.pilot));
  const myIndex = pilotIndex(api.pilot);
  let balls = duel ? 0 : Math.max(0, Math.min(ballMax, api.progress().balls ?? ballMax));
  let k = 0;
  let s = null;
  let team = null;
  let round = 0;
  let line = "";
  let busy = 0;
  let over = false;
  const caught = [];
  const beaten = [];
  let lunge = { who: 0, t: 0 };
  const myName = nameOf(api.pilot);

  function next() {
    const w = foes[k];
    const hp = s ? s.hp : null;
    s = battle(myIndex, stats, w, [0, 0], balls);
    s.special = pilotPower(api.pilot);
    if (hp !== null) s.hp = Math.min(s.max, hp + Math.round(s.max * 0.25));
    showFoe(w.key);
    line = t("A wild {name} appears! {element} type, level {n}.", { name: nameOf(w.key), element: t(elementName[w.type]), n: w.level });
    draw();
  }
  if (duel) {
    const pool = sheepIds.filter((x) => x !== api.pilot);
    const rivalKey = start.rival || pool[Math.floor(Math.random() * pool.length)];
    team = friendlyTeam({ p: myIndex, gear: [0, 0] }, { p: pilotIndex(rivalKey), gear: [0, 0] });
    team[0].sp = pilotPower(api.pilot);
    team[1].sp = pilotPower(rivalKey);
    team.rival = rivalKey;
    showFoe(rivalKey);
    line = t("{name} challenges you to a Flock Duel.", { name: nameOf(rivalKey) });
    draw();
  } else next();

  function bar(v, max, mark) {
    const k = Math.max(0, v / max);
    return `<div class="hp${k < 0.3 ? " low" : ""}"><i style="transform:scaleX(${k})"></i>${mark ? `<em style="left:${(mark / max) * 100}%"></em>` : ""}</div>`;
  }
  function button(id, label, sub, on, cls = "") {
    const n = { tap: 1, power: 2, rest: 3, catch: 4 }[id];
    return `<button type="button" data-act="${id}" class="${cls}"${on ? "" : " disabled"}><kbd>${n}</kbd>${api.esc(label)}${sub ? `<small>${api.esc(sub)}</small>` : ""}</button>`;
  }
  function draw() {
    if (duel) {
      const [a, b] = team;
      ui.innerHTML = `<div class="side"><div class="who"><b>${api.esc(myName)}</b><small>${t(elementName[a.sp.type])} · ${Math.round(a.hp)} HP</small>${bar(a.hp, 100)}</div><div class="who"><b>${api.esc(nameOf(team.rival))}</b><small>${t(elementName[b.sp.type])} · ${Math.round(b.hp)} HP</small>${bar(b.hp, 100)}</div></div>
        <div class="line">${api.esc(line)}</div>
        <div class="acts">${button("tap", t("Bop"), t("16 damage"), !over && !busy)}${button("power", a.sp.move, a.cool ? t("Ready in {n}", { n: a.cool }) : t("Power move"), !over && !busy && !a.cool, "power")}${button("rest", t("Brace"), a.rest ? t("Ready in {n}", { n: a.rest }) : t("Block and heal"), !over && !busy && !a.rest)}</div>`;
      return;
    }
    const w = s.w;
    const foeIntent = intent(s);
    const c = chance(s);
    ui.innerHTML = `<div class="side"><div class="who"><b>${api.esc(myName)}</b><small>${t(elementName[s.special.type])} · ${s.hp}/${s.max} HP</small>${bar(s.hp, s.max)}</div><div class="who"><b>${api.esc(nameOf(w.key))} · ${t("Lv {n}", { n: w.level })}</b><small>${t(elementName[w.type])} · ${s.foe}/${w.health} HP · ${t("Next: {move} ({n})", { move: foeIntent.name, n: foeIntent.damage })}</small>${bar(s.foe, w.health, catchLine(s))}</div></div>
      <div class="line">${api.esc(line)}</div>
      <div class="acts">${button("tap", t("Bop"), t("Never knocks out"), !over && !busy && ready(s, "tap"))}${button("power", s.special.move, s.cool ? t("Ready in {n}", { n: s.cool }) : advantage(s.special.type, w.type) ? t("Element bonus") : t("Power move"), !over && !busy && ready(s, "power"), "power")}${button("rest", t("Brace"), s.rest ? t("Ready in {n}", { n: s.rest }) : t("Block and heal"), !over && !busy && ready(s, "rest"))}${button("catch", t("Throw ({n})", { n: s.balls }), c ? t("{n}% chance", { n: c }) : t("Wear it under the gold line"), !over && !busy && ready(s, "catch"), "catch")}</div>`;
  }

  function act(id) {
    if (over || busy) return;
    if (duel) return duelAct(id);
    if (!ready(s, id)) return;
    const out = turn(s, id);
    if (!out) return;
    balls = s.balls;
    lunge = { who: id === "rest" || id === "catch" ? 0 : 1, t: 0.5 };
    api.sfx(id === "catch" ? "gate" : id === "rest" ? "tick" : "hit");
    const parts = [];
    if (id === "catch") parts.push(s.result === "caught" ? t("Caught {name}!", { name: nameOf(s.w.key) }) : t(out.note || "Broke free! Next throw is certain."));
    else if (id === "rest") parts.push(t("You brace and heal {n}.", { n: out.heal }));
    else parts.push(t("{move} hits for {n}.", { move: id === "power" ? s.special.move : t("Bop"), n: out.damage }) + (out.note ? " " + t(out.note) : ""));
    if (!s.result && !out.stun) parts.push(t("{name} uses {move}: you lose {n}.", { name: nameOf(s.w.key), move: out.rival.name, n: out.loss }));
    else if (out.stun) parts.push(t("{name} is dazed.", { name: nameOf(s.w.key) }));
    line = parts.join(" ");
    busy = 0.6;
    if (s.result) settle();
    draw();
  }

  function settle() {
    const w = s.w;
    if (s.result === "caught") {
      caught.push(w.key);
      befriend(w.key);
      api.sfx("win");
    } else if (s.result === "fainted") {
      beaten.push(w.key);
      api.sfx("win");
      line += " " + t("{name} is knocked out and wanders home.", { name: nameOf(w.key) });
    } else {
      api.sfx("miss");
      // The element that beats this rival (Spark beats Mist, Mist beats Bloom, Bloom beats Spark).
      const counter = t(elementName[(w.type + 2) % 3]);
      line = t("Out of HP. {foe} sheep lose to {counter}: try a {counter} pilot.", { foe: t(elementName[w.type]), counter });
      return end();
    }
    if (++k >= foes.length) return end();
    setTimeout(() => !over && next(), 1300);
  }

  function befriend(key) {
    const flock = api.save.pilot.flock;
    const fresh = !flock.includes(key);
    if (fresh) {
      flock.push(key);
      api.save.pilot.flock = wildFlock.filter((x) => flock.includes(x));
    }
    line = fresh ? t("Caught {name}! It joins your flock and wardrobe.", { name: nameOf(key) }) : t("Caught {name} again. It is already in your flock.", { name: nameOf(key) });
    api.progress((p) => ({ ...p, balls }));
  }

  function duelAct(id) {
    const a = team[0];
    const move = { tap: 0, power: 1, rest: 2 }[id];
    if (move === 1 && a.cool) return;
    if (move === 2 && a.rest) return;
    const theirMove = duelChoice(team[1], a, round);
    const r = resolve(team, [move, theirMove], ++round);
    if (!r) return;
    lunge = { who: 1, t: 0.5 };
    api.sfx(id === "rest" ? "tick" : "hit");
    line = t("You: {act}. {name}: {move}. You lose {n}, they lose {m}.", { act: id === "power" ? a.sp.move : t(moveText[id]), name: nameOf(team.rival), move: r.rival.name === "Bop" ? t("Bop") : r.rival.name === "Brace" ? t("Brace") : r.rival.name, n: r.loss, m: r.damage });
    busy = 0.5;
    if (r.result) {
      line += " " + (r.result === "win" ? t("You win the duel!") : r.result === "draw" ? t("A draw.") : t("Rest when their Power is ready, then strike back."));
      api.sfx(r.result === "win" ? "win" : "miss");
      team.result = r.result;
      end();
    }
    draw();
  }

  function end() {
    over = true;
    draw();
    setTimeout(() => {
      if (duel) {
        const hp = Math.round(team[0].hp);
        return api.finish({
          tier: duelTier(team.result, hp),
          score: hp,
          headline: team.result === "win" ? t("Duel won · {n} HP left", { n: hp }) : team.result === "draw" ? t("A draw") : t("Duel lost"),
          targets: t("Win for bronze, with 40 HP left for silver, 70 HP for gold."),
          lines: [[t("Rounds"), String(round)], [t("HP left"), String(hp)]],
        });
      }
      const won = caught.length + beaten.length;
      if (won === foes.length) {
        balls = Math.min(ballMax, balls + 2);
        api.progress((p) => ({ ...p, balls }));
      }
      api.finish({
        tier: wildTier(won, foes.length, caught.length),
        score: won * 100 + caught.length * 10,
        headline: t("{n} of {m} battles won · {c} caught", { n: won, m: foes.length, c: caught.length }),
        targets: foes.length === 5 ? t("Win all five for bronze, catch one for silver, all five for gold.") : t("Win all three for bronze, catch one for silver, all three for gold."),
        lines: [
          [t("Caught"), caught.map(nameOf).join(", ") || "–"],
          [t("Knocked out"), beaten.map(nameOf).join(", ") || "–"],
          [t("Star balls left"), String(balls)],
          [t("Flock"), api.save.pilot.flock.length + "/" + wildFlock.length],
        ],
      });
    }, 1400);
  }

  return {
    help: [
      [t("1 or A"), t("Bop: steady damage that never knocks out")],
      [t("2 or B"), t("Power move: strong, with your element's effect; rests two turns")],
      [t("3 or X"), t("Brace: block most of the hit and heal")],
      [t("4 or Y"), t("Throw a Star ball once the rival is under the gold line")],
      [t("Elements"), t("Spark beats Mist, Mist beats Bloom, Bloom beats Spark")],
    ],
    pad: [],
    info: () => (duel ? { round, hp: team[0].hp, foe: team[1].hp, over } : { k, hp: s.hp, foe: s.foe, balls, caught: caught.length, over }),
    act,
    update(dt, now) {
      const size = api.renderer.getSize(new T.Vector2());
      camera.aspect = size.x / size.y;
      camera.position.z = camera.aspect < 0.8 ? 15 : 10.5;
      camera.lookAt(0, camera.aspect < 0.8 ? -0.6 : 0.4, 0);
      if (busy > 0 && (busy -= dt) <= 0) (busy = 0), draw();
      const keys = [["Digit1", 0, "tap"], ["Digit2", 1, "power"], ["Digit3", 2, "rest"], ["Digit4", 3, "catch"]];
      for (const [code, pad, id] of keys) if (control.pressed([code, "Numpad" + code.slice(-1)], [pad])) act(id);
      const time = now / 1000;
      me.animate?.(time, false, 0);
      foeModel?.animate?.(time + 1, false, 0);
      if (lunge.t > 0) lunge.t = Math.max(0, lunge.t - dt);
      const kx = Math.sin((1 - lunge.t / 0.5) * Math.PI) * (lunge.t > 0 ? 1.1 : 0);
      mine.position.x = -2.6 + (lunge.who === 1 ? kx : 0);
      theirs.position.x = 2.6 - (lunge.who === 2 ? kx : 0);
      theirs.position.y = 0.05 * Math.sin(time * 3);
      sky.position.copy(camera.position);
      if (duel) {
        api.stats([[t("Round"), String(round)], [t("HP"), String(Math.round(team[0].hp))]]);
      } else {
        api.stats([
          [t("Battle"), Math.min(foes.length, k + 1) + "/" + foes.length],
          [t("Star balls"), String(balls)],
          [t("Caught"), String(caught.length)],
        ]);
      }
    },
    dispose() {
      ui.remove();
      style.remove();
    },
  };
}
