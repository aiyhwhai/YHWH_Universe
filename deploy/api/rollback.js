// Roll a Worker back to the version that was serving before the current one
// (build list A6). `script` is live-flock, live-flock-staging or
// fleecefall-staging. Prints both versions and the commit each was built
// from (its `workers/tag` annotation). Run with the Cloudflare connector's
// `execute` tool; `wrangler rollback` or the dashboard do the same.
async () => {
  const script = "live-flock-staging";
  const api = `/accounts/${accountId}/workers/scripts/${script}`;
  const deployments = (await cloudflare.request({ method: "GET", path: `${api}/deployments` })).result.deployments;
  const current = deployments[0].versions[0].version_id;
  const versions = (await cloudflare.request({ method: "GET", path: `${api}/versions` })).result.items;
  const index = versions.findIndex((v) => v.id === current);
  const previous = versions[index + 1];
  if (!previous) throw Error("No earlier version to roll back to");
  await cloudflare.request({
    method: "POST",
    path: `${api}/deployments`,
    body: { strategy: "percentage", versions: [{ version_id: previous.id, percentage: 100 }], annotations: { "workers/message": "Rollback", "workers/triggered_by": "rollback" } },
  });
  const tag = (v) => v.annotations?.["workers/tag"] ?? null;
  return { script, from: { id: current, tag: tag(versions[index]) }, to: { id: previous.id, tag: tag(previous) } };
};
