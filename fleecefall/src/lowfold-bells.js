// The Golden Bells' passport stamps (docs/fleecefall/lowfold.md): a name and a
// hint for each of the ten bells of Lowfold's free roam, in the order of
// bells() in lowfold-data.js, which says where each one hangs. A bell found is
// its index in save.progress.lowfold.bells: nothing else is saved, and nothing
// here pays Wool. The module is small and on its own so the Passport panel can
// show the stamps without loading the city.
//
// The hints never use a compass: they go by the quarters (the city's title
// names the one you are in), the places with a marker, the sea and the edges
// of the map, which is drawn with the sea at the bottom. `quarter` and `roof`
// say the same in a form tests/fleecefall-lowfold.test.mjs checks against the
// city itself.
import { N_ } from "./strings.js?v=e1ea479dd7dc";

export const bellStamps = Object.freeze(
  [
    { id: "low-roof", name: N_("Low Roof Bell"), where: N_("On a low roof where Old Fold meets Ridge Park, at the left edge of the map."), quarter: "old", roof: true },
    { id: "long-roof", name: N_("Long Roof Bell"), where: N_("On a long roof in Old Fold, two blocks from the lamb pen towards the sea."), quarter: "old", roof: true },
    { id: "top-row", name: N_("Top Row Bell"), where: N_("On a long roof beside Ridge Park, at the top edge of the map."), quarter: "old", roof: true },
    { id: "crossing", name: N_("Crossing Bell"), where: N_("On a house roof across the crossing from the market square, towards the Launch Yard."), quarter: "old", roof: true },
    { id: "corner-tower", name: N_("Corner Tower Bell"), where: N_("On a tower in the corner of Neon Row, between the Launch Yard and Old Fold."), quarter: "neon", roof: true },
    { id: "loft", name: N_("Loft Bell"), where: N_("On the tower behind the loft, in the middle of Neon Row."), quarter: "neon", roof: true },
    { id: "far-corner", name: N_("Far Corner Bell"), where: N_("Where the road turns round Ridge Park, in the top left corner of the map."), quarter: "park", roof: false },
    { id: "ramp", name: N_("Ramp Bell"), where: N_("In the air over the ramp beside the lamb pen. Take a run at it."), quarter: "park", roof: false },
    { id: "quay", name: N_("Quay Bell"), where: N_("At the end of the quay behind Brimstone Mill, in the bottom right corner of the map."), quarter: "harbour", roof: false },
    { id: "market", name: N_("Market Bell"), where: N_("In the market square, a few steps from the middle, towards the sea."), quarter: "old", roof: false },
  ].map(Object.freeze),
);

/** The indexes of the Golden Bells found, in order, read defensively from a save. */
export function bellsFound(save) {
  const list = save?.progress?.lowfold?.bells;
  if (!Array.isArray(list)) return [];
  return [...new Set(list.filter((k) => Number.isInteger(k) && k >= 0 && k < bellStamps.length))].sort((a, b) => a - b);
}

/** All ten found makes the player Lowfold's bell-ringer: a title, and a horn that rings. */
export const bellRinger = (save) => bellsFound(save).length === bellStamps.length;
