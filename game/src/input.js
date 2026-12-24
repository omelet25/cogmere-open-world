// Keyboard and mouse input: WASD, Shift sprint, E talk/board/mend, Space
// glide, M map, J journal, H help; mouse waypoint, drag and zoom.

export function makeInput(canvas) {
  const input = {
    keys: new Set(), pressed: new Set(), mouseX: 640, mouseY: 360,
    mouseDown: false, dragX: 0, dragY: 0, clicked: null, wheel: 0, anyGesture: false,
  };
  window.addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) e.preventDefault();
    if (!input.keys.has(key)) input.pressed.add(key);
    input.keys.add(key);
    input.anyGesture = true;
  });
  window.addEventListener('keyup', (e) => input.keys.delete(e.key.toLowerCase()));
  window.addEventListener('blur', () => input.keys.clear());
  const toCanvas = (e) => {
    const rect = canvas.getBoundingClientRect();
    return { x: ((e.clientX - rect.left) / rect.width) * canvas.width, y: ((e.clientY - rect.top) / rect.height) * canvas.height };
  };
  canvas.addEventListener('mousemove', (e) => {
    const p = toCanvas(e);
    if (input.mouseDown) { input.dragX += p.x - input.mouseX; input.dragY += p.y - input.mouseY; }
    input.mouseX = p.x; input.mouseY = p.y;
  });
  canvas.addEventListener('mousedown', (e) => {
    const p = toCanvas(e);
    input.mouseDown = true; input.dragX = 0; input.dragY = 0;
    input.mouseX = p.x; input.mouseY = p.y; input.anyGesture = true;
  });
  window.addEventListener('mouseup', (e) => {
    if (!input.mouseDown) return;
    input.mouseDown = false;
    if (Math.abs(input.dragX) + Math.abs(input.dragY) < 6) {
      const p = toCanvas(e);
      input.clicked = { x: p.x, y: p.y };
    }
  });
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); input.wheel += Math.sign(e.deltaY); }, { passive: false });
  return input;
}

export function moveVector(input) {
  let x = 0, y = 0;
  if (input.keys.has('a') || input.keys.has('arrowleft')) x -= 1;
  if (input.keys.has('d') || input.keys.has('arrowright')) x += 1;
  if (input.keys.has('w') || input.keys.has('arrowup')) y -= 1;
  if (input.keys.has('s') || input.keys.has('arrowdown')) y += 1;
  const len = Math.hypot(x, y);
  return len > 0 ? { x: x / len, y: y / len } : { x: 0, y: 0 };
}

export function consumePressed(input, key) {
  if (input.pressed.has(key)) { input.pressed.delete(key); return true; }
  return false;
}

export function endFrameInput(input) {
  input.pressed.clear();
  input.clicked = null;
  input.wheel = 0;
  if (!input.mouseDown) { input.dragX = 0; input.dragY = 0; }
}

export const CONTROL_LINES = [
  ['W A S D / arrows', 'walk, drive, sail, steer the glider'],
  ['Shift', 'sprint (stamina)'],
  ['E', 'talk · accept a task · board / leave a vehicle · mend a gear'],
  ['Space', 'hop, then hold to glide'],
  ['M or Tab', 'full map of Cogmere (click to set a waypoint)'],
  ['J', 'journal: main chain and side tasks'],
  ['Click', 'set a waypoint and route to it'],
  ['Drag / wheel', 'look around · zoom'],
  ['H', 'help'], ['P', 'pause'], ['N', 'sound on / off'],
];
