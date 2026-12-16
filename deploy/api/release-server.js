// Release the Live Flock Worker from a build the cloud builder made
// (deploy/builder). Run it with the Cloudflare connector's `execute` tool,
// or adapt it to any client of the Cloudflare API: `cloudflare.request`
// calls https://api.cloudflare.com/client/v4 with the session's token.
//
// Fill in the three constants. It:
//   1. reads build/<sha>/live-flock from the BUILDS namespace;
//   2. applies the D1 migrations the database has not had yet, recording
//      each in d1_migrations (the table wrangler uses, so wrangler can take
//      over at any time);
//   3. uploads the bundle as a new Worker version tagged with the commit and
//      deploys it to 100% (the previous version stays for rollback);
//   4. makes sure the workers.dev address is on.
async () => {
  const environment = "staging"; // or "production"
  const sha = "<40-hex commit>";
  const dryRun = false;

  const builds = "8f727a7e297f4106b8b523a5831a553e";
  const envs = {
    staging: {
      script: "live-flock-staging",
      database: "41b2d4d2-77ef-437c-834f-b94a0bc5ede4",
      rateLimit: "1002",
      vars: { ENVIRONMENT: "staging", GAME_URL: "https://fleecefall-staging.rocketsheep.workers.dev/", ALLOW_LOCALHOST: "on" },
    },
    production: {
      script: "live-flock",
      database: "5a51f7f4-1175-4862-a6ea-1fde66cbb479",
      rateLimit: "1001",
      vars: { ENVIRONMENT: "production", GAME_URL: "https://aiyhwhai.github.io/YHWH_Universe/" },
    },
  };
  const e = envs[environment];
  const api = `/accounts/${accountId}`;
  const raw = await cloudflare.request({ method: "GET", path: `${api}/storage/kv/namespaces/${builds}/values/${encodeURIComponent(`build/${sha}/live-flock`)}` });
  const build = typeof raw === "string" ? JSON.parse(raw) : raw;
  if (build.error) throw Error("build failed: " + build.error);

  // 2. Migrations, in file-name order, each once.
  const d1 = (sql, params = []) =>
    cloudflare.request({ method: "POST", path: `${api}/d1/database/${e.database}/query`, body: { sql, params } }).then((r) => r.result);
  await d1("CREATE TABLE IF NOT EXISTS d1_migrations(id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT UNIQUE, applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL)");
  const done = new Set((await d1("SELECT name FROM d1_migrations"))[0].results.map((r) => r.name));
  const pending = Object.keys(build.files).filter((p) => p.endsWith(".sql")).sort()
    .map((p) => p.split("/").pop()).filter((n) => !done.has(n));
  const applied = [];
  for (const name of pending) {
    if (dryRun) { applied.push(name + " (dry run)"); continue; }
    await d1(build.files["live-flock/drizzle/" + name]);
    await d1("INSERT INTO d1_migrations(name) VALUES(?)", [name]);
    applied.push(name);
  }

  // 3. A new version, then a deployment of it.
  const bindings = [
    { type: "d1", name: "DB", id: e.database },
    { type: "plain_text", name: "RELEASE", text: sha },
    // Sign-in limits across isolates (security review S2, worker/limits.js).
    { type: "ratelimit", name: "RATE_LIMIT", namespace_id: e.rateLimit, simple: { limit: 60, period: 60 } },
    ...Object.entries(e.vars).map(([name, text]) => ({ type: "plain_text", name, text })),
  ];
  const metadata = {
    main_module: "index.js",
    compatibility_date: "2025-11-01",
    bindings,
    keep_bindings: ["secret_text"],
    annotations: { "workers/message": `Live Flock ${environment} at ${sha.slice(0, 7)}`, "workers/tag": sha.slice(0, 7) },
  };
  if (dryRun) return { environment, sha, applied, size: build.bundle.length };
  const form = new FormData();
  form.append("metadata", new Blob([JSON.stringify(metadata)], { type: "application/json" }));
  form.append("index.js", new Blob([build.bundle], { type: "application/javascript+module" }), "index.js");
  let exists = true;
  try { await cloudflare.request({ method: "GET", path: `${api}/workers/scripts/${e.script}/settings` }); } catch { exists = false; }
  let version;
  if (!exists) {
    // The first upload creates the Worker and deploys it.
    await cloudflare.request({ method: "PUT", path: `${api}/workers/scripts/${e.script}`, body: form });
    const v = await cloudflare.request({ method: "GET", path: `${api}/workers/scripts/${e.script}/versions` });
    version = v.result.items[0].id;
  } else {
    const v = await cloudflare.request({ method: "POST", path: `${api}/workers/scripts/${e.script}/versions`, body: form });
    version = v.result.id;
    await cloudflare.request({
      method: "POST",
      path: `${api}/workers/scripts/${e.script}/deployments`,
      body: { strategy: "percentage", versions: [{ version_id: version, percentage: 100 }], annotations: { "workers/message": `Release ${sha.slice(0, 7)}` } },
    });
  }
  // 4. The workers.dev address.
  await cloudflare.request({ method: "POST", path: `${api}/workers/scripts/${e.script}/subdomain`, body: { enabled: true, previews_enabled: false } });
  return { environment, sha, version, applied };
};
