// L2: per-address limits on the operations anyone can call before signing in.
//
// Sign-in challenges share one table capped at 2,048 open rows (accounts.js),
// so without a per-address limit a single machine could fill it and lock
// everyone else out of signing in for five minutes. When the deployment binds
// Cloudflare's rate limiter as RATE_LIMIT it decides; otherwise each isolate
// keeps a small window of its own, which still stops one machine on its own.
// Requests without CF-Connecting-IP (local tests, the dev server) are not
// limited. Budgets allow a classroom behind one address to sign in together.
export const budgets = Object.freeze({
  challenge: [60, 60000],
  verify: [60, 60000],
});
const windows = new Map();
export async function allowed(env, request, kind, now = Date.now()) {
  const budget = budgets[kind];
  const address = request.headers.get("CF-Connecting-IP");
  if (!budget || !address) return true;
  const key = kind + ":" + address;
  if (env?.RATE_LIMIT?.limit) {
    try {
      return (await env.RATE_LIMIT.limit({ key })).success !== false;
    } catch {
      return true;
    }
  }
  const [max, span] = budget;
  let w = windows.get(key);
  if (!w || now - w.start >= span) {
    w = { start: now, n: 0 };
    windows.set(key, w);
  }
  w.n++;
  if (windows.size > 4096)
    for (const [k, v] of windows) if (now - v.start >= span) windows.delete(k);
  return w.n <= max;
}
