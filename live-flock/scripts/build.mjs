// Build dist/ for the Worker host: the bundled Worker (scripts/bundle.mjs),
// its hosting settings and the D1 migrations.
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { bundle } from "./bundle.mjs";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const repo = resolve(root, "..");
const dist = resolve(root, "dist");

const { code, modules } = await bundle({
  entry: "live-flock/worker/index.js",
  base: "live-flock",
  read: (path) => readFileSync(resolve(repo, path), "utf8"),
});

rmSync(dist, { recursive: true, force: true });
mkdirSync(resolve(dist, "server"), { recursive: true });
mkdirSync(resolve(dist, ".openai"), { recursive: true });
writeFileSync(resolve(dist, "server/index.js"), code);
cpSync(
  resolve(root, ".openai/hosting.json"),
  resolve(dist, ".openai/hosting.json"),
);
cpSync(resolve(root, "drizzle"), resolve(dist, "drizzle"), { recursive: true });
console.log(`Built ${dist} from ${modules.length} modules`);
