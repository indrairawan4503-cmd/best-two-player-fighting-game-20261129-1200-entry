// Combat rules for Ember Clash: movement, hit detection, blocking, hitstop,
// projectiles, super meter, rounds and KO. Pure simulation — no drawing here,
// so the same step function drives live play, the CPU autopilot and the
// deterministic screenshot scenes in shots.js.

import { FIGHTER_DEFS, makeFighter } from './fighters.js';
import { getMove, moveTotalFrames } from './moves.js';

export const STAGE_WIDTH = 1280;
export const GROUND_Y = 600;
export const ROUND_TIME = 60;
const GRAVITY = 2100;
const WALK_PUSH = 34; // body push-apart distance
const BLOCK_CHIP = 2; // chip damage through a block
const METER_ON_TAKE = 8; // meter gained when you get hit (comeback fuel)

/** A fresh best-of-3 match. mode: 'versus' | 'cpu'. */
export function createMatch(mode = 'versus') {
  const left = makeFighter(FIGHTER_DEFS.ash, 0, 430, GROUND_Y);
  const right = makeFighter(FIGHTER_DEFS.ren, 1, 850, GROUND_Y);
  return {
    mode,
    phase: 'title', // title | intro | fight | roundEnd | matchEnd
    phaseT: 0,
    round: 1,
    timer: ROUND_TIME,
    timerAcc: 0,
    left,
    right,
    projectiles: [],
    sparks: [], // {x, y, life, maxLife, kind}
    floats: [], // damage numbers {x, y, text, life, color}
    hitstop: 0, // frozen frames — hits stop the action for a beat
    shake: 0, // screen shake magnitude, decays
    flash: 0, // super flash timer
    winner: null, // fighter that won the current round
    matchWinner: null,
    announce: '', // big centre text (ROUND 1 / FIGHT! / K.O.)
    announceSub: '',
    log: [], // recent events for the self-test
  };
}

/** Reset both fighters to their round-start spots, keeping round wins. */
export function resetRound(match) {
  const { left, right } = match;
  const keepL = left.wins;
  const keepR = right.wins;
  const freshL = makeFighter(FIGHTER_DEFS.ash, 0, 430, GROUND_Y);
  const freshR = makeFighter(FIGHTER_DEFS.ren, 1, 850, GROUND_Y);
  freshL.wins = keepL;
  freshR.wins = keepR;
  match.left = freshL;
  match.right = freshR;
  match.projectiles = [];
  match.sparks = [];
  match.floats = [];
  match.hitstop = 0;
  match.shake = 0;
  match.timer = ROUND_TIME;
  match.timerAcc = 0;
  match.winner = null;
  match.phase = 'intro';
  match.phaseT = 0;
  match.announce = `ROUND ${match.round}`;
  match.announceSub = 'First to 2 rounds';
}

/** Start the match from the title screen. */
export function startMatch(match, mode) {
  match.mode = mode;
  match.round = 1;
  match.left.wins = 0;
  match.right.wins = 0;
  resetRound(match);
}

function bodyHeight(f) {
  return f.state === 'crouch' ? f.def.crouchHeight : f.def.height;
}

/** Hurtbox of a fighter: {x0, x1, y0, y1} in stage space. */
export function hurtbox(f) {
  const h = bodyHeight(f);
  const w = f.def.width;
  return { x0: f.x - w / 2, x1: f.x + w / 2, y0: f.y - h, y1: f.y };
}

/** Hitbox of an active strike, or null when the move is not in its active window. */
export function activeHitbox(f) {
  if (f.state !== 'attack' || !f.move) return null;
  const move = getMove(f.def.id, f.move);
  const t = f.moveT;
  if (t < move.startup || t >= move.startup + move.active) return null;
  const dir = f.facing;
  const h = bodyHeight(f);
  const reach = move.reach;
  const low = move.height === 'low';
  const high = move.height === 'high';
  const y0 = low ? f.y - 46 : high ? f.y - h - 6 : f.y - h * 0.72;
  const y1 = low ? f.y - 4 : high ? f.y - h * 0.45 : f.y - h * 0.28;
  const x0 = dir > 0 ? f.x : f.x - reach;
  const x1 = dir > 0 ? f.x + reach : f.x;
  return { x0, x1, y0, y1 };
}

function boxesOverlap(a, b) {
  return a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
}

/** Is the fighter holding away from the opponent right now? */
function holdingAway(f, foe, input) {
  if (!input) return false;
  if (f.state === 'attack' || f.state === 'hitstun' || f.state === 'blockstun' || f.state === 'ko') return false;
  const away = foe.x > f.x ? input.left : input.right;
  return away;
}

