# What remains, in priority order

Ordered by what unblocks the most, then by risk to players. Ids are from the Build list and Fred's brief; [traceability.md](traceability.md) has the status and evidence of every one.

## Now: decisions and accounts only Fred can give

1. **Review and merge PR 19** (goals, cups, island visits, Loomworks rooms, age question). PRs 9 to 18 are merged.
2. **A3: a Cloudflare account** for the Live Flock worker and its D1 databases. It unblocks A4 (client points at our server), A5 (staging), A6/T40 (rollback drill), T06 (real cloud restore), and live testing of everything server side in PRs 9, 10, 12 and 13.
3. **A8: agree the design document**, and with it K1 (the proposed performance budget in `docs/fleecefall/README.md`) and the defaults listed under "Decisions taken without Fred" there.
4. **H8: exchange scope** (T02, T03): which market tools stay (candles, the Jupiter form, provider journeys). Until then WallSheep reads prices and links out.

## Next: the core loop

6. **Live heats (G6)** in the rebuilt games, and **Loomworks voice and screen sharing** (the server relays both; needs a TURN server choice). Goals, cups, visits, rooms and the age question are in PR 19.
7. **E1–E5, E9–E13, E21–E26: rebuild the games** in Fleecefall, flagships first (Fleece Speed, Cloud Court, Comet Wing, Lyra's Lantern), each reporting results as `finish` claims through the common frame (E20).
8. **Review PR 25**: the island shop, the forge and the classic garage on Wool (F4, F9, F10), the simulated economy playtest and its three proposals (F7, `docs/save/economy-sim.md`), and Fred's check of the draft prices in `docs/save/shop.md`. A human economy playtest is still to run.
9. **D7 and D5 are in PR 25**: missions, passport, eggs, crystals and XP come home (T30, rates in `docs/save/passport.md`), and the star map searches by activity with guided flight (T32). Next in this area: pilot skills in the rebuilt games (F8) and the classic pilot store on Wool.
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
