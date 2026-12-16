# Shared world, Loomworks, heats, goals and age rules

Batch 3 of the server-side build: age rules (L4 default), island visits and likes (G2), daily and weekly goals (F5), seasonal cups (F6), safety tools in the shared world's room chat (G8), the Loomworks room service, live heats on the server's clock (G6), and room tests at 2, 6 and 12 players with latency and loss (G7). Everything is in the Live Flock Worker (`live-flock/`), behind `POST /v1/account` with a signed-in session, except the room chat rules, which live in the v1 relay at `POST /v1`. Apply `live-flock/drizzle/0008_world.sql` before serving.

Nothing here pays, signs or moves anything on-chain. Wool stays the only credit, and nothing lets players trade or give it to each other.

## Compatibility

The v1 relay keeps its protocol. Guests who never sign in see and do exactly what they did before. Every new feature is a new account operation, so an older game client simply never calls it. The only change an older client can notice is that a daily, weekly or focus claim now has to match a goal or a block the server set (see F5 and Loomworks below), and no released client sends those claims yet.

## Age rules

| Rule | Default chosen |
|---|---|
| Who may play socially | 16 and over |
| Who may buy Wool or use licence features | Adults, 18 and over |
| What is asked | The birth month (`YYYY-MM`), once, the first time a feature needs it. Nothing finer is stored |
| How age is counted | From the end of the birth month, so nobody is treated as older than they can be. Someone born in December 2010 is 15 until January 2027 |
| Changing it | Not possible from the game: a second `age` call answers `{ locked: true }` and changes nothing, so a refused player can't simply try another year. A declaration under 16 is also kept against the one-way digest of the sign-in identity (`age_locks`), so deleting the account and signing in again doesn't lift it. That record holds only the month, and goes once the player turns 16. Support can reset it |

`age { birth }` declares it and answers `{ age: "adult" | "16+" | "under-16" }`.

| Account state | Allowed |
|---|---|
| Not declared yet | Saves, Wool, rewards and cloud sync, as before (older clients keep working). Anything social answers `403 age-required` |
| Under 16 | Only `who`, `logout`, `age`, `export`, `delete` and `attach`. Everything else answers `403 age`. Social features go off, so nobody can find, list, visit or rank them, and friends from before see them as away. In the shared world they neither send nor read room chat and have no voice with anyone |
| 16 or 17 | Everything except `buy-quote`, `buy-confirm`, `loom-pin` and `loom-unpin`, which answer `403 adult` |
| 18 and over | Everything |

The Buy Wool desk needs both: a declared age of 18 or more, and the separate verified-adult flag it already required, which only L4's adult check may set (`desk.js`).

## G2: island visits and likes

| Op | Does |
|---|---|
| `visit { pilot }` | Shows a friend's island. Counts one visit per visitor, island and server day |
| `like { pilot }` | One like per visitor, island and day, after a visit that day (`409 visit-first` before) |
| `island-stats` | The owner's totals: visits, likes, today's visits and likes, and the 20 most recent visitors |

Only friends can visit, both must have social features on, and neither may have blocked the other. A stranger, a block or an opted-out owner all get the same `404`, so a visit reveals nothing.

What a visitor sees comes from the server's records, never from the owner's device (trust rules):

- **Set pieces**: only pieces the server records as owned (`wool_items`, `piece/<id>`), each placed at most as many times as it is owned. Pieces join the Wool catalogue with F2; until then a visitor sees the stage and no pieces.
- **Vehicles**: the free ones and those the server records as owned.
- **Trophy shelf**: verified medals only (trust rules choice 2), best first.
- **Aureus look**: hidden until the server approves wishes (C6).

The stage, sheep and layout come from the owner's cloud save. `hidden` says how many placed pieces the visitor can't see because the server has no record of them.

## F5: daily and weekly goals

The server sets three goals a day and one a week, the same for everyone. They are picked from the pools below by the server's own UTC day and Monday-based week, with a fixed sequence, so every server and every game client gets the same goals. A day never asks for two goals of the same kind. `src/save/goals.js` holds the pools, so the game shows the same goals offline.

| Daily goal | Done when the server has recorded today |
|---|---|
| `finish-3`, `finish-5` | That many finishes |
| `flagship` | A finish in a flagship |
| `medal`, `silver`, `gold` | A run of at least that tier |
| `two-districts` | Finishes in two districts |
| `district-speed`, `district-sport`, `district-sky`, `district-story`, `district-moonpool` | A finish in that district |

| Weekly goal | Done when the server has recorded this week |
|---|---|
| `district-tour` | Finishes in all five districts |
| `gold-3` | Three gold runs |
| `finish-25` | 25 finishes |
| `medals-10` | Ten runs with a medal |

Free practice never counts. A finish counts if the ledger accepted it (paid or capped), and its run's own tier is now stored in the claim answer (`run`).

`goals` answers `{ day, resets, daily: [{ id, need, progress, done, claimed }], week, weekResets, weekly: {...} }`.

