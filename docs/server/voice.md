# Loomworks voice and screen sharing (G11)

How calls in a Loomworks room work, which relay carries them, and the settings that choose it. The room service and its signalling rules are in [world.md](world.md#loomworks-rooms); this page covers what PR 19's rooms did not: the calls themselves.

## What a member can do

- **Join voice.** The browser asks for the microphone once. Everyone in voice hears everyone else in voice who is in the room now. *Mute my mic* stops sending without leaving; *Leave voice* hangs up and releases the microphone. A member not in voice sees who is, and can join with one press.
- **Share my screen** (computer browsers). The browser's own picker chooses a window, a tab or a screen. Everyone in the room sees it under the chat, with a *Full screen* button. One presenter at a time. Stopping in the game or with the browser's own *Stop sharing* ends it for everyone.
- **Licence sharing stays view-only** (Fred's decision): a member can show licensed work on a live screen, nobody can control it, and no logins are passed around. The presenter's description may only send and each viewer's may only receive, with no data channel, so a viewer has no way to send anything back; the server refuses anything else.

## How it works

Peer to peer over WebRTC, with the Live Flock server as the signalling channel (`fleecefall/src/loom-calls.js`):

1. The game asks `loom-ice { room }` for ICE servers (below). Only a member of the room gets them.
2. Descriptions travel through `loom-signal { room, to, kind, sdp }` and arrive in the room heartbeat (`loom-state` → `signals`). The server has no channel for ICE candidates, so each description is sent once gathering is complete, with its candidates inside (no trickle). A description is an offer when it leaves the DTLS role open (`a=setup:actpass`).
3. Voice: whoever is in voice offers to each member here and offers again every 25 s until answered, just inside the 30 s the server keeps a signal. Every attempt uses a fresh connection, and each answer names the offer it answers (its `s=` line carries the offer's session id), so an answer to a replaced offer is dropped. When two offer at once, the member whose pilot id sorts higher gives way (perfect negotiation).
4. Screen: the presenter takes the screen (`loom-present`), offers send-only video to each member here, and each viewer answers receive-only.
5. While a call or a screen is live the room heartbeats every 3 s, and every second while one is being set up, instead of every 12 s.

Safety tools apply as everywhere: a member you muted is never called and never heard (the server also drops their signals), blocked members don't appear in each other's room, and members under 16 can't use Loomworks at all. Media is encrypted end to end between the two browsers (DTLS-SRTP); a TURN relay passes it on without being able to read it.

## Which relay: Cloudflare Realtime TURN (decided)

**Cloudflare Realtime TURN**, with credentials minted per request by the Live Flock Worker. Fred approved a free-tier key ("loomworks-voice"); `TURN_KEY_ID` and `TURN_KEY_API_TOKEN` are set on the staging and production Workers. The other options below stay possible through the same settings.

| Option | For | Against |
|---|---|---|
| **Cloudflare Realtime TURN** (chosen) | The Worker and D1 already go on Cloudflare (A3), so one account and one bill; anycast relays near every player; credentials minted by API with a time limit, so no secret ever reaches the game; UDP, TCP and TLS on 443 get through strict firewalls | Paid per GB relayed beyond the free allowance; needs a TURN key made in the Cloudflare dashboard |
| Own coturn server | Full control; fixed cost | A server to run, patch and scale in several regions; no account exists yet. Works today only with one fixed login (below); time-limited logins would need the Worker to sign them, which the H6 rule (nothing in the service signs) keeps out |
| Twilio Network Traversal or Metered | Quick to start | A second provider and bill; credentials still need minting server-side |
| STUN only | Free | Calls fail for members behind symmetric NATs and many school, office and mobile networks |

Most calls connect directly and use no relay at all; TURN carries only those that can't.

## Settings (Worker secrets, never in the game)

| Setting | Meaning |
|---|---|
| `TURN_KEY_ID`, `TURN_KEY_API_TOKEN` | Cloudflare Realtime TURN key. The Worker calls `POST https://rtc.live.cloudflare.com/v1/turn/keys/<id>/credentials/generate-ice-servers` with `{ ttl }` (4 hours) and nothing about the player, and passes the cleaned `iceServers` on. If Cloudflare doesn't answer within 4 s, the game gets STUN only for 5 minutes and tries again |
| `TURN_URLS` + `TURN_USERNAME` + `TURN_CREDENTIAL` | Any TURN server with one fixed login |
| none | Cloudflare's public STUN only (`stun.cloudflare.com`), as today |

To switch it on once A3 exists: in the Cloudflare dashboard, *Realtime → TURN Server → Create*, then `wrangler secret put TURN_KEY_ID` and `wrangler secret put TURN_KEY_API_TOKEN`. Nothing in the game changes.

## Tests

- `live-flock/turn.test.mjs`: members only, under-16s refused, STUN by default, a fixed login, and Cloudflare's answer cleaned (bad URLs and login-less TURN entries dropped) with STUN when it fails. Cloudflare itself is mocked: no account exists yet.
- `tests/live_together.py`: two Chromium members against the local Live Flock (`live-flock/testing/dev-server.mjs`) with fake microphones and a fake screen. Voice connects both ways with live audio, mute works, a shared screen reaches the viewer as playing video, a viewer's attempt to send a screen of its own is refused (409), and stopping ends it for the viewer. These run on one machine, so they prove the signalling and the view-only rules, not NAT traversal; that needs two real networks and a deployed relay.
