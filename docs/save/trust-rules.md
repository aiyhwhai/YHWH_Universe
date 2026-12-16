# Trust rules: what the server must confirm

Build list task B3 (backlog T08). This is the list of which rewards and balances the game may take from the player's device and which must be confirmed by the Live Flock server before they count. It is written for the people building B4 (Wool ledger), B5 (server-checked rewards), G4 to G6 (leaderboards, online snooker, live heats) and H5 (Buy Wool desk).

**Status.** Proposed. It follows the decisions already made: Wool is the one credit, bought at 1 $YHWH = 1 Wool; bought Wool lives on the server; Aureus keeps its 1,000,000 $YHWH gate; rankings use a stock class in which bought parts have only a minor influence; players are 16 or older and only adults can buy. It applies pillar 4 of the game design document (A8), "Fair by default": Wool can be earned or bought, medals can only be earned, and the server confirms anything that can be bought or ranked. Three choices at the end need Fred's answer.

## The one rule

> A value must be confirmed by the server if it was paid for, if another player can see it or compete against it, or if it can be turned into something that was.

Everything else may stay on the device. The local save can be edited by its owner, and that is acceptable as long as editing it only changes that player's own solo game.

## Four levels

| Level | Who decides | Used for |
|---|---|---|
| **Local** | The device. Nothing is sent | Guest play, settings, layout and looks |
| **Recorded** | The server accepts the client's claim, but enforces who is asking, that each claim counts once, a ceiling per claim and a ceiling per day | Ordinary Wool payouts and medals for signed-in players |
| **Checked** | The server verifies evidence, such as a replay or checkpoint log, against the rules before it credits anything | Anything ranked or scarce |
| **Server-run** | The server runs the rules or is the only source of the fact | Payments, balances, turns in online play |

## The list

### Wool

| What | Level | Rule |
|---|---|---|
| Wool bought with $YHWH (H5) | Server-run | Credited only after the server sees the transfer confirmed on-chain to the receiving wallet with the right mint and amount. One credit per transaction signature, ever. The client never reports a purchase amount. Only an account confirmed as adult can buy; how that is confirmed is for L4 |
| Balance of a signed-in player (B4) | Server-run | The server's ledger is the balance. `wool.server` in the save is a display copy |
| Spending Wool when signed in (F3, F4) | Server-run | The client names the item and the ledger revision it last saw. The server looks up the price itself, checks the balance and revision, and writes the debit and the item together. A stale revision is refused, so two devices cannot spend the same Wool |
| Wool paid for finishing a run, signed in (B5) | Recorded | Claim carries a unique id, the event and the result. The server pays the amount from its own table, at most once per id, and applies the limits F1 sets: a ceiling per event, a ceiling per day, and the smaller payout for repeating one event many times in a day |
| First-time medal bonus (D6) | Recorded | Paid once per player for each game and tier, keyed by player, game and tier, not by claim |
| Tutorial grant (C3) | Recorded | Paid once per player, keyed by player |
| Daily and weekly goals (F5) | Server-run | The server sets the goals and checks them against its own finish records. Its clock decides the day and week. One payout per goal per period |
| Seasonal cup rewards (F6) | Checked | Paid only from checked results |
| Guest Wool, and Wool from the old game's credits (B2) | Local | Stays in `wool.local` and is spendable in solo play |
| Guest Wool carried over at sign-in (B7) | Recorded | Moved to the ledger and labelled as carried; after that `wool.local` is zero. Everything carried into one account, from any number of guest saves, counts against one lifetime ceiling, so making new guest saves gains nothing |

### Medals and results

| What | Level | Rule |
|---|---|---|
| Medals of a guest, and medals migrated from the old game | Local | Shown on the player's own island. `verified` stays false. They pay no Wool and enter no board |
| Medals of a signed-in player (D6, B5) | Recorded | The server checks the result is possible for that event (not faster than the course allows, not above the top score) and stores the medal. The client then sets `verified` |
| Friend leaderboard entries (G4) | Checked | Only results with a verified replay or checkpoint log are listed (T09) |
| The build used in a ranked run (G4, G6) | Checked | Ranked play uses the stock class, where parts have only a minor influence. The server takes the vehicle and its parts from its own purchase records and applies the stock-class limits itself, so a client cannot claim parts it does not own or exceed the class |
| Ghost replays shared with friends (G3) | Checked | Size, course and build version are validated before a ghost is offered to anyone else. A ghost never pays anything |
| Live heat finishing order (G6) | Server-run | The server holds the start, the checkpoints and the finish order (T09, T10) |
| Online snooker frames (G5) | Server-run | The server holds the seats, the turn and the table state and resolves each shot, as the house table does today |
| Free practice with no reward, such as the snooker practice table and driving school lessons | Local | Nothing to confirm |