A `daily` claim must name one of today's goals and a `weekly` claim this week's goal. If it doesn't, it answers `not-today` or `not-this-week`. If the server's records don't show the goal done yet, it answers `not-done`. None of those answers is stored. The game keeps a `not-done` claim queued and sends it again at the next sync (`src/save/cloud.js`), and drops the other two. In one request, goals are decided after every other claim, so finishes sent alongside a goal count towards it in any order. A goal is the server's day: finishes synced after midnight count for the new day.

## F6: seasonal cups

A season lasts 28 days (`seasonOf(now)`). Each season, every district names one cup game: the next of its games each season, never free practice. A medal in that game during the season keeps its best tier as a badge in `pilot_cups`. That happens automatically with the finish claim, whose answer then carries `cup: "<district>"`. Cups pay no Wool.

`cups` answers the season, when it ends, the five cup games, your cups this season, your total cups and golds across seasons, and your friends' cups this season (friends with social features on, not blocked either way).

## G8 in the shared world: room chat with block, mute and report

The v1 relay now applies a signed-in pilot's safety lists in the shared world, through the room identity the game attaches with `attach`:

- **Block**: the two pilots don't see each other in a room at all, and neither sees the other's chat lines or calls.
- **Mute**: the muted pilot stays visible. Their chat lines, voice and call signals never reach the one who muted them, and nothing tells them.
- **Under 16**: a pilot declared under 16 neither sends nor reads room chat, and no voice or call passes to or from them.
- **Report a line**: `report { chat: [n, ...], reason, place, note? }` quotes up to ten lines by their numbers. The server finds who wrote them, keeps a copy of the lines with the report (`pilot_reports.evidence`), and mutes the writer. Only lines from the room the reporter's game is in can be quoted, and all of them must share one writer. A guest who never signed in is reported as `guest:<room id>`, with nothing to mute. Reporting the same person again for the same reason and place adds the newly quoted lines to the open report and reopens it.

Room chat still shows for one minute. The server now keeps it for fifteen minutes so that a line can be reported after it disappears, and the relay's info page says so. Guests who never sign in are unchanged.

## Loomworks rooms

Small rooms to work side by side, joined only by invitation code. There is no list or search of rooms.

| Op | Does |
|---|---|
| `loom-create { name }` | A new room. You own it and get its code. Five rooms of your own at most, twenty rooms in all |
| `loom-join { code }` | Joins by code. An unknown code, a full room, a removed member or a block by the owner all answer the same `404` |
| `loom-rooms` | Your rooms, with member counts and who is here. Only the owner sees the code |
| `loom-code { room }` | Owner: a new code. The old one stops working |
| `loom-kick { room, pilot }` | Owner: removes a member, who can't join again with any code |
| `loom-leave { room }` | Leaves. An owner's room passes to the longest-standing member, and the last one out closes it with its text, calls and pins |
| `loom-state { room, after? }` | The heartbeat, sent every 10 to 15 seconds. Returns members (`here` within 30 s), text after `after`, calls waiting for you, the presenter, the current or last focus block, and pins (adults only) |
| `loom-say { room, text, nonce }` | Text up to 500 characters, one a second. Sending the same nonce again returns the first copy. Each room keeps its last 500 |
| `loom-signal { room, to, kind, sdp }` | A WebRTC description for `voice` or `screen` to one member |
| `loom-ice { room }` | ICE servers for calls: STUN, and short-lived TURN credentials when the Worker has a relay set up ([voice.md](voice.md)). Members only |
| `loom-present { room, on }` | Take or release the shared screen. One presenter at a time; a presenter silent for 30 s loses it |
| `loom-focus { room, minutes }` | Starts a 25- or 50-minute focus block, one at a time per room |
| `loom-focus-join { room }` | Joins the running block |
| `loom-pin { room, url }`, `loom-unpin` | Licence features, adults only: pin a share link from a known service (Google Docs and Drive, Figma, GitHub, Notion, Miro, Canva). HTTPS only, no user names or ports, ten per room. Hidden from members under 18 |

Twelve members at most.

**Calls stay in the room.** The server passes a call's description only between two members who are both here now and who haven't blocked each other. It never passes voice from someone the listener muted. A refused call answers like a delivered one, so a block or mute stays private. Voice is one audio section and nothing else.

**The shared screen is view-only.** The presenter's offer must be `sendonly` in every section, and each viewer's answer must be `recvonly`. Neither may contain a data channel (`m=application`), and viewers can only answer the presenter. A viewer can't send anything back, let alone control the presenter's machine.

**Text** from members on either side of a block, or that a member muted, is left out for that member, and blocked members don't appear in each other's member list. `report { loom: [n, ...] }` quotes room text the same way room chat is quoted. Only current members can do it, and only for text they can see.

**Focus blocks pay a capped Wool payout.** The server counts each member's minutes in a block from their own heartbeats: one per full minute while the heartbeats keep coming at most 45 seconds apart. After a longer gap the count starts again from that moment, so time away is never credited. A finished block pays through the ledger's `focus` claim, with the block id as `ref`:

