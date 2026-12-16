// WallSheep (H1, H2): the one opt-in market district. Players choose to open it
// from the star map or Settings, and can hide it again. The hall shows the
// public $YHWH price; the four venue buildings link out to their own sites.
//
// This file holds the place and its panels only. The market code (feed address,
// token mint, venue links) is in market.js, which is imported here on demand
// when the player arrives, never at start-up. Nothing here asks for a wallet,
// signs, trades, or shows a pretend transaction. The Buy Wool desk stays closed
// until its legal check and security review (H4, H6).
import { T, make, label, box, cyl, clearIsland } from "./models.js?v=13bc43a1b412";
import { esc, fmt, t as tr, openPanel } from "./ui.js?v=6bd8fe5e6a29";
import { N_, language } from "./strings.js?v=7017b3cfd037";
import { has, flag } from "./rules.js?v=08d9e93a5b24";

export const OPT_IN = "wallsheep";
export const wallsheepOpen = (save) => has(save, OPT_IN);
export function setWallsheep(save, on) {
  if (on) flag(save, OPT_IN);
  else save.flags = save.flags.filter((f) => f !== OPT_IN);
}

// Names and colours of the venue buildings. Their addresses live in market.js.
export const venueSigns = Object.freeze([
  ["jupiter", "Jupiter", N_("Swap"), "#68feda"],
  ["pump", "pump.fun", N_("Token page"), "#aeff82"],
  ["meteora", "Meteora", N_("Liquidity pools"), "#f8b2fd"],
  ["pancake", "PancakeSwap", N_("Solana swaps"), "#ffcc82"],
]);

const stateNames = {
  loading: N_("Reading prices…"),
  live: N_("Live"),
  delayed: N_("Delayed"),
  stale: N_("Stale"),
  unavailable: N_("Unavailable"),
};
const stateColors = { loading: "#c9cff8", live: "#7dffa8", delayed: "#ffd23f", stale: "#ff9f5a", unavailable: "#ff8f8f" };

// Price board: a canvas drawn again whenever the market state changes.
function priceBoard() {
  const c = document.createElement("canvas");
  c.width = 768;
  c.height = 300;
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  const mesh = new T.Mesh(new T.PlaneGeometry(5.2, 2.03), new T.MeshBasicMaterial({ map: tex, toneMapped: false }));
  mesh.renderOrder = 4;
  function draw(view) {
    const g = c.getContext("2d");
    g.fillStyle = "#14123a";
    g.fillRect(0, 0, c.width, c.height);
    g.strokeStyle = "#7b99ec";
    g.lineWidth = 10;
    g.strokeRect(5, 5, c.width - 10, c.height - 10);
    g.textBaseline = "middle";
    g.font = '400 46px "Lilita One", system-ui, sans-serif';
    g.fillStyle = "#ffffff";
    g.textAlign = "left";
    g.fillText("$YHWH", 34, 58);
    const st = view?.state || "loading";
    g.textAlign = "right";
    g.fillStyle = stateColors[st];
    g.fillText("● " + tr(stateNames[st]), c.width - 34, 58);
    g.textAlign = "center";
    g.font = '400 92px "Lilita One", system-ui, sans-serif';
    g.fillStyle = st === "stale" ? "#b9b4d8" : "#ffe27a";
    g.fillText(view?.snap ? price(view.snap.price) : "—", c.width / 2, 158);
    g.font = '400 36px "Lilita One", system-ui, sans-serif';
    g.fillStyle = "#c9cff8";
    const sub = view?.snap ? tr("24 h {change} · read {ago}", { change: pct(view.snap.change24), ago: ago(view.snap.at) }) : st === "loading" ? tr("Asking the price feed") : tr("No price to show");
    g.fillText(sub, c.width / 2, 244);
    tex.needsUpdate = true;
  }
  return { mesh, draw };
}

