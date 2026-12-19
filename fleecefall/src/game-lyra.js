// Lyra's Lantern rebuilt inside Fleecefall (E11).
//
// The classic shrine (src/shrine.js) and its chapter scene (src/lyra.js): four
// chapters, each a hub with three chambers holding a seal (the stone-rolling
// tiles, the chime melody and the guardian room) and the Crown guardian behind
// them. Seals are kept between tries, as in the classic game, in the save's
// progress for Lyra's Lantern. A cleared chapter is the medal: bronze, silver
// with half your hearts left, gold with nearly all of them.
import { lyra } from "../../src/lyra.js?v=fe6a7c0013f0";
import { realms } from "../../src/campaign.js?v=f7ef59c5cd2b";
import { viewport } from "../../src/music.js?v=a063d3f50b45";
import { lyraTier } from "./play-events.js?v=07c587f404ad";
import { t } from "./strings.js?v=e1ea479dd7dc";

const CSS = `
#play .lyraUi{position:absolute;inset:0;pointer-events:none}
#play .lyraUi .templeBar,#play .lyraUi .templeEnd{display:none!important}
#play .lyraUi .templeTargets button,#play .lyraUi .templeControls button{pointer-events:auto}
#play .lyraUi .templeTargets button{position:absolute;transform:translate(-50%,-50%);background:#160e45ed;border:2px solid #aa90f5;border-radius:20px;color:#fff;font-weight:800;padding:0 11px;min-height:34px}
#play .lyraUi .templeTargets button.lit{background:#087775}
#play .lyraUi #templeTip{position:absolute;top:calc(64px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);background:#160e45ed;border:1px solid #aa90f5;border-radius:20px;color:#fff2b0;font-weight:800;padding:6px 14px;max-width:92vw;text-align:center}
#play .lyraUi #templeTip:empty{display:none}
#play .lyraUi .templeControls{position:absolute;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));display:flex;gap:6px;padding:6px;border-radius:50px;background:#160e45ed}
#play .lyraUi .templeControls button{width:63px;height:63px;border-radius:50%;border:0;background:#523b98;color:#fff;font-weight:800;touch-action:none}
#play .lyraUi .templeControls [data-cmd="fire"]{background:linear-gradient(#ff6994,#dc1763)}
#play .lyraUi .templeControls [data-cmd="tool"]{background:#077c82}
#play .lyraUi:not(.touch) .templeControls{display:none}
`;

/** The classic temple record from Fleecefall's save, and back. */
export function templeFrom(progress, level) {
  const ch = Array.isArray(progress?.chapters) ? progress.chapters : [];
  const stages = [0, 1, 2, 3].map((i) => ({ won: ch[i]?.won === true, keys: Array.isArray(ch[i]?.keys) ? [...ch[i].keys] : [] }));
  return { won: stages[0].won, keys: [...stages[0].keys], stages, selected: level };
}
export function chaptersFrom(temple) {
  return [0, 1, 2, 3].map((i) => {
    const c = i ? temple.stages[i] : temple;
    return { won: c.won === true, keys: [...new Set(c.keys)].filter((k) => [1, 2, 3].includes(k)).sort() };
  });
}

