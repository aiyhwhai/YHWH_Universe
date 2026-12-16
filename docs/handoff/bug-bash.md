# L6 bug bash, first pass (16 December 2026)

Played in Chromium (software rendering) on PR 23's branch: every flow in `tests/fleecefall.py` (opening, tutorial, builder, pause menu, wardrobe, keys and gamepad, edge recovery, star map and hubs, classic links, medal sync, old saves, phone layout, signed-in ledger and sync, Flock and safety, Portuguese, WallSheep, captions, diagnostics, offline, goals, cups, visits, Loomworks, the age question, photo mode, and the CSP), the accessibility runs on 40+ screens, and the exploratory paths in `tests/fleecefall-bugbash.py`, which lists every problem it meets instead of stopping at the first.

This is a first pass by an AI assistant. A bug bash with people on real devices (L5, L6) should follow before the closed beta (M1), starting from this list.

## Found and fixed

| # | What broke | Where | Fix |
|---|---|---|---|
| B1 | *Reduced motion* could be switched On and Off but never back to *System*, so a player who touched it stopped following the device's setting for good | Settings | The switch cycles System → On → Off → System |
| B2 | In Portuguese at 200% text on a 360 px phone, the Settings tabs ran off the panel's right edge | Settings | Tabs wrap |
| B3 | Same setup: "Apanha no Wild Flock" under locked pilots ran out of its tile | Wardrobe | Labels wrap inside the tile |
| B4–B15 | Twelve accessibility failures | Many screens | See [accessibility.md](accessibility.md) |
| B16 | The start-up error's *Try again* button used an inline `onclick`, which the new Content-Security-Policy would refuse | Start-up error | A normal listener |

## Checked and holding

- Photo mode doesn't open over the builder or the star map, survives a window resize (the photo matches the new size), keeps the player where they were, works from a gamepad, and leaves the HUD intact after a reload while open.
- Rebinding photo mode to the star map's key swaps the two; reset restores both.
- No page errors or console errors on any path, with the CSP on or off.

## Not covered by this pass

- Real phones and tablets, Safari and Firefox. Photo mode's filter fallback for browsers without canvas filters (older Safari) is unit-tested, not tried on a device.
- The classic game's own screens beyond the links Fleecefall opens.
- Sound: it is synthesised and off by default; nobody listened.
- The games being rebuilt in other threads (E series), live heats and Loomworks voice. Their screens should go through `tests/fleecefall-a11y.py` once they land: add them to `guest_screens()`.

## Running it again

```
python -m http.server 8021 &
python tests/fleecefall-bugbash.py http://localhost:8021/
```

It exits non-zero and prints a JSON list when anything is wrong.
