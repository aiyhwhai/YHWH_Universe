# RocketSheep privacy policy (DRAFT)

> **DRAFT FOR LEGAL REVIEW. NOT IN FORCE. NOT LEGAL ADVICE.**
> Written on 16 December 2026 from the code in `aiyhwhai/YHWH_Universe` (build list L3), so that a lawyer has an accurate account of what the game does with data. A qualified lawyer must review and complete it before it is published or linked from the game. Everything in `[square brackets]` is a placeholder or a question only Fred or the lawyer can answer. The questions for the lawyer are collected at the end.

**Last updated:** [date of publication]
**Applies to:** RocketSheep Fleecefall (`/fleecefall/`), RocketSheep Odyssey (the classic game), and the Live Flock service they use.

## 1. Who we are

RocketSheep is run by [legal name of the operator, e.g. Fred's company or Fred as a sole trader], [postal address], [country]. Contact for anything in this policy: [privacy contact email]. [If required: our data protection officer is …] [If the operator is outside the EU/UK but players are inside: our representative is …]

## 2. The short version

- **You can play without an account.** As a guest, your island, medals, Wool and settings stay in your browser on your device. We don't receive them.
- **An account is optional.** If you sign in with Phantom or Google, we keep your game backed up and you can play with friends. We store your sign-in identity only as a one-way code (a hash), not your email address or wallet address.
- **We ask your birth month and year** before any social feature, to keep under-16s out of chat, voice, friends and rooms.
- **Room chat is short-lived**: shown for one minute, kept for fifteen so that abuse can be reported, then deleted.
- **You can download everything we hold** about your account, and **delete your account**, from inside the game.
- **We don't sell data, show ads, or use advertising or analytics trackers.**

## 3. Playing as a guest

| What | Where it stays | Why |
|---|---|---|
| Your save: island, pieces, medals, Wool, pilot, garage, flags such as "tutorial done" | Your browser's local storage on this device (`fleecefall.save`, and `odyssey` for the classic game) | To keep your progress |
| Settings: sound, language, text size, contrast, motion, keys | The same save, on this device only; never uploaded, even when you sign in | So the game looks and sounds the way you chose |
| Optional diagnostics (off unless you turn them on): load times, frame times, error messages, browser and screen size | This device only (`fleecefallDiagnostics`). It leaves only if you copy or download the report and send it to us yourself. Wallet addresses, tokens, emails and web addresses are removed from it automatically | To help fix problems you report |
| The last market price reading, if you opened WallSheep | This device only (`fleecefallMarket`) | To show a price when you're offline |
| Photos you take in photo mode | Nowhere until you choose **Save** (your downloads folder) or **Share** (your device's share sheet). Photos are never uploaded by us | Your keepsake |
| An offline copy of the game's files | Your browser's cache, through a service worker | So the game opens without a network |

As a guest, Fleecefall doesn't contact our server at all.

**Our website host** (GitHub Pages, run by GitHub, Inc.) receives your IP address and browser details when you load the game, as any website host does. [Lawyer: link GitHub's privacy statement; confirm GitHub's role.]

## 4. Playing in the shared world (Live Flock)

In the classic game's shared rooms (up to 12 players) the game sends our server, while you're in a room: your position and movement, fixed gestures, the pilot look you chose, and a random per-tab token. These are deleted seconds after you leave or stop sending. If you write in **room chat**, your message is shown to the room for one minute and kept for fifteen minutes so a player can report it, then deleted. **Voice** is optional; it goes directly between players' devices where possible, and otherwise through our server encrypted so that we can't listen to it. We never store voice. If you watch a video together, the server keeps only the current video's ID and timing.

## 5. Your account (if you sign in)

### How you sign in

- **Phantom (Solana wallet):** you sign a message that proves you hold the wallet. It doesn't authorise any transaction. We store a one-way hash of your wallet's public key, not the key itself.
- **Google:** Google sends us a signed token. We read only the stable account number in it (`sub`), and store a one-way hash of it. We don't store your name, email or photo. [Lawyer: Google's token contains the email; confirm wording since it passes through the server's memory.]
- A sign-in lasts 12 hours. We store only a hash of the session secret; the secret itself stays in your browser tab.

### What we keep while you have an account

| Data | Why | How long |
|---|---|---|
| A random pilot ID and a random public friend code | To run the account and let friends add you | Until you delete the account |
| Your cloud save (the same game data as above), and the previous copy for 30 days after you choose another device's game | Backup and play on several devices | Until you delete the account; the previous copy for 30 days |
| Wool ledger: every change to your Wool balance, with what it was for | To keep Wool fair and correct | Until you delete the account |
| Medals, times and scores the server confirmed; season cup badges | Medals, boards and cups | Until you delete the account |
| Birth month and year, and whether you are 16+ or an adult | Age rules (section 7) | Until you delete the account (see 7 for under-16s) |
| Friends, the private names you give them, blocks and mutes | Flock and safety tools | Until you delete the account |
| Reports you make: the reason, where, an optional note (up to 280 characters) and a copy of the reported chat lines | To deal with abuse | [Lawyer/Fred: set a limit, e.g. 12 months after it is closed]; deleted with your account |
| Island visits and likes (who visited whose island, and when) | Island visits and the visitor list | Until either account is deleted |
| Loomworks rooms: room names, membership, your messages (each room keeps its newest 500), pinned links (adults only), focus blocks | Rooms to work side by side | Until you leave and the room is deleted, or you delete your account |
| Live heats: which races you joined and your checkpoints | Live races | Until you delete the account; then kept for other racers' results under a random tag |

**Not collected:** your real name, email address, phone number, contacts, precise location, payment card details, or advertising identifiers.

### Optional: Aureus holding check

If you ask to use Aureus (a premium builder for holders of at least 1,000,000 $YHWH), the server sends your wallet address to public Solana RPC providers ([list: Solana Foundation's public RPC, Pocket Network, PublicNode, or our own RPC provider]) to read your token balance. The result isn't stored.

### Buy Wool desk (not open)

Buying Wool with a wallet is switched off. If it opens, we will keep the wallet address, transaction signature and amount of each confirmed purchase as a payment record, and update this policy first. [Lawyer: retention for payment records under Portuguese/EU accounting law.]

## 6. WallSheep (opt-in market district)

WallSheep is hidden until you choose to open it. When you are inside it, your device reads token prices directly from DexScreener (`api.dexscreener.com`), so DexScreener receives your IP address and browser details under its own privacy policy [link]. We send it no cookies or account data. Buildings for exchanges (Jupiter, pump.fun, Meteora, PancakeSwap) only open those outside sites in a new tab; what you do there is between you and them.

## 7. Children and age

- Social features (chat, voice, friends, boards, visits, Loomworks rooms, live heats) are for **16 and over**. Buying anything is for **adults (18+)**.
- Before any social feature, a signed-in player gives their birth month and year once. It can't be changed in the game.
- A player under 16 keeps their game, backup, Wool, data download and deletion, and nothing else: they can't send or read room chat, use voice, add friends or appear to others.
- If someone declares they are under 16, we keep only that birth month against a one-way hash of their sign-in identity, so that deleting and re-creating the account doesn't lift the rule. It is deleted when they turn 16. Support can correct a mistake: [contact].
- [Lawyer: Portugal sets 13 as the age of digital consent (Lei n.º 58/2019, art. 16). Confirm whether the 16+ rule, the self-declared age and guest play without an account meet GDPR art. 8, the UK Children's Code, and US COPPA if US children can reach the game.]

## 8. Why we use data (legal bases)

[Lawyer to confirm each.]

| Purpose | Legal basis (GDPR art. 6) |
|---|---|
| Running your account, backup, Wool, medals, friends and rooms | Contract: providing the game you asked for |
| Age rules, safety tools, keeping chat for 15 minutes, handling reports, preventing abuse and cheating | Legitimate interests: keeping players, especially younger ones, safe; and [legal obligation, if applicable] |
| Payment records (if the desk opens) | Legal obligation (accounting and tax law) |
| Diagnostics you choose to send us | Consent, which you give by sending the report |

## 9. Who else handles data

| Provider | What for | Data |
|---|---|---|
| GitHub, Inc. (GitHub Pages) | Hosting the game's files | IP address, browser details in server logs |
| [Cloudflare, Inc. (Workers and D1)] | Running the Live Flock server and its database | Everything in sections 4 and 5 |
| Google LLC | "Sign in with Google", only if you choose it | Google's own terms |
| Phantom | Wallet sign-in, only if you choose it; runs on your device | Phantom's own terms |
| Public Solana RPC providers | The Aureus holding check, only if you ask for it | Your wallet address |
| DexScreener | WallSheep prices, only if you open WallSheep | IP address, browser details |

> **[Fred: must be fixed before publication.]** Today the game's account features point at a server address that isn't on Fred's own accounts (`…safepesto5.chatgpt.site`; see `docs/handoff/security-review.md`, finding S1). Before this policy is published, the server must run on Fred's own Cloudflare account (build list A3/A4), and this table must name the real provider and region.

[Lawyer: international transfers. GitHub, Cloudflare and Google are US companies; confirm the transfer mechanism (EU–US Data Privacy Framework or standard contractual clauses) and wording.]

## 10. Your rights

- **See and download your data:** *Settings and help → Account and backup → Download my data* gives you everything the server holds about your account as one file.
- **Delete your account:** *Account and backup → Delete my account*, then type the confirmation phrase. Everything tied to your account is deleted at once, except a confirmed purchase record (kept under a random tag), an under-16 age lock (until 16), and reports other players made about you (kept for moderation against a one-way hash).
- **Guest data** is on your device: clearing the site's data in your browser deletes it.
- You can also ask us to correct data, restrict or object to its use, or ask questions: [contact]. We answer within one month.
- You can complain to a data protection authority. In Portugal: Comissão Nacional de Proteção de Dados (CNPD), www.cnpd.pt. [Lawyer: add others if needed.]

## 11. Security

Sign-in secrets and identities are stored only as one-way hashes; sessions expire after 12 hours; requests are accepted only from the game's own website; the game page limits what it can load and contact (a Content-Security-Policy); and money-like data (Wool) is kept in an append-only ledger. No system is perfectly secure. If something goes wrong that affects you, we will tell you [and the authority] as the law requires.

## 12. Changes

We will post changes here with a new date, and tell signed-in players in the game before a change that matters takes effect.

---

## Questions for the lawyer

1. Operator identity and address; is a representative or a DPO required?
2. Age: is 16+ for social features with self-declared birth month/year enough under GDPR art. 8, the UK Age Appropriate Design Code and COPPA? Is guest play by under-13s without any data leaving the device acceptable as described?
3. Legal bases in section 8, especially legitimate interests for keeping chat for 15 minutes and keeping the age lock after deletion.
4. Retention periods for reports, Wool ledger entries, island visits and payment records.
5. International transfers (GitHub, Cloudflare, Google) and the wording for them.
6. Whether a one-way hash of a wallet key or a Google `sub` is personal data in this setup (we assume yes and treat it so).
7. Whether WallSheep (token prices and links to exchanges) triggers any financial-promotion or MiCA disclosure obligations, and whether a notice beyond "for adults, outside RocketSheep" is needed.
8. Cookie / local storage consent: the game uses only storage needed for the service the player asked for (saves, settings, offline copy). Confirm that no consent banner is required under the ePrivacy rules as implemented in Portugal.