// Display helpers. Numbers follow the player's language.
export const price = (n) => (Number.isFinite(n) ? "$" + n.toLocaleString(language(), { maximumSignificantDigits: 4, minimumSignificantDigits: 2 }) : "—");
export const usd = (n) => (Number.isFinite(n) ? "$" + n.toLocaleString(language(), { notation: n >= 1e5 ? "compact" : "standard", maximumFractionDigits: n >= 1e5 ? 1 : 0 }) : "—");
export const pct = (n) => (Number.isFinite(n) ? (n > 0 ? "+" : "") + n.toLocaleString(language(), { maximumFractionDigits: 2 }) + "%" : "—");
export function ago(at, now = Date.now()) {
  const s = Math.max(0, Math.round((now - at) / 1000));
  if (s < 60) return tr("{n} s ago", { n: s });
  const m = Math.round(s / 60);
  if (m < 60) return tr("{n} min ago", { n: m });
  const h = Math.round(m / 60);
  if (h < 48) return tr("{n} h ago", { n: h });
  return tr("{n} days ago", { n: Math.round(h / 24) });
}

/** The WallSheep island. `desk` is the panel set from createWallSheep. */
export function buildWallSheep(save, desk) {
  const group = new T.Group();
  const R = 17;
  const island = make("ff.island", { radius: R, seed: 61, grass: "#8fb4ff", tuft: "#b9ceff", rock: "#3a3f6e", dirt: "#5a5f8e", stone: "#d8dcff", crystal: "#ffcc33", crystals: 5 });
  group.add(island);
  const colliders = [], uses = [], anim = [];
  // Plaza paving.
  const plaza = new T.Mesh(new T.CircleGeometry(6.5, 40), new T.MeshStandardMaterial({ color: "#c9cff8", roughness: 0.9 }));
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.y = 0.03;
  plaza.receiveShadow = true;
  group.add(plaza);

  // The market hall and its price board.
  const hall = make("ff.landmark", { district: "wallsheep" });
  hall.position.set(0, 0, -8);
  group.add(hall);
  colliders.push({ x: -2.4, z: -8.6, r: 2.6 }, { x: 2.4, z: -8.6, r: 2.6 }, { x: 0, z: -9.4, r: 2.4 });
  const board = priceBoard();
  board.mesh.position.set(0, 2.2, -5.2);
  group.add(board.mesh);
  board.draw(null);
  uses.push({ x: 0, z: -5.2, r: 2.6, run: () => desk.market(), text: tr("Read the market board") });
  const hl = label(tr("Market hall"), { size: 54, width: 1.25, bg: "#7b99ec", color: "#14123a" });
  hl.position.set(0, 7.9, -7.8);
  group.add(hl);

  // The four venue buildings in an arc in front of the hall.
  const spots = [[-11, -3.5], [-6.5, 3.5], [6.5, 3.5], [11, -3.5]];
  venueSigns.forEach(([id, name, kind, color], i) => {
    const [x, z] = spots[i];
    const v = make("ff.venue", { look: id, color });
    v.position.set(x, 0, z);
    v.rotation.y = Math.atan2(-x, 4 - z);
    group.add(v);
    colliders.push({ x, z, r: 1.9 });
    const sign = label(name, { size: 50, width: 1.1, bg: color, color: "#14123a" });
    sign.position.set(x, 7.6, z);
    group.add(sign);
    const door = { x: x + Math.sin(v.rotation.y) * 2.2, z: z + Math.cos(v.rotation.y) * 2.2 };
    uses.push({ ...door, r: 1.9, run: () => desk.venue(id), text: tr("Visit {venue} · {kind}", { venue: name, kind: tr(kind) }) });
    anim.push((dt, t) => {
      const top = v.userData.rig.top;
      if (top) top.rotation.y += dt * 0.7, (top.position.y += Math.sin(t * 2 + i) * 0.002);
    });
  });

  // The Buy Wool desk, closed, with its reason on the sign.
  const deskG = new T.Group();
  deskG.position.set(-12.4, 0, 4.5);
  deskG.rotation.y = 1.1;
  box(deskG, "#4a3f7a", 0, 0.55, 0, 2.4, 1.1, 0.9);
  box(deskG, "#ffd23f", 0, 1.14, 0, 2.5, 0.08, 1.0);
  for (const x of [-1.1, 1.1]) cyl(deskG, "#2d2850", x, 1.7, -0.3, 0.07, 1.2);
  box(deskG, "#2d2850", 0, 2.35, -0.3, 2.4, 0.5, 0.1);
  group.add(deskG);
  const dl = label(tr("Buy Wool · closed"), { size: 44, width: 0.95, bg: "#4a3f7a" });
  dl.position.set(-12.4, 3.2, 4.5);
  group.add(dl);
  colliders.push({ x: -12.4, z: 4.5, r: 1.4 });
  uses.push({ x: -12.4, z: 4.5, r: 2.4, run: () => desk.buyWool(), text: tr("Read the Buy Wool desk") });

  // The classic exchange, for the Jupiter desk and the tape.
  const classic = make("ff.kiosk", { color: "#7b99ec" });
  classic.position.set(12.4, 0, 4.5);
  group.add(classic);
  const cl = label(tr("Classic exchange"), { size: 44, width: 0.95 });
  cl.position.set(12.4, 4.2, 4.5);
  group.add(cl);
  uses.push({ x: 12.4, z: 4.5, r: 1.8, run: () => desk.classic(), text: tr("Open the classic exchange") });
  anim.push((dt) => {
    classic.userData.rig.ring && (classic.userData.rig.ring.rotation.z += dt * 0.8);
  });

  // Rocket home.
  const hx = -5, hz = 11.5;
  const padM = make("ff.station.pad");
  padM.position.set(hx, 0, hz);
  group.add(padM);
  const rocket = make("ff.rocket", { paint: save.rocket.paint });
  rocket.position.set(hx, 0.28, hz);
  group.add(rocket);
  colliders.push({ x: hx, z: hz, r: 2.6, top: 0.28 }, { x: hx, z: hz, r: 1.1 });
  uses.push({ x: hx, z: hz, r: 3.4, home: true, text: tr("Fly home") });
  // The island kit keeps off the paved plaza, the hall, the desks and the pad.
  clearIsland(island, [[0, 0, 6.9], ...colliders.map((c) => [c.x, c.z, c.r + 0.35]), ...uses.map((u) => [u.x, u.z, Math.min(u.r, 2.2)])]);

  return {
    kind: "hub",
    key: "wallsheep",
    name: tr("WallSheep · Market district"),
    group,
    radius: R,
    colliders,
    uses,
    pads: [],
    nodes: { rocket, board },
    spawn: { x: 3, z: 11, yaw: Math.PI },
    update(dt, t) {
      for (const a of anim) a(dt, t);
    },
  };
}