function startAttack(f, moveId) {
  const move = getMove(f.def.id, moveId);
  if (move.kind === 'super' && f.meter < (move.cost || 100)) return false;
  if (move.kind === 'super') f.meter -= move.cost || 100;
  f.state = 'attack';
  f.stateT = 0;
  f.move = moveId;
  f.moveT = 0;
  f.moveHasHit = false;
  f.vx = 0;
  return true;
}

function spawnProjectile(match, f) {
  const move = getMove(f.def.id, f.move);
  match.projectiles.push({
    x: f.x + f.facing * (move.reach * 0.7),
    y: f.y - bodyHeight(f) * 0.62,
    vx: f.facing * move.projSpeed,
    owner: f,
    damage: move.damage,
    size: move.projSize,
    super: move.kind === 'super',
    life: 3.5,
  });
  if (move.kind === 'super') match.flash = 10;
}

function addSpark(match, x, y, kind) {
  match.sparks.push({ x, y, life: 0, maxLife: kind === 'block' ? 10 : 14, kind });
}

function addFloat(match, x, y, text, color) {
  match.floats.push({ x, y, text, life: 0, maxLife: 55, color });
}

/** Resolve one strike connecting with the defender. */
function resolveHit(match, atk, def, move, hx, hy) {
  const blocked = def.blocking && (move.height !== 'low' || def.crouchBlocking);
  let dmg = move.damage;
  if (move.antiAir && !def.onGround) dmg = Math.round(dmg * move.antiAir);
  if (blocked) {
    def.hp = Math.max(1, def.hp - BLOCK_CHIP);
    def.state = 'blockstun';
    def.stateT = 0;
    def.move = null;
    def.vx = def.facing * 0; // pushed below
    def.x += atk.facing * 14;
    addSpark(match, hx, hy, 'block');
    addFloat(match, def.x, def.y - bodyHeight(def) - 14, 'BLOCK', '#9fd8ff');
    match.hitstop = 2;
    atk.meter = Math.min(100, atk.meter + move.meter / 2);
    match.log.push(`${atk.def.name} ${move.name} blocked`);
    return 'block';
  }
  def.hp = Math.max(0, def.hp - dmg);
  def.state = 'hitstun';
  def.stateT = 0;
  def.move = null;
  def.flashT = 6;
  def.vx = atk.facing * move.knockback;
  if (move.launch && !def.onGround) def.vy = -520;
  if (move.knockdown) {
    def.vy = -260;
    def.onGround = false;
  }
  addSpark(match, hx, hy, 'hit');
  addFloat(match, def.x, def.y - bodyHeight(def) - 14, `-${dmg}`, '#ffd23f');
  if (move.antiAir && !def.onGround) addFloat(match, def.x, def.y - bodyHeight(def) - 42, 'ANTI-AIR!', '#ff6a2a');
  match.hitstop = move.hitstop;
  match.shake = Math.max(match.shake, move.shake);
  atk.meter = Math.min(100, atk.meter + move.meter);
  def.meter = Math.min(100, def.meter + METER_ON_TAKE);
  match.log.push(`${atk.def.name} ${move.name} hits ${def.def.name} for ${dmg}`);
  return 'hit';
}

