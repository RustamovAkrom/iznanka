// No recordings: the sounds are computed in foley.js and mixed here with the Web Audio API.
import { createScore } from './music.js';
import { RECIPES } from './foley.js';

const RATE = 32000;
const bank = new Map();
let muffle = null; // distant things lose their high end
let far = 6;
let frantic = null;
let levelIndex = 0;
let ctx = null;
let master = null;
let bus = null; // everything belonging to the current level
let wet = null;
let level = null;
let score = null;
let noise = null;
let bed = null; // the level's constant sound, which can fall silent on its own
let dread = null;

export function startAudio(volume) {
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -16;
    limiter.ratio.value = 8;
    limiter.attack.value = 0.004;
    master.connect(limiter).connect(ctx.destination);
    // One sound at a time between frames, so entering does not freeze the page.
    const names = Object.keys(RECIPES);
    const render = () => { const name = names.shift(); if (name) { buffers(name); setTimeout(render, 30); } };
    setTimeout(render, 0);
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  }
  ctx.resume();
  setVolume(volume);
}

export function setVolume(v) { if (master) master.gain.value = v; }
export function pauseAudio(paused) { if (ctx) ctx[paused ? 'suspend' : 'resume'](); }

/** The variants of one sound, computed the first time they are wanted. */
function buffers(name) {
  if (!bank.has(name)) {
    bank.set(name, RECIPES[name](RATE).map((data) => {
      const buffer = ctx.createBuffer(1, data.length, RATE);
      buffer.copyToChannel(data, 0);
      return buffer;
    }));
  }
  return bank.get(name);
}

/** Plays a library sound. `distance` from 0 (at your ear) to 1 (somewhere far in the building). */
export function play(name, { gain = 1, pan = 0, rate = 1, delay = 0, distance = 0, variant, jitter = 0.06 } = {}) {
  if (!bus || ctx.state !== 'running') return;
  const list = buffers(name);
  const source = ctx.createBufferSource();
  source.buffer = list[(variant ?? Math.floor(Math.random() * list.length)) % list.length];
  source.playbackRate.value = rate * (1 + (Math.random() - 0.5) * jitter);
  const level = ctx.createGain();
  level.gain.value = gain;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 16000 * (1 - distance) ** 2 + 700;
  const side = ctx.createStereoPanner();
  side.pan.value = Math.max(-1, Math.min(1, pan));
  source.connect(filter).connect(level).connect(side);
  const dry = ctx.createGain();
  dry.gain.value = 1 - distance * 0.75;
  side.connect(dry).connect(bus);
  const echo = ctx.createGain();
  echo.gain.value = 0.25 + distance * 0.9;
  side.connect(echo).connect(wet);
  source.start(ctx.currentTime + delay);
}

function impulse(seconds) {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let c = 0; c < 2; c += 1) {
    const d = buffer.getChannelData(c);
    for (let i = 0; i < length; i += 1) d[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 2.5;
  }
  return buffer;
}

function tone(type, freq, gain, out) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type; o.frequency.value = freq; g.gain.value = gain;
  o.connect(g).connect(out);
  o.start();
  return { o, g };
}

function hiss(out, type, freq, q, gain, loop = true) {
  const s = ctx.createBufferSource();
  const f = ctx.createBiquadFilter();
  const g = ctx.createGain();
  s.buffer = noise; s.loop = loop; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = gain;
  s.connect(f).connect(g).connect(out);
  return { s, f, g };
}

export function playLevel(config, index) {
  if (!ctx) return;
  if (bus) {
    const old = bus;
    old.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
    setTimeout(() => old.disconnect(), 2500);
  }
  level = config;
  levelIndex = index;
  bus = ctx.createGain();
  bus.gain.value = 0;
  bus.gain.setTargetAtTime(1, ctx.currentTime, 1.5);
  bus.connect(master);
  wet = ctx.createConvolver();
  wet.buffer = impulse(Math.max(2.8, config.reverb));
  wet.connect(bus);
  bed = ctx.createGain();
  bed.connect(bus);
  const air = ctx.createConvolver();
  air.buffer = wet.buffer;
  air.connect(bed);
  dread = null;

  // Room tone: mains hum and moving air.
  if (config.hum) { tone('sine', config.hum, 0.02, bed); tone('triangle', config.hum * 2.01, 0.006, bed); }
  hiss(bed, 'lowpass', 260, 0.5, 0.05).s.start();
  // Two layers of bowed metal that drift against each other.
  const drones = buffers('drone');
  [[index, 1, 0.3], [index + 1, 0.5 + (index % 5) * 0.11, 0.22]].forEach(([which, rate, gain]) => {
    const source = ctx.createBufferSource();
    source.buffer = drones[which % drones.length];
    source.loop = true;
    source.playbackRate.value = rate;
    const g = ctx.createGain();
    g.gain.value = gain;
    source.connect(g).connect(bed);
    g.connect(air);
    source.start(0, Math.random() * 10);
  });
  far = 3;
  frantic = null;
  // The tune stays in the background: it should be doubted, not enjoyed.
  const tune = ctx.createGain();
  tune.gain.value = 0.55;
  tune.connect(bed);
  tune.connect(air);
  score = createScore(ctx, index, [tune]);
}

