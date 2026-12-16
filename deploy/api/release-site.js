// Release the staging copy of the game at a commit (build list A5): a new
// version of the `fleecefall-staging` Worker whose RELEASE variable is the
// commit, deployed to 100%. Its code is deploy/staging-game/worker.js; the
// copy uploaded last is kept in KV (source/fleecefall-staging.js) so a
// release does not need the code again. Run with the Cloudflare connector's
// `execute` tool.
async () => {
  const sha = "<40-hex commit>";
  const api = `/accounts/${accountId}`;
  const code = await cloudflare.request({ method: "GET", path: `${api}/storage/kv/namespaces/8f727a7e297f4106b8b523a5831a553e/values/${encodeURIComponent("source/fleecefall-staging.js")}` });
  const metadata = {
    main_module: "worker.js",
    compatibility_date: "2025-11-01",
    bindings: [{ type: "plain_text", name: "RELEASE", text: sha }],
    annotations: { "workers/message": `Staging site at ${sha.slice(0, 7)}`, "workers/tag": sha.slice(0, 7) },
  };
  const form = new FormData();
  form.append("metadata", new Blob([JSON.stringify(metadata)], { type: "application/json" }));
  form.append("worker.js", new Blob([code], { type: "application/javascript+module" }), "worker.js");
  const v = await cloudflare.request({ method: "POST", path: `${api}/workers/scripts/fleecefall-staging/versions`, body: form });
  await cloudflare.request({
    method: "POST",
    path: `${api}/workers/scripts/fleecefall-staging/deployments`,
    body: { strategy: "percentage", versions: [{ version_id: v.result.id, percentage: 100 }] },
  });
  return { sha, version: v.result.id };
};