function stepFighter(match, f, foe, input, dt) {
  const dtF = dt;
  f.stateT += 1;
  if (f.flashT > 0) f.flashT -= 1;

  // Facing always tracks the opponent while free.
  if (f.state === 'idle' || f.state === 'walk' || f.state === 'crouch') {
    f.facing = foe.x >= f.x ? 1 : -1;
  }

  const awayHeld = holdingAway(f, foe, input);
  f.blocking = awayHeld && f.onGround && (f.state === 'idle' || f.state === 'walk' || f.state === 'crouch');
  f.crouchBlocking = f.blocking && !!input.crouch;

  switch (f.state) {
    case 'idle':
    case 'walk': {
      f.vx = 0;
      if (input.jump && f.onGround) {
        f.vy = f.def.jumpVel;
        f.onGround = false;
        f.state = 'jump';
        break;
      }
      if (input.crouch) {
        f.state = 'crouch';
        break;
      }
      const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      if (dir !== 0 && !f.blocking) {
        f.state = 'walk';
        f.walkPhase += dtF * 9;
        f.vx = dir * f.def.walkSpeed;
      } else {
        f.state = 'idle';
      }
      if (input.attack) startAttack(f, input.attack);
      break;
    }
    case 'crouch': {
      f.vx = 0;
      if (!input.crouch) f.state = 'idle';
      else if (input.jump && f.onGround) {
        f.vy = f.def.jumpVel;
        f.onGround = false;
        f.state = 'jump';
      } else if (input.attack) startAttack(f, input.attack);
      break;
    }
    case 'jump': {
      const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      f.vx = dir * f.def.walkSpeed * 0.85;
      if (input.attack && f.move === null) startAttack(f, input.attack);
      break;
    }
    case 'attack': {
      const move = getMove(f.def.id, f.move);
      f.moveT += 1;
      // Fireball / super spawns its projectile at the first active frame.
      if ((move.kind === 'projectile' || move.kind === 'super') && f.moveT === move.startup) {
        spawnProjectile(match, f);
      }
      if (f.moveT >= moveTotalFrames(move)) {
        f.state = f.onGround ? 'idle' : 'jump';
        f.move = null;
        f.moveT = 0;
      }
      break;
    }
    case 'hitstun': {
      if (f.stateT > 16) {
        f.state = f.onGround ? 'idle' : 'jump';
        f.move = null;
      }
      break;
    }
    case 'blockstun': {
      if (f.stateT > 10) {
        f.state = 'idle';
        f.move = null;
      }
      break;
    }
    case 'ko': {
      f.koPose = Math.min(1, f.koPose + dtF * 2);
      f.vx = 0;
      break;
    }
    case 'win': {
      f.vx = 0;
      break;
    }
    default:
      break;
  }

  // Gravity + ground.
  if (!f.onGround || f.vy !== 0) {
    f.vy += GRAVITY * dtF;
    f.y += f.vy * dtF;
    if (f.y >= GROUND_Y) {
      f.y = GROUND_Y;
      f.vy = 0;
      f.onGround = true;
      if (f.state === 'jump') {
        f.state = 'idle';
        f.move = null;
      }
    }
  }

  // Horizontal movement, clamped to the stage.
  f.x += f.vx * dtF;
  const half = f.def.width / 2;
  f.x = Math.max(half + 8, Math.min(STAGE_WIDTH - half - 8, f.x));
  // Friction on knockback while grounded.
  if ((f.state === 'hitstun' || f.state === 'blockstun') && f.onGround) f.vx *= 0.86;
}

/** Push the two bodies apart when they overlap (no walking through each other). */
function separateBodies(a, b) {
  const overlap = (a.def.width / 2 + b.def.width / 2 + WALK_PUSH) - Math.abs(a.x - b.x);
  if (overlap > 0 && a.y > GROUND_Y - 200 && b.y > GROUND_Y - 200) {
    const push = overlap / 2;
    const dir = a.x < b.x ? -1 : 1;
    a.x = Math.max(a.def.width / 2 + 8, a.x + dir * push);
    b.x = Math.min(STAGE_WIDTH - b.def.width / 2 - 8, b.x - dir * push);
  }
}

function stepProjectiles(match, dt) {
  const { left, right } = match;
  for (const p of match.projectiles) {
    p.x += p.vx * dt;
    p.life -= dt;
    const target = p.owner === left ? right : left;
    const tb = hurtbox(target);
    const size = p.size;
    if (target.state !== 'ko' && p.x + size > tb.x0 && p.x - size < tb.x1 && p.y + size > tb.y0 && p.y - size < tb.y1) {
      const blocked = target.blocking;
      const dmg = blocked ? BLOCK_CHIP : p.damage;
      target.hp = Math.max(blocked ? 1 : 0, target.hp - dmg);
      if (blocked) {
        target.state = 'blockstun';
        target.stateT = 0;
        addSpark(match, p.x, p.y, 'block');
        addFloat(match, target.x, target.y - bodyHeight(target) - 14, 'BLOCK', '#9fd8ff');
      } else {
        target.state = 'hitstun';
        target.stateT = 0;
        target.flashT = 6;
        target.vx = (p.vx > 0 ? 1 : -1) * 200;
        addSpark(match, p.x, p.y, 'hit');
        addFloat(match, target.x, target.y - bodyHeight(target) - 14, `-${dmg}`, '#ffd23f');
        match.hitstop = 3;
        match.shake = Math.max(match.shake, 3);
        target.meter = Math.min(100, target.meter + METER_ON_TAKE);
      }
      p.life = 0;
      match.log.push(`projectile hits ${target.def.name} for ${dmg}`);
    }
    // Projectiles cancel each other out.
    for (const q of match.projectiles) {
      if (q !== p && q.life > 0 && q.owner !== p.owner && Math.abs(q.x - p.x) < p.size + q.size && Math.abs(q.y - p.y) < 60) {
        addSpark(match, (p.x + q.x) / 2, (p.y + q.y) / 2, 'clash');
        p.life = 0;
        q.life = 0;
      }
    }
  }
  match.projectiles = match.projectiles.filter((p) => p.life > 0 && p.x > -60 && p.x < STAGE_WIDTH + 60);
}

