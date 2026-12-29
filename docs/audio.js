// All sound is synthesised live with the Web Audio API.
let ctx = null;
let master = null;
let bus = null; // everything belonging to the current level
let wet = null;
let level = null;
let timer = 0;
let noise = null;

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

export function playLevel(config) {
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

  // Room tone: mains hum and moving air.
  if (config.hum) { tone('sine', config.hum, 0.035, bus); tone('triangle', config.hum * 2.01, 0.008, bus); }
  hiss(bus, 'lowpass', 260, 0.5, 0.05).s.start();
  // A low drone that beats against itself.
  tone('sine', config.root / 4, 0.05, bus);
  tone('sine', config.root / 4 + 0.35, 0.05, bus);
  timer = 1;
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

export function updateAudio(dt, presence) {
  if (!ctx || !level || ctx.state !== 'running') return;
  timer -= dt;
  if (timer > 0) return;
  timer = 1.6 + Math.random() * 3.4;
  const step = level.scale[Math.floor(Math.random() * level.scale.length)];
  const freq = level.root * 2 ** (step / 12) * (Math.random() < 0.3 ? 0.5 : 1);
  const now = ctx.currentTime;
  note(freq, now, 4.5, 0.05);
  if (Math.random() < 0.35) note(freq * 1.5, now + 0.7, 3.5, 0.028);
  // The wrong note: heard more the more you are watched.
  if (Math.random() < presence * 0.6) note(freq * 2 ** (6 / 12), now + 0.3, 5, 0.035);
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