/** Things heard from elsewhere in the building. Every level leans on its own few. */
const ELSEWHERE = [
  ['clang', 0.5], ['moan', 0.45], ['scrape', 0.4], ['creak', 0.5], ['knock', 0.7],
  ['scream', 0.3], ['whisper', 0.8], ['giggle', 0.35], ['slam', 0.5],
];

function elsewhere() {
  const own = score ? [0, 1, 3, 4].map((k) => ELSEWHERE[(levelIndex * 2 + k * 2 + (k > 1 ? 1 : 0)) % ELSEWHERE.length]) : ELSEWHERE;
  // Now and then something that does not belong to this place at all.
  const pool = Math.random() < 0.25 ? ELSEWHERE : own;
  const [name, gain] = pool[Math.floor(Math.random() * pool.length)];
  const pan = Math.random() * 1.8 - 0.9;
  const times = name === 'knock' ? 3 : 1;
  for (let i = 0; i < times; i += 1) play(name, { gain, pan, distance: 0.55 + Math.random() * 0.35, rate: 0.75 + Math.random() * 0.3, delay: i * 0.38 });
}

/** One soft, slightly detuned note of the level's slow melody. */
function note(freq, when, length, gain) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, when);
  g.gain.linearRampToValueAtTime(gain, when + 0.08);
  g.gain.exponentialRampToValueAtTime(0.0001, when + length);
  g.connect(wet);
  g.connect(bus);
  for (const [ratio, type] of [[1, 'sine'], [1.004, 'triangle'], [2.001, 'sine']]) {
    const o = ctx.createOscillator();
    o.type = type; o.frequency.value = freq * ratio;
    o.detune.value = (Math.random() - 0.5) * 14;
    o.connect(g); o.start(when); o.stop(when + length);
  }
}

export function updateAudio(presence, dt = 0) {
  if (ctx?.state !== 'running') return;
  score?.(presence);
  far -= dt;
  if (bus && far <= 0) {
    // The forest has its own voices.
    if (!level.jungle) elsewhere();
    far = 3.5 + Math.random() * 7 - presence * 2;
  }
}

function panned(pan) {
  const p = ctx.createStereoPanner();
  p.pan.value = pan;
  p.connect(bus);
  p.connect(wet);
  return p;
}

function burst(type, freq, q, gain, length, pan = 0, delay = 0) {
  if (!bus) return;
  const h = hiss(panned(pan), type, freq, q, 0, false);
  const t = ctx.currentTime + delay;
  h.g.gain.setValueAtTime(0, t);
  h.g.gain.linearRampToValueAtTime(gain, t + Math.min(0.02, length / 4));
  h.g.gain.exponentialRampToValueAtTime(0.0001, t + length);
  h.s.start(t, Math.random());
  h.s.stop(t + length + 0.05);
}

const surfaces = { carpet: [420, 0.8, 0.16], tile: [2400, 1.2, 0.13], concrete: [1100, 0.9, 0.16], metal: [3100, 6, 0.2],
  foam: [300, 0.7, 0.12], grass: [3600, 0.6, 0.07], water: [900, 0.5, 0.3], goo: [230, 3.5, 0.45] };

export function footstep(surface, pan = 0, loud = 1, delay = 0) {
  const [freq, q, gain] = surfaces[surface];
  burst('bandpass', freq * (0.85 + Math.random() * 0.3), q, gain * loud, surface === 'water' ? 0.35 : 0.13, pan, delay);
}

export function whisper(pan) { play('whisper', { gain: 0.9, pan }); }

export function thud(pan) { play('slam', { gain: 0.9, pan, rate: 0.85 }); }
export function knock(pan) { for (let i = 0; i < 3; i += 1) play('knock', { gain: 0.9, pan, delay: i * 0.42 }); }
export function heartbeat(strength) { play('heart', { gain: Math.min(1, strength * 1.2), jitter: 0 }); }
export function chime(up) {
  if (!bus) return;
  (up ? [0, 7, 12] : [0, 3]).forEach((s, i) => note(440 * 2 ** (s / 12), ctx.currentTime + i * 0.14, 2.2, 0.09));
}

