// Which game a deployment serves (build list A3, A4). Each environment sets
// these as Worker variables (see deploy/README.md); a deployment without them
// keeps the original public game, so older hosts behave exactly as before.
//
//   GAME_URL         the game's address, used in the Phantom sign-in message
//                    and the service page's play link
//   GAME_ORIGINS     extra browser origins allowed to call /v1, separated by
//                    commas or spaces (GAME_URL's own origin is always allowed)
//   ALLOW_LOCALHOST  "on" also allows http://localhost and http://127.0.0.1 on
//                    any port. Staging only: it lets a developer's copy of the
//                    game talk to staging.
const original = "https://aiyhwhai.github.io/HWYH/";
const urlPattern = /^https:\/\/[a-z0-9.-]+(:\d{1,5})?\/[\w./-]*$/i;
const originPattern = /^https?:\/\/[a-z0-9.-]+(:\d{1,5})?$/i;
const local = /^http:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?$/;

export function siteOf(env = {}) {
  const url = urlPattern.test(env.GAME_URL || "") ? env.GAME_URL : original;
  const { host, origin } = new URL(url);
  const origins = [
    origin,
    ...String(env.GAME_ORIGINS || "")
      .split(/[\s,]+/)
      .filter((o) => originPattern.test(o) && o !== origin),
  ];
  return { url, host, origin, origins, localhost: env.ALLOW_LOCALHOST === "on" };
}

// Whether a browser on `origin` may call the service.
export const allowedOrigin = (site, origin) =>
  typeof origin === "string" &&
  (site.origins.includes(origin) || (site.localhost && local.test(origin)));
