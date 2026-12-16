# What remains, in priority order

Ordered by what unblocks the most, then by risk to players. Ids are from the Build list and Fred's brief; [traceability.md](traceability.md) has the status and evidence of every one.

## Now: decisions and accounts only Fred can give

0. **Fix GitHub Actions billing** (refused since about 07:40 UTC), then re-run the failed jobs on every open PR.
1. **Review and merge the open PRs** in the order 15, 11, 14, then 12 and 13 (renumber the second 0008 migration). See [README.md](README.md#what-shipped).
2. **A3: a Cloudflare account** for the Live Flock worker and its D1 databases. It unblocks A4 (client points at our server), A5 (staging), A6/T40 (rollback drill), T06 (real cloud restore), and live testing of everything server side in PRs 9, 10, 12 and 13.
3. **A8: agree the design document**, and with it K1 (the proposed performance budget in `docs/fleecefall/README.md`) and the defaults listed under "Decisions taken without Fred" there.
4. **H8: exchange scope** (T02, T03): which market tools stay (candles, the Jupiter form, provider journeys). Until then WallSheep reads prices and links out.
5. **Answer the open decision card** on stacking the goals, cups, visits and Loomworks client on PR 13.

## Next: the core loop

6. **Client for PR 13** once merged: daily and weekly goals board (F5), seasonal cups on the trophy shelf (F6), island visits and likes (G2), Loomworks rooms (G11), live heats (G6).
7. **E1–E5, E9–E13, E21–E26: rebuild the games** in Fleecefall, flagships first (Fleece Speed, Cloud Court, Comet Wing, Lyra's Lantern), each reporting results as `finish` claims through the common frame (E20).
8. **F4, F9, F10: catalogue ids and Wool prices** for rocket parts, outfits and gear, then move the classic garage off credits; **F7** economy playtest.
9. **D7: missions, passport, eggs, crystals and XP** in Fleecefall (T30); **D5** search by activity and guided flight (T32 audit).
10. **K3: low-detail models** for phones, then **K4/T01: physical devices** (iPhone, Android, Windows, Mac) against the K1 budget, using the opt-in diagnostics report as the record.

## Then: polish, safety and launch

11. **Section I art**: style guide (A9, I4), island and WallSheep kits (I7–I15), animation (I6), sign-off (I17, T13–T20), sound (I20, T37), music (I19).
12. **Accessibility checklist run** on every screen (J5, T34); photo mode (J10).
13. **H3–H7 Buy Wool desk** only after H4 legal advice and H6 security review (T04), adults only (L4 in PR 13).
14. **L2 security review, L3 privacy policy and terms, L5 external playtests, L6 bug bash, L7–L8 content and parity sign-off.**
15. **M1–M6**: closed beta, launch checklist, store pages, launch, first week, first update.

## Small follow-ups found tonight

- Live check of WallSheep against the real DexScreener feed from a machine that can reach it (this sandbox cannot).
- Merge PR 15 so the jetpack suite stops timing out on slow runners (it failed PR 13's latest run).
- Brazilian Portuguese can be added as a second dictionary beside `pt-PT.js` if wanted.
