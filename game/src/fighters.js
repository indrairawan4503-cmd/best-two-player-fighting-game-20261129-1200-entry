// Fighter definitions for Ember Clash: two original martial artists.
// ASH — fast-fist brawler, crimson gi, stocky. REN — long-leg kickboxer, teal, tall.
// Each definition carries the look (silhouette, palette) and the body (speed, size);
// the move tables live in moves.js, the rules in combat.js, the drawing in render.js.

export const FIGHTER_DEFS = {
  ash: {
    id: 'ash',
    name: 'ASH',
    title: 'The Ember Fist',
    // Body
    height: 168,
    crouchHeight: 112,
    width: 56,
    walkSpeed: 265,
    jumpVel: -730,
    // Palette — crimson / ember / charcoal
    gi: '#c62f1e',
    giDark: '#8e1f12',
    pants: '#2b2b33',
    skin: '#e8b88a',
    skinDark: '#c98f5f',
    band: '#ffb347',
    accent: '#ff6a2a',
    glow: '#ff8c3a',
  },
  ren: {
    id: 'ren',
    name: 'REN',
    title: 'The Long Gale',
    // Body — taller, longer legs, slightly slower walk
    height: 188,
    crouchHeight: 118,
    width: 52,
    walkSpeed: 240,
    jumpVel: -720,
    // Palette — teal / storm blue / bone
    gi: '#0f7d7a',
    giDark: '#0a5452',
    pants: '#1d2733',
    skin: '#d9a06f',
    skinDark: '#b07f52',
    band: '#e8f4f4',
    accent: '#3fd2c8',
    glow: '#5fe8dd',
  },
};

/** A fresh fighter runtime object for one side of the match. */
export function makeFighter(def, side, x, groundY) {
  return {
    def,
    side, // 0 = left (P1), 1 = right (P2)
    x,
    y: groundY, // feet position
    vx: 0,
    vy: 0,
    facing: side === 0 ? 1 : -1,
    onGround: true,
    hp: 100,
    meter: 0,
    wins: 0,
    // State machine: idle | walk | crouch | jump | attack | blockstun | hitstun | ko | win
    state: 'idle',
    stateT: 0,
    move: null, // active move id from moves.js, or null
    moveT: 0, // frames inside the current move
    moveHasHit: false,
    blocking: false,
    crouchBlocking: false,
    // Visuals
    walkPhase: 0,
    bobPhase: Math.random() * 6,
    flashT: 0, // white flash frames after being hit
    koPose: 0,
  };
}
