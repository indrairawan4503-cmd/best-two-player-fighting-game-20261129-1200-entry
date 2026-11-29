// Move data for Ember Clash. Every move is frames at 60fps: startup (before the
// hitbox is live), active (hitbox live), recovery (punishable). Reach is in pixels
// from the fighter's centre. Damage, knockback and meter gain shape the match-up:
// ASH is faster with shorter reach; REN is slower with much longer reach, so
// footsies — whiffing a long move and punishing it — is the core of the game.

// height: 'mid' hits standing or crouching blockers, 'low' must be crouch-blocked,
// 'high' is the anti-air (big bonus damage vs an airborne opponent).
// kind: 'strike' | 'projectile' | 'super'.

export const MOVE_SETS = {
  ash: {
    jab:       { name: 'Ember Jab',    startup: 5,  active: 3, recovery: 8,  reach: 78,  damage: 5,  knockback: 90,  height: 'mid', kind: 'strike', meter: 6, hitstop: 3, shake: 0 },
    heavy:     { name: 'Cross',        startup: 11, active: 4, recovery: 16, reach: 102, damage: 10, knockback: 220, height: 'mid', kind: 'strike', meter: 9, hitstop: 4, shake: 4 },
    sweep:     { name: 'Low Sweep',    startup: 9,  active: 4, recovery: 18, reach: 108, damage: 8,  knockback: 180, height: 'low', kind: 'strike', meter: 8, hitstop: 3, shake: 2, knockdown: true },
    uppercut:  { name: 'Rising Upper', startup: 7,  active: 5, recovery: 20, reach: 66,  damage: 12, knockback: 260, height: 'high', kind: 'strike', meter: 10, hitstop: 5, shake: 5, antiAir: 1.5, launch: true },
    fireball:  { name: 'Ember Bolt',   startup: 14, active: 2, recovery: 22, reach: 60,  damage: 8,  knockback: 120, height: 'mid', kind: 'projectile', meter: 7, hitstop: 2, shake: 0, projSpeed: 430, projSize: 16 },
    super:     { name: 'Ember Burst',  startup: 18, active: 2, recovery: 30, reach: 60,  damage: 25, knockback: 420, height: 'mid', kind: 'super', meter: 0, hitstop: 7, shake: 9, cost: 100, projSpeed: 330, projSize: 30 },
  },
  ren: {
    jab:       { name: 'Snap Kick',    startup: 6,  active: 3, recovery: 9,  reach: 92,  damage: 5,  knockback: 90,  height: 'mid', kind: 'strike', meter: 6, hitstop: 3, shake: 0 },
    heavy:     { name: 'Roundhouse',   startup: 13, active: 5, recovery: 20, reach: 158, damage: 11, knockback: 260, height: 'mid', kind: 'strike', meter: 9, hitstop: 4, shake: 5 },
    sweep:     { name: 'Gale Sweep',   startup: 10, active: 4, recovery: 19, reach: 132, damage: 8,  knockback: 180, height: 'low', kind: 'strike', meter: 8, hitstop: 3, shake: 2, knockdown: true },
    uppercut:  { name: 'Rising Knee',  startup: 8,  active: 5, recovery: 21, reach: 74,  damage: 12, knockback: 260, height: 'high', kind: 'strike', meter: 10, hitstop: 5, shake: 5, antiAir: 1.5, launch: true },
    fireball:  { name: 'Gale Bolt',    startup: 16, active: 2, recovery: 24, reach: 60,  damage: 9,  knockback: 120, height: 'mid', kind: 'projectile', meter: 7, hitstop: 2, shake: 0, projSpeed: 360, projSize: 19 },
    super:     { name: 'Ember Burst',  startup: 18, active: 2, recovery: 30, reach: 60,  damage: 26, knockback: 430, height: 'mid', kind: 'super', meter: 0, hitstop: 7, shake: 9, cost: 100, projSpeed: 320, projSize: 32 },
  },
};

/** Move data for a fighter id ('ash' | 'ren') and move id. */
export function getMove(fighterId, moveId) {
  return MOVE_SETS[fighterId][moveId];
}

/** Total frames of a move, for recovery math. */
export function moveTotalFrames(move) {
  return move.startup + move.active + move.recovery;
}

/** The six moves each fighter has, in menu order. */
export const MOVE_LIST = ['jab', 'heavy', 'sweep', 'uppercut', 'fireball', 'super'];
