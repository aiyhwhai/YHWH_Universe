// The passport panel (D7): places, arcade stamps, missions, finds and pilot
// levels, and Lowfold's Golden Bells. Loaded on first use; the rules are in
// passport.js and the bells' stamps in lowfold-bells.js.
import { esc, fmt, openPanel, woolIcon, t } from "./ui.js?v=d0ef7ad09166";
import { districts, destinations } from "./data.js?v=4c56041ea397";
import { sheep } from "../../src/save/catalog.js?v=e8ffea0d21b5";
import { bellStamps, bellsFound } from "./lowfold-bells.js?v=15a7b1ca1005";
import { passport, stampNames, missionNames, rates, xpOf, levelOf, mapStops, MAX_LEVEL, XP_PER_LEVEL, EGGS, CRYSTALS } from "./passport.js?v=6037c5cc49da";

// ---- The passport panel -------------------------------------------------------
export function passportPanel(save, { names = {} } = {}) {
  const p = passport(save);
  const stamp = (on, label, sub = "") =>
    `<div class="stamp${on ? " on" : ""}" role="listitem"><b aria-hidden="true">${on ? "★" : "☆"}</b><span>${esc(label)}${sub ? `<small>${sub}</small>` : ""}</span><span class="sr">${on ? t("stamped") : t("not yet")}</span></div>`;
  const stops = mapStops()
    .map((k) => stamp(save.flags.includes("visited-" + k), (districts[k] || destinations[k]).name))
    .join("");
  const arcade = Object.entries(stampNames)
    .map(([k, name]) => stamp(p.stamps.includes(k), name))
    .join("");
  const missions = Object.keys(missionNames)
    .map((k) => stamp(p.missions.includes(k), t(missionNames[k])))
    .join("");
  const pilots = sheep
    .filter((k) => xpOf(p, k) > 0 || k === save.pilot.sheep)
    .map((k) => {
      const xp = xpOf(p, k), level = levelOf(xp);
      const into = level === MAX_LEVEL ? XP_PER_LEVEL : xp % XP_PER_LEVEL;
      return `<span>${esc(names[k] || k)}</span><span>${t("Level {n}", { n: level })}</span><span class="progress" style="min-width:90px"><i style="width:${(100 * into) / XP_PER_LEVEL}%"></i></span>`;
    })
    .join("");
  const visited = mapStops().filter((k) => save.flags.includes("visited-" + k)).length;
  // Lowfold's Golden Bells: a stamp each, with the hint that says where it hangs.
  const rung = bellsFound(save);
  const bells = bellStamps.map((b, k) => stamp(rung.includes(k), t(b.name), esc(t(b.where)))).join("");
  const ringer = rung.length === bellStamps.length;
  return openPanel(
    t("Passport"),
    `<p>${t("Your travels, missions and finds. Missions, stamps, eggs and crystals from the classic game come home here, and every pilot keeps their level.")}</p>
     <div class="passportTop">
       <div><b>${visited}/${mapStops().length}</b><small>${t("Places")}</small></div>
       <div><b>${p.stamps.length}/12</b><small>${t("Arcade stamps")}</small></div>
       <div><b>${p.missions.length}/${Object.keys(missionNames).length}</b><small>${t("Missions")}</small></div>
       <div><b>${p.eggs.length}/${EGGS}</b><small>${t("Secret eggs")}</small></div>
       <div><b>${p.crystals.length}/${CRYSTALS}</b><small>${t("Sun crystals")}</small></div>
       <div><b>${rung.length}/${bellStamps.length}</b><small>${t("Golden Bells")}</small></div>
     </div>
     <h3>${t("Places")}</h3><div class="stamps" role="list">${stops}</div>
     <h3>${t("Golden Bells of Lowfold")}</h3>
     <p class="note">${ringer ? t("All ten found. You are Lowfold's bell-ringer, and your horn rings like a bell.") : t("Ten bells hang in the city at ground level, for a sheep on foot or a car to touch. They pay no Wool. Find all ten and you are Lowfold's bell-ringer.")}</p>
     <div class="stamps wide" role="list">${bells}</div>
     <h3>${t("Arcade stamps")}</h3><div class="stamps" role="list">${arcade}</div>
     <h3>${t("Missions")}</h3><div class="stamps" role="list">${missions}</div>
     <h3>${t("Pilot levels")}</h3><div class="events" style="grid-template-columns:1fr auto auto">${pilots}</div>
     <p class="note">${t("Each new mission pays {m} Wool, a stamp {s}, an egg or a crystal {e}, and a new pilot level {l} Wool times the level. Guests are paid on this device; signed in, finishes pay through the server instead.", { m: fmt(rates.mission), s: fmt(rates.stamp), e: fmt(rates.egg), l: fmt(rates.level) })} ${woolIcon}</p>
     <div class="row"><button type="button" class="primary" data-classic="missions">${t("Mission log")}</button><button type="button" data-classic="passport">${t("Arcade passport")}</button><button type="button" data-act="map">${t("Star map")}</button></div>`,
    { wide: true },
  );
}
