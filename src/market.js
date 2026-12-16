import { mint, quote } from "./rules.js?v=b2eb0fcd8fb8";
import { poolList, mountTape } from "./tape.js?v=17ce10bb001c";
let snapshot, request;
const value = (n) => typeof n === "number" && Number.isFinite(n);
const usd = (n) =>
  value(n)
    ? "$" + n.toLocaleString("en-US", { maximumFractionDigits: 2 })
    : "—";
const pct = (n) => (value(n) ? (n > 0 ? "+" : "") + n.toFixed(2) + "%" : "—");
export function metrics(pair) {
  const tx = pair.txns?.h24;
  return [
    [
      "Price · USD",
      "$" +
        Number(pair.priceUsd).toLocaleString("en-US", {
          maximumSignificantDigits: 6,
        }),
    ],
    ["Change · 24h", pct(pair.priceChange?.h24)],
    ["Liquidity", usd(pair.liquidity?.usd)],
    ["Volume · 24h", usd(pair.volume?.h24)],
    ["Market cap", usd(pair.marketCap)],
    ["FDV", usd(pair.fdv)],
    ["Buys · 24h", value(tx?.buys) ? String(tx.buys) : "—"],
    ["Sells · 24h", value(tx?.sells) ? String(tx.sells) : "—"],
    ["Change · 1h", pct(pair.priceChange?.h1)],
    ["Change · 6h", pct(pair.priceChange?.h6)],
  ];
}
export async function readMarket(force = false) {
  if (request) return request;
  if (!force && snapshot && Date.now() - snapshot.at < 30000) return snapshot;
  request = (async () => {
    const feeds = ["token-pairs/v1/solana/", "latest/dex/tokens/"];
    for (const feed of feeds) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 6700);
      try {
        const response = await fetch(
          "https://api.dexscreener.com/" + feed + mint,
          { signal: controller.signal, cache: "no-store", credentials: "omit" },
        );
        if (!response.ok) continue;
        const data = await response.json();
        const list = Array.isArray(data) ? data : data?.pairs;
        const pools = poolList(list);
        const pair = pools[0] || quote(list);
        if (!pair) continue;
        snapshot = {
          at: Date.now(),
          rows: metrics(pair),
          pools,
          dex: String(pair.dexId || "Solana"),
          address: pair.pairAddress,
        };
        return snapshot;
      } catch {
        // A timeout or malformed response from one route should not hide a valid pool.
      } finally {
        clearTimeout(timer);
      }
    }
    snapshot = null;
    return null;
  })().finally(() => (request = null));
  return request;
}
export async function renderMarket(force) {
  const el = document.querySelector("#price"),
    grid = document.querySelector("#stats");
  if (!el) return;
  const data = await readMarket(force);
  if (!el.isConnected) return;
  const refresh = () => renderMarket(true);
  function display(pair) {
    grid.replaceChildren();
    const rows = pair ? metrics(pair) : data?.rows;
    if (!rows) {
      el.textContent = "Price unavailable · check the source below.";
      return;
    }
    el.textContent =
      rows[0][1] +
      " · " +
      (pair?.dexId || data.dex) +
      " · " +
      new Date(data.at).toLocaleTimeString();
    for (const [label, v] of rows) {
      const row = document.createElement("div"),
        num = document.createElement("b");
      row.textContent = label;
      num.textContent = v;
      row.append(num);
      grid.append(row);
    }
  }
  display();
  mountTape(data?.pools || [], display, refresh);
}
