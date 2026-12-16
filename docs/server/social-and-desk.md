# Friends, safety tools, boards, account data and the Buy Wool desk

Build list tasks G1, G8, G4, B8, H5, H6 and H7, server side. They extend the account endpoint of the Live Flock worker (`POST /v1/account` with a session), next to the Wool ledger and cloud saves in [../save/ledger.md](../save/ledger.md). Schema: `live-flock/drizzle/0007_flock_social.sql`.

**Status.** Code and tests only. Nothing is deployed. The Buy Wool desk is **off** and answers 404 unless the operator sets `WOOL_DESK=on` and `WOOL_RECEIVER`, which needs H3 (wallet, refunds, caps) and H4 (legal check) first. The desk never signs, sends or holds anything: it only reads finalized transactions. It is tested with fixture transactions only.

## G1: friends

| Op | Does |
|---|---|
| `me` | Your public callsign and friend code (`ABCD-2345`), and whether social features are on. The profile and code are made on first use |
| `friend-add { code }` | Sends a request. Codes are read in any case, with or without the dash or spaces. If they already asked you, you become friends |
| `friend-accept { pilot }` | Accepts a request |
| `friend-remove { pilot }` | Removes a friend, declines a request or withdraws one you sent |
| `friend-label { pilot, label }` | A private name for a friend (24 characters at most), seen only by you. `null` clears it |
| `friends` | Friends first, then requests. A friend card shows their sheep, island stage, medal and gold counts from their own cloud save. A request shows only the code of who sent it |
| `code-reset` | A new code. The old one stops working and unanswered requests are cleared |

Codes are 8 characters from 31 letters and digits without look-alikes (no 0, O, 1, I or L), about 850 billion codes. Limits: 200 friends and sent requests together, 50 sent requests waiting at once, 100 requests waiting for you. When that inbox is full, the oldest request gives way, so a flood can't lock anyone out. Requests sent to you never count against your own limits.

## G8: safety tools

| Op | Does |
|---|---|
| `block { pilot }`, `unblock` | Ends any friendship, stops requests both ways, and hides each of you from the other's boards. A blocked request gets exactly the same answer as an unknown code, so nothing reveals a block |
| `mute { pilot }`, `unmute` | A private list for the game to apply to chat and voice |
| `shields` | Your block and mute lists. Nobody else can see them |
| `report { pilot, reason, place, note? }` | Reasons: harassment, hate, cheating, inappropriate, spam, underage, other. `place` says where (`plaza/room-3`), and the note is up to 280 characters. The same report twice is kept once. Ten a day. Reporting also mutes the person for you. With `chat: [n, ...]` (room chat) or `loom: [n, ...]` (Loomworks text) instead of `pilot`, the server finds the writer and keeps a copy of the lines (`docs/server/world.md`) |
| `social { on }` | Off: you can't be found by code, you don't appear on anyone's board, friends see you as away, and you can't send requests |

People are named by the random public callsign the rooms already show, never by wallet or Google identity. Reports go to `pilot_reports` for moderation. The live relay now applies blocks, mutes and the age rules to signed-in pilots in the shared world (`docs/server/world.md`). A moderation console is a follow-up.

## G4: friend boards

`board { ref }` takes one event (`ring-rally/gate-1`) or a whole game (`ring-rally`). It lists you and your friends, without anyone who has social features off or who is blocked either way.

- The entries are medals the server confirmed (B5). The answer says `level: "recorded"`, because replay checks (T09) don't exist yet and the trust rules mark ranked boards as "checked". Until then these boards are friendly, not ranked.
- An event board ranks by tier, then by time, or by score when the event has no times. When D6 sets targets, they decide whether an event is timed or scored.
- A game board ranks by best tier, then golds, then medals held. Ties go to whoever got there first.
- Each entry shows your private label for that friend, or their friend code.

## B8: account data

