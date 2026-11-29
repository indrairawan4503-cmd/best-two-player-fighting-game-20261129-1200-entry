// Ember Clash — main loop, states, CPU opponent, mouse menus and the
// deterministic ?shot= scenes plus the ?selftest=1 headless play check.
// Fixed 60fps timestep; the canvas is 1280x720 and scales to the window.

import { createMatch, startMatch, stepMatch, ROUND_TIME } from './combat.js';
import { drawGame, TITLE_BUTTONS, VIEW_W, VIEW_H } from './render.js';
import { createInput, attachInput, readPlayer } from './input.js';
import { ensureAudio, playHit, playBlock, playWhoosh, playFireball, playSuper, playKO, playBell } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const selftest = params.get('selftest') === '1';

function setStatus(text) {
  if (statusEl) statusEl.textContent = text;
  document.title = `Ember Clash — ${text}`;
}

const input = createInput();
attachInput(input, window);
input.onFirstGesture = () => ensureAudio();

let match = createMatch('versus');
let shotMatch = null;
let shotTime = 0;
let lastAnnounce = '';
let lastLogLen = 0;

if (shotName) {
  shotMatch = stageShot(shotName);
  setStatus(`shot ${shotName} staged`);
} else {
  setStatus('Ember Clash — title screen. Click 2 PLAYERS or VS CPU, or press ENTER.');
}

/* ---------------- CPU opponent (P2) ---------------- */

// A simple readable autopilot: close distance, poke in range, block sometimes,
// throw a fireball from far away, uppercut a jumping opponent.
function cpuInput(m, dt) {
  const me = m.right;
  const foe = m.left;
  const out = { left: false, right: false, jump: false, crouch: false, attack: null };
  if (m.phase !== 'fight') return out;
  if (me.state === 'attack' || me.state === 'hitstun' || me.state === 'blockstun' || me.state === 'ko') return out;
  const dist = Math.abs(foe.x - me.x);
  const dirTo = foe.x > me.x ? 1 : -1;
  const toward = dirTo > 0 ? 'right' : 'left';
  const away = dirTo > 0 ? 'left' : 'right';
  // Anti-air: rising knee when the opponent jumps in close.
  if (!foe.onGround && dist < 130 && me.onGround) {
    out.attack = 'uppercut';
    return out;
  }
  // Block a close-range attack sometimes.
  if (foe.state === 'attack' && dist < 150 && Math.random() < 0.35) {
    out[away] = true;
    return out;
  }
  // Fireball zoning from far away, but not too often.
  if (dist > 420 && Math.random() < 0.02 && me.meter < 100) {
    out.attack = 'fireball';
    return out;
  }
  // Super when the meter is full and the opponent is near.
  if (me.meter >= 100 && dist < 500) {
    out.attack = 'super';
    return out;
  }
  // In roundhouse range: poke, sometimes sweep.
  if (dist < 165) {
    const r = Math.random();
    if (r < 0.05) out.attack = 'heavy';
    else if (r < 0.08) out.attack = 'sweep';
    else if (r < 0.12) out.attack = 'jab';
    else if (r < 0.16) out[away] = true; // bait: step back
    return out;
  }
  // Otherwise walk in.
  out[toward] = true;
  return out;
}

/* ---------------- menu keys + mouse ---------------- */

function scalePos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (VIEW_W / rect.width),
    y: (event.clientY - rect.top) * (VIEW_H / rect.height),
  };
}

function clickButton(x, y) {
  for (const [key, b] of Object.entries(TITLE_BUTTONS)) {
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return key;
  }
  return null;
}

canvas.addEventListener('click', (event) => {
  ensureAudio();
  const { x, y } = scalePos(event);
  if (match.phase === 'title') {
    const hit = clickButton(x, y);
    if (hit === 'versus') beginMatch('versus');
    else if (hit === 'cpu') beginMatch('cpu');
  } else if (match.phase === 'matchEnd') {
    beginMatch(match.mode);
  }
});

function beginMatch(mode) {
  match = createMatch(mode);
  startMatch(match, mode);
  lastAnnounce = '';
  lastLogLen = 0;
  playBell();
  setStatus(`Round 1 — ${mode === 'cpu' ? 'you vs CPU' : '2 players'}. Fight!`);
}

input.onKey = (code) => {
  if (code === 'Enter') {
    ensureAudio();
    if (match.phase === 'title') beginMatch('versus');
    else if (match.phase === 'matchEnd') beginMatch(match.mode);
  } else if (code === 'KeyC' && match.phase === 'title') {
    beginMatch('cpu');
  } else if (code === 'Escape' && match.phase !== 'title') {
    match = createMatch('versus');
    setStatus('Ember Clash — title screen.');
  }
};

/* ---------------- sound hooks ---------------- */

function watchEvents(m) {
  // Announce changes.
  if (m.announce !== lastAnnounce) {
    lastAnnounce = m.announce;
    if (m.announce === 'FIGHT!') playBell();
    else if (m.announce === 'K.O.' || m.announce === 'TIME UP') playKO();
  }
  // New log entries since last frame.
  for (let i = lastLogLen; i < m.log.length; i += 1) {
    const entry = m.log[i];
    if (entry.includes('blocked')) playBlock();
    else if (entry.includes('projectile')) playFireball();
    else if (entry.includes('hits')) playHit(entry.includes('Ember Burst') ? 1 : 0.5);
  }
  lastLogLen = m.log.length;
  // Attack starts make a whoosh (cheap check: a fighter just entered attack).
  for (const f of [m.left, m.right]) {
    if (f.state === 'attack' && f.moveT === 1) {
      const mv = f.move;
      if (mv === 'fireball' || mv === 'super') playFireball();
      else playWhoosh();
      if (mv === 'super') playSuper();
    }
  }
}