/** One fixed 1/60s step of the fight. inputs: {p1, p2} with the input.js shape. */
export function stepMatch(match, inputs, dt = 1 / 60) {
  match.phaseT += 1;

  if (match.phase === 'intro') {
    if (match.phaseT > 100) {
      match.phase = 'fight';
      match.phaseT = 0;
      match.announce = 'FIGHT!';
      match.announceSub = '';
    }
    return;
  }
  if (match.phase === 'roundEnd' || match.phase === 'matchEnd') {
    if (match.phaseT > 150 && match.phase === 'roundEnd') {
      if (match.left.wins >= 2 || match.right.wins >= 2) {
        match.phase = 'matchEnd';
        match.phaseT = 0;
        match.matchWinner = match.left.wins >= 2 ? match.left : match.right;
        match.announce = `${match.matchWinner.def.name} WINS`;
        match.announceSub = 'Press ENTER for a rematch';
      } else {
        match.round += 1;
        resetRound(match);
      }
    }
    return;
  }
  if (match.phase !== 'fight') return;

  // The FIGHT! banner clears itself a second into the round.
  if (match.phaseT === 70) {
    match.announce = '';
    match.announceSub = '';
  }

  // Hitstop freezes the whole simulation for a beat — hits read.
  if (match.hitstop > 0) {
    match.hitstop -= 1;
    return;
  }

  // Round timer.
  match.timerAcc += dt;
  if (match.timerAcc >= 1) {
    match.timerAcc -= 1;
    match.timer -= 1;
    if (match.timer <= 0) {
      endRound(match, null);
      return;
    }
  }

  const p1 = inputs.p1 || {};
  const p2 = inputs.p2 || {};
  stepFighter(match, match.left, match.right, p1, dt);
  stepFighter(match, match.right, match.left, p2, dt);
  separateBodies(match.left, match.right);

  // Strike hit detection (each swing hits once).
  for (const [atk, def] of [[match.left, match.right], [match.right, match.left]]) {
    if (atk.state !== 'attack' || !atk.move || atk.moveHasHit) continue;
    const move = getMove(atk.def.id, atk.move);
    if (move.kind !== 'strike') continue;
    const hb = activeHitbox(atk);
    if (!hb) continue;
    if (def.state === 'ko' || def.state === 'win') continue;
    if (boxesOverlap(hb, hurtbox(def))) {
      atk.moveHasHit = true;
      const hx = atk.facing > 0 ? hb.x1 : hb.x0;
      const hy = (hb.y0 + hb.y1) / 2;
      resolveHit(match, atk, def, move, hx, hy);
    }
  }

  stepProjectiles(match, dt);

  // Floating damage numbers and sparks age out.
  for (const fl of match.floats) {
    fl.life += 1;
    fl.y -= 0.7;
  }
  match.floats = match.floats.filter((fl) => fl.life < fl.maxLife);
  for (const s of match.sparks) s.life += 1;
  match.sparks = match.sparks.filter((s) => s.life < s.maxLife);
  if (match.shake > 0) match.shake *= 0.88;
  if (match.flash > 0) match.flash -= 1;

  // KO check.
  if (match.left.hp <= 0 || match.right.hp <= 0) {
    endRound(match, match.left.hp <= 0 && match.right.hp <= 0 ? null : match.left.hp <= 0 ? match.right : match.left);
  }
}

function endRound(match, winner) {
  if (!winner) {
    // Timeout: higher HP wins; a true tie replays the round.
    if (match.left.hp === match.right.hp) {
      resetRound(match);
      return;
    }
    winner = match.left.hp > match.right.hp ? match.left : match.right;
    match.announce = 'TIME UP';
  } else {
    match.announce = 'K.O.';
  }
  const loser = winner === match.left ? match.right : match.left;
  winner.wins += 1;
  winner.state = 'win';
  winner.move = null;
  loser.state = 'ko';
  loser.move = null;
  loser.vx = 0;
  match.winner = winner;
  match.announceSub = `${winner.def.name} takes round ${match.round}`;
  match.phase = 'roundEnd';
  match.phaseT = 0;
  match.projectiles = [];
  match.log.push(`round ${match.round} won by ${winner.def.name}`);
}
