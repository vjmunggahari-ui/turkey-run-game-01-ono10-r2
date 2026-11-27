# Turkey Run: The Great Gobble Escape

[![bounty](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/c/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/vjmunggahari-ui/turkey-run-game-01-ono10-r2/rank.svg)](https://make.fun/c/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/vjmunggahari-ui/turkey-run-game-01-ono10-r2/reward.svg)](https://make.fun/c/turkey-run-game-01)

A turkey escapes Thanksgiving dinner in this endless-runner chase game — a
make.fun entry for **turkey-run-game-01** ($250, top 20 share the pot).

## The game

You are the turkey. The farmer is coming for Thanksgiving dinner, and the
only way out is the forest gate, 1500m down the road. Run through three
stages — the farmyard, the barn, the kitchen — dodging fences, low beams,
primed ovens and falling carving knives, while the farmer closes in behind
you on the gap meter. Reach the gate and you gobble another day.

- **Verbs:** jump, duck, dash, hide in hay. 3 lives (feathers).
- **Core tension:** the farmer gap meter. Gap 0 = caught. Clean dodges win
  gap back (+2.0); corn is energy (+0.4 gap, +6 score); a dash costs gap
  (-1.0) and phases one solid; hiding in hay freezes your distance while
  the farmer keeps closing at half rate.
- **Scoring:** distance + corn +6 + near-miss +12 + hay dodge +12.
- **Hazards:** fences, low beams (duck under or jump over), ovens (0.4s
  priming glow, then a flame jet), pots, falling knives (landing markers,
  they stick 0.8s), sweeping knife arcs. Paired spawns, 6-solid cap, 1.5s
  spawn breather after a hit.
- **Feel:** trauma screen shake, 60ms hit-stop, squash-and-stretch, pooled
  particles, WebAudio synth SFX. Flat-color pixel art, integer pixels,
  parallax farm, dusk palettes per stage.

## Controls

| Key | Action |
| --- | --- |
| Space / Up / W | Jump |
| Down / S | Duck |
| Shift / D | Dash (phases one solid, costs gap) |
| H | Hide in hay (needs a hay bale nearby) |
| M | Mute |
| Enter / click | Start / restart |

Touch buttons appear on touch devices.

## Play

Open `game/index.html` in a desktop browser. No build step, no network
requests, all files local. `?shot=title|chase|nearmiss|escaped` renders a
deterministic frame; `?selftest=1` runs the 8-check self-test in the page.

## Files

- `game/` — the playable game: `index.html`, `style.css`, `src/` (one job
  per file: `rng`, `audio`, `sprites`, `stages`, `engine`, `fx`,
  `autopilot`, `render`, `shots`, `main`).
- `screenshots/` — 4 real renders: title, mid-run chase, near-miss, escaped.
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to the
  output dir and writes `dossier.json` with the vendored make.fun library.
- `vendor/makefun-game.ts` — the kit's copy, unchanged.

## Verification

- Self-test `?selftest=1`: 8/8 PASS in headless Chromium (movement, jump,
  hit, corn, catch at gap 0, escape at gate, restart, dash).
- Autopilot (look-ahead driver playing the real rules, seed 1) escapes:
  1500m, score 1553, 2 lives left, 39.3s.
- Grader-like verify as `nobody` with `MAKEFUN_OUTPUT_DIR` set: exit 0
  twice, dossier byte-identical, nothing written to the repo.

MIT licensed. Original art, sounds and names — no commercial game copied.
