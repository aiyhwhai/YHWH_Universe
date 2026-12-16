# L2 security review: Fleecefall client and Live Flock server

Reviewed on 16 December 2026 against `main` at `8220564` plus the changes in this pull request. Scope: the Fleecefall client (`fleecefall/`, `src/save/`, `src/session.js`), its offline copy (`fleecefall/sw.js`), and the Live Flock worker (`live-flock/worker/`, migrations in `live-flock/drizzle/`). The classic game's own pages and the Buy Wool desk's payment path were read only where Fleecefall touches them; the desk stays switched off and still needs H4 (legal) and H6 (payment security review) before it is tested with money.

This is a code review by an AI assistant, not a penetration test or an audit by a security firm. It is a strong first pass to fix the obvious and list what to look at, and it should be repeated by a person before launch (M2).

## Summary

| # | Severity | Finding | Status |
|---|---|---|---|
| S1 | **High** | Signed-in traffic goes to an endpoint outside Fred's accounts | **Open, needs Fred (A3, A4)** |
| S2 | Medium | One machine could fill the sign-in challenge table and stop everyone signing in | Fixed here |
| S3 | Medium | The Fleecefall page had no Content-Security-Policy | Fixed here |
| S4 | Low | Server numbers reached HTML through `t()` slots without coercion | Fixed here |
| S5 | Low | No page-wide referrer policy | Fixed here |
| S6 | Low | No `frame-ancestors` (GitHub Pages can't send headers) | Open, move host at A5 |
| S7 | Low | Anonymous room endpoints rely on global caps, not per-address limits | Open, a Cloudflare rule at A3 |
| S8 | Info | `Origin` is a CSRF guard, not authentication | Accepted by design |
| S9 | Info | Age locks and payment records survive account deletion | By design; now in the privacy draft |

Everything else checked held up; the list of what was checked is under [What was checked and held](#what-was-checked-and-held).

## Findings

### S1 · High · Signed-in traffic goes to an endpoint outside Fred's accounts

`src/session.js` sends every account request (session secrets, the cloud save, the declared birth month, Flock, reports, Loomworks text) to `https://rocketsheep-live-flock.safepesto5.chatgpt.site/v1`. That host isn't one of Fred's, and nothing in the repository says who runs it or what it logs. The handoff already lists A3 (a Cloudflare account) and A4 (point the client at our server); this finding is the security reason to treat them as launch blockers.

**Until then:** don't promote sign-in in Fleecefall to real players. Guests are unaffected: guests never talk to the server.
**Fix (A4):** one line in `src/session.js`. The new CSP names the endpoint, and `tests/fleecefall.test.mjs` ("L2: the Content-Security-Policy names the real endpoint…") fails until the CSP is updated with it, so the two can't drift.

### S2 · Medium · Sign-in challenge flood (fixed)

`op: "challenge"` needs no session and inserts a row into `pilot_challenges`, which holds at most 2,048 open challenges for five minutes (`accounts.js`). About 7 requests a second from one machine kept it full, and every real sign-in got `busy`.

**Fix:** `live-flock/worker/limits.js` limits `challenge` and `verify` per address (`CF-Connecting-IP`): 60 a minute each, enough for a classroom behind one address. If the deployment binds Cloudflare's rate limiter as `RATE_LIMIT`, it decides; otherwise each isolate keeps its own window, which still stops a single machine. A flood now needs dozens of addresses instead of one. Test: `live-flock/accounts.test.mjs` "sign-in challenges are limited per address".
**For A3:** add Cloudflare's rate-limiting binding so the limit holds across isolates, then check the syntax against the Workers docs of the day:

```toml
[[ratelimits]]
name = "RATE_LIMIT"
namespace_id = "1001"
simple = { limit = 60, period = 60 }
```

### S3 · Medium · No Content-Security-Policy on the Fleecefall page (fixed)

Server text (friend labels, room names, Loomworks messages, report notes) is escaped before it reaches `innerHTML`, and I found no unescaped path (see S4 and the checks below). A CSP is the second wall if one is ever missed: it stops injected script from running and from sending a session secret anywhere.

**Fix:** a `<meta http-equiv="Content-Security-Policy">` in `fleecefall/index.html`:

```
default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline';
img-src 'self' data: blob:; font-src 'self'; media-src 'self' data: blob:;
connect-src 'self' data: blob: <Live Flock endpoints> https://api.dexscreener.com http://localhost:* http://127.0.0.1:*;
worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'
```

- No inline script anywhere; the one inline `onclick` (the start-up error's *Try again*) is now a listener.
- `style-src 'unsafe-inline'` stays because the interface sets `style=` attributes in many places; styles can't run code.
- `localhost` in `connect-src` is for the local test server; it gives an attacker nothing.
- Tests: the unit test above checks the rules, that no source writes an inline handler or a `javascript:` URL, and that every host `market.js` calls is allowed. `tests/fleecefall.py` §15 plays the opening, tutorial, builder, photo mode, WallSheep's feed and a district hub **with the CSP on** and fails on any `securitypolicyviolation`. The other browser tests bypass the CSP only because Playwright's `wait_for_function` uses `eval`.

### S4 · Low · Unchecked numbers in `t()` slots (fixed)

`t()` fills `{slots}` without escaping, by design (some slots carry `<kbd>`). Callers escape strings, but a few server numbers went in raw: friend medal and gold counts and island stage in the Flock list, and gold and medal counts on friends boards (`fleecefall/src/social.js`). The server computes these with `COUNT(*)`, so today they are numbers; a compromised or impersonated server (see S1) could have sent markup. They now pass through `num()`, which keeps whole non-negative numbers only. `together.js` already did this.

### S5 · Low · Referrer (fixed)

Every `fetch` already sent `referrerPolicy: "no-referrer"`. The page now also has `<meta name="referrer" content="no-referrer">`, so links out (venue pages in WallSheep, pinned Loomworks links) don't tell other sites where the player came from.

### S6 · Low · No `frame-ancestors` (open)

GitHub Pages can't send response headers, and `frame-ancestors` doesn't work from a `<meta>` tag, so another site could frame Fleecefall. The risk is small: nothing destructive happens in one click (account deletion needs a typed phrase, and nothing in Fleecefall spends real money). **Recommendation:** when A5 sets up staging, serve the site from Cloudflare Pages (or anything that sends headers) with `Content-Security-Policy: frame-ancestors 'self'` and the same policy as the meta tag.

### S7 · Low · Anonymous room endpoints (open)

`/v1` (guest presence), `/v1/pool`, `/v1/screen` and `/v1/snooker` need no account, by design. Rooms hold 12 and rows expire in seconds, so a flood can fill rooms but can't grow storage or touch accounts or Wool. **Recommendation for A3:** a Cloudflare WAF rate-limiting rule per IP on `/v1*` (for example 600 requests a minute, well above a player's 4 a second). It's configuration, not code.

### S8 · Info · `Origin` is not authentication

The worker refuses requests whose `Origin` isn't `https://aiyhwhai.github.io`. That stops other websites from using a player's browser against the API, but a script outside a browser can send any `Origin`. The protection against cheating is elsewhere and holds: requests never carry amounts or prices, the ledger is append-only and enforced by database triggers, rewards are claims the server checks, and no endpoint moves Wool between players (`docs/save/trust-rules.md`).

### S9 · Info · What survives account deletion

`delete` (typed phrase) removes everything tied to the pilot across all 30+ tables, which I checked against every `CREATE TABLE` in the migrations. Two things are kept on purpose and are now stated in the privacy policy draft: confirmed Wool purchases, with the pilot replaced by a random tag (a payment record; H4 decides how long), and an under-16 age lock, held against a one-way digest of the sign-in identity, holding only the birth month, until the player turns 16. Reports other players filed about the deleted pilot stay open for moderation, tied to the same digest.

## What was checked and held

**Sign-in (`accounts.js`)**
- Phantom: the signed message binds the domain, the game URL, a single-use 256-bit nonce, issue and expiry times, and says it authorises no transaction. The challenge is consumed by a conditional `DELETE … RETURNING`, so a proof can't be replayed or used twice in parallel.
- Google: RS256 only, keys only from Google's fixed certificate URL (never from the token), `iss`, `aud`, `azp`, `nonce` (the server's single-use challenge), `exp` and a tight `iat` window are all checked; tokens are length-capped.
- Sessions: 256-bit random secrets kept by the client in `sessionStorage` (one tab), stored by the server only as SHA-256 digests, 12-hour expiry, swept on use. Provider identities are stored only as digests.

**Requests (`index.js`)**
- Only `POST` with `text/plain` (no CORS preflight path to abuse), size-capped while streaming (128 KB for accounts, 26 KB elsewhere) before parsing, JSON objects only. Errors are plain codes; internal errors become a generic `retry`.
- All SQL uses bound parameters. The places that build SQL text (`pilotOf`, `shielded`, `underAge`, `handOverAll`, `wool_asserts`) only splice fixed fragments and placeholder names, never request data.

**Money and progress (`ledger.js`, `cloud.js`, `desk.js`)**
- The trust rules in `docs/save/trust-rules.md` hold in the code read: prices and payouts from `src/save/economy.js` only; `(pilot, op)` uniqueness makes retries apply once; triggers refuse a chain break or a negative balance.
- The Buy Wool desk refuses every operation unless `WOOL_DESK=on` and `WOOL_RECEIVER` are set. Not reviewed further: H6 is a separate review.

**People and safety (`social.js`, `loom.js`, `age.js`, `index.js` chat)**
- Blocks hide both people from each other in rooms; mutes stop chat, voice and calls; reports are capped at ten a day; under-16 pilots can't send or read room chat or use voice, server side.
- Loomworks pins: `https` only, no credentials or port, an allowlist of share hosts, fragment dropped; the client only links `https://` URLs with `rel="noopener noreferrer"`.
- Room chat refuses control and bidirectional-override characters (`‪-‮`, `⁦-⁩`), so a message can't visually reorder text.

**Aureus holding check (`gate.js`)**
- Only the wallet that signed in can ask, the session is re-checked after the slow RPC call, and every token account counted must be owned by that wallet and hold the right mint with 6 decimals. Client "hints" only narrow the lookup; they can't add someone else's balance.

**Client**
- `innerHTML` paths in `main.js`, `social.js`, `together.js`, `wallsheep.js`, `builder.js` and `starmap.js` escape server and player text with `esc()`; a test already checks Loomworks text is escaped. The new photo mode writes only fixed text and an `<img>` of a local `blob:` URL.
- The server address can only be changed by a global set before the page loads (the test hook), never by the URL.
- Share links (`?district=`, `?map`, …) only open screens; classic links go through the `src/classic-links.js` allowlist, which has no key that spends, buys or changes settings (tested).
- The offline copy (`sw.js`) caches same-origin GETs only, and the page's "warm" list is filtered to its own origin.
- WallSheep reads prices with `credentials: "omit"` and no referrer, only after the player opts in, and Fleecefall has no wallet API (tested).
- Diagnostics stay on the device and scrub addresses, tokens, emails and query strings (tested).

## Follow-ups for a person

1. A3/A4 (S1) before any public sign-in.
2. The `RATE_LIMIT` binding and a WAF rule (S2, S7) when the Cloudflare account exists.
3. Headers hosting at A5 (S6).
4. H6, the payment security review, before the desk is ever switched on.
5. Repeat this review by a person, and run a dependency check of `assets/three.module.min.js` (r169) and the vendored GLTFLoader, before M2.

## Update: our own servers

The CSP's `connect-src` now also allows `https://live-flock.rocketsheep.workers.dev` and `https://live-flock-staging.rocketsheep.workers.dev`, the Live Flock servers on Fred's Cloudflare (PR 24 picks between them by the page's address). Once PR 24 is merged and nothing uses `…safepesto5.chatgpt.site`, remove that origin from the CSP; S1 is then closed.
