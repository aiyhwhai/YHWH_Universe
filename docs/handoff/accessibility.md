# Accessibility checklist: every Fleecefall screen (J5, T34)

A repeatable run, not a one-off audit. `tests/fleecefall-a11y.py` (laptop, contrast, motion, signed in) and `tests/fleecefall-a11y-large.py` (200% text on a laptop and on a phone) play through the screens below in Chromium and fail on any item that doesn't hold. Both run in CI as shards of their own. Results here are from the runs on 16 December 2026 on PR 23's branch.

## The checklist

| # | Check | How it is tested | Standard |
|---|---|---|---|
| 1 | No automated WCAG failure | axe-core 4.14 (vendored in `tests/vendor/`) with the WCAG 2.0, 2.1 and 2.2 A and AA rules, on every screen; the 3D view is excluded because axe can't read pixels | WCAG 2.2 AA |
| 2 | Every control works by keyboard, Tab stays inside the open dialog, and focus is always visible | Tabs through every control of every panel; each must show a 2 px or wider outline or a ring | 2.1.1, 2.1.2, 2.4.7 |
| 3 | Names match what is on screen | axe `label-content-name-mismatch`, so speech control users can say what they see | 2.5.3 |
| 4 | Text at 200% loses nothing | Text size set to 200% in Settings; nothing may run past the window's edges or be clipped, on a 1280 × 720 laptop and a 390 × 844 phone | 1.4.4, 1.4.10 |
| 5 | High contrast holds | axe contrast rules with *High contrast* on, and with the device's *more contrast* | 1.4.3, 1.4.11 |
| 6 | Reduced motion is respected | With the device asking for less motion, *Fly there* warps and no looping animation runs | 2.3.3 |
| 7 | Touch targets are big enough | Every button on the phone layout is 44 × 44 px or more (our own bar, above WCAG's 24 px) | 2.5.8 |
| 8 | Colour is never the only cue | Medals carry letters; sounds have visual cues and captions (unit tests, J6) | 1.4.1 |

## Screens covered

Opening · tutorial · home HUD · pause menu · Settings · Controls · How to play · diagnostics report · Wool · trophy shelf · wardrobe · garage · goals · season cups · island visitors · Flock · account · Loomworks list · builder · star map with each of its ten island cards · a district hub, its prompt and a game card · WallSheep gate, hall and market panel · photo mode · high-contrast settings, shelf, goals and star map · and, signed in against a local Live Flock: Flock, account, goals, Loomworks room with chat and a focus block, a person's safety options, and the age question on a phone.

## What the first runs found, and the fixes

| Found | Where | Fix |
|---|---|---|
| The Wool counter's name ("11,500 Wool") didn't match its rolling number | HUD | The name is now the visible number plus a hidden "Wool" |
| Settings switches, the WallSheep and Flock switches were named by their label only, not their "On/Off" | Settings, Flock | Each switch's name is "label: state"; the label's note describes it |
| Builder pieces had `role="listitem"` with `aria-pressed`, which is invalid | Builder | Pieces are plain toggle buttons in a named group |
| Star map *Close* was named "Close the star map" but showed "Close Esc" | Star map | Named by its text; the key is announced as a shortcut |
| Long panels with no buttons (Wool, How to play) couldn't be scrolled by keyboard | Panels | The panel body takes focus, with a ring |
| `<details>` summary had no focus ring | Diagnostics | Ring added |
| Tab could leave photo mode for the page | Photo mode | Tab now stays inside it |
| Phone at 200%: the Wool and medal chips covered the HUD buttons | Phone HUD | With large text the round buttons stack down the right edge |
| Phone at 200%: the builder's piece card slid under the tray | Builder | The card sits above the tray at any text size |
| 200% text: star map labels ran off the screen and covered each other | Star map | Labels stay on screen and are nudged apart |
| Close and phone HUD buttons were 40 px | Panels, phone HUD | 44 px |
| Goal and focus-block progress bars had no name; presence dots had a label on a plain `span` | Goals, Loomworks | Named progress bars; dots are images with a label |

Latest result: `fleecefall-a11y-large.py` passes on every screen; `fleecefall-a11y.py` is in the thread's final run (see PR 23).

## What automation can't check

These need a person, ideally including disabled players (L5 playtests):

- **Screen readers.** Names, roles and live regions are right by the rules, but nobody has played with VoiceOver, TalkBack or NVDA yet. The 3D world isn't described beyond the place name and the use prompt; a spoken "what's near me" would help.
- **Real phones** at the system's largest text (K4/T01).
- **Cognitive load**: whether the opening, tutorial and star map are clear to new and young players.
- **Photosensitivity**: the rocket launch, warp and photo flash are short and not repeated, and reduced motion removes them, but they haven't been measured against the three-flashes rule.
- **Classic game screens** reached through Fleecefall's links keep the classic game's own accessibility; this run covers Fleecefall only.

## Running it

```
python -m http.server 8021 &
python tests/fleecefall-a11y.py http://localhost:8021/          # core
python tests/fleecefall-a11y-large.py http://localhost:8021/    # 200% text
A11Y_REPORT=a11y.json python tests/fleecefall-a11y.py http://localhost:8021/ all
```