### Ownership and access

| What | Level | Rule |
|---|---|---|
| Items bought with server Wool: island pieces, rocket and car parts, vehicles, outfits | Server-run | The purchase record on the server is the proof of ownership. The save lists them so the game works offline |
| Items a guest buys with local Wool | Local | Carried to the server at sign-in and labelled as carried. Their catalogue price counts against the same lifetime ceiling as carried Wool |
| Island layout, outfit choice, paint, tuning | Local, synced | Free choices among owned things. Sync stores them, and the server shows a visitor only pieces that are in the owner's server records (G2) |
| Likes and visit counts (G2) | Server-run | One like per visitor per island per day |
| Aureus builder access (C6) | Server-run | Unchanged: Phantom session, same wallet, at least 1,000,000 $YHWH, checked on every use and never cached |
| The island look made by Aureus (C6) | Server-run for anything a visitor sees | The server keeps a look only when it comes from a wish it approved. A look edited into a local save, or carried from the old game, shows on that device only |
| Payment receipts (H7) | Server-run | Read from the ledger |
| Settings, key bindings, language | Local | Never sent |

## Invariants the code must keep

1. Bought Wool is never written to `wool.local`, and nothing local can become bought Wool.
2. The client never sends a balance. It sends operations: a claim with an id, or a spend with an item and a revision.
3. Every credit and debit has an id. Sending it again returns the first answer and changes nothing.
4. Prices and payout amounts come from the server's tables, never from the request.
5. Every ledger row records its source: bought, earned, carried, spent or refunded. A refund (H3) can then find exactly the Wool it applies to.
6. A signed-in player who is offline can keep playing. Rewards queue in `wool.pending` (up to 200) and are claimed on reconnect. Server Wool cannot be spent offline.
7. No result reported by a client ever moves $YHWH, and Wool never turns back into $YHWH.
8. Medals are never sold and never granted by a purchase.
9. A save from another account, or an older `rev` of the same save, never overwrites newer server data without the player choosing (B6).

## What this protects against

| Risk | Answer |
|---|---|
| Editing the local save to add Wool or medals | Only local play changes. Nothing bought, ranked or shown as verified comes from the save |
| Sending the same reward twice, or from two tabs | Claim ids and once-per-medal keys |
| Two devices spending the same balance | Ledger revision check |
| Restoring an old save to undo a purchase and spend again | The balance and purchases are on the server, not in the save |
| Farming payouts with a script | Per-event and daily ceilings and the repeat rule; ranked rewards need checked results |
| Claiming parts that were never bought in a ranked run | The server reads the build from its purchase records |
| Editing a guest save, or making many, then signing in | One lifetime carry-over ceiling per account, covering Wool and items, all labelled as carried |
| A fake or reused payment | On-chain confirmation, exact mint, one credit per signature (H6 reviews this) |
| Changing the device clock for daily goals | Server clock |

## What B4 and B5 need from the server

*Built: [ledger.md](ledger.md) describes the ledger, the claim rules and the defaults taken for the three choices below.*

A ledger table with one row per change (`pilot`, running sequence, source, amount, reference, claim id, balance after), unique on `pilot` + claim id. Five operations on the existing account endpoint are enough to start: read balance, claim a reward, spend on an item, carry over guest Wool, and claim a medal. Each write returns the new balance and revision, which the client stores in `wool.server`.

## Choices for Fred

Each has a default that the save format already supports either way.

1. **What a guest brings in at sign-in.** Default: carry over all Wool and items, up to one lifetime ceiling per account that F1 sets well above honest play, so a real guest keeps everything (B7). The alternative is no ceiling, which makes an edited guest save a free way round the Buy Wool desk.
2. **Unverified medals on visits.** Default: a visiting friend sees only verified medals on the trophy shelf; the owner sees all of them.
3. **Which Wool is spent first.** Default: earned and carried Wool first, bought Wool last, so a refund is simple to work out.

One thing is taken as settled from the design document: Wool is one-way. It cannot be changed back into $YHWH, and this document also assumes it cannot be sent to another player. Any change to that needs the legal check (H4) and a new version of this document first.
