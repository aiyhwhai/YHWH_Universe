// One snooker stroke from cue to scoreboard: the table physics in
// snooker-table.js followed by the rules in snooker.js.
//
// Shared with the Live Flock worker, which settles online strokes. The two
// copies match except for the ?v= cache tags on the imports.
import { strike, cleanStroke } from "./snooker-table.js?v=2f3934bdc286";
import {
  applyShot,
  placeCue,
  legalCuePlacement,
  nominations,
  putBack,
  replaceBalls,
  chooseRespotBreaker,
  concede,
} from "./snooker.js?v=70fdfeb2012e";

/**
 * Whether a stroke needs a nominated ball: the colour after a red, or a free
 * ball the striker wants to play.
 */
export const mustNominate = (state) => state.phase === "colour";

/**
 * Check a stroke against the frame. `input` is a cleanStroke stroke plus
 * `cue` ([x, y] in the D when the cue ball is in hand) and `nominated`.
 */
export function cleanInput(state, input) {
  if (!state || state.over || state.awaiting || !input) return null;
  const stroke = cleanStroke(input);
  if (!stroke) return null;
  const nominated = input.nominated ?? null;
  if (nominated !== null && !nominations(state).includes(nominated))
    return null;
  if (mustNominate(state) && nominated === null) return null;
  const out = { ...stroke, nominated };
  if (state.inHand) {
    const cue = input.cue;
    if (
      !Array.isArray(cue) ||
      cue.length !== 2 ||
      !legalCuePlacement(state, cue[0], cue[1])
    )
      return null;
    out.cue = [cue[0], cue[1]];
  }
  return out;
}

/**
 * Play a stroke. Returns { from, next, result } where `from` is the frame
 * with the cue ball placed, `next` the frame after the stroke and `result`
 * the physics report (with replay frames when `record` is set), or null when
 * the stroke is not allowed.
 */
export function playStroke(state, input, record = false) {
  const shot = cleanInput(state, input);
  if (!shot) return null;
  const from = shot.cue ? placeCue(state, shot.cue[0], shot.cue[1]) : state;
  const result = strike(from.balls, shot, record);
  if (!result) return null;
  const next = applyShot(from, {
    nominated: shot.nominated,
    firstHit: result.firstHit,
    potted: result.potted,
    positions: result.positions,
    infractions: result.infractions,
  });
  return { from, next, result, shot };
}

/**
 * The choices a player has between strokes, other than playing:
 *   "putback"   after a foul, the offender plays again from where the balls lie
 *   "replace"   after a foul and a miss, the balls go back and the offender replays
 *   "first"     after a re-spotted black, the winner of the draw plays first
 *   "second"    ... or asks the opponent to play first
 *   "concede"   give up the frame
 */
export function decide(state, choice, player = state.turn) {
  if (!state || state.over) return null;
  try {
    if (choice === "concede") return concede(state, player);
    if (choice === "first" || choice === "second")
      return state.awaiting === "respot-choice"
        ? chooseRespotBreaker(state, choice === "first" ? player : 1 - player)
        : null;
    if (!state.afterFoul || player !== state.turn) return null;
    if (choice === "putback") return putBack(state);
    if (choice === "replace") return replaceBalls(state);
  } catch {}
  return null;
}
