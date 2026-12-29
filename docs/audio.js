// All sound is synthesised live with the Web Audio API.
import { createScore } from './music.js';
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
    master.connect(limiter).connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  }
  ctx.resume();
  setVolume(volume);
}

export function setVolume(v) { if (master) master.gain.value = v; }
export function pauseAudio(paused) { if (ctx) ctx[paused ? 'suspend' : 'resume'](); }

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
  bus = ctx.createGain();
  bus.gain.value = 0;
  bus.gain.setTargetAtTime(1, ctx.currentTime, 1.5);
  bus.connect(master);
  wet = ctx.createConvolver();
  wet.buffer = impulse(config.reverb);
  wet.connect(bus);
  bed = ctx.createGain();
  bed.connect(bus);
  const air = ctx.createConvolver();
  air.buffer = wet.buffer;
  air.connect(bed);
  dread = null;

  // Room tone: mains hum and moving air.
  if (config.hum) { tone('sine', config.hum, 0.035, bed); tone('triangle', config.hum * 2.01, 0.008, bed); }
  hiss(bed, 'lowpass', 260, 0.5, 0.05).s.start();
  // A low drone that beats against itself.
  const low = 36 + index * 2.5;
  tone('sine', low, 0.045, bed);
  tone('sine', low + 0.35, 0.045, bed);
  score = createScore(ctx, index, [bed, air]);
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

export function updateAudio(presence) {
  if (score && ctx.state === 'running') score(presence);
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

/** Breathy voice-like noise: vowels without words. */
export function whisper(pan) {
  for (let i = 0; i < 5; i += 1) burst('bandpass', 600 + Math.random() * 1900, 7, 0.22, 0.2 + Math.random() * 0.25, pan, i * 0.17);
}

export function thud(pan) { burst('lowpass', 130, 1, 0.9, 0.7, pan); burst('lowpass', 90, 1, 0.5, 0.9, pan, 0.12); }
export function knock(pan) { for (let i = 0; i < 3; i += 1) burst('bandpass', 240, 5, 0.9, 0.16, pan, i * 0.42); }
export function heartbeat(strength) { burst('lowpass', 70, 2, strength, 0.18); burst('lowpass', 60, 2, strength * 0.7, 0.2, 0, 0.24); }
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

/** A throat: a rough low tone that slides, trembles and breathes. */
export function growl(from, to, length, gain, pan, rough = 27) {
  if (!bus || ctx.state !== 'running') return;
  const t = ctx.currentTime;
  const o = ctx.createOscillator();
  const lfo = ctx.createOscillator();
  const shake = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  const g = ctx.createGain();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(to, t + length);
  lfo.frequency.value = rough;
  shake.gain.value = from * 0.3;
  lfo.connect(shake).connect(o.frequency);
  filter.type = 'lowpass';
  filter.frequency.value = from * 7;
  filter.Q.value = 3;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + length * 0.18);
  g.gain.exponentialRampToValueAtTime(0.0001, t + length);
  o.connect(filter).connect(g).connect(panned(pan));
  o.start(t);
  lfo.start(t);
  o.stop(t + length);
  lfo.stop(t + length);
  burst('bandpass', from * 6, 1.5, gain * 0.5, length * 0.8, pan);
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
    tone('sine', 1480, 0.012, out);
    tone('sine', 1567, 0.012, out);
    dread = out;
  }
  dread.gain.setTargetAtTime(amount * amount * 0.16, ctx.currentTime, 0.7);
}

/** One breath in and out, close to the ear. */
export function breath(pan, strength) {
  if (!bus || ctx.state !== 'running') return;
  burst('bandpass', 1500, 1.4, 0.16 * strength, 0.5, pan);
  burst('bandpass', 750, 1.2, 0.22 * strength, 0.75, pan, 0.6);
}

/** A short dissonant swell: the moment something is seen. */
export function sting(strength) {
  if (!bus || ctx.state !== 'running') return;
  [233, 247, 466, 698].forEach((f) => ping(f, 1.4, 0.07 * strength, 0, 0.94));
  burst('lowpass', 60, 2, 0.9 * strength, 0.6);
}
