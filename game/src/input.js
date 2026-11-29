// Keyboard + mouse input for Ember Clash.
// P1: A/D move, W jump, S crouch, F jab, G heavy, H sweep, J uppercut, K fireball, L super.
// P2: Arrows move, Numpad 1/2/3/0/5/6 attacks (top-row digits 1–6 work too).
// Attacks are edge-triggered and buffered: a press lands in the queue and the
// combat step consumes one attack per frame, so inputs come out when meant.

const P1_KEYS = {
  KeyA: 'left', KeyD: 'right', KeyW: 'jump', KeyS: 'crouch',
  KeyF: 'jab', KeyG: 'heavy', KeyH: 'sweep', KeyJ: 'uppercut', KeyK: 'fireball', KeyL: 'super',
};
const P2_KEYS = {
  ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'jump', ArrowDown: 'crouch',
  Numpad1: 'jab', Digit1: 'jab',
  Numpad2: 'heavy', Digit2: 'heavy',
  Numpad3: 'sweep', Digit3: 'sweep',
  Numpad0: 'uppercut', Digit4: 'uppercut',
  Numpad5: 'fireball', Digit5: 'fireball',
  Numpad6: 'super', Digit6: 'super',
};
const ATTACKS = new Set(['jab', 'heavy', 'sweep', 'uppercut', 'fireball', 'super']);

export function createInput() {
  return {
    held: { p1: new Set(), p2: new Set() },
    queue: { p1: [], p2: [] }, // buffered attack presses, consumed one per step
    onFirstGesture: null,
    onKey: null, // menu keys (Enter, KeyC, Escape) — main.js handles these
  };
}

function attachPlayer(input, player, table, event) {
  const action = table[event.code];
  if (!action) return false;
  const held = input.held[player];
  if (event.type === 'keydown') {
    if (!event.repeat && ATTACKS.has(action)) input.queue[player].push(action);
    held.add(action);
  } else {
    held.delete(action);
  }
  return true;
}

export function attachInput(input, target) {
  target.addEventListener('keydown', (event) => {
    if (input.onFirstGesture) input.onFirstGesture();
    if (attachPlayer(input, 'p1', P1_KEYS, event)) {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
      return;
    }
    if (attachPlayer(input, 'p2', P2_KEYS, event)) {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
      return;
    }
    if (input.onKey) input.onKey(event.code, event);
  });
  target.addEventListener('keyup', (event) => {
    attachPlayer(input, 'p1', P1_KEYS, event);
    attachPlayer(input, 'p2', P2_KEYS, event);
  });
  target.addEventListener('blur', () => {
    input.held.p1.clear();
    input.held.p2.clear();
    input.queue.p1.length = 0;
    input.queue.p2.length = 0;
  });
}

/** Read one frame of input for a player: held directions + one buffered attack. */
export function readPlayer(input, player) {
  const held = input.held[player];
  const queue = input.queue[player];
  return {
    left: held.has('left'),
    right: held.has('right'),
    jump: held.has('jump'),
    crouch: held.has('crouch'),
    attack: queue.length > 0 ? queue.shift() : null,
  };
}
