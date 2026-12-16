// fleecefall-builder: builds a release of the Live Flock Worker from an exact
// commit of the public repository, inside Cloudflare (deploy/README.md).
//
// Whoever deploys writes a request to the BUILDS KV namespace:
//
//   request = { id, sha, entry?, base?, files?: [path, …] }
//
// Once a minute this Worker takes the request, reads every file from
// raw.githubusercontent.com at that commit, bundles `entry` with the same
// code as `npm run build` (live-flock/scripts/bundle.mjs) and stores
//
//   build/<sha>/<id> = { id, sha, built, bundle?, modules?, files: {path: text} }
//
// for 30 days, or { error } if something failed. It has no public address
// and no credentials: it can only read the public repository and write its
// own namespace. Deploying the result is a separate, authorised step.
import { bundle } from "../../live-flock/scripts/bundle.mjs";

const repository = "https://raw.githubusercontent.com/aiyhwhai/YHWH_Universe/";
const safePath = /^(?!.*\.\.)[\w.-]+(\/[\w.-]+)*$/;

export async function build(want, fetchImpl = fetch) {
  if (!/^[0-9a-f]{40}$/.test(want?.sha || "")) throw Error("sha");
  if (!/^[\w.-]{1,64}$/.test(want.id || "")) throw Error("id");
  const files = {};
  const read = async (path) => {
    if (!safePath.test(path)) throw Error(`path ${path}`);
    if (path in files) return files[path];
    const r = await fetchImpl(repository + want.sha + "/" + path, {
      cf: { cacheTtl: 86400 },
    });
    if (!r.ok) throw Error(`${path}: HTTP ${r.status}`);
    return (files[path] = await r.text());
  };
  const out = { id: want.id, sha: want.sha, built: Date.now() };
  if (want.entry) {
    const b = await bundle({ entry: want.entry, base: want.base || "", read });
    out.bundle = b.code;
    out.modules = b.modules;
  }
  out.files = {};
  for (const path of want.files || []) out.files[path] = await read(path);
  return out;
}

export default {
  async scheduled(_event, env) {
    const want = await env.BUILDS.get("request", "json");
    if (!want) return;
    await env.BUILDS.delete("request");
    let result;
    try {
      result = await build(want);
    } catch (e) {
      result = { id: want.id, sha: want.sha, error: String(e?.message || e) };
    }
    const key = `build/${want.sha}/${want.id}`.slice(0, 480);
    await env.BUILDS.put(key, JSON.stringify(result), {
      expirationTtl: 30 * 86400,
    });
  },
  async fetch() {
    return new Response("Not found", { status: 404 });
  },
};
