# What remains, in priority order

Ordered by what unblocks the most, then by risk to players. Ids are from the Build list and Fred's brief; [traceability.md](traceability.md) has the status and evidence of every one.

## Now: decisions and accounts only Fred can give

1. **Review and merge PR 19** (goals, cups, island visits, Loomworks rooms, age question). PRs 9 to 18 are merged.
2. **Review and merge PR 24**: our own Live Flock on Fred's Cloudflare account (A3–A7, T06, T40). Staging and production are deployed and checked; merging switches the public game to the production server. Optional: a `GOOGLE_CLIENT_ID` secret for Google sign-in (deploy/README.md).
3. **A8: agree the design document**, and with it K1 (the proposed performance budget in `docs/fleecefall/README.md`) and the defaults listed under "Decisions taken without Fred" there.
4. **H8: exchange scope** (T02, T03): which market tools stay (candles, the Jupiter form, provider journeys). Until then WallSheep reads prices and links out.

## Next: the core loop

6. **Live heats (G6) and Loomworks voice and screen sharing (G11)** are in PR 33. Calls relay through Cloudflare Realtime TURN (Fred's free-tier key, set on staging and production; [voice.md](../server/voice.md)). Left: release to staging and check `loom-ice` returns TURN servers, then a real two-network call. Rebuilt games join heats by reporting progress through the activity feed (`src/activity-feed.js`) and registering a starter; the classic games already do.
7. **Section E is built** (PR 21 and PR 28): sixteen games play inside Fleecefall through the common frame, with My activity and the island story. Left: playtests for the new medal ladders and the Speed divisions and rivals (E2/T21, E3/T22), Lyra's online partner in Fleecefall, and Moonpool (E15–E19, its own thread).
8. **Review PR 25**: the island shop, the forge and the classic garage on Wool (F4, F9, F10), the simulated economy playtest and its three proposals (F7, `docs/save/economy-sim.md`), and Fred's check of the draft prices in `docs/save/shop.md`. A human economy playtest is still to run.
9. **D7 and D5 are in PR 25**: missions, passport, eggs, crystals and XP come home (T30, rates in `docs/save/passport.md`), and the star map searches by activity with guided flight (T32). Next in this area: pilot skills in the rebuilt games (F8) and the classic pilot store on Wool.
10. **K4/T01: physical devices** (iPhone, Android, Windows, Mac) against the K1 budget, using the opt-in diagnostics report as the record. K3 is done: phone mode loads a lighter phone version of every Blender model and grows half the meadow grass ("Phone versions" in `docs/fleecefall/README.md`).

## Then: polish, safety and launch

11. **Section I art**: island and WallSheep kits (I7–I15), animation (I6), sign-off (I17, T13–T20), sound (I20, T37), music (I19). The style guide (A9, I4) is written and applied to the island HUD (`docs/fleecefall/style-guide.md`); the rest of the screens move to its tokens as they are touched. The island kit and the underside are in (I7): every island now floats on Blender rock with roots, crumbs and crystals, and the home island grows one crystal per stage underneath. Next in I7 are the builder's set pieces as Blender models (34 exist as code, the target is 40 or more).
12. **Accessibility checklist run** on every screen (J5, T34); photo mode (J10).
13. **H3–H7 Buy Wool desk** only after H4 legal advice and H6 security review (T04), adults only (L4 in PR 13).
14. **L3 lawyer review** of the drafts in `docs/legal/` (PR 23), **L5 external playtests**, a **people's L6 bug bash** using `tests/fleecefall-bugbash.py` as its starting list, **L7–L8 content and parity sign-off**. The L2 review is in PR 23 ([security-review.md](security-review.md)); its follow-ups (S1 endpoint, S2/S7 rate limits, S6 headers) go with A3–A5.
15. **M1–M6**: closed beta, launch checklist, store pages, launch, first week, first update.

## Small follow-ups found tonight

- Live check of WallSheep against the real DexScreener feed from a machine that can reach it (this sandbox cannot).
- Merge PR 15 so the jetpack suite stops timing out on slow runners (it failed PR 13's latest run).
- Brazilian Portuguese can be added as a second dictionary beside `pt-PT.js` if wanted.
