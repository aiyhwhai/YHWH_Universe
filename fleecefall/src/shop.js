// The island shop (F3, F4, F9, F10): rocket parts, outfits, gear and the forge,
// and the garage's vehicles and parts, all priced in Wool from the one table
// the Live Flock server sells from (src/save/economy.js). Loaded on first use,
// so a new visitor's first play stays as small as before (K2).
//
// Guests spend the Wool on this device. Signed in, every purchase goes to the
// server ledger by item ID only; the server decides the price (trust rules).
// Nothing here trades, gifts or sends anything to another player (B9).
import { esc, fmt, toast, openPanel, woolIcon, setWool, t } from "./ui.js?v=114611a80975";
import { N_ } from "./strings.js?v=3503204c4125";
import { woolBalance } from "../../src/save/schema.js?v=edef6906062c";
import { item } from "../../src/save/economy.js?v=ddd1df4458db";
import { buy, fit, blocked, nextId } from "../../src/save/shop.js?v=4ab5710fd892";
import { rocketParts, outfits, gear, gearSlots, vehicles, freeVehicles, AUREUS_YHWH } from "../../src/save/catalog.js?v=60b0d54eee84";
import { partColors, paints, decorateRocket, wearOutfit } from "./looks.js?v=d55fb1daaf09";

// ---- Names --------------------------------------------------------------------
const names = {
  starter: N_("Starter"),
  "candy-stripe": N_("Candy stripe hull"),
  chrome: N_("Chrome hull"),
  moonstone: N_("Moonstone hull"),
  golden: N_("Golden hull"),
  fins: N_("Fins"),
  delta: N_("Delta wings"),
  swept: N_("Swept wings"),
  "halo-ring": N_("Halo ring"),
  twin: N_("Twin boosters"),
  ion: N_("Ion drive"),
  nova: N_("Nova core"),
  strawberry: N_("Strawberry trail"),
  mint: N_("Mint trail"),
  sunshine: N_("Sunshine trail"),
  rainbow: N_("Rainbow trail"),
  comet: N_("Comet trail"),
  stardust: N_("Stardust trail"),
  aurora: N_("Aurora trail"),
  "cotton-candy": N_("Cotton candy dye"),
  "mint-cloud": N_("Mint cloud dye"),
  sunset: N_("Sunset dye"),
  midnight: N_("Midnight dye"),
  galaxy: N_("Galaxy dye"),
  "star-shades": N_("Star shades"),
  "heart-glasses": N_("Heart glasses"),
  monocle: N_("Monocle"),
  visor: N_("Pilot visor"),
  cap: N_("Racing cap"),
  "flower-crown": N_("Flower crown"),
  "space-bubble": N_("Space bubble"),
  halo: N_("Halo"),
  crown: N_("Crown"),
  scarf: N_("Scarf"),
  "racing-suit": N_("Racing suit"),
  "space-suit": N_("Space suit"),
  cape: N_("Cape"),
};
const slotNames = {
  hull: N_("Hull"),
  wings: N_("Wings"),
  engine: N_("Engine"),
  trail: N_("Trail"),
  wool: N_("Fleece"),
  face: N_("Face"),
  helmet: N_("Head"),
  suit: N_("Suit"),
  boots: N_("Boots"),
  tool: N_("Tool"),
  snowboard: N_("Snowboard"),
  surfboard: N_("Surfboard"),
  chime: N_("Chime"),
  shield: N_("Shield"),
  drive: N_("Drive"),
};
// Gear, with what each does in the games (the classic game's buffs).
export const gearInfo = {
  "comet-runners": [N_("Comet runners"), N_("+2 Speed")],
  "sunbeam-strings": [N_("Sunbeam strings"), N_("+2 Tennis, +1 Accuracy")],
  "cloud-armour": [N_("Cloud armour"), N_("+2 Life")],
  "stardust-skates": [N_("Stardust skates"), N_("+2 Jump, +1 Speed")],
  "nova-regulator": [N_("Nova regulator"), N_("+2 Boost, +1 Accuracy")],
  "orbit-suit": [N_("Orbit suit"), N_("+1 Life, Speed and Boost")],
  "meteor-racket": [N_("Meteor racket"), N_("+3 Tennis, +2 Accuracy")],
  "glacier-snowboard": [N_("Glacier snowboard"), N_("Quicker edge changes and wider gates")],
  "lagoon-surfboard": [N_("Lagoon surfboard"), N_("Steadier on the wave and better pearl reach")],
  "petal-bells": [N_("Petal bells"), N_("Longer light and sound cues")],
  "halo-shield": [N_("Halo shield"), N_("+1 Guard, +1 Life")],
  "rally-racket": [N_("Rally racket"), N_("Longer reach and easier shot timing")],
  "storm-fins": [N_("Storm fins"), N_("Quicker racing and flight recharge")],
  "jump-springs": [N_("Jump springs"), N_("Extra lift in Comet Capers")],
  "glider-snowboard": [N_("Glider snowboard"), N_("+1 Carve")],
  "foam-surfboard": [N_("Foam surfboard"), N_("+1 Balance")],
};
const partSlots = [N_("Engine"), N_("Top speed"), N_("Tyres"), N_("Brakes"), N_("Boost tank"), N_("Charger")];
const tabs = [
  ["rocket", N_("Rocket")],
  ["outfits", N_("Outfits")],
  ["gear", N_("Gear store")],
  ["forge", N_("Forge")],
  ["garage", N_("Garage")],
];

