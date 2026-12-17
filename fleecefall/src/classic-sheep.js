// The classic sheep model (src/models.js) that Fleecefall's classic-view games
// borrow, taught the newer pilots: each pilot the classic game does not know
// registers once as an extra look, so those games draw it in its own wool,
// face and horn colours (with its classic ornament) instead of a plain sheep.
// Fleecefall's own scenes use its Blender pilots (models.js, make).
import { sheep, group, extraLooks } from "../../src/models.js?v=0f7d92e42103";
import { sheep as sheepIds } from "../../src/save/catalog.js?v=e8ffea0d21b5";
import { sheepLooks } from "./models.js?v=9f35d0ec3664";

// The first twenty are the classic cast: the starters by style, the Wild Flock
// by creature.
const classic = new Set(sheepIds.slice(0, 20));
for (const [key, l] of Object.entries(sheepLooks))
  if (!classic.has(key) && !extraLooks.has(key)) extraLooks.set(key, { wool: l.wool, color: l.horn, eyes: l.eyes || "#2b2238", skin: l.face, look: l.ornament || "" });

export { sheep, group };