/** One filtered burst of noise, for the sounds of things. */
export function emit(type, freq, q, gain, length, pan, delay = 0) {
  if (ctx?.state === 'running') burst(type, freq, q, gain, length, pan, delay);
}

/** One struck tone; `bend` above 1 makes it rise like a falling drop. */
export function ping(freq, length, gain, pan, bend = 1, delay = 0) {
  if (!bus || ctx.state !== 'running') return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.frequency.setValueAtTime(freq, t);
  if (bend !== 1) o.frequency.exponentialRampToValueAtTime(freq * bend, t + length * 0.3);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + length);
  o.connect(g).connect(panned(pan));
  o.start(t);
  o.stop(t + length + 0.05);
}

let forest = null;
let drum = 0;

/** Wind, insects and far calls; drums rise when something is after you. */
export function updateForest(dt, gust, danger) {
  if (!bus || ctx.state !== 'running') return;
  if (forest?.bus !== bus) {
    const wind = hiss(bed, 'bandpass', 420, 0.7, 0);
    const insects = hiss(bed, 'bandpass', 5200, 18, 0);
    wind.s.start();
    insects.s.start();
    forest = { bus, wind, insects };
  }
  forest.wind.g.gain.setTargetAtTime(0.05 + gust * 0.09, ctx.currentTime, 0.5);
  forest.wind.f.frequency.setTargetAtTime(280 + gust * 300, ctx.currentTime, 0.5);
  forest.insects.g.gain.setTargetAtTime(danger > 0.5 ? 0 : 0.035, ctx.currentTime, 0.4);
  if (Math.random() < dt * 0.25 && danger < 0.5) {
    const f = 700 + Math.random() * 1500;
    const pan = Math.random() * 2 - 1;
    [0, 0.18, 0.36].forEach((d, i) => ping(f * (1 - i * 0.08), 0.22, 0.025, pan, 1.35, d));
  }
  drum -= dt;
  if (danger > 0.35 && drum <= 0) {
    burst('lowpass', 85, 3, 0.9 * danger, 0.22);
    burst('lowpass', 150, 3, 0.4 * danger, 0.12, 0, 0.16);
    drum = 0.78 - danger * 0.45;
  }
}

/** Fades the room's own sound to `level`: silence is what a scare falls into. */
export function duck(level, seconds) {
  if (bed) bed.gain.setTargetAtTime(level, ctx.currentTime, seconds / 3);
}

/** Two high voices a hair apart over a slow sub: felt as unease before it is heard. */
export function tension(amount) {
  if (!bus || ctx.state !== 'running') return;
  if (!dread) {
    const out = ctx.createGain();
    out.gain.value = 0;
    out.connect(bus);
    tone('sine', 31, 0.5, out);
    tone('sine', 1480, 0.03, out);
    tone('sine', 1567, 0.03, out);
    dread = out;
  }
  dread.gain.setTargetAtTime(amount * amount * 0.3, ctx.currentTime, 0.7);
}

/** The noise of being run down: metal shrieking and a drum that speeds up with nearness. */
export function panic(amount) {
  if (!bus || ctx.state !== 'running') return;
  if (!frantic) {
    if (amount <= 0) return;
    const out = ctx.createGain();
    out.gain.value = 0;
    out.connect(bus);
    for (const [name, rate, gain] of [['scrape', 1.25, 0.2], ['drone', 2.01, 0.4], ['drone', 2.13, 0.4]]) {
      const source = ctx.createBufferSource();
      source.buffer = buffers(name)[0];
      source.loop = true;
      source.playbackRate.value = rate;
      const g = ctx.createGain();
      g.gain.value = gain;
      source.connect(g).connect(out);
      source.start();
    }
    frantic = { out, beat: 0 };
  }
  frantic.out.gain.setTargetAtTime(amount * 0.8, ctx.currentTime, amount > 0 ? 0.25 : 0.8);
  if (amount > 0 && ctx.currentTime >= frantic.beat) {
    play('heart', { gain: 0.9, jitter: 0 });
    frantic.beat = ctx.currentTime + 0.75 - amount * 0.4;
  }
}

/** One breath in and out, close to the ear. */
export function breath(pan, strength) { play('breath', { gain: Math.min(1, strength), pan }); }

/** The blow of seeing something. */
export function sting(strength) {
  play('blow', { gain: Math.min(1, 0.35 + strength * 0.65), rate: 0.9 + Math.random() * 0.2 });
}

/** A bare room for hearing single sounds: no drone, no tune, a long tail. */
export function stage() {
  if (!ctx) return;
  if (bus) bus.disconnect();
  bus = ctx.createGain();
  bus.connect(master);
  wet = ctx.createConvolver();
  wet.buffer = impulse(2.6);
  wet.connect(bus);
  bed = bus;
  dread = null;
  frantic = null;
  score = null;
}