- **`export`** returns one JSON document with everything held about you: account, profile, Wool head, every ledger row, every reward and spend decision, owned items, medals, the cloud save (and any replaced copy), the old-format backup, friends, blocks and mutes, reports you filed, quotes and purchases. Sign-in identities exist only as one-way digests, so the export can't list a wallet or Google ID, and neither can anyone else. It leaves out session secrets and reports about you.
- **`delete { confirm: "delete my account" }`** removes everything and ends all sessions. Signing in again with the same wallet or Google account starts an empty account.
- There are two exceptions, both for H4 to confirm:
  - A confirmed Wool purchase is kept as a record of a payment, with the pilot replaced by an anonymous tag.
  - Reports about the deleted pilot stay open and are linked to the one-way digest of the sign-in identity. Leaving and coming back doesn't wipe them.
- Bought Wool left in a deleted account is lost. The client should say so before asking for the phrase.

## H5: the Buy Wool desk, H7: receipts

1. **`desk`** shows whether it is open, the rate (1 $YHWH = 1 Wool), the mint, the receiving wallet, the draft limits and whether the account is confirmed adult.
2. **`buy-quote { key, wool }`** needs:
   - Phantom sign-in, with the same wallet as the session. A wallet switched after sign-in is refused.
   - An account confirmed adult. That flag is set only by L4's check; nothing in the service sets it.
   - It returns a one-time reference key, the exact raw amount and a Solana Pay `solana:` transfer request for the player's wallet to show. The wallet asks the player to approve it, and nothing is ever submitted for them.
3. **`buy-confirm { key, reference, signature }`** reads that transaction from Solana at `finalized` commitment. It credits Wool only if all of these hold:
   - The transaction succeeded.
   - The reference key is in it.
   - The signed-in wallet signed it.
   - It was made while the quote was valid, with a minute of slack.
   - The receiving wallet's $YHWH balance rose by exactly the quoted amount.
   - The signed-in wallet's balance fell by the same amount.
   The credit is a `bought` ledger row. The receipt and the paid quote are written in the same transaction. A signature or quote is credited once, ever. Repeating the same confirmation returns the first answer.
4. **`receipts`** lists every purchase with its signature, amount, wallet and an explorer link. It stays readable when the desk is switched off.

Draft limits for H3 (`deskRules` in `desk.js`):

| Limit | Draft |
|---|---|
| Purchase size | 1,000 to 5,000,000 Wool |
| Per day | 5,000,000 Wool |
| Per 30 days | 20,000,000 Wool |
| Open quotes at once | 3, each valid for 15 minutes |

Open quotes count toward the caps. The caps are enforced when quoting, before anyone pays, never afterwards: a payment that matched its quote is always credited.

## H6: payment security cases

Each case is a test in `live-flock/desk.test.mjs`. The backlog item T04 asks for most of them:

| Case | Answer |
|---|---|
| Desk not switched on, or no valid receiving wallet | 404 for every buying operation |
| Not an adult account, not a Phantom session, or a different wallet from the one that signed in | 403 |
| Not finalized yet, or the RPC is down | 202 or 503. Nothing credited, safe to retry |
| Failed transaction | `failed` |
| Wrong token or wrong receiving wallet | `not-paid` |
| Too little or too much | `amount` |
| No reference, or another quote's reference | `reference` |
| Signed by another wallet | `wallet` |
| Paid by someone other than the signed-in wallet | `payer` |
| An older transfer, or paid after the quote lapsed | `time`, `expired` |
| Odd decimals or missing balances | `malformed` |
| The same signature for a second quote, another pilot, or two tabs at once | Credited once. Others get `used` or the first answer |
| An account deleted while its payment is being checked | No credit, nothing left under the old id |
| Source code | No `sendTransaction`, signing call or key anywhere in the worker, and the RPC mock refuses every method except `getTransaction` |
| Spending order | Bought Wool is spent last |

## Not built here

The game client for all of the above (the friends screen, safety menus, boards, the export and delete buttons, the desk UI), a moderation console, refunds (H3), the adult check (L4), and the legal sign-off (H4) the desk needs before it is switched on.
