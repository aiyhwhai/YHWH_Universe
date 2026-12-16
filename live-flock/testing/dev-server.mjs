// A local Live Flock for browser tests and for trying the game's online parts
// without a deployment: the real worker on an in-memory database.
//
//   node live-flock/testing/dev-server.mjs 8787 [pilots]
//
// Prints one JSON line, { endpoint, pilots: [{ session, pilot, code }] }, with
// that many pilots already signed in (Phantom keys made up on the spot). Any
// page may call it: it answers CORS for every origin and presents requests
// to the worker as coming from the game's site. For tests only.
import { createServer } from "node:http";
import { server } from "./pilot.mjs";

const port = Number(process.argv[2] || 8787);
const count = Number(process.argv[3] || 2);
const live = server();
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

const pilots = [];
for (let i = 0; i < count; i++) {
  const p = await live.signIn();
  const me = (await p.as("me")).body;
  pilots.push({ session: p.session, pilot: me.pilot ?? p.pilot, code: me.code });
}

createServer((req, res) => {
  if (req.method === "OPTIONS") {
    res.writeHead(204, cors).end();
    return;
  }
  if (req.method !== "POST" || req.url !== "/v1/account") {
    res.writeHead(404, cors).end("{}");
    return;
  }
  let text = "";
  req.setEncoding("utf8");
  req.on("data", (chunk) => (text += chunk));
  req.on("end", async () => {
    let payload;
    try {
      payload = JSON.parse(text);
    } catch {
      res.writeHead(400, cors).end("{}");
      return;
    }
    const { status, body } = await live.send(payload);
    res
      .writeHead(status, { ...cors, "Content-Type": "application/json" })
      .end(JSON.stringify(body));
  });
}).listen(port, () => {
  console.log(
    JSON.stringify({ endpoint: `http://localhost:${port}/v1`, pilots }),
  );
});
