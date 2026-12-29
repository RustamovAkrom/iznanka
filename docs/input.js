// Keyboard, mouse and touch. `code` names physical keys, so any layout works.
export const input = { keys: new Set(), stickX: 0, stickY: 0, lookX: 0, lookY: 0, edge: 0, jump: false, torch: false, use: false, crouch: false };

const canvas = document.getElementById('view');
const touch = matchMedia('(pointer: coarse)').matches;
export const isTouch = touch;

export function lock() {
  if (!touch) canvas.requestPointerLock()?.catch?.(() => {});
}

addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'Space' || e.code.startsWith('Arrow')) {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLButtonElement) return;
    e.preventDefault();
  }
  if (e.code === 'Space' && !e.repeat) input.jump = true;
  if (e.code === 'KeyF' && !e.repeat) input.torch = true;
  if (e.code === 'KeyE' && !e.repeat) input.use = true;
  input.keys.add(e.code);
});
addEventListener('keyup', (e) => input.keys.delete(e.code));
addEventListener('blur', () => input.keys.clear());

// Mouse look. Normally the pointer is captured; if the browser refuses, moving the mouse still
// turns the view and resting it at a screen edge keeps turning, so it never "runs out".
export const locked = () => document.pointerLockElement === canvas;
canvas.addEventListener('mousedown', () => { if (!locked()) lock(); });
addEventListener('mousemove', (e) => {
  if (touch) return;
  const x = e.clientX / innerWidth;
  input.edge = locked() ? 0 : x < 0.08 ? -1 : x > 0.92 ? 1 : 0;
  // Some browsers report a single huge jump right after capturing: cap it.
  input.lookX += Math.max(-150, Math.min(150, e.movementX));
  input.lookY += Math.max(-150, Math.min(150, e.movementY));
});
document.addEventListener('mouseleave', () => { if (!locked()) input.edge = 0; });

const stick = document.getElementById('stick');
const knob = document.getElementById('knob');
function steer(e) {
  const box = stick.getBoundingClientRect();
  let x = (e.clientX - box.left - 60) / 45;
  let y = (e.clientY - box.top - 60) / 45;
  const length = Math.max(1, Math.hypot(x, y));
  input.stickX = x / length;
  input.stickY = y / length;
  knob.style.translate = `${input.stickX * 40}px ${input.stickY * 40}px`;
}
function release() {
  input.stickX = input.stickY = 0;
  knob.style.translate = '0 0';
}
stick.addEventListener('pointerdown', (e) => { stick.setPointerCapture(e.pointerId); steer(e); });
stick.addEventListener('pointermove', (e) => { if (stick.hasPointerCapture(e.pointerId)) steer(e); });
stick.addEventListener('pointerup', release);
stick.addEventListener('pointercancel', release);

const looking = new Map();
canvas.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') looking.set(e.pointerId, [e.clientX, e.clientY]); });
canvas.addEventListener('pointermove', (e) => {
  const last = looking.get(e.pointerId);
  if (!last) return;
  input.lookX += (e.clientX - last[0]) * 2.2;
  input.lookY += (e.clientY - last[1]) * 2.2;
  looking.set(e.pointerId, [e.clientX, e.clientY]);
});
for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, (e) => looking.delete(e.pointerId));

document.getElementById('jump').addEventListener('pointerdown', () => { input.jump = true; });
document.getElementById('torch').addEventListener('pointerdown', () => { input.torch = true; });
document.getElementById('use').addEventListener('pointerdown', () => { input.use = true; });
document.getElementById('crouch').addEventListener('click', () => { input.crouch = !input.crouch; });