| Answer | When |
|---|---|
| `paid` | Seen for at least 80% of the block. 2,500 Wool per 25 minutes |
| `capped` | The day's ceiling of four 25-minute units (10,000 Wool) is reached. A 50-minute block counts as two units, and is paid in part if only one is left |
| `absent` | Seen for less than 80%. Final |
| `done` | Already claimed. A block pays once |
| `not-done` | Not over yet. Not stored; the game asks again |
| `not-found` | Not a block this pilot took part in |

## G6: live heats

The server keeps the clock. A racer reports only which checkpoint they passed.

| Op | Does |
|---|---|
| `heat-create { event, checkpoints }` | A heat for one event (`game/event`, not free practice), with 1 to 64 checkpoints. You host it and get its code |
| `heat-join { code }` | Joins before the start, up to twelve racers. Unknown, started, full or blocked with a racer: all the same `404` |
| `heat-start { heat }` | Host: the start is set 5 seconds ahead on the server's clock. The answer carries the server's `now`, so every racer runs the same countdown |
| `heat-pass { heat, cp }` | Checkpoint `cp` passed, stamped with the server's clock |
| `heat-state { heat }` | The heartbeat, every 5 to 10 seconds while racing. Returns the standings and, once over, the whole log |
| `heat-leave { heat }` | Before the start: leaves, and the host role passes on. After it: retires |

Checks:

- Checkpoints count only in order (`409 order` for a skip), after the start, before the time limit, and no faster than 250 ms after the one before.
- A finish under 3 seconds (the same floor as any result) is refused.
- A checkpoint sent again after a lost reply gets the state the server already has and is never counted twice.
- Finish order is the order of the server's stamps.
- A racer the server hasn't heard from for 30 seconds is out.
- A heat ends when every racer has finished or is out, at the moment that became true, or at its 15-minute limit. A host or racer leaving can't hang it.
- Every checkpoint is in `heat_log`, so a heat can be replayed and checked.

Heats pay no Wool of their own. The game still sends its ordinary finish claim. The v1 arcade heats (friendly comparisons in the guest relay) are unchanged.

The game side (`src/live-heats.js`, `fleecefall/src/live-heat.js`) creates heats with ten checkpoints. Games report progress as a fraction of their course through the activity feed (`src/activity-feed.js`, part of the common frame E20); checkpoints 1 to 9 are passed at each tenth, and checkpoint 10 only on a won finish. A run that ends without winning, or that the player leaves, retires from the heat (`heat-leave`).

## G7: rooms under latency and loss

`live-flock/rooms.test.mjs` runs both kinds of room at 2, 6 and 12 players through `testing/network.mjs`: a seeded network on a virtual clock where each request and each reply takes 20 to 250 ms and one in ten is lost, with clients sending again after a second.

- **v1 rooms.** Everyone lands in one room with one identity per tab, and everyone sees everyone. Late or out-of-order arrivals never roll a guest's state back. A chat line repeated until acknowledged is stored once and reaches every guest once. A thirteenth guest goes to the next room.
- **Heats.** Every racer gets the same final standings. Every checkpoint is logged exactly once. Each finish is stamped no earlier than the true crossing and within the network's delay of it. Places agree with the true order whenever two finishes are further apart than the network can blur. A racer who drops out mid-race is marked out, and the heat still ends.

## Account data

`export` now includes the declared birth month, visits made and received, cups, Loomworks rooms, messages, pins and focus blocks, and heats raced. `delete` removes visits either way, cups, messages, pins, calls, focus records and memberships. Rooms the pilot owned pass to their longest-standing member or close. A heat not started yet is left the way `heat-leave` leaves it. Results of heats already run stay for the other racers under an anonymous tag, and so do focus blocks the pilot started.

## Tests

| File | Covers |
|---|---|
| `world.test.mjs` | Age counting and the age rules, island visits and likes, goals and their progress, seasonal cups |
| `chat.test.mjs` | Block, mute, under-16 chat rules, call signals, and reporting quoted chat lines in the v1 relay |
| `loom.test.mjs` | Invitations, capacity, kicking and new codes, text, voice and view-only screen signalling, focus payouts and ceilings, adults-only pins, owner hand-over, account deletion |
| `heats.test.mjs` | Countdown, server timing, order and speed checks, retries, DNF, early end, host hand-over, caps, standings |
| `rooms.test.mjs` | G7, above |
| `ledger.test.mjs` | Daily and weekly claims against the server's goals |

## Defaults to confirm

| Default | Where |
|---|---|
| Social play from 16, purchases and licence features from 18; the birth month asked once and locked | `worker/age.js` |
| Goal pools, three a day of different kinds, one a week | `src/save/goals.js` |
| 28-day seasons, cup games rotating through each district's games | `src/save/goals.js` |
| Focus pays 2,500 per 25 minutes for 80% presence, four units a day | `worker/ledger.js`, `src/save/economy.js` |
| Licence features are share-link pins from a short list of services | `worker/loom.js` (`pinHosts`) |
| Twelve members per room, five owned rooms, twenty in all | `worker/loom.js` (`loomLimits`) |
| Heats: 5 s countdown, 30 s silence, 250 ms fastest checkpoint, 15-minute limit, twelve racers | `worker/heats.js` (`heatLimits`) |
| Room chat kept 15 minutes for reports | `worker/index.js` |
