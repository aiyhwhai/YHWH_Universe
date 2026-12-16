# Handoff: RocketSheep Fleecefall, 16 December 2026

This folder is the handoff set for Fred: everything is here to check. Statements are about the code on each pull request's branch on 16 December 2026. Numbers are given only where they were measured, and each says how.

| Document | What it holds |
|---|---|
| [This page](#what-shipped) | What shipped in each open PR, what was tested, what is incomplete, what waits on a provider or a permission, test evidence, rollback |
| [architecture.md](architecture.md) | Technical architecture and the client–server protocol |
| [functional-spec.md](functional-spec.md) | What a player can do, screen by screen, with the complete controls |
| [traceability.md](traceability.md), [traceability.csv](traceability.csv) | R01–R40, T01–T40 and all 150 Build list ids, with status and evidence |
| [remaining.md](remaining.md) | What remains, in priority order |
| [accessibility.md](accessibility.md) | The accessibility checklist, the screens it runs on, what it found and fixed (J5, T34) |
| [security-review.md](security-review.md) | L2 security review of the client and the Live Flock server, with findings and fixes |
| [bug-bash.md](bug-bash.md) | L6 bug bash: what was played, what broke, what was fixed |
| [../legal/](../legal/) | L3 privacy policy and terms, **drafts for a lawyer's review** |
| [../fleecefall/README.md](../fleecefall/README.md) | Fleecefall's own README: player view, decisions to check, models, performance |

The original HWYH repository was not changed. Nothing was deployed, merged, signed or paid. All work is in `aiyhwhai/YHWH_Universe`, in open pull requests.

## What shipped

| PR | Branch → base | What it adds | CI on its head (16 Dec, about 07:30 UTC) |
|---|---|---|---|
| [11](https://github.com/aiyhwhai/YHWH_Universe/pull/11) | `claude/project-thread-a1ucwn` → main | RocketSheep Fleecefall at `/fleecefall/`: opening, tutorial, home island, builder and shop, star map, district hubs, WallSheep (opt-in), Flock and cloud backup client, settings, rebinding, gamepad, touch, European Portuguese, sound captions, offline copy, diagnostics, the common game frame for classic games (E20) | Verify and all four browser shards passed on `7773ad5`; this handoff commit re-runs them |
| [12](https://github.com/aiyhwhai/YHWH_Universe/pull/12) | `claude/project-thread-fqufdi` → main | Moonpool snooker (table, aiming, three computer opponents, practice, trick shots, online frames on `POST /v1/snooker`), our own 8-ball replacing Miniclip, tennis, surf, snowboard and Speed upgrades | Verify and one shard passed; four shards were still running |
| [13](https://github.com/aiyhwhai/YHWH_Universe/pull/13) | `claude/project-thread-7lgsbn` → main | Server side: age rules, island visits, daily and weekly goals, seasonal cups, chat safety in the relay, Loomworks rooms, server-stamped live heats, 2/6/12-player network simulation | Verify and three shards passed; the jetpack shard failed with the known 60 s tennis wait timeout (`FAIL jetpack 196s`), which PR 15 fixes |
| [14](https://github.com/aiyhwhai/YHWH_Universe/pull/14) | `claude/project-thread-0tb4qq` → PR 11's branch | The twenty pilots, the rocket and the launch pad as Blender models in Fleecefall | Verify passed; browser shards were still running |
| [15](https://github.com/aiyhwhai/YHWH_Universe/pull/15) | `claude/jetpack-ci-timeout` → main | Longer waits in `tests/jetpack.py` for points played on slow runners | All five jobs passed |

**GitHub Actions stopped running at about 07:40 UTC.** Every job since then is refused with "recent account payments have failed or your spending limit needs to be increased" (Billing & plans on Fred's account), so the latest pushes have no CI result. PR 11's head (`0685d30`) was checked locally instead with the same commands: Verify (`node --check` on all sources, 361 Node tests, 61 Live Flock tests, worker build and validate) and the full `tests/fleecefall.py` all pass. Its previous code commit `7773ad5` passed all five CI jobs. Once billing is fixed, re-run the failed jobs.

Merge order that avoids trouble: 15 first (it unblocks flaky CI for the others), then 11, then 14 (its base moves to main), then 12 and 13 in either order, **renumbering the second one's `0008_*.sql` migration** because both PRs add a migration numbered 0008.

## What was tested, and how

- **Node tests** (`node --test tests/*.test.mjs`): 361 pass on PR 11's branch, run locally on this commit and in CI's Verify job. They cover save schema and migration, the ledger tables, medal sync and payouts, builder rules, growth, translations (every string has European Portuguese with the same slots), WallSheep's isolation and states, sound cues, diagnostics scrubbing, the preload list and that every classic place has a door.
- **Live Flock tests** (`live-flock`): `test.mjs accounts ledger social desk moon` and the worker bundle's `validate` run in Verify on every PR.
- **Browser** (`tests/fleecefall.py`, Playwright, headless Chromium with SwiftShader WebGL): the full playthrough passes locally and in CI. Sections: opening and skip, keyboard play, tutorial and grant, builder with keyboard building and reload, pause and wardrobe, keyboard-only menus, rebinding and a gamepad, edge recovery, star map and hubs, a classic game with the way back, a classic medal coming home paid once, a veteran save carried over, phone layout with touch and reduced motion, a signed-in game against a local Live Flock worker (sync, server Wool, a piece bought through the ledger, friends, mute, report, block, export and delete), European Portuguese, WallSheep (gate, no market request before arrival, live, stale and unavailable prices, a venue link), sound captions, diagnostics, the offline chip and an offline reload.
- **Load times** (K2): measured in that Chromium with network throttling through a local gzip server, fresh profiles, three runs each. Ready to play: Slow 4G (1.6 Mbps, 150 ms) 2.95 s before this round, 2.47 s now; Fast 3G (1.5 Mbps, 560 ms) 5.44 s → 4.50 s; broadband (20 Mbps, 40 ms) 0.54 s → 0.47 s; repeat visits about 0.2 s from the offline copy. The measuring machine has a fast CPU.
- **Not tested**: physical phones, tablets or integrated-graphics laptops (T01, K4); the deployed site (Fleecefall is not deployed); the real Live Flock deployment (A3); the live DexScreener feed (outside this sandbox's network allowlist, so WallSheep was tested against a stubbed feed with the real response shape); any wallet, signing or payment (none exists in the client); frame rates on real hardware (software WebGL frame times are not meaningful).

## What is incomplete

- **Games are rebuilt in Fleecefall** (section E): sixteen games play on the common frame (PR 21 and PR 28; `docs/fleecefall/README.md`, "The rebuilt games"). Moonpool Snooker still opens the classic table. The new medal ladders need playtests.
- **Client for PR 13's server work**: goals, cups, visits and Loomworks rooms are merged (PR 19); live heats and Loomworks voice and view-only screen sharing are in PR 33. Calls need a TURN relay configured for players behind strict networks (docs/server/voice.md).
- **Economy** (F2, F4, F7–F10): everything is priced in Wool, rocket parts, outfits and gear included, and the classic garage spends island Wool (PR 25, prices are drafts in `docs/save/shop.md`). Aureus keeps its 1,000,000 $YHWH holding check. The playtest was simulated (`docs/save/economy-sim.md`); a human playtest is still to run. The classic pilot store still uses candy credits and materials.
- **Art** (section I): placeholders behind stable model names everywhere except the pilots, rocket and pad in PR 14. Final islands, WallSheep art, sign-off and sound effects are not started.
- **Shared world in Fleecefall** (D4, D9–D12): reached through the classic game; collectables, guides, watch-together and ship flight are not rebuilt.
- **Exchange** (H3–H8): WallSheep reads prices and links out; candles, the integrated Jupiter form and any native provider journeys stay in the classic game until Fred decides the scope (H8).
- **Photo mode, low-detail models, real-device tests, security review, privacy policy, playtests, launch** (J10, K3, K4, L2, L3, L5–L8, M).

## What depends on a provider or a permission

| Needs | For | Who |
|---|---|---|
| GitHub Actions billing or spending limit | Any CI result on new pushes (refused since about 07:40 UTC) | Fred |
| Agreement on the design document | A8, and through it the art style guide and the performance budget (K1) | Fred |
| Receiving wallet, refund rules, caps; EU legal advice; security review | Buy Wool desk (H3, H4, H6, H5); it stays off until then | Fred, a lawyer, a reviewer |
| Exchange scope decision | Candles, the Jupiter form and provider journeys (H8, T02, T03, T05) | Fred |
| Physical iOS, Android, Windows and Mac devices | K4, T01 | Fred or testers |
| Network access to api.dexscreener.com from a test machine | Checking WallSheep against the live feed (T02) | any machine outside this sandbox |
| Google OAuth client id | The optional Google sign-in on the new deployment | Fred |
| Blender art packs | Section I; each drops into `fleecefall/models.json` | artists |

## Rollback

The Live Flock server and the staging site roll back in seconds by redeploying the previous Worker version, and the databases restore to a D1 Time Travel bookmark: see [deploy/README.md](../../deploy/README.md#rollback) and the rehearsal in [deploy/drill.md](../../deploy/drill.md). For the game on GitHub Pages, after a merge:

1. **A PR that misbehaves after merge**: on a new branch, `git revert -m 1 <merge commit>`, open a PR, let CI pass, merge. Never force-push main. Pages redeploys main.
2. **Fleecefall (PR 11)** is additive: the classic game at `/` keeps working with it reverted. Saves are safe both ways: the v2 save format came in PR 6, and fields Fleecefall added (`settings.captions`, `settings.diagnostics`, `settings.language`, the `wallsheep` flag) are dropped harmlessly by older code.
3. **The offline copy.** After reverting PR 11, browsers that visited `/fleecefall/` still have its service worker. The page is fetched network-first, so a 404 from the reverted site wins, and the worker never touches the classic game at `/`. To remove it from those browsers too, merge a one-file `fleecefall/sw.js` that unregisters itself:

   ```js
   self.addEventListener("install", () => self.skipWaiting());
   self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.map((n) => caches.delete(n)))).then(() => self.registration.unregister())));
   ```

4. **Server changes (PR 12, PR 13)** come with migrations. D1 has no automatic down migration: before applying one, export the database (`wrangler d1 export`), and to roll back, redeploy the previous worker bundle. New tables can stay; the old worker ignores them.
5. **Rescue of a newer save**: a save written by a newer version opens read-only in an older one, and an unreadable save is kept under `fleecefall.save.unreadable`, so a rollback never overwrites progress.

## Self-review of PR 11 (this round)

The whole PR 11 diff was read again for correctness, safety and leftovers. Fixed: the friends board drew the server's `rank` and `tier` into the page without forcing them to numbers (now coerced; a bad value can no longer inject markup). Checked and fine: every other server-provided string goes through `esc()`; venue links are fixed addresses with `rel="noopener noreferrer"`; the offline copy never caches other hosts or non-OK responses; diagnostics stay off unless chosen and scrub addresses, tokens and emails; no debug output in game code. Known limits that are documented rather than fixed: the market feed is DexScreener alone; frame times in diagnostics come from the device the player uses, not measured here; captions are off by default.
