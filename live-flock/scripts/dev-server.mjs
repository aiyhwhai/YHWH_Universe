// Run the Live Flock worker locally for browser tests, with an in-memory
// database: node live-flock/scripts/dev-server.mjs [port]
// Requests are accepted from any origin and answered as if they came from the
// game, so a test page can route its Live Flock calls here.
import { createServer } from "node:http";
import worker from "../worker/index.js";
import { memoryD1 } from "../testing/d1.mjs";

const { DB } = memoryD1();
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const port = Number(process.argv[2] || 8787);
createServer(async (req, res) => {
  if (req.method === "OPTIONS") {
    res.writeHead(204, cors);
    return res.end();
  }
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const reply = await worker.fetch(
    new Request("https://local.test" + req.url, {
      method: req.method,
      headers: { Origin: "https://aiyhwhai.github.io", "Content-Type": "text/plain" },
      body: req.method === "POST" ? Buffer.concat(chunks) : undefined,
    }),
    { DB },
  );
  res.writeHead(reply.status, { ...cors, "Content-Type": "application/json" });
  res.end(Buffer.from(await reply.arrayBuffer()));
}).listen(port, () => console.log("Live Flock dev server on http://localhost:" + port));
