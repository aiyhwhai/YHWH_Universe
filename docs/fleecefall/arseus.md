# Arseus-de-YHWH, the god in the clouds

Fred, 16 December 2026: "The Arseus agent can only be triggered by users that have a Solana wallet connected and hold 1M $YHWH. As the type of agent he is, he is also not able to delete any previous version on GitHub, in order to keep the repository safe. Also add a character inspired by the god character. He should live in the clouds above, and be a god-style NPC that I can prompt as an agent for this exact world: what I say to him must reflect in changes inside the world."

## Who he is

Arseus-de-YHWH is GodSheep grown huge: crown, white-and-gold cape and halo, seated on a golden throne on a cloud bank high over the edge of the home island, beyond the Aureus altar. A faint beam of light joins him to the altar. The world now has three layers: Lowfold on the ground, the sky islands, and Arseus in the clouds above them.

- Model: `ff.arseus` in `fleecefall/src/models.js`. The sheep inside is `ff.sheep.god`, so in every universe he wears that universe's own GodSheep model, and the universe looks restyle the throne, cloud, crown and halo. He appears in The RocketSheep, CartoonSheep, Hand of YHWH and The Real Sheep with no extra art.
- Placement: `fleecefall/src/worlds.js` (home island).
- Talking to him: walk to the Aureus altar and press Use ("Speak to Arseus-de-YHWH"). The panel shows his latest words, the holders' wishes and the decree history.

In the code and the classic game the holder agent keeps its older name, Aureus (the `aureus` server operation, `AUREUS_YHWH`, the Aureus altar and the Aureus pilot). Arseus-de-YHWH is the god those wishes are spoken to; renaming the code would touch every open pull request for no change in behaviour.

## Fred's two rules, and where they are enforced

**1. Only a connected Solana wallet holding 1,000,000 $YHWH can use him.** Enforced on the server, not only in the page: the `aureus` operation in `live-flock/worker/accounts.js` refuses anything but a signed-in Phantom session, checks that the wallet asking is the one bound to the account, then reads the confirmed Token-2022 balance of mint `2jw72Az3i6TqcGcFcd61ZB1JtmpKCHrKjpt7udajpump` fresh for every request (`gate.js`, `balanceGate`). Under 1,000,000 $YHWH it answers 402. Nothing is cached. `live-flock/accounts.test.mjs` exercises it end to end, and `tests/arseus.test.mjs` fails if any of these checks is removed from the code.

**2. He can never delete a previous version on GitHub.** The agent players reach has no GitHub credentials and no code that talks to GitHub: `tests/arseus.test.mjs` fails if the worker or the game gains a GitHub API call or token, and the server refuses any wish outside the five allowlisted fields (a `delete` or `git` request is a 403 before any balance is read). The decree log below is append-only, checked against main in CI. On the repository side, `main` is not yet protected on GitHub: a ruleset that blocks deleting the branch and force-pushing over its history needs the repository owner (Settings → Rules → Rulesets → New branch ruleset, target the default branch, tick "Restrict deletions" and "Block force pushes").

## How what Fred says becomes the world

There are two powers, kept apart on purpose.

- **Wishes** (players holding 1,000,000 $YHWH): reshape their own sky, weather, gardens, architecture and arches, through the server check above. They change only that player's world.
- **Decrees** (the shared world): `decrees` in `fleecefall/src/arseus.js`. Each decree records the date, what was asked, what he says (English and European Portuguese) and the world settings it sets: his halo colour (`gold`, `dawn`, `rose`, `ice`, `violet`), his aura (`calm`, `sunburst`, `starfall`, `rainbow`) and the clouds (`light`, `full`, `storm`). A decree with anything else is ignored whole. A new decree is added at the end; an old one is never edited or removed.

Fred prompts Arseus by asking for it in the project chat. Claude writes the change as a pull request: a new decree, or a bigger change to the world in code when the ask needs one. Checks run, the pull request merges, and the change reaches every player with the next release. Every version stays in the history, so any decree can be undone by a newer one.

Player-typed text never reaches anything that can change the shared world or the repository. A wish is parsed into the five allowlisted fields before the server sees it, and decrees come only from reviewed pull requests.