/**
 * The district's panels and its market feed. `load` imports market.js the
 * first time the player arrives; the import is the only way the market code
 * reaches the page.
 */
export function createWallSheep(ctx, load = () => import("./market.js?v=1195b64e2803")) {
  let market = null, mod = null, timer = 0, unsub = null, board = null;
  async function start(world) {
    board = world.nodes.board;
    if (!mod) {
      try {
        mod = await load();
      } catch {
        // The module itself could not load (offline before it was cached).
        board?.draw({ state: "unavailable", snap: null });
        return;
      }
      market = mod.createMarket();
    }
    if (ctx.where !== "wallsheep") return;
    unsub?.();
    unsub = market.subscribe(redraw);
    redraw(market.read());
    market.refresh();
    clearInterval(timer);
    // Read again every minute while the player is here, and when the page comes back online.
    timer = setInterval(() => market.refresh(), 60e3);
    addEventListener("online", refreshSoon);
  }
  const refreshSoon = () => market?.refresh();
  function stop() {
    clearInterval(timer);
    unsub?.();
    unsub = null;
    board = null;
    removeEventListener("online", refreshSoon);
  }
  function redraw(view) {
    board?.draw(view);
    const body = document.querySelector("#panelBody [data-market]");
    if (body) body.innerHTML = marketHtml(view);
  }
  function marketHtml(view) {
    const { snap, state, offline } = view;
    const col = stateColors[state];
    const why = {
      loading: tr("Asking the price feed for the latest reading."),
      live: tr("Read from the price feed {ago}.", { ago: snap && ago(snap.at) }),
      delayed: tr("The latest refresh did not answer. This reading is {ago}.", { ago: snap && ago(snap.at) }),
      stale: tr("This is the last price this device saw, {ago}. It is probably out of date.", { ago: snap && ago(snap.at) }),
      unavailable: offline ? tr("You are offline, and this device has no earlier reading.") : tr("The price feed did not answer and this device has no earlier reading."),
    }[state];
    const rows = snap
      ? [
          [tr("Price (USD)"), price(snap.price)],
          [tr("Change · 24 h"), pct(snap.change24)],
          [tr("Change · 1 h"), pct(snap.change1)],
          [tr("Liquidity"), usd(snap.liquidity)],
          [tr("Volume · 24 h"), usd(snap.volume24)],
          [tr("Market cap"), usd(snap.marketCap)],
          [tr("Buys · Sells, 24 h"), (Number.isFinite(snap.buys24) ? fmt(snap.buys24) : "—") + " · " + (Number.isFinite(snap.sells24) ? fmt(snap.sells24) : "—")],
        ]
      : [];
    return `<p class="mstate" style="--c:${col}" data-state="${state}"><b>● ${tr(stateNames[state])}</b> ${esc(why)}${offline && snap ? " " + tr("You are offline.") : ""}</p>
      ${rows.length ? `<div class="events mrows${state === "stale" ? " old" : ""}">${rows.map(([k, v]) => `<span>${k}</span><b>${esc(v)}</b>`).join("")}</div>` : ""}
      ${snap ? `<p class="note">${tr("Pool on {dex}. Source: DexScreener public data, which can lag the market.", { dex: esc(snap.dex) })}</p>` : ""}
      <div class="row"><button class="primary" type="button" data-act="marketRefresh"${state === "loading" ? " disabled" : ""}>${tr("Read again")}</button><button type="button" data-close>${tr("Close")}</button></div>`;
  }
  const notes = () => `<p class="note">${tr("WallSheep only reads public prices. It never asks for a wallet, never signs anything and never trades for you. Prices are not advice, and tokens can lose their value.")}</p>`;
  return {
    start,
    stop,
    refresh: () => market?.refresh(),
    get loaded() {
      return !!mod;
    },
    read: () => market?.read() ?? null,
    market() {
      openPanel(tr("Market hall · $YHWH"), `<div data-market>${marketHtml(market ? market.read() : { snap: null, state: mod ? "unavailable" : "loading" })}</div>${notes()}`, { wide: true });
      ctx.sfx("open");
    },
    async venue(id) {
      if (!mod) await start(ctx.world).catch(() => {});
      const v = mod?.venues[id], sign = venueSigns.find((s) => s[0] === id);
      openPanel(
        sign[1] + " · " + tr(sign[2]),
        `<p>${tr("{venue} is an outside site, not part of RocketSheep. It opens in a new tab, and anything you do there is between you and {venue}.", { venue: esc(sign[1]) })}</p>
         ${notes()}
         ${mod ? `<p class="note">${tr("Only for adults. Before you sign anything there, check the $YHWH token address: {mint}", { mint: `<code class="mint">${esc(mod.mint)}</code>` })}</p>` : ""}
         <div class="row">${v ? `<a class="button primary" href="${esc(v.url)}" target="_blank" rel="noopener noreferrer">${tr("Open {venue}", { venue: esc(sign[1]) })} ↗</a>` : `<span class="tag">${tr("Unavailable offline")}</span>`}
         <button type="button" data-close>${tr("Close")}</button></div>`,
      );
      ctx.sfx("open");
    },
    buyWool() {
      openPanel(
        tr("Buy Wool desk"),
        `<p><b>${tr("Closed.")}</b> ${tr("Buying Wool with $YHWH opens only after its legal check and security review, and then only for adults. Until then, Wool comes from playing.")}</p>
         <p class="note">${tr("When it opens, your wallet will approve each transfer itself and every purchase will be listed in your receipts.")}</p>
         <div class="row"><button type="button" data-close>${tr("Close")}</button></div>`,
      );
      ctx.sfx("open");
    },
    classic() {
      openPanel(
        tr("Classic exchange"),
        `<p>${tr("The classic WallSheep keeps its venue towers, the Jupiter desk and the market tape while this district is built.")}</p>
         <div class="row"><button class="primary" type="button" data-classic="side-6">${tr("Walk into classic WallSheep")}</button><button type="button" data-classic="token">${tr("$YHWH panel")}</button></div>`,
      );
      ctx.sfx("open");
    },
  };
}
