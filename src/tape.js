import { mint, quote } from "./rules.js?v=b2eb0fcd8fb8";
export const validAddress = (a) =>
  typeof a === "string" && /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(a);
export function poolList(pairs) {
  const seen = new Set();
  return (Array.isArray(pairs) ? pairs : [])
    .filter(
      (pair) =>
        pair &&
        quote([pair]) &&
        validAddress(pair.pairAddress) &&
        Number.isFinite(+pair.priceUsd) &&
        Number.isFinite(+pair.liquidity.usd),
    )
    .sort((a, b) => b.liquidity.usd - a.liquidity.usd)
    .filter((p) => {
      if (seen.has(p.pairAddress)) return false;
      seen.add(p.pairAddress);
      return true;
    })
    .slice(0, 20);
}
export function candles(data) {
  const rows = data?.data?.attributes?.ohlcv_list;
  if (!Array.isArray(rows)) return [];
  return rows
    .filter(
      (a) =>
        Array.isArray(a) &&
        a.length >= 6 &&
        a.slice(0, 6).every(Number.isFinite) &&
        a[0] > 0 &&
        a[0] < 8640000000000 &&
        a[1] > 0 &&
        a[3] > 0 &&
        a[5] >= 0 &&
        a[2] >= Math.max(a[1], a[4]) &&
        a[3] <= Math.min(a[1], a[4]),
    )
    .sort((a, b) => a[0] - b[0])
    .slice(-52);
}
export const tape = `<div class="tape"><div class="tickerTitle"><strong id="price" role="status">Checking price…</strong><button id="wsRefresh">Refresh</button></div>
 <label>Solana pool · by liquidity<select aria-label="Solana pool" id="wsPool"><option>Looking for pools…</option></select></label>
 <div id="wsDates"><strong>YHWH / USD</strong><button data-frame="minute">15m</button><button data-frame="hour" aria-pressed="true">1h</button><button data-frame="day">1d</button></div>
 <div id="wsChart" role="status">Waiting for pool data</div><small id="wsReadout"></small>
 <div id="stats"></div><small>Pool metrics from DEX Screener. Candles from GeckoTerminal, shown in local time. Prices can lag. FDV means fully diluted valuation.</small>
 <a class="openDesk" href="https://dexscreener.com/solana/${mint}" id="pool" target="_blank" rel="noopener noreferrer">Open pool on DEX Screener ↗</a></div>`;
const price = (n) =>
  "$" + n.toLocaleString("en-US", { maximumSignificantDigits: 5 });
