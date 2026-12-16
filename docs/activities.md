# Activity reviews

Each classic activity was reviewed for rules, feedback, progression, replay value, onboarding, and the fail and retry loop. Each one keeps what makes it distinct. Shared coaching lives in `src/activity-coach.js`. The readability items come from backlog T31: melody cues, ring timing, moving-platform shadows and beacon direction, with cues that need neither sound nor colour.

## What changed for every activity

- **Medal ladder.** Sky Mail, Comet Chase, Ring Rally, Macaron Run, Rocket Circuit and Comet Capers now award bronze, silver and gold. Starwing and the festival keep their own three-star ladders. Best medals show on the Games list.
- **Coach card.** Every finish card shows the medal, the change against your best time, what the next medal needs, and one tip chosen from what went wrong. Examples: "You missed 4 rings", "2 falls cost 6 seconds", "You reached 62% of the stage".
- **First-run guide.** The first time you open Sky Mail, Comet Chase, Ring Rally or Macaron Run, a card shows the rules, three steps and the medal ladder, with a Start button. It shows once. **How to play** on the finish card opens it again.
- **Retry help.** On the four short activities, **Try again** is the first button. After two misses in a row, the card opens the three steps.
- **Records.** Medals, run counts and the miss streak are stored locally under `rocketsheep.coach`. Data that does not parse is dropped. Nothing here changes Wool or the passport.

## Per activity

| Activity | Kept distinct | Gap found | Change |
| --- | --- | --- | --- |
| Rocket Circuit | Five-pilot jetpack race with items, slipstream and pads | The finish card listed stats but gave no direction | Medals by place (win, podium, finish) and tips for shield loss, few pads or losing places |
| Starwing | Gate time trial with bullseyes, penalties and a ghost | Already strong: stars, a cause tip, a ghost and next course | Covered by the shared rules. No change |
| Echo Bloom | Memory: watch the lanterns, play them back | A wrong note gave no clue what was due. The place in the phrase was not shown | Pips (● and ○) show the place while watching and playing. A slip reads "Note 2 was 3 · Listen again" |
| Nova Bounce | Arena dodge: chase stars, jump rings | Ring timing was guesswork, which made losses feel random | "Ring coming…" then "JUMP!" in the prompt, and the ground marker swells when a ring is a step away. The finish tip tells timeouts apart from heart losses |
| Comet Capers | Side-on platforming with double jumps and flags | A loss said "Out of hearts" with no sense of progress | Medals by clear, star share and hearts kept. A loss reports how far you got and the flag tip |
| Ring Rally | Straight sprint against Party Sheep | No line-up cue, and the gap to Party Sheep was only known at the end | The score shows an arrow to the next ring (● when lined up) and the live gap, such as "Party +0.4s". Medals combine rings and Party Sheep |
| Macaron Run | Short hop across seven platforms | Moving platforms were hard to time, and the drop showed only as a time penalty | A pulsing gold landing ring on the next platform. Rails and shadows under the two drifting platforms. A GO or WAIT cue while standing. Falls listed on the card |
| Sky Mail | Calm four-star courier route | The compass bearing (N, NE…) did not match the camera | An arrow relative to the camera (↑ ↗ → …) with distance and ▲ or ▼, plus a chevron over the pilot pointing at the star |
| Comet Chase | Seven beacons with height changes | Same as Sky Mail | Same arrow and chevron, so height changes read as ▲ or ▼ |
| Wild Flock | Find, battle and befriend 12 sheep across 4 islands | A loss said only "Out of HP" | A loss names the counter element ("Spark sheep lose to Bloom"). A knock-out explains the catch line |
| Flock Duel | Turn-based duel between two players | The result showed only a turn count | One line on the result and how to adapt: Rest when their Power is ready |
| Lyra | Four-chapter shrine, solo or co-op | "Your seals are safe" with no hint | A loss tip by room: the tide tiles, the guardian's wind-up, or a sentry, and the partner bonus when playing solo |

## Medal ladders

| Activity | Bronze | Silver | Gold |
| --- | --- | --- | --- |
| Sky Mail | All 4 stars in 48 s | Under 30 s | Under 20 s |
| Comet Chase | All 7 beacons in 40 s | Under 30 s | Under 22 s |
| Ring Rally | 8 rings | 9 rings, or beat Party Sheep (15.16 s) | All 10 and beat Party Sheep |
| Macaron Run | Cross all 7 | Under 24 s | Under 16 s with no falls |
| Rocket Circuit | Finish both laps with shield | Top 3 | Win |
| Comet Capers | Clear | Clear with 60% of the stars | 85% of the stars and no hearts lost |

These thresholds are first estimates from route length and flight speed (11 m/s, with dash at 22 m/s). They should be checked with playtest times and are easy to change in `grade()`.

## Multiplayer

What multiplayer means for each activity (local, asynchronous records, parallel challenge, spectator, co-op, direct competition) is in the project doc **What multiplayer means for each activity**. In short: every activity already runs as a parallel heat, Flock Duel is direct competition and Lyra is co-op. Next come shared ghosts and medals, then spectating, then co-op for Comet Capers, Echo Bloom and Sky Mail. Direct competition in Rocket Circuit, Nova Bounce and Comet Chase waits for the race service (T09).

## Tests

- `tests/activity-coach.test.mjs`: medal ladders, next goals, cause tips, Wild Flock element advice checked against the battle rules, the record and its storage, card markup, the ring arrow and Party Sheep gap, the Macaron GO cue, the camera-relative beacon arrow, Nova Bounce timing (jumping on the cue keeps every heart), and the Echo Bloom slip.
- `tests/activities.py` (browser): the Sky Mail guide shows once, then the arrow appears in the score. Comet Chase shows its arrow. Macaron Run starts from its guide. Two Ring Rally runs show the coach card, with help opening after the second miss. Nova Bounce shows its ring cue. Echo Bloom shows pips and names the petal that was due. Medals appear on the Games list. The guide fits a phone.
