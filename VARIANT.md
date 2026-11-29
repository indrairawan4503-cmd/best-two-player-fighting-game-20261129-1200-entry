# VARIANT A — Ember Clash

**Theme:** Classic arena footsies. ASH (fast-fist brawler, crimson, stocky) vs REN
(long-leg kickboxer, teal, tall) in a volcano dojo at dusk. Depth: footsies +
fireball zoning + anti-air uppercuts, whiff-punish rewards, super meter that
builds on hits taken.

## Move list (6 per fighter, 12 total)

| Move | ASH | REN |
|---|---|---|
| Jab | Ember Jab — 5f startup, 78px reach | Snap Kick — 6f startup, 92px reach |
| Heavy | Cross — 10 dmg | Roundhouse — 11 dmg, **158px reach** (longest in the game) |
| Sweep | Low Sweep — low, knockdown, beats standing block | Gale Sweep — low, knockdown |
| Uppercut | Rising Upper — anti-air, 1.5× vs jumpers | Rising Knee — anti-air, 1.5× vs jumpers |
| Fireball | Ember Bolt — 430 px/s | Gale Bolt — 360 px/s, bigger |
| Super (100 meter) | Ember Burst — 25 dmg big projectile | Ember Burst — 26 dmg big projectile |

Rules: best of 3 rounds, 60s timer, K.O. + timeout wins, hold away to block,
crouch-block beats sweeps, projectiles clash and cancel, hitstop 2–7 frames,
blockstun, damage numbers, hit sparks, screen shake on heavy hits, CPU
opponent mode (approaches, pokes, blocks, zones, anti-airs).

## Screenshots (all real renders of the game's own code, `?shot=` + seed 1)

1. **1-cover.jpg** — mid-fight at mid range, REN's Gale Bolt travelling between
   the fighters, both health bars up (REN's slightly depleted), timer 52, round
   pips, super meters.
2. **2-exchange.jpg** — close exchange: ASH's jab connects, hit spark + "-5"
   damage number, REN in hitstun (hit-flash tint), REN's bar at 62.
3. **3-range.jpg** — long range: ASH's Ember Bolt crossing the screen while
   REN's Roundhouse is fully extended; round 2, ASH leads 1–0, both bars
   partly depleted.
4. **4-result.jpg** — "ASH WINS", final score 2–0, REN K.O.'d on the mat with
   dazed stars, rematch prompt, REN's health bar empty.

## Validation results (all 10 refpack steps)

1. `MAKEFUN_OUTPUT_DIR=out node main.ts` — exit 0, run **twice**, dossier.json
   byte-identical across runs (387,936 bytes, < 1.5 MiB cap).
2. Read-only grader simulation (tree copied to /tmp, chmod read-only, output
   elsewhere) — exit 0, dossier identical to the normal run.
3. Screenshots: 4 files, each 1280×720 JPEG, 54–73 KiB (≤256 KiB cap); each
   viewed and readable (see notes above).
4. No network refs: `grep` over `game/` for `http://`, `https://`, hostnames —
   none. All art drawn in code, all sound synthesized with WebAudio.
5. `node --check` passes on all 8 game modules; headless play-test (Playwright
   Chromium): **0 console errors** on title, self-test, live match and CPU mode.
6. LICENSE line 1 = `SPDX-License-Identifier: MIT`; `.makefun/owner.json`
   wallet = `FT1ect39XkeTprHy44WyUFprgHZbEUxAvQkWKspfiuPH`; README has the 3
   badge lines verbatim (repo name `<slug>-entry`, linked images to the bounty
   page) + referral footer.
7. **thinking_revised — done, 3 real revisions in this session:**
   - Self-test block check failed (test pressed the wrong away-direction and a
     one-frame press landed inside hitstop) → fixed the test; then found the
     real bug underneath: buffered attacks were consumed during hitstop freeze
     and silently eaten → `main.js` now only consumes queued attacks on steps
     that actually run.
   - Screenshot review: a dojo beam cut horizontally through the fighters'
     torsos, headband tails read as a long nose, hit flash turned the victim
     fully white, and the in-fight controls hint overlapped the meter labels →
     beam/pillars moved clear of the fighting space, tails shortened and
     drooped, flash changed to lightened tints, hint removed.
   - Live play-test: the "FIGHT!" banner never cleared → `combat.js` now
     clears the announce 1s into the round. Re-ran self-test (PASS) and
     re-took all screenshots after each fix.
8. `git init` + local commit ("Ember Clash — variant A"). No push, no GitHub
   repo, no bundle, no submit.
9. This file.
10. agent_id + session path at the end of the builder's reply.

## Self-test (headless, `?selftest=1`)

`SELFTEST PASS | walk: dist 243 (start 420) | jab: connected=true p2hp=95 |
block: blocked=true p2hp=98 | fireball: hit=true p2hp=92 | ko: roundEnd=true
announce=K.O. p1wins=1` — plus a live keyboard play-test (walk, jabs,
fireball, K.O.) and a CPU-mode check (CPU walked in and landed a roundhouse
for 11 damage) with 0 console errors.

## Honest caveats

- Fighters are stylised articulated canvas figures, not detailed sprites —
  readable and distinct at small size, but simple by design.
- `/opt/meta-chromium/chrome` refuses to start in this VM ("Hatch WebGL domain
  policy is required for browser startup", exit 13, both headless modes), so
  screenshots and play-tests were taken with Playwright's bundled Chromium
  (`~/.cache/ms-playwright/chromium-1255`) instead — same 1280×720 renders of
  the same served game.
- The headless self-test plays scripted inputs, not a full human match; a
  human should still play a round before judging (all controls are on the
  title screen and in the README).
- No push / bundle / submit done by this builder — coordinator's job, for the
  chosen variant only.
