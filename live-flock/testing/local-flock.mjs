// The whole Live Flock Worker on a local port, on an in-memory database, set
// up like staging. For trying testing/remote.mjs and the game's online parts
// without a deployment. For tests only.
//
//   node live-flock/testing/local-flock.mjs 8790
import { createServer } from "node:http";
import worker from "../worker/index.js";
import { memoryD1 } from "./d1.mjs";

const port = Number(process.argv[2] || 8790);
const env = {
  DB: memoryD1().DB,
  ENVIRONMENT: "local",
  RELEASE: "0".repeat(40),
  GAME_URL: "https://fleecefall-staging.rocketsheep.workers.dev/",
  ALLOW_LOCALHOST: "on",
};
createServer((req, res) => {
  const chunks = [];
  req.on("data", (c) => chunks.push(c));
  req.on("end", async () => {
    const body = req.method === "GET" || req.method === "HEAD" ? undefined : Buffer.concat(chunks);
    const response = await worker.fetch(
      new Request(`http://localhost:${port}${req.url}`, { method: req.method, headers: req.headers, body }),
      env,
    );
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  });
}).listen(port, () => console.log(`http://localhost:${port}`));
