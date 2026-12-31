export const input = { device: 'kb', moveX: 0, moveY: 0, lookX: 0, lookY: 0, run: false, inspect: false, pressed: new Set() };
export const need = new Map();
export const can = (pressed, a, label) => (need.has(a) || need.set(a, label), pressed.has(a));
export const opt = { look: 1, stick: 1 };
export const touch = { on: false, x: 0, y: 0, lx: 0, ly: 0 };
const DEAD = 0.15, keys = {};
const KEYS = { KeyE: 'talk', KeyF: 'chat', KeyV: 'accept', KeyQ: 'back', KeyJ: 'buy', Space: 'call', Escape: 'pause', Digit1: 'item1', Digit2: 'item2', Digit3: 'item3', KeyT: 'tabi', KeyH: 'hide', KeyB: 'bike', KeyG: 'whistle', Digit4: 'item4', Digit5: 'item5', ArrowUp: 'up', ArrowDown: 'down' };
const PAD = { 0: 'talk', 1: 'back', 5: 'whistle', 2: 'call', 3: 'tabi', 9: 'pause', 12: 'up', 13: 'down', 7: 'use', 8: 'hide', 14: 'prev', 15: 'next', 11: 'bike' };
let mx = 0, my = 0, prev = [], stickWas = 0, latch = false;
addEventListener('keydown', e => { keys[e.code] = true; input.device = 'kb'; if (!e.repeat && KEYS[e.code]) input.pressed.add(KEYS[e.code]); });
addEventListener('keyup', e => keys[e.code] = false);
addEventListener('blur', () => Object.keys(keys).forEach(k => keys[k] = false));
addEventListener('mousemove', e => { if (document.pointerLockElement) { mx += e.movementX; my += e.movementY; input.device = 'kb'; } });
// radial dead zone, rescaled so movement starts from zero
function stick(x = 0, y = 0) { const m = Math.hypot(x, y); if (m < DEAD) return [0, 0]; const k = Math.min(1, (m - DEAD) / (1 - DEAD)) / m; return [x * k, y * k]; }

export function poll(dt, menu) {
  const k = c => keys[c] ? 1 : 0;
  input.moveX = k('KeyD') - k('KeyA'); input.moveY = k('KeyS') - k('KeyW');
  input.lookX = mx * 0.0022; input.lookY = my * 0.0022; mx = my = 0;
  input.run = keys.ShiftLeft || keys.ShiftRight;
  input.inspect = right;
  input.shirt = keys.KeyR;
  if (touch.on) {
    input.device = 'touch'; input.moveX ||= touch.x; input.moveY ||= touch.y; input.lookX += touch.lx * 0.005; input.lookY += touch.ly * 0.005; touch.lx = touch.ly = 0;
    input.run ||= touch.run; input.inspect ||= touch.inspect; input.shirt ||= touch.shirt;
  }
  const pad = [...(navigator.getGamepads?.() ?? [])].find(Boolean);
  if (!pad) return false;
  const [lx, ly] = stick(pad.axes[0], pad.axes[1]), [rx, ry] = stick(pad.axes[2], pad.axes[3]);
  const down = pad.buttons.map(b => b.pressed);
  if (lx || ly || rx || ry || down.includes(true)) input.device = 'pad';
  down.forEach((d, i) => { if (d && !prev[i] && PAD[i]) input.pressed.add(PAD[i]); });
  if (down[0] && !prev[0]) input.pressed.add('buy'); // no free pad button, so A buys too
  const dir = Math.abs(ly) > 0.6 ? Math.sign(ly) : 0;
  // the stick steers menus only: walking must not switch items or answer a customer
  if (menu && dir && dir !== stickWas) input.pressed.add(dir < 0 ? 'up' : 'down');
  stickWas = dir;
  if (down[10] && !prev[10]) latch = true;
  if (!lx && !ly) latch = false;
  prev = down;
  if (lx || ly) { input.moveX = lx; input.moveY = ly; }
  input.lookX += rx * 2.8 * dt; input.lookY += ry * 2 * dt;
  input.run ||= latch;
  input.inspect ||= pad.buttons[6]?.value > 0.3;
  input.shirt ||= pad.buttons[4]?.pressed;
  return true;
}

let right = false;
addEventListener('mousedown', e => { if (e.button === 2) right = true; });
addEventListener('mouseup', e => { if (e.button === 2) right = false; });
addEventListener('blur', () => right = false);
addEventListener('contextmenu', e => e.preventDefault());
export function rumble(strength, ms) {
  if (input.device !== 'pad') return;
  const pad = [...navigator.getGamepads()].find(Boolean);
  pad?.vibrationActuator?.playEffect('dual-rumble', { duration: ms, strongMagnitude: strength, weakMagnitude: strength }).catch(() => {});
}
addEventListener('mousedown', e => { if (e.button === 0 && document.pointerLockElement) input.pressed.add('use'); });
