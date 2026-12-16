// The full move list for Sunbreak Surf and Snowboard Downhill. Names match
// what the ride scores (freestyle.js), so a landed move ticks off its entry.
export const MOVES = {
  surf: [
    ["Bottom turn", "Turns", "Carve hard at the bottom of the wave, toward the lip"],
    ["Cutback", "Turns", "Reverse direction high on the face"],
    ["Roundhouse cutback", "Turns", "Link a bottom turn into a cutback while holding Grab"],
    ["Cut-off", "Turns", "Tap Spin on the crest to slash back into the pocket"],
    ["Tube ride", "Barrel", "Hold Grab on the mint trail while the barrel is open"],
    ["Lip air", "Airs", "Jump at the lip with nothing else"],
    ["Air reverse", "Airs", "Tap Spin after a jump"],
    ["720", "Airs", "Hold Spin off a big lip launch for a second turn"],
    ["Front Flip", "Flips", "Push forward and tap Spin in the air"],
    ["Backflip", "Flips", "Pull back and tap Spin in the air"],
    ["Barrel roll", "Flips", "Steer hard sideways without Grab and tap Spin"],
    ["Twisted front flip", "Flips", "Push forward and sideways, then Spin"],
    ["Twisted backflip", "Flips", "Pull back and sideways, then Spin"],
    ["Grab", "Grabs", "Hold Grab in the air, let go before you land"],
    ["Nose grab", "Grabs", "Steer left as you start the grab"],
    ["Tail grab", "Grabs", "Steer right as you start the grab"],
    ["Tweaked grab", "Grabs", "Hold a centred grab for longer"],
    ["Reef hop", "Course", "Jump over a reef marker"],
  ],
  snow: [
    ["Kicker air", "Airs", "Jump off a striped kicker"],
    ["360", "Spins", "Tap Spin in the air"],
    ["720", "Spins", "Hold Spin off a kicker for a second turn"],
    ["Front Flip", "Flips", "Push forward and tap Spin"],
    ["Backflip", "Flips", "Pull back and tap Spin"],
    ["Cork roll", "Flips", "Steer hard sideways without Grab and tap Spin"],
    ["Rodeo 360", "Off-axis", "Pull back and sideways, then Spin"],
    ["Misty 360", "Off-axis", "Push forward and sideways, then Spin"],
    ["Grab", "Grabs", "Hold Grab in the air, let go before you land"],
    ["Nose grab", "Grabs", "Steer left as you start the grab"],
    ["Tail grab", "Grabs", "Steer right as you start the grab"],
    ["Tweaked grab", "Grabs", "Hold a centred grab for longer"],
    ["Boardslide", "Rails", "Hold Grab as you reach a gold rail"],
    ["50-50", "Rails", "Steer left as you land on the rail"],
    ["Lipslide", "Rails", "Steer right as you land on the rail"],
    ["Nosepress", "Rails", "Lean forward on the rail"],
    ["Tailpress", "Rails", "Lean back on the rail"],
    ["Noseblunt", "Rails", "Lean forward and left as you land on the rail"],
    ["Bluntslide", "Rails", "Lean back and right as you land on the rail"],
    ["Switch slide", "Rails", "Tap Spin on the rail to switch stance"],
    ["Rail 360", "Rails", "Switch stance twice on one rail"],
    ["Rail 540", "Rails", "Switch stance three times on one rail"],
    ["Rail pop", "Rails", "Jump off the rail before its end"],
    ["Clear jump", "Course", "Jump a red bar on the course"],
  ],
};
/** The move list as HTML, ticking the moves in `known`. */
export function trickBook(mode, known = new Set()) {
  const list = MOVES[mode];
  if (!list) return "";
  const landed = list.filter(([name]) => known.has(name)).length;
  const groups = [...new Set(list.map(([, g]) => g))];
  return `<details class="trickBook"><summary>Move list · ${landed}/${list.length} landed</summary>${groups
    .map(
      (g) =>
        `<strong>${g}</strong><ul>${list
          .filter(([, k]) => k === g)
          .map(
            ([name, , how]) =>
              `<li class="${known.has(name) ? "landed" : ""}"><b>${known.has(name) ? "✓ " : ""}${name}</b> <small>${how}</small></li>`,
          )
          .join("")}</ul>`,
    )
    .join("")}</details>`;
}