function plot(chart, readout, rows) {
  const low = Math.min(...rows.map((a) => a[3])),
    high = Math.max(...rows.map((a) => a[2])),
    vol = Math.max(1, ...rows.map((a) => a[5]));
  const y = (p) => 12 + (146 * (high - p)) / (high - low || 1),
    width = 456 / rows.length;
  chart.innerHTML = `<svg viewBox="0 0 580 222" role="img" aria-label="YHWH candles with trading volume">${[0, 0.5, 1].map((f) => `<path d="M5 ${12 + 146 * f}h453" stroke="#39425c"/><text fill="#c6d6ee" x="462" y="${18 + 146 * f}" font-size="15">${price(high - f * (high - low))}</text>`).join("")}${rows
    .map(([, open, hi, lo, close, volume], i) => {
      const x = (i + 0.5) * width,
        c = close >= open ? "#49eabc" : "#fb7494";
      return `<g stroke="${c}" fill="${c}"><path d="M${x} ${y(hi)}V${y(lo)}"/><rect x="${x - width * 0.3}" y="${y(Math.max(open, close))}" width="${width * 0.6}" height="${Math.max(1, Math.abs(y(open) - y(close)))}"/><path stroke-opacity=".46" stroke-width="${width * 0.63}" d="M${x} 208v${(-volume / vol) * 36}"/></g>`;
    })
    .join("")}</svg>`;
  function inspect(i) {
    const [ts, a, b, c, d, volume] = rows[i];
    readout.textContent =
      new Date(ts * 1000).toLocaleString() +
      " · Open " +
      price(a) +
      " · High " +
      price(b) +
      " · Low " +
      price(c) +
      " · Close " +
      price(d) +
      " · Volume " +
      price(volume);
  }
  inspect(rows.length - 1);
  chart.onpointermove = (ev) => {
    const r = chart.querySelector("svg")?.getBoundingClientRect();
    if (r)
      inspect(
        Math.max(
          0,
          Math.min(
            rows.length - 1,
            Math.floor(((ev.clientX - r.left) * 580) / r.width / width),
          ),
        ),
      );
  };
}
// These are independent trailing windows, never interpolated into OHLC data.
export function poolFlows(pool) {
  return [
    ["5m", "m5"],
    ["1h", "h1"],
    ["6h", "h6"],
    ["24h", "h24"],
  ].flatMap(([window, key]) => {
    const row = pool.txns?.[key];
    if (
      !row ||
      ![row.buys, row.sells].every((n) => Number.isSafeInteger(n) && n >= 0)
    )
      return [];
    const sum = row.buys + row.sells;
    return [
      {
        window,
        buys: row.buys,
        sells: row.sells,
        ratio: sum ? row.buys / sum : 0,
      },
    ];
  });
}
function activity(chart, readout, pool) {
  const rows = poolFlows(pool);
  chart.onpointermove = null;
  if (!rows.length) {
    chart.textContent =
      "No candle or activity data. Try another interval or open the pool below.";
    return;
  }
  chart.innerHTML = `<b>Buy / sell activity</b><svg viewBox="0 0 430 ${rows.length * 32 + 4}" aria-label="Trailing buy and sell counts">${rows
    .map(
      (
        { window, buys, sells, ratio },
        i,
      ) => `<g transform="translate(0 ${32 * i})">
 <text x="0" y="23" font-size="18" fill="#eafffb">${window}</text>
 <text x="112" y="23" font-size="18" text-anchor="end" fill="#63ffca">${buys}</text>
 <rect x="125" y="12" width="211" height="10" rx="3" fill="${buys + sells ? "#ff789b" : "#293250"}"/>
 <rect x="125" y="12" width="${211 * ratio}" height="10" rx="3" fill="#62fbd0"/>
 <text x="350" y="23" font-size="18" fill="#ff91a9">${sells}</text></g>`,
    )
    .join("")}</svg>`;
  readout.textContent =
    "Candles unavailable. Bars show buy and sell counts over each trailing period from DEX Screener.";
}
export function mountTape(pools, update, refresh) {
  const chart = document.querySelector("#wsChart"),
    readout = document.querySelector("#wsReadout"),
    select = document.querySelector("#wsPool");
  if (!chart) return;
  chart.dataset.request = String(1 + Number(chart.dataset.request || 0));
  document.querySelector("#wsRefresh").onclick = refresh;
  const previous = select.value;
  select.replaceChildren();
  pools.forEach((p) => {
    const o = document.createElement("option");
    o.textContent =
      String(p.dexId || "DEX").slice(0, 24) +
      " · " +
      String(p.quoteToken?.symbol || "pair").slice(0, 14) +
      " · " +
      price(+p.liquidity.usd) +
      " · " +
      p.pairAddress.slice(0, 6) +
      "…";
    o.value = p.pairAddress;
    select.append(o);
  });
  if (pools.some((p) => p.pairAddress === previous)) select.value = previous;
  select.disabled = !pools.length;
  if (!pools.length) {
    select.onchange = null;
    document
      .querySelectorAll("[data-frame]")
      .forEach((b) => (b.onclick = null));
    select.append(new Option("No verified pool available", ""));
    chart.textContent = "Chart unavailable";
    readout.textContent = "";
    document.querySelector("#pool").href =
      "https://dexscreener.com/solana/" + mint;
    return;
  }
  const keys = [...document.querySelectorAll("[data-frame]")];
  async function load(frame) {
    const pool = pools.find((p) => p.pairAddress === select.value);
    if (!pool) return;
    update(pool);
    document.querySelector("#pool").href =
      "https://dexscreener.com/solana/" + pool.pairAddress;
    for (const el of keys)
      el.setAttribute("aria-pressed", String(el.dataset.frame === frame));
    const ticket = String(1 + Number(chart.dataset.request || 0));
    chart.dataset.request = ticket;
    chart.textContent = "Loading candles…";
    readout.textContent = "";
    const controller = new AbortController(),
      timer = setTimeout(() => controller.abort(), 7300);
    try {
      const res = await fetch(
        "https://api.geckoterminal.com/api/v2/networks/solana/pools/" +
          pool.pairAddress +
          "/ohlcv/" +
          frame +
          "?aggregate=" +
          (frame === "minute" ? 15 : 1) +
          "&limit=52&currency=usd&token=" +
          mint,
        { signal: controller.signal, credentials: "omit" },
      );
      const data = res.ok ? candles(await res.json()) : [];
      if (ticket !== chart.dataset.request || !chart.isConnected) return;
      if (!data.length) throw Error();
      plot(chart, readout, data);
    } catch {
      if (ticket === chart.dataset.request) activity(chart, readout, pool);
    } finally {
      clearTimeout(timer);
    }
  }
  for (const el of keys) el.onclick = () => load(el.dataset.frame);
  select.onchange = () =>
    load(
      document.querySelector("[data-frame][aria-pressed=true]").dataset.frame,
    );
  select.onchange();
}
