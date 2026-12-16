# Sport district: Cloud Court tennis, Sunbreak Surf and Snowboard Downhill

These upgrades follow the design document's feature map: truer tennis contact, aim markers, distinct surfaces and reacting spectators; a timing coach, a lip cue and practice for surf; rail balance, alternate lines and landing practice for snowboarding. Every earlier shot, move, mode and record still works. This page lists the defaults chosen.

## Tennis (`src/tennis.js`, `src/court.js`, `src/stadium.js`)

| Feature | How it works | Defaults |
|---|---|---|
| Truer contact | `contactOf(gap, dx, y)` grades every return. **Late** means the ball got behind you: it is pushed wide toward the racket side and goes longer. **Early** means you reached out: the ball falls short. **Jammed** means the ball came into your body: it loses depth and pace. **High** means you took it above the shoulder off a bounce, so it goes longer. Anything else is **Clean**. A perfect hit now also needs clean contact. The call shows the mistake, for example "Late · Topspin". | Late beyond 0.2 m behind, early beyond 0.82 m in front, jammed within 0.2 m of the body below 1.3 m, high above 1.85 m. Volleys can't be jammed and smashes can't be high. |
| Landing marker | A gold ring marks where the incoming ball will bounce. It pulses faster as the bounce nears. | Shown until the bounce. Hidden in the volley drill, where the ball must not bounce. |
| Serve speed and placement | Each serve is called with its speed and where it went, for example "Serve · 187 km/h · T". The fastest serve is shown in the match summary. | Speed scale: a timed first serve is about 180 km/h. Placement: under 1.25 m from the centre line is T, over 2.35 m is Wide, and in between is Body. |
| Surfaces | Each surface now changes how spin bounces. Only the height changes, so the computer's reading of the ball stays exact. The four tour courts are labelled Hard, Grass, Clay and Hard, and their bounce and grip follow. | Clay: topspin ×1.16, lob ×1.06, slice ×1.04. Grass: slice ×0.8, drop ×0.84, topspin ×0.93, volley ×0.9. Glass: slice ×0.88, flat ×0.94. Lunar: lob ×1.08, topspin ×1.05. |
| Serve drill | Ten serves at targets that alternate between boxes and between the T and the wide corner. Steer before the toss to aim. | Targets 0.8 m across. Best score is kept in the sports log. |
| Volley drill | Start at the net. Ten deep, high feeds must be volleyed before they bounce. A bounce counts as a miss ("Let it bounce"). | Player starts 2.7 m from the net. |
| Head-to-head | Every match against a tour or cup rival adds to your record against them. It shows on the Star Tour list, on each court page and in the match summary. | Kept on the device in the sports log. |
| Crowd | A wave rolls round the stand after your aces, after winners in long rallies, and after any point won once a rally has reached six shots. The rival's points get a smaller ripple. The crowd hushes and holds still through long rallies. | A rally of six shots or more counts as long. |

The target drill, quick play, Sky Cup, Star Tour, friendlies, specials and training points are unchanged. A serve or volley drill score never overwrites the target drill best, which is what earns training points.

## Surf and snowboard (`src/freestyle.js`, `src/festival-view.js`, `src/boardwalk.js`)

| Feature | How it works | Defaults |
|---|---|---|
| Timing coach | A bar under the score fills as you near the lip (surf) or the next kicker (snow). It turns gold in the perfect window. A pop in the window is called "Perfect pop" and launches higher. An early pop or a flat pop is called with a tip. | Surf perfect window: at least 1.8 m above the trail toward the lip, launch 12.6 instead of 11.8. Snow: within 0.6 m of the kicker's edge, launch 14.1 instead of 13.2. Each perfect pop adds 5% Boost. |
| Lip cue | Coral dashes run along the crest where a pop gets the most air. They turn gold while you are in the window. | 1.95 m beyond the trail, every 2.4 m. |
| Rail balance | On a rail the board drifts off line, and a balance bar shows the lean. Steer against it to stay on. Steering for the first 0.4 s picks the slide (50-50 or Lipslide), as before; after that, steering balances. At full lean you fall off: "Lost balance" breaks the chain but costs no heart. | The drift grows with the level. Each Carve rank steadies it by 7%. On the easiest level an untouched rail rarely throws you; on harder levels you must balance. |
| Clean exits | Riding off the end of a rail with the lean under 40% is a clean exit, worth 25% more. A balanced pop off a rail is called "Clean". | Counted in the summary. |
| Alternate lines | Every red bar has a short rail beside it, clear of the bar, as a second way through. | Placed 3.6 m from the gate lane and kept on the slope. It runs from 11 m before the bar to 5 m after it. |
| Landing coach | After each landing the coach says what happened: "Stomped", "Stomped · linked", "Heavy · let go of Grab before you land" or "Late rotation · start the spin sooner". | Shown for 1.5 s. |
| Practice | A third tab next to Course and Freestyle. Practice runs any level with freestyle scoring, keeps every heart, shows the coach and pays nothing. Practice records no medal, best or Wool. | Moves landed in practice still go into the move list. |
| Move list | The full list of surf moves (18) and snowboard moves (24), grouped and with how to do each. Moves you have landed are ticked. Each run's summary lists the new ones. | Kept on the device in the sports log. |

## Sports log

`src/sports-log.js` keeps head-to-head records, the serve and volley drill bests, and the move list in `localStorage["rocketsheep.sports"]`. It is kept beside the v2 save, not in it, so these upgrades change no saved progress, reward or server rule. It is local, like guest medals in [the trust rules](save/trust-rules.md). If the server later checks results, these records can move into the save.

## Placeholder art

The new markers (landing ring, lip dashes, alternate rails) use the existing placeholder primitives and the existing rail and kicker models. They pick up final art when the atelier replaces those pieces.

## Tests

- `node --test tests/sport-upgrades.test.mjs`: contact grading and its effect, surface kick, serve speed and placement, both drills, the sports log, rail balance (a balanced rail and a fall), alternate lines beside every bar, pop timing, practice and the landing coach.
- The existing tennis and freestyle tests still pass unchanged (`tests/sports.test.mjs`, `tests/freestyle.test.mjs`, `tests/festival.test.mjs`).
- `python tests/sports.py http://localhost:8021/`: a real browser opens the practice tab and move list for both boards, rides practice runs with jumps, grabs and spins on desktop, phone and landscape, checks that no heart is lost, then serves in the serve drill (checking the speed call) and opens the volley drill. It runs in the browser CI.
