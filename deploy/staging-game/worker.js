// fleecefall-staging: the staging copy of the game (build list A5).
//
// It serves the site exactly as GitHub Pages would, but from one pinned
// commit (the RELEASE variable) read from raw.githubusercontent.com, so a
// release is "deploy a version with a new RELEASE" and a rollback is
// "deploy the previous version" (deploy/README.md). The game picks the
// staging Live Flock by this host name (src/environments.js).
//
// Responses are cached at the edge per commit: a commit's files never change.
const repository = "https://raw.githubusercontent.com/aiyhwhai/YHWH_Universe/";
const types = {
  html: "text/html; charset=utf-8",
  js: "text/javascript; charset=utf-8",
  mjs: "text/javascript; charset=utf-8",
  css: "text/css; charset=utf-8",
  json: "application/json; charset=utf-8",
  webmanifest: "application/manifest+json",
  svg: "image/svg+xml",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
  ico: "image/x-icon",
  glb: "model/gltf-binary",
  gltf: "model/gltf+json",
  bin: "application/octet-stream",
  wasm: "application/wasm",
  mp3: "audio/mpeg",
  ogg: "audio/ogg",
  wav: "audio/wav",
  m4a: "audio/mp4",
  mp4: "video/mp4",
  webm: "video/webm",
  woff: "font/woff",
  woff2: "font/woff2",
  ttf: "font/ttf",
  txt: "text/plain; charset=utf-8",
  md: "text/plain; charset=utf-8",
  xml: "application/xml",
};
// The server's source, tests and tooling are not part of the site.
const hidden = /^\/(live-flock|deploy|tests|\.github|\.git)(\/|$)|\/\.[^/]/;

export function sourcePath(pathname) {
  let path;
  try {
    path = decodeURIComponent(pathname);
  } catch {
    return null; // A malformed escape such as "%E0%A4%A".
  }
  if (path.includes("..") || path.includes("\\") || path.includes("\0")) return null;
  if (hidden.test(path)) return null;
  if (path.endsWith("/")) path += "index.html";
  return path;
}

const banner = (release) =>
  `<div role="note" style="position:fixed;z-index:2147483647;left:0;right:0;bottom:0;padding:2px 8px;font:12px/1.4 system-ui,sans-serif;background:#ffd34d;color:#1a1300;text-align:center;pointer-events:none">Staging · release ${release.slice(0, 7)} · test server, saves here may be reset</div>`;

export async function serve(request, env, ctx, fetchImpl = fetch, cache = globalThis.caches?.default) {
  const release = env.RELEASE || "";
  if (!/^[0-9a-f]{40}$/.test(release))
    return new Response("Staging has no release yet", { status: 503 });
  if (request.method !== "GET" && request.method !== "HEAD")
    return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });
  const url = new URL(request.url);
  if (url.pathname === "/__release")
    return Response.json(
      { environment: "staging", release },
      { headers: { "Cache-Control": "no-store" } },
    );
  const path = sourcePath(url.pathname);
  if (!path) return new Response("Not found", { status: 404 });
  // A folder without its slash: send the browser to the slash, as Pages does.
  const last = path.split("/").pop();
  if (!last.includes(".") && !path.endsWith("/index.html")) {
    return Response.redirect(url.origin + url.pathname + "/" + url.search, 301);
  }
  const ext = last.split(".").pop().toLowerCase();
  const key = new Request(`https://cache.invalid/${release}${path}`);
  let response = cache && (await cache.match(key));
  if (!response) {
    const upstream = await fetchImpl(repository + release + path, {
      cf: { cacheTtl: 86400, cacheEverything: true },
    });
    if (upstream.status === 404) return new Response("Not found", { status: 404 });
    if (!upstream.ok) return new Response("Upstream unavailable", { status: 502 });
    let body = await upstream.arrayBuffer();
    if (ext === "html") {
      const text = new TextDecoder().decode(body);
      body = text.replace(/<\/body>/i, (m) => banner(release) + m);
      if (body === text) body = text + banner(release);
    }
    response = new Response(body, {
      headers: {
        "Content-Type": types[ext] || "application/octet-stream",
        // Same rule as GitHub Pages: short-lived, revalidated. The game's own
        // ?v= stamps make versioned files safe to keep.
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "strict-origin-when-cross-origin",
        "X-Robots-Tag": "noindex",
        "X-Release": release,
      },
    });
    if (cache) ctx?.waitUntil?.(cache.put(key, response.clone()));
  }
  const out = new Response(request.method === "HEAD" ? null : response.body, response);
  // Same rule as GitHub Pages: short-lived and revalidated, except files the
  // game stamps with ?v=<hash> (tests/versions.test.mjs), which never change.
  out.headers.set(
    "Cache-Control",
    url.searchParams.has("v") ? "public, max-age=86400, immutable" : "public, max-age=60",
  );
  return out;
}

export default {
  fetch: (request, env, ctx) => serve(request, env, ctx),
};