/* ---------------- self-test ---------------- */

// ?selftest=1: play a scripted exchange headlessly and report the result
// into the status line (readable with --dump-dom). No user input needed.
function runSelftest() {
  const lines = [];
  const m = createMatch('versus');
  startMatch(m, 'versus');
  m.phase = 'fight';
  m.phaseT = 0;
  m.announce = '';
  const idle = { left: false, right: false, jump: false, crouch: false, attack: null };
  const step = (p1, p2) => stepMatch(m, { p1: p1 || idle, p2: p2 || idle });
  // 1. Walk P1 toward P2.
  for (let i = 0; i < 40; i += 1) step({ ...idle, right: true });
  const distAfterWalk = Math.abs(m.left.x - m.right.x);
  lines.push(`walk: dist ${Math.round(distAfterWalk)} (start 420)`);
  // 2. P1 jabs until it connects (walk in as needed).
  let connected = false;
  for (let i = 0; i < 240 && !connected; i += 1) {
    const d = Math.abs(m.left.x - m.right.x);
    const p1 = d > 90 ? { ...idle, right: true } : { ...idle, attack: 'jab' };
    step(p1);
    if (m.right.hp < 100) connected = true;
  }
  lines.push(`jab: connected=${connected} p2hp=${m.right.hp}`);
  // 3. P2 blocks a heavy: P1 stands LEFT of P2, so away for P2 is RIGHT.
  m.right.hp = 100;
  m.left.x = m.right.x - 90;
  m.left.state = 'idle';
  m.left.move = null;
  m.right.state = 'idle';
  m.right.move = null;
  let blocked = false;
  for (let i = 0; i < 120 && !blocked; i += 1) {
    // Hold the press for a few frames: a single-frame press can land inside
    // hitstop left over from the previous section and be frozen out.
    step({ ...idle, attack: i >= 2 && i < 10 ? 'heavy' : null }, { ...idle, right: true });
    if (m.right.state === 'blockstun') blocked = true;
  }
  lines.push(`block: blocked=${blocked} p2hp=${m.right.hp}`);
  // 4. P1 fireball from range.
  m.right.hp = 100;
  m.left.x = 300;
  m.right.x = 900;
  m.left.state = 'idle';
  m.right.state = 'idle';
  let projHit = false;
  for (let i = 0; i < 300 && !projHit; i += 1) {
    step({ ...idle, attack: i >= 2 && i < 10 ? 'fireball' : null });
    if (m.right.hp < 100) projHit = true;
  }
  lines.push(`fireball: hit=${projHit} p2hp=${m.right.hp}`);
  // 5. Finish the round: set P2 low, land a heavy, expect K.O. + round win.
  m.right.hp = 8;
  m.right.state = 'idle';
  m.left.x = m.right.x - 90;
  m.left.state = 'idle';
  m.left.move = null;
  let ko = false;
  for (let i = 0; i < 300 && !ko; i += 1) {
    const d = Math.abs(m.left.x - m.right.x);
    step(d > 95 ? { ...idle, right: true } : { ...idle, attack: i % 30 === 2 ? 'heavy' : null });
    if (m.phase === 'roundEnd') ko = true;
  }
  lines.push(`ko: roundEnd=${ko} announce=${m.announce} p1wins=${m.left.wins}`);
  const ok = connected && blocked && projHit && ko && distAfterWalk < 420;
  const report = `SELFTEST ${ok ? 'PASS' : 'FAIL'} | ${lines.join(' | ')}`;
  setStatus(report);
  console.log(report);
}

/* ---------------- main loop ---------------- */

const STEP = 1 / 60;
const IDLE_INPUT = { left: false, right: false, jump: false, crouch: false, attack: null };
let acc = 0;
let last = performance.now();

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  const t = now / 1000;

  if (shotMatch) {
    // Frozen deterministic scene: draw once per frame, never step.
    shotTime += dt;
    drawGame(ctx, shotMatch, 0.5);
    requestAnimationFrame(frame);
    return;
  }

  acc += dt;
  let guard = 0;
  while (acc >= STEP && guard < 5) {
    if (match.phase === 'fight' || match.phase === 'intro' || match.phase === 'roundEnd' || match.phase === 'matchEnd') {
      // Do not consume buffered attacks while hitstop freezes the sim —
      // otherwise a press made during the freeze is silently eaten.
      const stepping = match.phase === 'fight' && match.hitstop === 0;
      const p1 = stepping ? readPlayer(input, 'p1') : IDLE_INPUT;
      const p2 = match.mode === 'cpu'
        ? (stepping ? cpuInput(match, STEP) : IDLE_INPUT)
        : (stepping ? readPlayer(input, 'p2') : IDLE_INPUT);
      stepMatch(match, { p1, p2 }, STEP);
      watchEvents(match);
    }
    acc -= STEP;
    guard += 1;
  }
  drawGame(ctx, match, t);
  requestAnimationFrame(frame);
}

if (selftest) {
  runSelftest();
  // Draw the post-test state behind the report.
  drawGame(ctx, match, 0.5);
} else {
  requestAnimationFrame(frame);
}
