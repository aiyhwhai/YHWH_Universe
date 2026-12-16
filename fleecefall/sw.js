// Fleecefall's offline copy (K5). Files with a ?v= version in their address
// never change, so they are kept after the first visit and served from this
// device; the page itself is asked from the network first and falls back to
// the copy when offline. Only same-site files are kept: price feeds, the Live
// Flock server and anything else on another host always go to the network.
const CACHE = "fleecefall-v1";
const SHELL = "./";

self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.add(SHELL)).catch(() => {}));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("fleecefall-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// The page lists the files it loaded before this worker was running, so the
// first visit is enough to play offline next time.
self.addEventListener("message", (e) => {
  const list = Array.isArray(e.data?.warm) ? e.data.warm : [];
  const own = list.filter((u) => typeof u === "string" && new URL(u, location.href).origin === location.origin).slice(0, 200);
  // Older versions of the same files are dropped, so the copy never grows.
  const current = new Map(own.map((u) => [new URL(u, location.href).pathname, new URL(u, location.href).search]));
  e.waitUntil(
    caches.open(CACHE).then(async (c) => {
      await Promise.all(own.map((u) => c.match(u).then((hit) => hit || c.add(u).catch(() => {}))));
      for (const req of await c.keys()) {
        const u = new URL(req.url);
        if (/[?&]v=/.test(u.search) && current.has(u.pathname) && current.get(u.pathname) !== u.search) await c.delete(req);
      }
    }),
  );
});

async function fromCacheFirst(req) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok && res.type === "basic") cache.put(req, res.clone());
  return res;
}
async function fromNetworkFirst(req, key = req) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(req);
    if (res.ok && res.type === "basic") cache.put(key, res.clone());
    return res;
  } catch (err) {
    const hit = await cache.match(key, { ignoreSearch: true });
    if (hit) return hit;
    throw err;
  }
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (req.mode === "navigate") {
    // Only Fleecefall's own page; the classic game keeps its own behaviour.
    if (url.pathname.startsWith(new URL(SHELL, location.href).pathname)) e.respondWith(fromNetworkFirst(req, SHELL));
    return;
  }
  if (/[?&]v=[\da-f]{6,}/.test(url.search)) e.respondWith(fromCacheFirst(req));
  else if (/\.(woff2?|png|webp|svg|json|glb)$/.test(url.pathname)) e.respondWith(fromNetworkFirst(req));
});
