# Ember Clash — 12 moves, best-of-3 rounds, fireballs & super meter

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/indrairawan4503-cmd/best-two-player-fighting-game-20261129-1200-entry/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/indrairawan4503-cmd/best-two-player-fighting-game-20261129-1200-entry/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

**Ember Clash** is a complete two-player fighting game for the desktop browser.
ASH, a fast-fist brawler in crimson, faces REN, a long-leg kickboxer in teal,
in a volcano dojo at dusk. Best of three rounds, 60-second timer, K.O. and
timeout wins, and a real footsies match-up: ASH is faster with shorter reach,
REN is slower with much longer reach, so whiffed long moves get punished.

## What is in the game

- **12 distinct moves** (6 per fighter): jab, heavy, sweep, uppercut, fireball, super
- **Footsies + zoning**: fireballs to control space, anti-air uppercuts that deal bonus damage to jumpers, sweeps that beat standing blocks, super meter that builds on hits taken
- **Feel**: hitstop freezes the action on every connect, blockstun, damage numbers, hit sparks, screen shake on heavy hits, projectile clashes
- **Presentation**: hand-drawn canvas fighters with distinct silhouettes, volcano dojo stage with lava glow, drifting smoke and floating embers, synthesized WebAudio sound effects (no audio files)
- **Modes**: 2 players on one keyboard, or vs a CPU opponent that approaches, pokes, blocks, zones with fireballs and anti-airs jumps
- **Mouse menus**: click 2 PLAYERS / VS CPU on the title screen, click to rematch

## How to run

```sh
node serve.ts --port 8081
```

Then open `http://localhost:8081` in a desktop browser. No build step, no
network — the game is plain static files under `game/`.

## Controls

| | P1 — ASH | P2 — REN |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Crouch | S | ↓ |
| Jab | F | Numpad 1 (or 1) |
| Heavy | G | Numpad 2 (or 2) |
| Sweep | H | Numpad 3 (or 3) |
| Uppercut | J | Numpad 0 (or 4) |
| Fireball | K | Numpad 5 (or 5) |
| Super — Ember Burst | L | Numpad 6 (or 6) |

- **Block**: hold AWAY from your opponent. Sweeps are low — crouch to block them.
- **Super**: costs a full meter (100). The meter builds when you land hits and when you take them.
- **Rounds**: first to 2 round wins takes the match. ENTER starts, C starts vs CPU, ESC returns to the title.

## Move list

ASH — Ember Jab (fast, short) · Cross (heavy) · Low Sweep (knockdown) · Rising Upper (anti-air, bonus vs jumpers) · Ember Bolt (fireball) · Ember Burst (super, 25 damage)

REN — Snap Kick (fast) · Roundhouse (longest reach in the game, 158px) · Gale Sweep (knockdown) · Rising Knee (anti-air) · Gale Bolt (big slow fireball) · Ember Burst (super, 26 damage)

## Files

- `game/src/fighters.js` — the two fighters: look, size, speed
- `game/src/moves.js` — move data: startup, active, recovery, reach, damage
- `game/src/combat.js` — hit detection, blocking, hitstop, projectiles, rounds, K.O.
- `game/src/render.js` — stage, fighters, sparks, HUD
- `game/src/input.js` — keyboard P1/P2 + buffered attacks, mouse menus
- `game/src/audio.js` — synthesized WebAudio sound effects
- `game/src/shots.js` — deterministic screenshot scenes
- `game/src/main.js` — game loop, states, CPU opponent, self-test

<sub>Entered on [make.fun](https://make.fun/?ref=8dxq9bq0&utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash rewards</sub>
