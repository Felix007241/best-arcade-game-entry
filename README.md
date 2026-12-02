[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Felix007241/best-arcade-game-entry/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Felix007241/best-arcade-game-entry/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

# NEON VOID

A neon arcade space shooter, built for the [make.fun best arcade game bounty](https://make.fun/bounty/best-arcade-game-20261201-2000?ref=4b827v23). Pilot the last interceptor through endless waves of void ships: chain kills to raise your combo multiplier, grab power-ups, and face a cruiser mini-boss every fifth wave. One rule to learn, a hundred waves to master.

## How to play

- **Move** — Arrow keys / WASD, or hold the mouse button and the ship chases the pointer
- **Fire** — Space, Z, or hold the mouse button
- **Bomb** — X or Shift: clears every bullet and damages everything on screen (limited supply)
- **Pause** — P or Esc, **Mute** — M
- **Restart** — Enter or R on the game-over screen

Enemies: drifters (slow sine), weavers (fast zig-zag), rushers (lock on and dive at you), shooters (aimed fire from range), and the cruiser (big, radial bullet rings, every 5th wave). Power-ups: **S** triple spread, **R** rapid fire, **H** shield, **B** +1 bomb, **L** +1 life. Kills chain into a combo — every 8 chained kills raises the score multiplier, up to x8; taking a hit resets it. Your best score is kept in the browser.

## Run it

No build step, no network: everything is a static file under `game/`, all art drawn in code on canvas, all sound synthesized with WebAudio.

```sh
# serve game/ with any static server, then open http://localhost:8080
node serve.ts
# or: python3 -m http.server 8080 --directory game
```

`main.ts` (Node 22, standard library only) hands the game in: it copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with the vendored make.fun library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — the page, one full-screen canvas
- `game/src/main.js` — bootstrap and the frame loop
- `game/src/game.js` — states, waves, collisions, scoring, combo
- `game/src/entities.js` — player, bullets, five enemy kinds, particles, power-ups
- `game/src/render.js` — all drawing: ships, HUD, title / pause / game-over screens
- `game/src/input.js` — keyboard + mouse
- `game/src/audio.js` — synthesized WebAudio effects and bass line
- `game/src/config.js` — every tuning number in one place
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `screenshots/` — real renders of the game in a browser (cover first by name)