const swatch = (c) => `<span class="shopSwatch" style="background:${c}" aria-hidden="true"></span>`;
const price = (n) => `${woolIcon} ${fmt(n)}`;

export function createShop(ctx) {
  const { save } = ctx;
  let tab = "rocket";
  let busy = false;

  // ---- Looks in the world -----------------------------------------------------
  function dressWorld() {
    const r = ctx.world?.nodes?.rocket;
    if (r) decorateRocket(r, save.rocket.fitted);
    wearOutfit(ctx.player.root, save.pilot.outfit, ctx.player.model);
  }

  // ---- Buying -------------------------------------------------------------------
  const why = {
    funds: N_("Not enough Wool on your account for that."),
    stale: N_("Your Wool changed on another device. Check the new balance and try again."),
    offline: N_("You're offline. Buying with account Wool needs a connection."),
    "signed-out": N_("Your sign-in ended. Sign in again from the pause menu to buy."),
    owned: N_("You already own that."),
    rank: N_("Buy the rank below first."),
    vehicle: N_("Buy the vehicle first."),
  };
  async function purchase(id) {
    if (busy) return;
    const entry = item(id);
    if (!entry) return;
    const before = woolBalance(save);
    let r = buy(save, id);
    if (!r.ok && r.why === "ledger") {
      if (!ctx.online) return;
      busy = true;
      toast(t("Buying…"));
      const answer = await ctx.online.spend(id);
      busy = false;
      if (answer.ok && entry.kind === "gear" && entry.count === 1) fit(save, "gear", entry.slot, id.split("/")[1]);
      r = answer.ok ? { ok: true } : { ok: false, why: answer.reason === "funds" ? "funds" : answer.reason };
    }
    if (!r.ok) {
      ctx.sfx("deny");
      if (r.why === "wool") toast(t("You need {n} more Wool for that.", { n: fmt(r.need) }));
      else toast(why[r.why] ? t(why[r.why]) : t("The shop couldn't finish that. Nothing was charged."));
      return render();
    }
    ctx.commit();
    ctx.sfx("coin");
    setWool(woolBalance(save), woolBalance(save) - before);
    toast(t("Bought: {name}", { name: esc(nameOf(id)) }));
    dressWorld();
    render();
  }
  function nameOf(id) {
    const [kind, a, b] = id.split("/");
    if (kind === "gear") return t(gearInfo[a][0]) + (Number(b) > 1 ? " · " + t("rank {n}", { n: b }) : "");
    if (kind === "vehicle") return ctx.vehicleNames?.[a] || a;
    if (kind === "part") return t(partSlots[Number(b)]) + " · " + t("rank {n}", { n: id.split("/")[3] });
    return t(names[b] || b);
  }

  // ---- Tabs ---------------------------------------------------------------------
  function slotRows(kind, table, current, owned) {
    return Object.entries(table)
      .map(([slot, items]) => {
        const free = kind === "outfit" ? `<button type="button" data-act="shop-fit" data-kind="outfit" data-slot="${slot}" data-id="" aria-pressed="${current[slot] === null}">${t("Own look")}</button>` : "";
        const cards = Object.entries(items)
          .map(([id, p]) => {
            const have = !p || owned.includes(`${slot}/${id}`);
            const on = current[slot] === id;
            const color = partColors[slot]?.[id] || "#fff";
            if (have)
              return `<button type="button" data-act="shop-fit" data-kind="${kind}" data-slot="${slot}" data-id="${id}" aria-pressed="${on}">${swatch(color)}${esc(t(names[id] || id))}<small>${on ? t("Fitted") : p ? t("Owned · fit it") : t("Free · fit it")}</small></button>`;
            const can = woolBalance(save) >= p;
            return `<button type="button" data-act="shop-buy" data-item="${kind}/${slot}/${id}" ${can ? "" : 'aria-disabled="true"'}>${swatch(color)}${esc(t(names[id] || id))}<small>${price(p)}</small></button>`;
          })
          .join("");
        return `<h3>${t(slotNames[slot])}</h3><div class="shopGrid">${free}${cards}</div>`;
      })
      .join("");
  }
  function rocketTab() {
    return `<p>${t("Fit parts to your rocket. They show on the launch pad and on the star map.")}</p>
      ${slotRows("rocket", rocketParts, save.rocket.fitted, save.rocket.owned)}
      <h3>${t("Paint")}</h3><div class="shopGrid">${paints
        .map((c) => `<button type="button" data-act="shop-paint" data-paint="${c}" aria-pressed="${save.rocket.paint === c}" aria-label="${t("Paint {colour}", { colour: c })}">${swatch(c)}<small>${t("Free")}</small></button>`)
        .join("")}</div>`;
  }
  function outfitsTab() {
    return `<p>${t("Outfits fit every pilot, so your look comes with you whoever flies.")}</p>${slotRows("outfit", outfits, save.pilot.outfit, save.pilot.wardrobe)}`;
  }
  function gearCard(id) {
    const [slot, how, p] = gear[id];
    const rank = save.kit.gear[id] || 0;
    const worn = save.kit.worn[slot] === id;
    const [name, effect] = gearInfo[id];
    let action;
    if (!rank) {
      const can = woolBalance(save) >= p;
      action = `<button type="button" class="primary" data-act="shop-buy" data-item="gear/${id}/1" ${can ? "" : 'aria-disabled="true"'}>${how === "forge" ? t("Forge") : t("Buy")} · ${price(p)}</button>`;
    } else {
      action = `<button type="button" data-act="shop-fit" data-kind="gear" data-slot="${slot}" data-id="${worn ? "" : id}" aria-pressed="${worn}">${worn ? t("Take off") : t("Wear")}</button>`;
      const up = rank < 3 ? item(`gear/${id}/${rank + 1}`) : null;
      if (up) action += `<button type="button" data-act="shop-buy" data-item="gear/${id}/${rank + 1}" ${woolBalance(save) >= up.price ? "" : 'aria-disabled="true"'}>${t("Upgrade to rank {n}", { n: rank + 1 })} · ${price(up.price)}</button>`;
    }
    return `<div class="gameCard shopCard"><h3>${esc(t(name))} ${rank ? `<span class="tag${worn ? " gold" : ""}">${worn ? t("Worn") : t("Rank {n}", { n: rank })}</span>` : ""}</h3>
      <p class="note">${t(slotNames[slot])} · ${esc(t(effect))}${rank > 1 ? " · " + t("+{n} from ranks", { n: rank - 1 }) : ""}</p><div class="row">${action}</div></div>`;
  }
  function gearTab() {
    const ids = Object.keys(gear).filter((id) => gear[id][1] === "store" || save.kit.gear[id]);
    return `<p>${t("Gear helps in the games: one item per slot, shared by every pilot. New gear goes straight on.")}</p>
      <div class="shopCards">${ids.map(gearCard).join("")}</div>
      <p class="note">${t("Wearing: {list}", { list: gearSlots.filter((s) => save.kit.worn[s]).map((s) => esc(t(gearInfo[save.kit.worn[s]][0]))).join(", ") || t("nothing yet") })}</p>`;
  }
  function forgeTab() {
    const ids = Object.keys(gear).filter((id) => gear[id][1] === "forge" || save.kit.gear[id]);
    return `<p>${t("The forge makes the workshop's gear from Wool, and raises any gear you own to ranks 2 and 3. Each rank adds one to the item's main skill.")}</p>
      <div class="shopCards">${ids.map(gearCard).join("")}</div>`;
  }
  function garageTab() {
    const rows = vehicles
      .map(([k, type]) => {
        const owned = !!save.garage.vehicles[k];
        const active = save.garage.active[type] === k;
        const p = item("vehicle/" + k)?.price;
        const head = `<h3>${esc(ctx.vehicleNames?.[k] || k)} <span class="note" style="font-family:Nunito;font-size:13px">${type === "street" ? t("Street car") : "SpaceSheep"}</span> ${active ? `<span class="tag gold">${t("Active")}</span>` : owned ? `<span class="tag">${t("Owned")}</span>` : ""}</h3>`;
        if (!owned)
          return `<div class="gameCard shopCard">${head}<div class="row"><button type="button" class="primary" data-act="shop-buy" data-item="vehicle/${k}" ${woolBalance(save) >= p ? "" : 'aria-disabled="true"'}>${t("Buy")} · ${price(p)}</button></div></div>`;
        const parts = partSlots
          .map((label, s) => {
            const rank = save.garage.vehicles[k].rank[s];
            const next = rank < 3 ? item(`part/${k}/${s}/${rank + 1}`) : null;
            return `<span>${t(label)}</span><span>${"●".repeat(rank)}${"○".repeat(3 - rank)}</span>${next ? `<button type="button" data-act="shop-buy" data-item="${next.id}" ${woolBalance(save) >= next.price ? "" : 'aria-disabled="true"'}>${price(next.price)}</button>` : `<b>${t("Max")}</b>`}`;
          })
          .join("");
        return `<div class="gameCard shopCard">${head}<div class="events shopParts">${parts}</div>${active ? "" : `<div class="row"><button type="button" data-act="shop-drive" data-key="${k}">${t("Make active")}</button></div>`}</div>`;
      })
      .join("");
    return `<p>${t("Vehicles and their six parts, three ranks each. Race them from the garage's race calendar.")}</p><div class="shopCards">${rows}</div>
      <div class="row" style="margin-top:12px"><button type="button" data-classic="garage">${t("Street workshop: tuning and test drives")}</button><button type="button" data-classic="races">${t("Race calendar")}</button></div>`;
  }

  function render() {
    const body = { rocket: rocketTab, outfits: outfitsTab, gear: gearTab, forge: forgeTab, garage: garageTab }[tab]();
    const nav = `<div class="row shopTabs" role="tablist">${tabs
      .map(([k, label]) => `<button type="button" role="tab" data-act="shop-tab" data-tab="${k}" aria-selected="${k === tab}" class="${k === tab ? "primary" : ""}">${t(label)}</button>`)
      .join("")}</div>`;
    const wallet = `<p class="shopWallet">${woolIcon} <b>${fmt(woolBalance(save))}</b> ${t("Wool")}${save.wool.server ? " · " + t("account Wool, spent on the server") : ""}</p>`;
    openPanel(
      t("Island shop"),
      `${nav}${wallet}${body}<p class="note" style="margin-top:12px">${t("Everything here is priced in Wool, earned in play. Wool and items can't be traded, sent or sold to other players. Aureus, the premium builder, is the one exception: it opens for wallets holding {n} $YHWH, checked read-only.", { n: fmt(AUREUS_YHWH) })}</p>`,
      { wide: true, focus: `[data-tab="${tab}"]` },
    );
  }

  const actions = {
    shop: (b) => {
      if (b?.dataset?.tab) tab = b.dataset.tab;
      render();
    },
    "shop-tab": (b) => {
      tab = b.dataset.tab;
      render();
    },
    "shop-buy": (b) => {
      if (b.getAttribute("aria-disabled") === "true") {
        const e = item(b.dataset.item);
        ctx.sfx("deny");
        return e && toast(t("You need {n} more Wool for that.", { n: fmt(e.price - woolBalance(save)) }));
      }
      return purchase(b.dataset.item);
    },
    "shop-fit": (b) => {
      const id = b.dataset.id || null;
      if (fit(save, b.dataset.kind, b.dataset.slot, id)) {
        ctx.commit();
        ctx.sfx("coin");
        dressWorld();
      }
      render();
    },
    "shop-paint": (b) => {
      if (!paints.includes(b.dataset.paint) || save.rocket.paint === b.dataset.paint) return;
      save.rocket.paint = b.dataset.paint;
      ctx.commit();
      ctx.rebuild?.();
      dressWorld();
      render();
    },
    "shop-drive": (b) => {
      const k = b.dataset.key;
      const type = vehicles.find(([v]) => v === k)?.[1];
      if (!type || !save.garage.vehicles[k]) return;
      save.garage.active[type] = k;
      ctx.commit();
      render();
    },
  };
  return { actions, render, dressWorld, blocked: (id) => blocked(save, id), next: (key) => nextId(save, key), free: freeVehicles };
}
