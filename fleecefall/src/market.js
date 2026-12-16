// WallSheep market data (H1, H2). This module loads only when the player walks
// into WallSheep: nothing else in Fleecefall imports it statically, and
// tests/fleecefall.test.mjs fails if that changes. It only reads public prices.
// There is no wallet, no signing, no trading and no simulated transaction here;
// the venues are outside sites the player opens in a new tab.
//
// States, always told truthfully:
//   loading      first request in flight and nothing saved yet
//   live         read from the price feed less than two minutes ago
//   delayed      the last good reading is 2 to 15 minutes old (refresh failing)
//   stale        the last good reading is older than 15 minutes
//   unavailable  no reading at all: offline, blocked, or the feed has no pool
export const mint = "2jw72Az3i6TqcGcFcd61ZB1JtmpKCHrKjpt7udajpump";
export const feedHost = "https://api.dexscreener.com/";
const feeds = ["token-pairs/v1/solana/", "latest/dex/tokens/"];
export const LIVE_MS = 2 * 60e3;
export const STALE_MS = 15 * 60e3;
const CACHE_KEY = "fleecefallMarket";
const TIMEOUT = 6700;

// The four venue buildings. Same addresses as the classic exchange
// (src/exchange.js); the test keeps them in step.
export const venues = Object.freeze({
  jupiter: Object.freeze({ name: "Jupiter", kind: "Swap", color: "#68feda", url: "https://jup.ag/swap?sell=So11111111111111111111111111111111111111112&buy=" + mint }),
  pump: Object.freeze({ name: "pump.fun", kind: "Token page", color: "#aeff82", url: "https://pump.fun/coin/" + mint }),
  meteora: Object.freeze({ name: "Meteora", kind: "Liquidity pools", color: "#f8b2fd", url: "https://app.meteora.ag/" }),
  pancake: Object.freeze({ name: "PancakeSwap", kind: "Solana swaps", color: "#ffcc82", url: "https://pancakeswap.finance/swap?chain=sol" }),
});

const num = (v) => (v === null || v === undefined || v === "" ? NaN : Number(v));
const finite = (v) => Number.isFinite(num(v));

/** The deepest Solana pool for the mint with a real price and liquidity. */
export function bestPool(list) {
  if (!Array.isArray(list)) return null;
  return (
    list
      .filter((p) => p && p.chainId === "solana" && p.baseToken?.address === mint && num(p.priceUsd) > 0 && num(p.liquidity?.usd) > 0)
      .sort((a, b) => num(b.liquidity.usd) - num(a.liquidity.usd))[0] ?? null
  );
}

/** Keep only plain numbers and short strings from a pool, for display and the cache. */
export function reading(pool, at) {
  const pick = (v) => (finite(v) ? num(v) : null);
  return {
    at,
    price: pick(pool.priceUsd),
    change24: pick(pool.priceChange?.h24),
    change1: pick(pool.priceChange?.h1),
    liquidity: pick(pool.liquidity?.usd),
    volume24: pick(pool.volume?.h24),
    marketCap: pick(pool.marketCap),
    buys24: pick(pool.txns?.h24?.buys),
    sells24: pick(pool.txns?.h24?.sells),
    dex: String(pool.dexId || "solana").slice(0, 24).replace(/[^\w .-]/g, ""),
  };
}

export function stateOf(snap, now, { loading = false } = {}) {
  if (!snap) return loading ? "loading" : "unavailable";
  const age = now - snap.at;
  if (age < LIVE_MS) return "live";
  if (age < STALE_MS) return "delayed";
  return "stale";
}

function load(storage) {
  try {
    const s = JSON.parse(storage.getItem(CACHE_KEY));
    return s && Number.isFinite(s.at) && Number.isFinite(s.price) ? s : null;
  } catch {
    return null;
  }
}

/**
 * The market feed. `read()` returns the current snapshot (or null) and the
 * state; `refresh()` asks the price feed again. Readings are cached on this
 * device so a later visit can show the last price, clearly marked as old.
 */
export function createMarket({ fetchImpl = globalThis.fetch, storage = globalThis.localStorage, now = () => Date.now() } = {}) {
  let snap = load(storage), pending = null, lastError = "";
  const listeners = new Set();
  const emit = () => listeners.forEach((fn) => fn(api.read()));
  async function ask() {
    for (const feed of feeds) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), TIMEOUT);
      try {
        const res = await fetchImpl(feedHost + feed + mint, { signal: controller.signal, cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer" });
        if (!res.ok) {
          lastError = "http " + res.status;
          continue;
        }
        const data = await res.json();
        const pool = bestPool(Array.isArray(data) ? data : data?.pairs);
        if (!pool) {
          lastError = "no pool";
          continue;
        }
        return reading(pool, now());
      } catch (e) {
        lastError = e?.name === "AbortError" ? "timeout" : "network";
      } finally {
        clearTimeout(timer);
      }
    }
    return null;
  }
  const api = {
    read: () => ({ snap, state: stateOf(snap, now(), { loading: !!pending }), error: lastError, offline: globalThis.navigator?.onLine === false }),
    async refresh() {
      if (pending) return pending;
      emit();
      pending = (async () => {
        const next = await ask();
        if (next) {
          snap = next;
          lastError = "";
          try {
            storage.setItem(CACHE_KEY, JSON.stringify(snap));
          } catch {}
        }
        return next;
      })().finally(() => {
        pending = null;
        emit();
      });
      return pending;
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
  return api;
}
