// Sounds of things, heard from where they are.
import { emit, ping, growl } from './audio.js';

const last = new Map();

const recipes = {
  thud: (pan, v) => emit('lowpass', 180, 1, 0.55 * v, 0.2, pan),
  wood: (pan, v) => emit('bandpass', 420, 6, 0.7 * v, 0.14, pan),
  metal: (pan, v) => { emit('bandpass', 2600, 14, 0.5 * v, 0.3, pan); ping(830, 0.9, 0.03 * v, pan); },
  plastic: (pan, v) => emit('bandpass', 1300, 3, 0.4 * v, 0.09, pan),
  rubber: (pan, v) => { emit('bandpass', 260, 4, 0.6 * v, 0.14, pan); ping(150, 0.15, 0.06 * v, pan); },
  toy: (pan, v) => { emit('highpass', 2200, 1, 0.15 * v, 0.25, pan); ping(1250, 0.12, 0.02 * v, pan); },
  glass: (pan, v) => { ping(2100, 0.8, 0.05 * v, pan); ping(3150, 0.5, 0.03 * v, pan); },
  splash: (pan, v) => { emit('bandpass', 900, 0.8, 0.7 * v, 0.45, pan); emit('highpass', 2600, 0.6, 0.22 * v, 0.6, pan, 0.05); },
  drip: (pan, v) => { ping(900 + Math.random() * 900, 0.35, 0.05 * v, pan, 1.9); },
  creak: (pan, v) => { for (let i = 0; i < 7; i += 1) emit('bandpass', 380 + i * 55 + Math.random() * 90, 22, 0.8 * v, 0.14, pan, i * 0.09); },
  slam: (pan, v) => { emit('lowpass', 140, 1, 0.9 * v, 0.5, pan); emit('bandpass', 700, 3, 0.4 * v, 0.1, pan); },
  piano: (pan, v) => { [0, 3, 6, 11].forEach((s, i) => ping(220 * 2 ** (s / 12), 2.6, 0.06 * v, pan, 1, i * 0.16)); },
  phone: (pan, v) => { for (let i = 0; i < 16; i += 1) ping(i % 2 ? 1180 : 980, 0.07, 0.05 * v, pan, 1, i * 0.06 + (i > 7 ? 0.5 : 0)); },
  chime: (pan, v) => { [0, -4, -2, -9].forEach((s, i) => ping(523 * 2 ** (s / 12), 1.8, 0.07 * v, pan, 1, i * 0.55)); },
  static: (pan, v) => emit('highpass', 3000, 0.4, 0.3 * v, 1.2, pan),
  steam: (pan, v) => emit('highpass', 1800, 0.5, 0.35 * v, 1.6, pan),
};

/** Plays `name` at the place of `source`, quieter with distance. */
export function sfx(name, source, player, volume = 1) {
  const dx = source.x - player.x;
  const dz = source.z - player.z;
  const distance = Math.hypot(dx, dz);
  if (distance > 24) return;
  // Bodies resting against each other must not rattle every frame.
  const now = performance.now();
  if (now - (last.get(source) ?? 0) < 140) return;
  last.set(source, now);
  const pan = Math.max(-1, Math.min(1, (dx * Math.cos(player.yaw) - dz * Math.sin(player.yaw)) / (distance || 1)));
  recipes[name](pan, volume / (1 + distance * 0.18));
}

const calls = {
  screech: (pan, v) => { ping(2300, 0.7, 0.07 * v, pan, 0.55); ping(3100, 0.5, 0.04 * v, pan, 0.6, 0.08); emit('bandpass', 2800, 6, 0.5 * v, 0.7, pan); },
  moan: (pan, v) => { growl(78, 52, 3.2, 0.34 * v, pan, 9); ping(196, 2.8, 0.05 * v, pan, 0.8, 0.3); },
  roar: (pan, v, p) => { growl(150 * p + 40, 55 * p + 20, 1.9, 0.5 * v, pan, 31); growl(232 * p + 40, 90 * p + 20, 1.5, 0.22 * v, pan, 47); },
  growl: (pan, v, p) => growl(90 * p + 20, 62 * p + 18, 1.2, 0.26 * v, pan, 22),
  chirp: (pan, v) => { [0, 0.14, 0.26].forEach((d, i) => ping(1150 - i * 160, 0.12, 0.05 * v, pan, 0.65, d)); },
  patter: (pan, v) => emit('lowpass', 420, 1, 0.5 * v, 0.11, pan),
  stomp: (pan, v) => { emit('lowpass', 75, 2, 1.4 * v, 0.6, pan); emit('lowpass', 300, 1, 0.35 * v, 0.25, pan, 0.03); },
  bite: (pan, v) => { emit('bandpass', 900, 2, 0.9 * v, 0.14, pan); emit('lowpass', 160, 1, 1 * v, 0.4, pan, 0.08); growl(180, 80, 0.5, 0.35 * v, pan, 40); },
};

/** An animal's voice or footfall, carried much further than small sounds. */
export function beast(name, source, player, pitch) {
  const dx = source.x - player.x;
  const dz = source.z - player.z;
  const distance = Math.hypot(dx, dz);
  if (distance > 60) return;
  const pan = Math.max(-1, Math.min(1, (dx * Math.cos(player.yaw) - dz * Math.sin(player.yaw)) / (distance || 1)));
  calls[name](pan, 1 / (1 + distance * 0.09), pitch);
}
