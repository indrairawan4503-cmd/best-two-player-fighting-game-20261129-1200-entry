// Rendering for Ember Clash: the volcano dojo at dusk, the two fighters drawn
// as articulated canvas figures, hit sparks, damage numbers and the HUD.
// All art is drawn in code — no external assets.

import { STAGE_WIDTH, GROUND_Y, hurtbox } from './combat.js';
import { getMove } from './moves.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;

// Title-screen buttons (main.js uses these rects for mouse clicks).
export const TITLE_BUTTONS = {
  versus: { x: 390, y: 470, w: 220, h: 64 },
  cpu: { x: 670, y: 470, w: 220, h: 64 },
};

/* ---------------- helpers ---------------- */

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function limb(ctx, x1, y1, x2, y2, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

/** Two-segment limb: start, end, segment lengths, bend side (+1/-1). Returns the joint. */
function bentLimb(ctx, sx, sy, ex, ey, l1, l2, bend, w, color) {
  let dx = ex - sx;
  let dy = ey - sy;
  let d = Math.hypot(dx, dy);
  const maxD = l1 + l2 - 1;
  if (d > maxD) {
    dx = (dx / d) * maxD;
    dy = (dy / d) * maxD;
    d = maxD;
    ex = sx + dx;
    ey = sy + dy;
  }
  if (d < 1) d = 1;
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const ux = dx / d;
  const uy = dy / d;
  const jx = sx + ux * a + -uy * h * bend;
  const jy = sy + uy * a + ux * h * bend;
  limb(ctx, sx, sy, jx, jy, w, color);
  limb(ctx, jx, jy, ex, ey, w * 0.85, color);
  return { x: jx, y: jy };
}

function text(ctx, str, x, y, size, color, align = 'center', weight = 'bold', font = 'Arial') {
  ctx.font = `${weight} ${size}px ${font}, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function outlinedText(ctx, str, x, y, size, color, outline = '#1a0b06', align = 'center', weight = 'bold') {
  ctx.font = `${weight} ${size}px Arial, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(3, size / 8);
  ctx.strokeStyle = outline;
  ctx.lineJoin = 'round';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

/* ---------------- stage ---------------- */

function drawStage(ctx, t) {
  // Dusk sky.
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, '#241031');
  sky.addColorStop(0.45, '#5c1f2e');
  sky.addColorStop(0.75, '#a83c1e');
  sky.addColorStop(1, '#e07830');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, GROUND_Y + 4);

  // Low sun behind the volcano.
  const sun = ctx.createRadialGradient(300, 430, 10, 300, 430, 190);
  sun.addColorStop(0, 'rgba(255, 214, 130, 0.95)');
  sun.addColorStop(0.35, 'rgba(255, 150, 60, 0.75)');
  sun.addColorStop(1, 'rgba(255, 120, 40, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(60, 190, 480, 480);

  // Volcano silhouette with a glowing crater.
  ctx.fillStyle = '#2c1420';
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.lineTo(120, 330);
  ctx.lineTo(210, 300);
  ctx.lineTo(250, 330);
  ctx.lineTo(330, 300);
  ctx.lineTo(430, 470);
  ctx.lineTo(560, GROUND_Y);
  ctx.closePath();
  ctx.fill();
  // Lava glow in the crater.
  const lava = ctx.createRadialGradient(270, 315, 2, 270, 315, 60);
  lava.addColorStop(0, 'rgba(255, 120, 30, 0.95)');
  lava.addColorStop(1, 'rgba(255, 80, 20, 0)');
  ctx.fillStyle = lava;
  ctx.fillRect(200, 250, 140, 130);
  // Drifting smoke puffs.
  ctx.fillStyle = 'rgba(60, 40, 55, 0.55)';
  for (let i = 0; i < 4; i += 1) {
    const sy = 300 - ((t * 14 + i * 46) % 180);
    const sx = 265 + Math.sin(t * 0.7 + i * 2) * 22 + i * 8;
    ctx.beginPath();
    ctx.arc(sx, sy, 16 + i * 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Distant ridge on the right.
  ctx.fillStyle = '#3a1a26';
  ctx.beginPath();
  ctx.moveTo(VIEW_W, GROUND_Y);
  ctx.lineTo(VIEW_W, 430);
  ctx.lineTo(1080, 380);
  ctx.lineTo(960, 470);
  ctx.lineTo(880, 420);
  ctx.lineTo(760, GROUND_Y);
  ctx.closePath();
  ctx.fill();

  // Dojo back wall: two edge pillars (kept clear of the fighting space so
  // no post ever crosses a fighter's body) and a high beam above head height.
  ctx.fillStyle = '#4a2c1c';
  ctx.fillRect(0, 288, VIEW_W, 12);
  ctx.fillStyle = '#3a2214';
  for (const px of [120, 1160]) {
    ctx.fillRect(px - 14, 300, 28, 184);
    ctx.fillStyle = '#5d3a22';
    ctx.fillRect(px - 20, 292, 40, 12);
    ctx.fillStyle = '#3a2214';
  }
  // Hanging paper lanterns, warm glow.
  for (const [lx, ly, col] of [[240, 330, '#ffb347'], [1040, 330, '#ffb347'], [700, 315, '#ff8c5a']]) {
    const glow = ctx.createRadialGradient(lx, ly, 4, lx, ly, 70);
    glow.addColorStop(0, 'rgba(255, 190, 90, 0.5)');
    glow.addColorStop(1, 'rgba(255, 190, 90, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lx - 70, ly - 70, 140, 140);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(lx, ly, 20, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8e4a12';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(lx - 20, ly - 8);
    ctx.lineTo(lx + 20, ly - 8);
    ctx.moveTo(lx - 20, ly + 8);
    ctx.lineTo(lx + 20, ly + 8);
    ctx.stroke();
    ctx.strokeStyle = '#2b1a10';
    ctx.beginPath();
    ctx.moveTo(lx, ly - 40);
    ctx.lineTo(lx, ly - 26);
    ctx.stroke();
  }

  // Wooden floor with plank lines and a centre mat.
  const floor = ctx.createLinearGradient(0, GROUND_Y, 0, VIEW_H);
  floor.addColorStop(0, '#6b4423');
  floor.addColorStop(1, '#3d2412');
  ctx.fillStyle = floor;
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i += 1) {
    const y = GROUND_Y + 16 + i * 16;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(VIEW_W, y);
    ctx.stroke();
  }
  // Centre fighting mat.
  ctx.fillStyle = '#7a3b1e';
  ctx.fillRect(330, GROUND_Y + 8, 620, 104);
  ctx.strokeStyle = '#ffb347';
  ctx.lineWidth = 3;
  ctx.strokeRect(330, GROUND_Y + 8, 620, 104);
  ctx.strokeStyle = 'rgba(255,179,71,0.5)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(640, GROUND_Y + 8);
  ctx.lineTo(640, GROUND_Y + 112);
  ctx.stroke();

  // Floating embers.
  for (let i = 0; i < 26; i += 1) {
    const ex = (i * 173 + t * (12 + (i % 5) * 6)) % VIEW_W;
    const ey = GROUND_Y - ((i * 97 + t * (20 + (i % 4) * 9)) % 520);
    const alpha = 0.35 + 0.35 * Math.sin(t * 3 + i);
    ctx.fillStyle = `rgba(255, ${140 + (i % 3) * 30}, 40, ${Math.max(0.1, alpha)})`;
    ctx.fillRect(ex, ey, 3, 3);
  }
}

/* ---------------- fighters ---------------- */

// Pose targets for one fighter, computed from state + move phase.
function computePose(f, t) {
  const def = f.def;
  const dir = f.facing;
  const tall = def.height;
  const legLen = tall * 0.46;
  const torsoLen = tall * 0.32;
  const headR = tall * 0.085;
  // Defaults: guard stance.
  const pose = {
    hipDrop: 0, // px the hips sink (crouch)
    lean: 0.08 * dir, // torso lean (radians, forward positive)
    hipX: 0,
    frontHand: { x: dir * 34, y: -torsoLen * 0.62 },
    backHand: { x: dir * 8, y: -torsoLen * 0.55 },
    frontFoot: { x: dir * 26, y: 0 },
    backFoot: { x: -dir * 26, y: 0 },
    frontLegBend: 1,
    backLegBend: -1,
    armFrontBend: 1,
    headTilt: 0,
  };
  const phase = (n) => Math.sin(t * 2 + f.bobPhase) * n;

  if (f.state === 'idle') {
    pose.hipDrop = 4 + phase(1.5);
    pose.frontHand.y += phase(2);
    pose.backHand.y += phase(2);
  } else if (f.state === 'walk') {
    const s = Math.sin(f.walkPhase);
    pose.frontFoot.x = dir * (10 + s * 22);
    pose.frontFoot.y = -Math.max(0, Math.cos(f.walkPhase)) * 6;
    pose.backFoot.x = -dir * (10 + -s * 22);
    pose.backFoot.y = -Math.max(0, -Math.cos(f.walkPhase)) * 6;
    pose.hipDrop = 6;
    pose.lean = 0.12 * dir;
  } else if (f.state === 'crouch') {
    pose.hipDrop = tall - def.crouchHeight + 4;
    pose.frontFoot.x = dir * 30;
    pose.backFoot.x = -dir * 30;
    pose.frontHand = { x: dir * 30, y: -torsoLen * 0.35 };
    pose.backHand = { x: dir * 6, y: -torsoLen * 0.3 };
    pose.lean = 0.22 * dir;
  } else if (f.state === 'jump') {
    pose.hipDrop = -6;
    pose.frontFoot = { x: dir * 14, y: -34 };
    pose.backFoot = { x: -dir * 18, y: -22 };
    pose.frontHand = { x: dir * 30, y: -torsoLen * 0.8 };
    pose.backHand = { x: -dir * 16, y: -torsoLen * 0.7 };
  } else if (f.state === 'attack' && f.move) {
    const move = getMove(def.id, f.move);
    const mt = f.moveT;
    const strike = Math.min(1, Math.max(0, (mt - move.startup * 0.4) / Math.max(1, move.startup * 0.6 + 1)));
    const recover = mt >= move.startup + move.active
      ? 1 - Math.min(1, (mt - move.startup - move.active) / Math.max(1, move.recovery))
      : 1;
    const k = strike * recover;
    if (f.move === 'jab') {
      pose.frontHand = { x: dir * (30 + k * (move.reach - 20)), y: -torsoLen * 0.72 };
      pose.lean = (0.08 + k * 0.12) * dir;
    } else if (f.move === 'heavy') {
      if (def.id === 'ren') {
        // Roundhouse: back leg swings high and long.
        pose.frontFoot = { x: dir * (26 + k * (move.reach - 20)), y: -torsoLen * 0.9 };
        pose.lean = (0.08 - k * 0.28) * dir;
        pose.frontHand = { x: -dir * 20, y: -torsoLen * 0.6 };
        pose.hipDrop = 8;
      } else {
        pose.frontHand = { x: dir * (30 + k * (move.reach - 16)), y: -torsoLen * 0.68 };
        pose.backHand = { x: -dir * 26, y: -torsoLen * 0.5 };
        pose.lean = (0.08 + k * 0.2) * dir;
      }
    } else if (f.move === 'sweep') {
      pose.hipDrop = tall - def.crouchHeight + 2;
      pose.frontFoot = { x: dir * (26 + k * (move.reach - 22)), y: -6 };
      pose.lean = (0.1 + k * 0.25) * dir;
      pose.frontHand = { x: dir * 26, y: -torsoLen * 0.3 };
    } else if (f.move === 'uppercut') {
      pose.hipDrop = (1 - k) * 14 + (k > 0.6 ? -10 : 0);
      pose.frontHand = { x: dir * 16, y: -torsoLen * (0.5 + k * 0.55) };
      pose.lean = (0.08 - k * 0.15) * dir;
      pose.backHand = { x: dir * 6, y: -torsoLen * 0.4 };
    } else if (f.move === 'fireball' || f.move === 'super') {
      const big = f.move === 'super' ? 1.3 : 1;
      pose.frontHand = { x: dir * (30 + k * 26 * big), y: -torsoLen * 0.62 };
      pose.backHand = { x: dir * (24 + k * 22 * big), y: -torsoLen * 0.5 };
      pose.lean = (0.08 + k * 0.1) * dir;
    }
  } else if (f.state === 'hitstun') {
    pose.lean = -0.22 * dir;
    pose.headTilt = -0.3 * dir;
    pose.frontHand = { x: dir * 10, y: -torsoLen * 0.75 };
    pose.backHand = { x: -dir * 14, y: -torsoLen * 0.7 };
  } else if (f.state === 'blockstun') {
    pose.frontHand = { x: dir * 30, y: -torsoLen * 0.6 };
    pose.backHand = { x: dir * 26, y: -torsoLen * 0.45 };
    pose.lean = -0.06 * dir;
    pose.hipDrop = 8;
  } else if (f.state === 'win') {
    pose.frontHand = { x: dir * 14, y: -torsoLen * 1.25 };
    pose.backHand = { x: -dir * 18, y: -torsoLen * 0.9 };
    pose.lean = -0.08 * dir;
    pose.hipDrop = 2 + phase(2);
  }
  return { pose, legLen, torsoLen, headR };
}

function drawFighter(ctx, f, t) {
  const def = f.def;
  const dir = f.facing;
  const { pose, legLen, torsoLen, headR } = computePose(f, t);

  ctx.save();
  // Shadow on the floor.
  const shadowW = f.state === 'ko' ? 90 : 62;
  const shadowAlpha = f.onGround ? 0.35 : 0.18;
  ctx.fillStyle = `rgba(0,0,0,${shadowAlpha})`;
  ctx.beginPath();
  ctx.ellipse(f.x, GROUND_Y + 8, shadowW, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  if (f.state === 'ko') {
    // Lying flat: head away from the winner, feet toward them.
    const kx = f.x;
    const ky = GROUND_Y - 14;
    const lie = dir;
    ctx.translate(kx, ky);
    ctx.rotate(0);
    // Body along the ground.
    limb(ctx, -lie * 70, 0, lie * 40, 0, 26, def.gi);
    limb(ctx, lie * 40, 0, lie * 78, -6, 16, def.pants);
    limb(ctx, lie * 40, 2, lie * 76, 8, 14, def.pants);
    // Head.
    ctx.fillStyle = def.skin;
    ctx.beginPath();
    ctx.arc(-lie * 84, -6, headR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = def.band;
    ctx.fillRect(-lie * 96, -14, 22, 6);
    // Dazed stars.
    ctx.fillStyle = '#ffd23f';
    for (let i = 0; i < 3; i += 1) {
      const sx = -lie * 84 + (i - 1) * 14;
      const sy = -26 - Math.sin(t * 4 + i * 2) * 4;
      ctx.beginPath();
      ctx.arc(sx, sy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  const hipX = f.x + pose.hipX;
  const hipY = f.y - legLen + pose.hipDrop;
  const shoulderX = hipX + Math.sin(pose.lean) * torsoLen;
  const shoulderY = hipY - Math.cos(pose.lean) * torsoLen;
  const headX = shoulderX + Math.sin(pose.lean + pose.headTilt) * headR * 1.4;
  const headY = shoulderY - Math.cos(pose.lean + pose.headTilt) * headR * 1.4 - headR * 0.4;

  const flash = f.flashT > 0;
  // Hit flash: lightened tints, not pure white, so the fighter keeps its
  // silhouette and colours while still reading as "just got hit".
  const gi = flash ? '#ff9a70' : def.gi;
  const giDark = flash ? '#e0785a' : def.giDark;
  const pants = flash ? '#7a7a8c' : def.pants;
  const skin = flash ? '#ffd9a8' : def.skin;

  // Back arm (behind torso).
  const backHandX = shoulderX + pose.backHand.x * 0.8;
  const backHandY = shoulderY + pose.backHand.y;
  bentLimb(ctx, shoulderX, shoulderY + 4, backHandX, backHandY, torsoLen * 0.45, torsoLen * 0.42, -dir, 11, giDark);
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(backHandX, backHandY, 8, 0, Math.PI * 2);
  ctx.fill();

  // Back leg.
  const backFootX = hipX + pose.backFoot.x;
  const backFootY = f.y + pose.backFoot.y;
  bentLimb(ctx, hipX, hipY, backFootX, backFootY, legLen * 0.55, legLen * 0.55, -dir, 13, pants);

  // Torso: a leaning gi jacket.
  ctx.fillStyle = gi;
  ctx.beginPath();
  ctx.moveTo(hipX - 20, hipY + 4);
  ctx.lineTo(shoulderX - 17, shoulderY + 6);
  ctx.lineTo(shoulderX + 17, shoulderY + 2);
  ctx.lineTo(hipX + 20, hipY + 2);
  ctx.closePath();
  ctx.fill();
  // Belt.
  ctx.fillStyle = def.band;
  ctx.fillRect(hipX - 21, hipY - 4, 42, 7);
  // Gi lapel line.
  ctx.strokeStyle = giDark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(shoulderX - 4, shoulderY + 4);
  ctx.lineTo(hipX + 6, hipY - 2);
  ctx.stroke();

  // Front leg.
  const frontFootX = hipX + pose.frontFoot.x;
  const frontFootY = f.y + pose.frontFoot.y;
  bentLimb(ctx, hipX, hipY, frontFootX, frontFootY, legLen * 0.55, legLen * 0.55, dir, 14, pants);
  // Feet.
  ctx.fillStyle = '#1d1a18';
  ctx.beginPath();
  ctx.ellipse(frontFootX + dir * 6, frontFootY - 2, 12, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(backFootX + dir * 6, backFootY - 2, 12, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Head + headband.
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(headX, headY, headR, 0, Math.PI * 2);
  ctx.fill();
  // Headband with short tails trailing behind and drooping down.
  ctx.fillStyle = def.band;
  ctx.fillRect(headX - headR, headY - headR * 0.55, headR * 2, 6);
  const tailWave = Math.sin(t * 5 + f.bobPhase) * 3;
  ctx.beginPath();
  ctx.moveTo(headX - dir * headR * 0.9, headY - headR * 0.3);
  ctx.lineTo(headX - dir * (headR + 15), headY + headR * 0.35 + tailWave);
  ctx.lineTo(headX - dir * (headR + 12), headY + headR * 0.7 + tailWave);
  ctx.lineTo(headX - dir * headR * 0.8, headY + headR * 0.15);
  ctx.closePath();
  ctx.fill();
  // Eye.
  ctx.fillStyle = '#1a1210';
  ctx.beginPath();
  ctx.arc(headX + dir * headR * 0.45, headY - 1, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Front arm.
  const frontHandX = shoulderX + pose.frontHand.x;
  const frontHandY = shoulderY + pose.frontHand.y;
  const isStrike = f.state === 'attack' && f.move && (f.move === 'jab' || f.move === 'heavy');
  bentLimb(ctx, shoulderX, shoulderY + 4, frontHandX, frontHandY, torsoLen * 0.45, torsoLen * 0.42, dir, 11, gi);
  // Fist, with a glow on strike extension.
  if (isStrike) {
    const glow = ctx.createRadialGradient(frontHandX, frontHandY, 2, frontHandX, frontHandY, 26);
    glow.addColorStop(0, 'rgba(255, 200, 90, 0.9)');
    glow.addColorStop(1, 'rgba(255, 120, 40, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(frontHandX - 26, frontHandY - 26, 52, 52);
  }
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(frontHandX, frontHandY, 9, 0, Math.PI * 2);
  ctx.fill();

  // Super meter glow around a charging fighter.
  if (f.state === 'attack' && f.move === 'super') {
    const sg = ctx.createRadialGradient(f.x, f.y - def.height / 2, 10, f.x, f.y - def.height / 2, 130);
    sg.addColorStop(0, 'rgba(255, 140, 50, 0.35)');
    sg.addColorStop(1, 'rgba(255, 140, 50, 0)');
    ctx.fillStyle = sg;
    ctx.fillRect(f.x - 130, f.y - def.height - 60, 260, def.height + 120);
  }
  ctx.restore();
}

/* ---------------- projectiles, sparks, floats ---------------- */

function drawProjectiles(ctx, match) {
  for (const p of match.projectiles) {
    const big = p.super;
    const r = p.size;
    const col = p.owner.def.id === 'ash' ? '255, 120, 40' : '80, 220, 205';
    const glow = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, r * 2.2);
    glow.addColorStop(0, `rgba(${col}, 0.95)`);
    glow.addColorStop(0.5, `rgba(${col}, 0.45)`);
    glow.addColorStop(1, `rgba(${col}, 0)`);
    ctx.fillStyle = glow;
    ctx.fillRect(p.x - r * 2.2, p.y - r * 2.2, r * 4.4, r * 4.4);
    ctx.fillStyle = big ? '#fff3c4' : '#ffe9b0';
    ctx.beginPath();
    ctx.arc(p.x, p.y, r * 0.62, 0, Math.PI * 2);
    ctx.fill();
    // Trailing embers.
    ctx.fillStyle = `rgba(${col}, 0.6)`;
    for (let i = 1; i <= 3; i += 1) {
      ctx.beginPath();
      ctx.arc(p.x - Math.sign(p.vx) * i * r * 0.9, p.y + Math.sin(i * 2.4) * 4, r * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawSparks(ctx, match) {
  for (const s of match.sparks) {
    const k = 1 - s.life / s.maxLife;
    if (s.kind === 'block') {
      ctx.strokeStyle = `rgba(160, 210, 255, ${k})`;
      ctx.lineWidth = 3;
      for (let i = 0; i < 5; i += 1) {
        const a = (i / 5) * Math.PI * 2 + s.life * 0.2;
        ctx.beginPath();
        ctx.moveTo(s.x + Math.cos(a) * 6, s.y + Math.sin(a) * 6);
        ctx.lineTo(s.x + Math.cos(a) * (14 + s.life), s.y + Math.sin(a) * (14 + s.life));
        ctx.stroke();
      }
    } else if (s.kind === 'clash') {
      ctx.fillStyle = `rgba(255, 240, 160, ${k})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 8 + (1 - k) * 22, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Hit spark: star burst.
      ctx.fillStyle = `rgba(255, 210, 63, ${k})`;
      ctx.beginPath();
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        const rr2 = i % 2 === 0 ? 26 * k + 6 : 9;
        const px = s.x + Math.cos(a) * rr2;
        const py = s.y + Math.sin(a) * rr2;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = `rgba(255,255,255,${k})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 6 * k + 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawFloats(ctx, match) {
  for (const fl of match.floats) {
    const k = 1 - fl.life / fl.maxLife;
    ctx.globalAlpha = Math.min(1, k * 2);
    outlinedText(ctx, fl.text, fl.x, fl.y, 24, fl.color, '#1a0b06');
    ctx.globalAlpha = 1;
  }
}

/* ---------------- HUD ---------------- */

function healthBar(ctx, x, y, w, h, frac, color, flip) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  rr(ctx, x - 3, y - 3, w + 6, h + 6, 6);
  ctx.fill();
  ctx.fillStyle = '#3a0d0d';
  ctx.fillRect(x, y, w, h);
  const fw = Math.max(0, w * frac);
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, '#ffe14d');
  grad.addColorStop(0.55, color);
  grad.addColorStop(1, '#c81e1e');
  ctx.fillStyle = grad;
  if (flip) ctx.fillRect(x + w - fw, y, fw, h);
  else ctx.fillRect(x, y, fw, h);
  // Damage flash edge.
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, w, h);
}

function drawHUD(ctx, match) {
  const { left, right } = match;
  // Health bars.
  healthBar(ctx, 40, 26, 520, 26, left.hp / 100, '#ff5a2a', false);
  healthBar(ctx, 720, 26, 520, 26, right.hp / 100, '#2ad2c8', true);
  // Names + round pips.
  text(ctx, left.def.name, 44, 66, 22, '#ffd9c2', 'left');
  text(ctx, right.def.name, 1236, 66, 22, '#d2fffb', 'right');
  for (let i = 0; i < 2; i += 1) {
    ctx.fillStyle = i < left.wins ? '#ffb347' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(150 + i * 22, 66, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < right.wins ? '#ffb347' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(1130 - i * 22, 66, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  // Timer.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.arc(640, 44, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffb347';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(640, 44, 34, 0, Math.PI * 2);
  ctx.stroke();
  outlinedText(ctx, String(Math.max(0, match.timer)), 640, 46, 30, '#ffffff', '#1a0b06');
  text(ctx, `ROUND ${match.round}`, 640, 92, 15, '#ffd9a0');

  // Super meters, bottom corners.
  for (const [f, x, labelAlign] of [[left, 40, 'left'], [right, 880, 'left']]) {
    const full = f.meter >= 100;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    rr(ctx, x - 3, 668, 366, 20, 6);
    ctx.fill();
    ctx.fillStyle = '#2a1a2e';
    ctx.fillRect(x, 671, 360, 14);
    const mg = ctx.createLinearGradient(x, 0, x + 360, 0);
    mg.addColorStop(0, '#ff8c3a');
    mg.addColorStop(1, full ? '#ffe14d' : '#ff5a2a');
    ctx.fillStyle = mg;
    ctx.fillRect(x, 671, 360 * (f.meter / 100), 14);
    text(ctx, full ? 'SUPER READY — press L / NUM6' : `SUPER ${Math.floor(f.meter)}`, x, 660, 13, full ? '#ffe14d' : '#e8c9a8', labelAlign);
    text(ctx, f.def.name, x, 700, 13, '#c9b8a8', labelAlign);
  }
  // No controls hint during the fight: it collided with the meter labels.
  // Controls live on the title screen and in the README.
}

/* ---------------- announcements, title, result ---------------- */

function drawAnnounce(ctx, match) {
  if (!match.announce) return;
  const big = match.phase === 'roundEnd' || match.phase === 'matchEnd' || match.announce === 'K.O.' || match.announce === 'TIME UP';
  const size = big ? 96 : 64;
  const color = match.announce === 'K.O.' ? '#ff3b1f' : match.announce === 'FIGHT!' ? '#ffe14d' : '#ffffff';
  outlinedText(ctx, match.announce, 640, 300, size, color, '#1a0b06');
  if (match.announceSub) outlinedText(ctx, match.announceSub, 640, 372, 26, '#ffd9a0', '#1a0b06');
  if (match.phase === 'matchEnd') {
    outlinedText(ctx, `Final score — ${match.left.def.name} ${match.left.wins} : ${match.right.wins} ${match.right.def.name}`, 640, 420, 24, '#ffffff', '#1a0b06');
  }
  if (match.phase === 'roundEnd' && match.winner) {
    text(ctx, `${match.winner.def.name} ${match.winner.wins} — ${match.winner === match.left ? match.right.wins : match.left.wins} ${match.winner === match.left ? match.right.def.name : match.left.def.name}`, 640, 420, 22, '#ffffff');
  }
}

function drawTitle(ctx, match, t) {
  ctx.fillStyle = 'rgba(20, 8, 16, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  outlinedText(ctx, 'EMBER CLASH', 640, 170, 92, '#ffb347', '#1a0b06');
  outlinedText(ctx, 'Two martial artists. One volcano dojo. Best of three rounds.', 640, 238, 24, '#ffe9c9', '#1a0b06');
  // Fighter cards.
  for (const [f, x] of [[match.left, 330], [match.right, 950]]) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    rr(ctx, x - 150, 280, 300, 120, 12);
    ctx.fill();
    ctx.strokeStyle = f.def.accent;
    ctx.lineWidth = 2;
    rr(ctx, x - 150, 280, 300, 120, 12);
    ctx.stroke();
    text(ctx, f.def.name, x, 316, 34, f.def.accent);
    text(ctx, f.def.title, x, 348, 16, '#e8d8c0');
    const moves = f.def.id === 'ash'
      ? 'Fast fists · Ember Bolt · Rising Upper'
      : 'Long legs · Roundhouse · Gale Bolt';
    text(ctx, moves, x, 376, 14, '#c9b8a8');
  }
  text(ctx, 'VS', 640, 340, 40, '#ffffff');
  // Buttons.
  for (const [key, label, sub] of [['versus', '2 PLAYERS', 'P1 + P2 on one keyboard'], ['cpu', 'VS CPU', 'P2 is the computer']]) {
    const b = TITLE_BUTTONS[key];
    ctx.fillStyle = '#c62f1e';
    rr(ctx, b.x, b.y, b.w, b.h, 10);
    ctx.fill();
    ctx.strokeStyle = '#ffb347';
    ctx.lineWidth = 3;
    rr(ctx, b.x, b.y, b.w, b.h, 10);
    ctx.stroke();
    text(ctx, label, b.x + b.w / 2, b.y + 24, 24, '#ffffff');
    text(ctx, sub, b.x + b.w / 2, b.y + 48, 13, '#ffd9c2');
  }
  text(ctx, 'P1 — A/D move · W jump · S crouch · F jab · G heavy · H sweep · J uppercut · K fireball · L super', 640, 580, 15, '#e8d8c0');
  text(ctx, 'P2 — Arrows move · Num1 jab · Num2 heavy · Num3 sweep · Num0 uppercut · Num5 fireball · Num6 super', 640, 606, 15, '#e8d8c0');
  text(ctx, 'Hold AWAY from your opponent to block · Sweeps beat standing blocks · Uppercut beats jumps · Click a button or press ENTER', 640, 634, 14, '#c9b8a8');
  text(ctx, 'Mouse works for menus and rematch · First to 2 rounds wins · 60 second rounds', 640, 662, 14, '#c9b8a8');
}

/* ---------------- main draw ---------------- */

/** Draw one frame of the match. t is seconds (drives embers, smoke, idle bob). */
export function drawGame(ctx, match, t) {
  ctx.save();
  // Screen shake on heavy hits.
  if (match.shake > 0.5) {
    ctx.translate((Math.random() - 0.5) * match.shake, (Math.random() - 0.5) * match.shake);
  }
  drawStage(ctx, t);
  // Both fighters stand on the same line; draw left first.
  drawFighter(ctx, match.left, t);
  drawFighter(ctx, match.right, t);
  drawProjectiles(ctx, match);
  drawSparks(ctx, match);
  drawFloats(ctx, match);
  ctx.restore();

  // Super flash overlay.
  if (match.flash > 0) {
    ctx.fillStyle = `rgba(255, 220, 130, ${match.flash / 40})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }

  if (match.phase === 'title') {
    drawTitle(ctx, match, t);
  } else {
    drawHUD(ctx, match);
    drawAnnounce(ctx, match);
  }
}
