// Which Live Flock server this copy of the game talks to (build list A4).
//
// The page's own address decides, so a link can never send a session to
// another server: the public site uses production, the staging copy (A5)
// uses staging, and a developer's local copy uses staging too (staging
// allows localhost; production never does). deploy/README.md lists the
// deployments behind these addresses.
export const environments = {
  production: {
    name: "production",
    endpoint: "https://live-flock.rocketsheep.workers.dev/v1",
    // The address named in the Phantom sign-in text; the server's GAME_URL.
    site: "https://aiyhwhai.github.io/YHWH_Universe/",
  },
  staging: {
    name: "staging",
    endpoint: "https://live-flock-staging.rocketsheep.workers.dev/v1",
    site: "https://fleecefall-staging.rocketsheep.workers.dev/",
  },
};

const stagingHost = /^([a-z0-9-]+-)?fleecefall-staging\.rocketsheep\.workers\.dev$/;
const localHost = /^(localhost|127\.0\.0\.1|\[::1\])$/;

export function environmentFor(location) {
  const host = String(location?.hostname || "").toLowerCase();
  if (stagingHost.test(host) || localHost.test(host)) return environments.staging;
  return environments.production;
}
