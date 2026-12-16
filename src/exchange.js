import { tape } from "./tape.js?v=17ce10bb001c";
import { environmentFor } from "./environments.js?v=376f5e4958c3";
import { mint, jupiterURL } from "./rules.js?v=b2eb0fcd8fb8";
export const venues = {
  jupiter: [
    "Jupiter",
    "Swap",
    "https://jup.ag/swap?sell=So11111111111111111111111111111111111111112&buy=" +
      mint,
    "#68feda",
  ],
  pump: ["pump.fun", "Token page", "https://pump.fun/coin/" + mint, "#aeff82"],
  meteora: ["Meteora", "Liquidity pools", "https://app.meteora.ag/", "#f8b2fd"],
  pancake: [
    "PancakeSwap",
    "Solana swaps",
    "https://pancakeswap.finance/swap?chain=sol",
    "#ffcc82",
  ],
};
const external = (label, url, id = "") =>
  `<a class="openDesk" id="${id}" href="${url}" target="_blank" rel="noopener noreferrer">${label} ↗</a>`;
const mintRow = `<div class="mintRow"><code>${mint}</code><button data-panel="copy" id="copy">Copy address</button></div>`;
export function exchangePage(key) {
  const header = `<div class="marketLogo"><img src="img/yhwh.webp" alt=""><div><small>SOLANA  /  WALLSHEEP</small><strong>$YHWH</strong></div><button data-panel="isle-6">Visit island</button></div>`;
  const menu = Object.entries(venues)
    .map(
      ([id, [label, kind, , accent]]) =>
        `<button data-panel="${id}" style="--accent:${accent}"><b>${label}</b><span>${kind}</span></button>`,
    )
    .join("");
  const risk = `<p>Real funds. Check the mint, price impact, fees and wallet warnings. You can lose the entire amount. Playing is free. These independent services have no affiliation with RocketSheep.</p>`;
  let title = "WallSheep Exchange";
  let content;
  if (key === "token") {
    content = `<div class="wsDesk"><div class="wsSide">${header}<button class="primary" data-panel="swap-desk">Swap tokens · Jupiter</button><div class="marketTiles">${menu}</div>${mintRow}${risk}</div>${tape}</div>`;
  } else if (key === "swap-desk") {
    title = "WallSheep · Jupiter swap";
    content = `<div class="wsDesk"><div class="wsSide"><iframe id="jupFrame" title="Jupiter swap form" src="${new URL(environmentFor(globalThis.location).endpoint).origin}/exchange" referrerpolicy="no-referrer" sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms"></iframe><button data-panel="token">Venue directory</button><p>If the wallet or a route is unavailable, try Jupiter directly. Check that the selected token matches this mint.</p>${mintRow}${external("Open jup.ag", jupiterURL)}${risk}</div>${tape}</div>`;
  } else {
    const [name, type, url] = venues[key];
    title = name;
    const inside = key === "jupiter";
    content = `${header}<strong>${type}</strong>${mintRow}
 <p>${inside ? "The embedded form is provided by Jupiter. It opens with SOL and $YHWH selected. Choose your pair and review the quote there. Game sign-in and trading wallets are separate." : "Continue to " + name + " in a new tab. " + (key === "pump" ? "The link uses the exact project mint." : "Use the mint to look for a matching asset or pool. Support for this token and liquidity are not guaranteed.")}</p>
 ${risk}
 ${inside ? '<button class="primary" data-panel="swap-desk">Load Jupiter swap</button>' : ""}
 ${external(inside ? "Review SOL → $YHWH on Jupiter" : "Open " + name, url, inside ? "trade" : "externalVenue")}
 <button data-panel="desk-${key}">Go to the ${name} building</button>
 <button data-panel="token">All desks and metrics</button>`;
  }
  return [title, '<section class="bourse">' + content + "</section>"];
}
