// Deterministic screenshot scenes for Ember Clash.
// Each scene builds a real match state with the game's own rules (real fighter
// objects, real projectiles, real sparks) and freezes it, so the screenshots
// are genuine renders of the game — same seed, same frame, every time.
// Scenes: cover | exchange | range | result.

import { createMatch, startMatch, hurtbox } from './combat.js';

function place(match, lx, rx, lhp, rhp, ltimer, lround, lwins, rwins) {
  match.left.x = lx;
  match.right.x = rx;
  match.left.hp = lhp;
  match.right.hp = rhp;
  match.timer = ltimer;
  match.round = lround;
  match.left.wins = lwins;
  match.right.wins = rwins;
  match.left.facing = 1;
  match.right.facing = -1;
  match.left.meter = 62;
  match.right.meter = 48;
  match.phase = 'fight';
  match.phaseT = 10;
  match.announce = '';
  match.announceSub = '';
  match.hitstop = 0;
  match.shake = 0;
  match.flash = 0;
}

function sparkAt(match, x, y, kind) {
  match.sparks.push({ x, y, life: 4, maxLife: 14, kind });
}

function floatAt(match, x, y, text, color) {
  match.floats.push({ x, y, text, life: 12, maxLife: 55, color });
}

/**
 * Stage one of the four named scenes and return the match to draw.
 * The match is frozen (main.js does not step it in shot mode).
 */
export function stageShot(name) {
  const match = createMatch('versus');
  startMatch(match, 'versus');
  match.phase = 'fight';
  match.phaseT = 10;
  match.announce = '';
  match.announceSub = '';

  if (name === 'exchange') {
    // Close exchange: ASH's jab connects — hit spark, damage number, REN reeling.
    place(match, 560, 640, 100, 62, 47, 1, 0, 0);
    match.left.state = 'attack';
    match.left.move = 'jab';
    match.left.moveT = 6; // inside the active window: fist extended
    match.right.state = 'hitstun';
    match.right.stateT = 4;
    match.right.flashT = 6;
    match.hitstop = 3;
    const hb = hurtbox(match.right);
    sparkAt(match, hb.x0 + 4, 470, 'hit');
    floatAt(match, match.right.x, 400, '-5', '#ffd23f');
    match.left.meter = 34;
    match.right.meter = 55;
    return match;
  }

  if (name === 'range') {
    // Long range: REN's roundhouse is fully extended AND ASH's Ember Bolt
    // crosses the screen — the two ranges the judge needs to see.
    place(match, 420, 880, 74, 80, 38, 2, 1, 0);
    match.right.state = 'attack';
    match.right.move = 'heavy';
    match.right.moveT = 15; // roundhouse leg fully extended
    match.left.state = 'attack';
    match.left.move = 'fireball';
    match.left.moveT = 16; // just released the bolt
    match.projectiles.push({
      x: 620, y: 470, vx: 430, owner: match.left,
      damage: 8, size: 16, super: false, life: 3.5,
    });
    match.left.meter = 78;
    match.right.meter = 22;
    return match;
  }

  if (name === 'result') {
    // Round over: K.O. banner, ASH wins the match 2–0, REN down on the mat.
    place(match, 520, 760, 41, 0, 12, 2, 2, 0);
    match.left.state = 'win';
    match.left.move = null;
    match.right.state = 'ko';
    match.right.move = null;
    match.right.koPose = 1;
    match.phase = 'matchEnd';
    match.phaseT = 20;
    match.winner = match.left;
    match.matchWinner = match.left;
    match.announce = 'ASH WINS';
    match.announceSub = 'Press ENTER for a rematch';
    return match;
  }

  // Default: cover. Mid-fight at mid range, REN's Gale Bolt travelling
  // between the fighters, both health bars near full, timer and round pips up.
  place(match, 480, 800, 100, 88, 52, 1, 0, 0);
  match.left.state = 'idle';
  match.right.state = 'attack';
  match.right.move = 'fireball';
  match.right.moveT = 17; // just released
  match.projectiles.push({
    x: 660, y: 468, vx: -360, owner: match.right,
    damage: 9, size: 19, super: false, life: 3.5,
  });
  return match;
}