export async function create(api, start) {
  const { control } = api;
  if (!document.getElementById("lyraStyle")) {
    const st = document.createElement("style");
    st.id = "lyraStyle";
    st.textContent = CSS;
    document.head.append(st);
  }
  const level = start.chapter;
  const temple = templeFrom(api.progress(), level);
  let raw = null;
  try {
    raw = JSON.parse(localStorage.getItem("odyssey") || "null")?.bag ?? null;
  } catch {}
  const carry = Array.isArray(raw?.pilots?.[0]?.carry) ? raw.pilots[0].carry : [0, 0];
  const bag = { temple, pilots: [{ carry }], blades: Array.isArray(raw?.blades) ? [...raw.blades] : [1, 0, 0, 0, 0, 0] };
  const host = document.createElement("div");
  host.className = "lyraUi" + (control.touch ? " touch" : "");
  document.getElementById("play").append(host);
  let leaving = false;
  const game = lyra({
    index: 0,
    skills: { Guard: 1, Life: 5, Speed: 5, sword: 1 },
    bag,
    ui: host,
    close: () => (leaving = true),
    tone: () => {},
    earn: () => {},
    save: () => api.progress((p) => ({ ...p, chapters: chaptersFrom(temple) })),
    axes: () => {
      const m = control.move;
      const x = (control.held(["KeyD", "ArrowRight"]) ? 1 : 0) - (control.held(["KeyA", "ArrowLeft"]) ? 1 : 0) || (Math.abs(m.x) > 0.15 ? m.x : 0);
      const z = (control.held(["KeyS", "ArrowDown"]) ? 1 : 0) - (control.held(["KeyW", "ArrowUp"]) ? 1 : 0) || (Math.abs(m.y) > 0.15 && control.device !== "keyboard" ? -m.y : 0);
      return [x, z, control.held(["Space"], [0])];
    },
    still: api.reducedMotion,
    session: null,
  });
  const proxy = {
    shown: false,
    render(scene, camera) {
      if (!proxy.shown) {
        // A night-sky gradient behind the floating shrine.
        const c = document.createElement("canvas");
        c.width = 4;
        c.height = 256;
        const g = c.getContext("2d");
        const grad = g.createLinearGradient(0, 0, 0, 256);
        grad.addColorStop(0, "#0b0630");
        grad.addColorStop(0.55, "#2b1a6a");
        grad.addColorStop(1, realms[level].color);
        g.fillStyle = grad;
        g.fillRect(0, 0, 4, 256);
        const tex = new api.T.CanvasTexture(c);
        tex.colorSpace = api.T.SRGBColorSpace;
        scene.background = tex;
        api.show(scene, camera, { classic: true });
        proxy.shown = true;
      }
    },
  };
  const bar = () => host.querySelector(".templeBar");
  const hearts = () => {
    const m = /(\d+)\/(\d+)/.exec(bar()?.querySelector("strong")?.textContent || "");
    return m ? [Number(m[1]), Number(m[2])] : [0, 0];
  };
  let clock = 0;
  let done = false;
  const seals0 = temple.keys.length;
  api.title(t("Lyra's Lantern"), realms[level].name);
  const self = {
    help: [
      [t("WASD or arrows"), t("Walk")],
      [t("Space"), t("Cast; hold to keep casting")],
      [t("Shift"), t("Roll out of the way")],
      [t("E"), t("Use your tool")],
      [t("Q"), t("Nova: a burst all around you")],
      [t("Click a name"), t("Walk to that pad, chime or door")],
    ],
    pad: [],
    info: () => ({ room: Number(host.dataset.room), chapter: Number(host.dataset.chapter), hearts: hearts(), seals: chaptersFrom(temple)[level].keys.length, done }),
    update(dt, now) {
      viewport.width = innerWidth;
      viewport.height = innerHeight;
      clock += dt;
      if (control.pressed(["Space"], [0])) game.key(" ");
      if (control.pressed(["ShiftLeft", "ShiftRight"], [1])) game.key("shift");
      if (control.pressed(["KeyE"], [2])) game.key("e");
      if (control.pressed(["KeyQ"], [3])) game.key("q");
      game.draw(proxy, done ? 0 : dt, now);
      const [hp, max] = hearts();
      const b = bar();
      api.stats([
        [t("Room"), b?.querySelector("b")?.textContent || ""],
        [t("Seals"), chaptersFrom(temple)[level].keys.length + "/3"],
        [t("Hearts"), hp + "/" + max, hp <= 2 ? "hot" : ""],
      ]);
      if (leaving) {
        leaving = false;
        api.leave();
        return;
      }
      const end = host.querySelector(".templeEnd");
      if (!done && end && !end.hidden) {
        done = true;
        const won = game.finished();
        setTimeout(() => finish(won, hp, max), 500);
      }
    },
    dispose() {
      game.dispose();
      host.remove();
    },
  };
  function finish(won, hp, max) {
    api.progress((p) => ({ ...p, chapters: chaptersFrom(temple) }));
    const seals = chaptersFrom(temple)[level].keys.length;
    api.finish({
      tier: won ? lyraTier(hp, max) : 0,
      time: Math.round(clock * 1000),
      score: won ? hp : seals,
      headline: won ? t("Crown restored!") : t("Out of hearts"),
      targets: t("Bronze for the Crown, silver with half your hearts left, gold with all but one."),
      lines: [
        [t("Seals"), seals + "/3" + (seals > seals0 ? " · " + t("{n} new", { n: seals - seals0 }) : "")],
        [t("Hearts left"), hp + "/" + max],
        [t("Time"), Math.round(clock) + " s"],
        won ? [t("Reward"), realms[level].reward] : [t("Tip"), t("Your seals are kept. Try again for the Crown.")],
      ],
    });
  }
  return self;
}
