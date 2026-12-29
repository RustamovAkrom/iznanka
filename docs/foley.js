// The sound library, computed sample by sample: throats, metal, wood and bodies.
// Pure arithmetic with no Web Audio, so it can be measured outside the browser.

const TAU = Math.PI * 2;

function seeded(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

/** A two-pole resonator: the ringing body behind a voice or a struck thing. */
function resonator(rate) {
  let y1 = 0;
  let y2 = 0;
  return (x, freq, width) => {
    const r = Math.exp((-Math.PI * width) / rate);
    const y = x * (1 - r) + 2 * r * Math.cos((TAU * freq) / rate) * y1 - r * r * y2;
    y2 = y1;
    y1 = y;
    return y;
  };
}

function lowpass(rate) {
  let y = 0;
  return (x, freq) => (y += (x - y) * (1 - Math.exp((-TAU * freq) / rate)));
}

/** Fills a buffer from `make(t, i)` and brings its loudest sample to `peak`. */
function take(rate, seconds, make, peak = 0.9) {
  const out = new Float32Array(Math.floor(rate * seconds));
  for (let i = 0; i < out.length; i += 1) out[i] = make(i / rate, i);
  let top = 0;
  for (const v of out) top = Math.max(top, Math.abs(v));
  if (top > 0) for (let i = 0; i < out.length; i += 1) out[i] *= peak / top;
  return out;
}

const fade = (t, length, attack, release) => Math.max(0, Math.min(1, t / attack, (length - t) / release));
const along = (points, u) => {
  const x = Math.max(0, Math.min(0.9999, u)) * (points.length - 1);
  const i = Math.floor(x);
  return points[i] + (points[i + 1] - points[i]) * (x - i);
};

/** A throat: an uneven pulse train through three mouth resonances, pushed until it tears. */
function voice(rate, seed, { seconds, pitch, formants, jitter = 0.03, rough = 0, breath = 0.1, drive = 2, attack = 0.04, release = 0.3 }) {
  const rand = seeded(seed);
  const mouth = [resonator(rate), resonator(rate), resonator(rate)];
  let phase = 0;
  let phase2 = 0;
  let wobble = 0;
  return take(rate, seconds, (t) => {
    const u = t / seconds;
    wobble += ((rand() - 0.5) * 2 - wobble) * 0.004;
    const f = along(pitch, u) * (1 + wobble * jitter * 8);
    phase = (phase + f / rate) % 1;
    phase2 = (phase2 + (f * 1.498) / rate) % 1;
    const tear = rough ? 1 - 0.8 * (0.5 + 0.5 * Math.sin(TAU * rough * t * (1 + wobble))) : 1;
    const source = ((phase * 2 - 1) + (phase2 * 2 - 1) * 0.35) * tear + (rand() * 2 - 1) * breath * 4;
    let sum = 0;
    formants.forEach((track, k) => { sum += mouth[k](source, along(track, u), 90 + k * 60) * (1 - k * 0.22); });
    return Math.tanh(sum * drive * 1.3) * fade(t, seconds, attack, release);
  });
}

/** Something struck: ringing partials that do not agree, a slap of noise and a low thump. */
function impact(rate, seed, { seconds, modes, decay, noise = 0.6, thump = 0, thumpFrom = 90, drive = 1.5 }) {
  const rand = seeded(seed);
  const soft = lowpass(rate);
  const phases = modes.map(() => rand() * TAU);
  let low = 0;
  return take(rate, seconds, (t) => {
    let sum = 0;
    modes.forEach((f, k) => { sum += Math.sin(TAU * f * t + phases[k]) * Math.exp((-t * (1 + k * 0.35)) / decay) / (1 + k * 0.3); });
    sum += soft(rand() * 2 - 1, 2500) * noise * 6 * Math.exp(-t / 0.035);
    low += (TAU * thumpFrom * Math.exp(-t * 7) + TAU * 28) / rate;
    sum += Math.sin(low) * thump * 3 * Math.exp(-t / 0.35);
    return Math.tanh(sum * drive) * fade(t, seconds, 0.001, 0.05);
  });
}

/** Stick and slip: metal dragged on metal, or an old hinge. */
function scrape(rate, seed, { seconds, modes, grip, width = 25, attack = 0.2, release = 0.5 }) {
  const rand = seeded(seed);
  const body = modes.map(() => resonator(rate));
  let until = 0;
  let kick = 0;
  return take(rate, seconds, (t, i) => {
    const u = t / seconds;
    kick *= 0.9;
    if (i >= until) {
      kick = 0.5 + rand();
      until = i + (rate / along(grip, u)) * (0.6 + rand() * 0.8);
    }
    let sum = 0;
    modes.forEach((f, k) => { sum += body[k](kick * (rand() * 2 - 1), f * (1 + 0.06 * Math.sin(u * 9 + k)), width); });
    return Math.tanh(sum * 40) * fade(t, seconds, attack, release) * (0.6 + 0.4 * Math.sin(u * 17) ** 2);
  });
}

/** Words that are not words: breath shaped into vowels, in syllables. */
function murmur(rate, seed, syllables) {
  const rand = seeded(seed);
  const vowels = [[730, 1090], [270, 2290], [530, 1840], [300, 870], [640, 1190]];
  const parts = Array.from({ length: syllables }, () => ({ v: vowels[Math.floor(rand() * vowels.length)], length: 0.12 + rand() * 0.22, gap: rand() * 0.09, hiss: rand() < 0.4 }));
  const seconds = parts.reduce((s, p) => s + p.length + p.gap, 0.2);
  const a = resonator(rate);
  const b = resonator(rate);
  const c = resonator(rate);
  let index = 0;
  let start = 0;
  return take(rate, seconds, (t) => {
    while (index < parts.length && t > start + parts[index].length + parts[index].gap) { start += parts[index].length + parts[index].gap; index += 1; }
    const p = parts[index];
    if (!p) return 0;
    const u = (t - start) / p.length;
    if (u > 1) return 0;
    const n = rand() * 2 - 1;
    const s = p.hiss && u < 0.25 ? c(n, 5200, 900) * 2 : 0;
    return (a(n, p.v[0], 90) + b(n, p.v[1], 120) * 0.8 + s) * Math.sin(Math.PI * u) ** 0.7;
  }, 0.75);
}

/** A seamless bed: bowed, detuned partials. Every frequency fits the loop a whole number of times. */
function drone(rate, seed, root) {
  const seconds = 12;
  const rand = seeded(seed);
  const fit = (f) => Math.round(f * seconds) / seconds;
  const partials = [1, 1.012, 1.498, 2.003, 2.119, 3.01, 4.24, 5.66, 7.13].map((ratio, k) => ({
    f: fit(root * ratio), swell: (1 + Math.floor(rand() * 4)) / seconds, at: rand() * TAU, p: rand() * TAU,
    gain: 1 / (1 + k * 0.55),
  }));
  return take(rate, seconds, (t) => {
    let sum = 0;
    for (const q of partials) {
      const bow = (0.5 + 0.5 * Math.sin(TAU * q.swell * t + q.at)) ** 2;
      sum += Math.sin(TAU * q.f * t + q.p + Math.sin(TAU * q.f * 0.5 * t) * 0.6) * bow * q.gain;
    }
    return Math.tanh(sum * 0.9);
  }, 0.8);
}

/** A rising wall of sound that stops dead. */
function riser(rate, seed) {
  const rand = seeded(seed);
  const body = resonator(rate);
  const seconds = 3.2;
  const phases = [0, 0, 0, 0, 0, 0];
  return take(rate, seconds, (t) => {
    const u = t / seconds;
    let sum = 0;
    [110, 116.5, 233, 247, 466, 698].forEach((f, k) => {
      phases[k] = (phases[k] + (f * (1 + u * u * 1.6)) / rate) % 1;
      sum += (phases[k] * 2 - 1) / 4;
    });
    sum += body(rand() * 2 - 1, 300 + u * u * 5000, 400) * 3 * u;
    return Math.tanh(sum * (0.6 + u * 2)) * u ** 2 * fade(t, seconds, 0.1, 0.02);
  });
}

/** The blow that lands when something is suddenly there. */
function blow(rate, seed) {
  const rand = seeded(seed);
  const phases = [0, 0, 0, 0, 0];
  let low = 0;
  return take(rate, 2.2, (t) => {
    let cluster = 0;
    [311, 329, 622, 661, 1245].forEach((f, k) => {
      phases[k] = (phases[k] + (f * (1 - t * 0.04)) / rate) % 1;
      cluster += (phases[k] * 2 - 1) / 3;
    });
    low += (TAU * (40 + 110 * Math.exp(-t * 9))) / rate;
    const crack = (rand() * 2 - 1) * Math.exp(-t / 0.09) * 1.6;
    return Math.tanh((cluster * Math.exp(-t / 0.6) + crack + Math.sin(low) * 2 * Math.exp(-t / 0.8)) * 2) * fade(t, 2.2, 0.002, 0.4);
  }, 0.98);
}

/** A music-box phrase sung by nobody: a child's giggle, falling apart at the end. */
function giggle(rate, seed) {
  const rand = seeded(seed);
  const laughs = Array.from({ length: 7 }, (_, i) => voice(rate, seed + i + 1, {
    seconds: 0.11 + rand() * 0.06, pitch: [520 - i * 22 + rand() * 60, 430 - i * 30], formants: [[850, 700], [1800, 1500], [3100, 2900]],
    breath: 0.12, drive: 1.1, attack: 0.012, release: 0.05,
  }));
  const step = Math.floor(rate * 0.16);
  const out = new Float32Array(step * laughs.length + laughs[6].length);
  laughs.forEach((l, i) => l.forEach((v, j) => { out[i * step + j] += v * (1 - i * 0.09); }));
  return out;
}

/** Returns a function per name, each giving the variants of that sound. */
export const RECIPES = {
  scream: (r) => [
    voice(r, 11, { seconds: 1.7, pitch: [420, 930, 880, 760, 320], formants: [[800, 1000, 700], [1500, 1900, 1200], [2900, 3300, 2500]], jitter: 0.05, rough: 61, breath: 0.25, drive: 3.5, attack: 0.02 }),
    voice(r, 23, { seconds: 2.4, pitch: [610, 700, 1150, 540, 180], formants: [[650, 900, 500], [1700, 2300, 900], [3100, 3500, 2200]], jitter: 0.09, rough: 34, breath: 0.35, drive: 4 }),
    voice(r, 37, { seconds: 1.1, pitch: [980, 1250, 700], formants: [[900, 750], [2100, 1600], [3400, 3000]], jitter: 0.07, rough: 88, breath: 0.4, drive: 5, attack: 0.008 }),
  ],
  moan: (r) => [
    voice(r, 41, { seconds: 3.6, pitch: [130, 150, 118, 84], formants: [[500, 400, 320], [900, 800, 700], [2400, 2300, 2200]], jitter: 0.04, breath: 0.2, drive: 1.4, attack: 0.9, release: 1.4 }),
    voice(r, 43, { seconds: 4.2, pitch: [190, 240, 175, 92], formants: [[350, 650, 300], [700, 1100, 650], [2500, 2600, 2300]], jitter: 0.05, rough: 6, breath: 0.25, drive: 1.6, attack: 1.2, release: 1.6 }),
  ],
  roar: (r) => [
    voice(r, 53, { seconds: 2.4, pitch: [70, 128, 104, 52], formants: [[380, 620, 300], [900, 1200, 700], [2200, 2500, 1800]], jitter: 0.11, rough: 31, breath: 0.45, drive: 4.5, attack: 0.08, release: 0.7 }),
    voice(r, 59, { seconds: 1.8, pitch: [96, 165, 60], formants: [[520, 700, 350], [1100, 1400, 800], [2600, 2900, 2100]], jitter: 0.14, rough: 43, breath: 0.5, drive: 5, attack: 0.03, release: 0.5 }),
  ],
  growl: (r) => [
    voice(r, 61, { seconds: 1.8, pitch: [46, 58, 40], formants: [[260, 330], [700, 620], [2100, 1900]], jitter: 0.09, rough: 19, breath: 0.3, drive: 3, attack: 0.3, release: 0.6 }),
    voice(r, 67, { seconds: 1.3, pitch: [62, 74, 50], formants: [[330, 420], [850, 700], [2300, 2000]], jitter: 0.12, rough: 27, breath: 0.35, drive: 3.5, attack: 0.15, release: 0.4 }),
  ],
  screech: (r) => [voice(r, 71, { seconds: 1.3, pitch: [1400, 1900, 900], formants: [[1600, 1300], [3000, 2500], [4300, 3900]], jitter: 0.06, rough: 52, breath: 0.3, drive: 3 })],
  slam: (r) => [
    impact(r, 2, { seconds: 1.8, modes: [62, 97, 143, 228, 391], decay: 0.22, noise: 1.2, thump: 1, drive: 2.5 }),
    impact(r, 5, { seconds: 1.4, modes: [84, 131, 205, 322], decay: 0.16, noise: 1.4, thump: 0.8, thumpFrom: 130, drive: 3 }),
  ],
  clang: (r) => [
    impact(r, 7, { seconds: 3, modes: [187, 421, 683, 1117, 1693, 2511], decay: 0.7, noise: 0.5, thump: 0.2 }),
    impact(r, 9, { seconds: 2.6, modes: [263, 377, 911, 1301, 2203, 3109], decay: 0.55, noise: 0.7 }),
  ],
  knock: (r) => [impact(r, 13, { seconds: 0.4, modes: [132, 229, 417, 690], decay: 0.05, noise: 0.5, thump: 0.3 })],
  stomp: (r) => [
    impact(r, 17, { seconds: 0.7, modes: [48, 71, 118], decay: 0.11, noise: 0.5, thump: 1, thumpFrom: 110 }),
    impact(r, 19, { seconds: 0.6, modes: [55, 83, 126], decay: 0.09, noise: 0.8, thump: 0.9 }),
    impact(r, 29, { seconds: 0.65, modes: [43, 66, 101], decay: 0.12, noise: 0.6, thump: 1, thumpFrom: 130 }),
  ],
  scrape: (r) => [
    scrape(r, 3, { seconds: 2.8, modes: [640, 1470, 2380, 3720], grip: [120, 340, 90, 260] }),
    scrape(r, 4, { seconds: 2.2, modes: [910, 1980, 3150, 4600], grip: [400, 180, 520] }),
  ],
  creak: (r) => [
    scrape(r, 6, { seconds: 1.6, modes: [310, 520, 840], grip: [18, 55, 9], width: 14, attack: 0.02, release: 0.2 }),
    scrape(r, 8, { seconds: 2.3, modes: [220, 470, 1030], grip: [7, 30, 46, 11], width: 18, attack: 0.02, release: 0.3 }),
  ],
  whisper: (r) => [murmur(r, 101, 9), murmur(r, 211, 7), murmur(r, 307, 12)],
  breath: (r) => [101, 103].map((seed) => {
    const rand = seeded(seed);
    const a = resonator(r);
    const b = resonator(r);
    return take(r, 1.5, (t) => {
      const inward = t < 0.6;
      const u = inward ? t / 0.6 : (t - 0.7) / 0.8;
      if (u < 0 || u > 1) return 0;
      const n = rand() * 2 - 1;
      return (a(n, inward ? 1700 : 900, 500) + b(n, inward ? 3100 : 2100, 800) * 0.5) * Math.sin(Math.PI * u) ** 1.5 * (inward ? 0.7 : 1);
    }, 0.6);
  }),
  heart: (r) => {
    let phase = 0;
    return [take(r, 0.6, (t) => {
      const second = t > 0.24;
      const u = second ? t - 0.24 : t;
      phase += (TAU * (38 + 45 * Math.exp(-u * 28))) / r;
      return Math.tanh(Math.sin(phase) * 2.2 * Math.exp(-u / 0.07)) * (second ? 0.7 : 1);
    })];
  },
  giggle: (r) => [giggle(r, 131), giggle(r, 151)],
  riser: (r) => [riser(r, 77)],
  blow: (r) => [blow(r, 79)],
  drone: (r) => [drone(r, 201, 36.7), drone(r, 203, 46.25), drone(r, 207, 55)],
};
