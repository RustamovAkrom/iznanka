// An original score for every level. Each entry is a short loop read step by step.
// Numbers are semitones above the root, arrays are chords, null is a rest.
const _ = null;

export const SCORES = [
  // Yellow rooms: a music box that lost a few teeth.
  { root: 392, step: 0.62, wave: 'sine', over: 4.02, attack: 0.005, length: 2.6, gain: 0.05, drift: 18,
    seq: [0, _, 7, 3, _, _, 5, _, 3, _, _, _, -2, _, _, _] },
  // Pools: a slow choir far away.
  { root: 220, step: 4.8, wave: 'sine', over: 2, attack: 1.8, length: 6.5, gain: 0.03, drift: 7, vibrato: 4.6,
    seq: [[0, 7, 16], [-3, 4, 12], [5, 9, 16], [-5, 2, 11]] },
  // Parking: low brass and a metal tick.
  { root: 55, step: 1.5, wave: 'sawtooth', over: 1.01, attack: 0.5, length: 3.2, gain: 0.035, drift: 4, cutoff: 420,
    seq: [0, _, _, _, 1, _, _, _, 0, _, _, _, -4, _, _, _] },
  // Heating: a machine that almost keeps time.
  { root: 65, step: 0.34, wave: 'square', over: 1.5, attack: 0.004, length: 0.3, gain: 0.05, drift: 3, cutoff: 700,
    seq: [0, 0, _, 0, _, _, 6, _, 0, 0, _, 0, _, 1, _, _] },
  // Office: hold music, tape running slow.
  { root: 262, step: 0.5, wave: 'triangle', over: 2, attack: 0.02, length: 1.4, gain: 0.038, drift: 30, cutoff: 1500,
    seq: [[0, 4, 11], _, 7, 9, _, 11, [-3, 0, 7], _, 4, 2, _, _, [-7, -3, 4], _, 0, _, [-5, -1, 5], _, _, _] },
  // Hotel: a waltz from an empty ballroom.
  { root: 196, step: 0.58, wave: 'triangle', over: 3.01, attack: 0.01, length: 1.7, gain: 0.042, drift: 12, cutoff: 1800,
    seq: [-12, [3, 7], [3, 7], -17, [3, 7], [3, 7], -16, [3, 8], [3, 8], -17, [2, 5], [2, 5]] },
  // Lights out: glass bowed in the dark.
  { root: 587, step: 3.4, wave: 'sine', over: 1.006, attack: 1.4, length: 5, gain: 0.018, drift: 25,
    seq: [0, _, 1, _, _, -6, _, _] },
  // Playroom: a counting song that gets one number wrong.
  { root: 523, step: 0.42, wave: 'square', over: 2, attack: 0.005, length: 0.5, gain: 0.018, drift: 9, cutoff: 2400,
    seq: [0, 0, 7, 7, 9, 9, 7, _, 5, 5, 4, 4, 2, 2, 1, _, _, _, _, _] },
  // Suburb: somebody's lullaby through a window.
  { root: 294, step: 0.85, wave: 'sine', over: 2, attack: 0.08, length: 2.4, gain: 0.04, drift: 14, cutoff: 900,
    seq: [7, 3, _, 7, 3, _, 7, 10, 8, 5, _, _, 5, 2, _, _] },
  // Field: a bright pad with one note that does not belong.
  { root: 147, step: 3.6, wave: 'triangle', over: 2, attack: 1.2, length: 5.5, gain: 0.032, drift: 5,
    seq: [[0, 7, 12, 16], [5, 9, 12, 17], [0, 7, 14, 16], [5, 9, 13, 17]] },
  // Showroom 1990: a warm sales-floor tune, sagging.
  { root: 175, step: 0.55, wave: 'sawtooth', over: 1.008, attack: 0.04, length: 1.5, gain: 0.022, drift: 38, cutoff: 1100, vibrato: 2.2,
    seq: [[0, 4, 7, 11], _, _, 12, 11, _, 7, _, [-2, 2, 5, 9], _, _, 9, 7, _, 4, _, [-4, 0, 3, 7], _, _, _, _, _] },
  // Library: a slow clavichord under the dust.
  { root: 247, step: 0.7, wave: 'sawtooth', over: 2.003, attack: 0.004, length: 1.6, gain: 0.02, drift: 16, cutoff: 1300,
    seq: [-12, 0, 3, 7, 3, _, -14, -2, 3, 5, 3, _, _, _] },
  // Toy town: a wind-up march.
  { root: 440, step: 0.28, wave: 'square', over: 3, attack: 0.003, length: 0.22, gain: 0.016, drift: 6, cutoff: 3000,
    seq: [0, _, 4, _, 7, 7, 4, _, 5, _, 9, _, 7, _, _, _, 2, 2, 5, _, 4, _, _, _] },
  // Laundry: the drums turn in five.
  { root: 98, step: 0.45, wave: 'triangle', over: 2.01, attack: 0.02, length: 0.7, gain: 0.05, drift: 8, cutoff: 900,
    seq: [0, 7, 12, 7, 10, 0, 7, 12, 7, 15] },
  // School: a recorder learning, never finishing the tune.
  { root: 587, step: 0.52, wave: 'sine', over: 2, attack: 0.04, length: 0.6, gain: 0.032, drift: 40, vibrato: 5,
    seq: [4, 2, 0, 2, 4, 4, 4, _, 2, 2, 2, _, 4, 7, _, _, _, _] },
  // Greenhouse: drops of a marimba.
  { root: 330, step: 0.39, wave: 'sine', over: 3.93, attack: 0.003, length: 0.55, gain: 0.05, drift: 5,
    seq: [0, _, 7, _, _, 9, 4, _, _, 12, _, 7, _, _, 2, _, _] },
  // Manor: a minor sarabande on strings.
  { root: 147, step: 1.3, wave: 'sawtooth', over: 1.005, attack: 0.35, length: 2.4, gain: 0.02, drift: 9, cutoff: 800, vibrato: 5.2,
    seq: [[0, 7, 15], [0, 7, 15], [-2, 5, 14], [-4, 3, 12], [-5, 2, 11], _] },
  // Metro: the announcement jingle that never gets to the words.
  { root: 466, step: 0.36, wave: 'triangle', over: 2, attack: 0.01, length: 1.8, gain: 0.04, drift: 3,
    seq: [7, 4, 0, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _] },
  // Night water park: a bright synth heard under water.
  { root: 131, step: 0.24, wave: 'sawtooth', over: 1.012, attack: 0.01, length: 0.5, gain: 0.022, drift: 20, cutoff: 650,
    seq: [0, 7, 12, 16, 12, 7, -3, 4, 9, 12, 9, 4, -7, 0, 5, 9, 5, 0] },
  // Cinema: the organ before a film that does not start.
  { root: 175, step: 2.6, wave: 'square', over: 2, attack: 0.5, length: 3.4, gain: 0.012, drift: 4, cutoff: 1200, vibrato: 6,
    seq: [[0, 4, 7], [1, 5, 8], [0, 4, 7], [-1, 3, 6], _] },
  // Hospital: a monitor, and a hum that answers it.
  { root: 880, step: 1.05, wave: 'sine', over: 1.001, attack: 0.002, length: 0.14, gain: 0.03, drift: 1,
    seq: [0, 0, 0, 0, 0, 0, _, 0, 0, -12] },
  // Dead mall: closing-time muzak, forgetting itself.
  { root: 208, step: 0.62, wave: 'triangle', over: 2.004, attack: 0.03, length: 1.8, gain: 0.032, drift: 46, cutoff: 1000, vibrato: 1.4,
    seq: [[0, 4, 9], _, 11, 12, _, _, [-5, 0, 4], _, 9, 7, _, _, _, [-7, -3, 2], _, _, _, _, _, _] },
  // The institute: a calm test tone, repeating.
  { root: 330, step: 1.4, wave: 'sine', over: 2, attack: 0.02, length: 1.1, gain: 0.02, drift: 2,
    seq: [0, _, _, 7, _, _, _, _, 0, _, _, _] },
  // The test sector: the same tone, gone wrong.
  { root: 165, step: 0.9, wave: 'sawtooth', over: 1.01, attack: 0.05, length: 1.6, gain: 0.02, drift: 30, cutoff: 700,
    seq: [0, _, 1, _, _, 6, _, _, -5, _, _, _] },
  // Her room: the music box from the first rooms, whole at last.
  { root: 392, step: 0.62, wave: 'sine', over: 4.02, attack: 0.005, length: 3, gain: 0.05, drift: 4,
    seq: [0, 4, 7, 4, 5, 4, 2, _, 0, 4, 7, 12, 11, 7, 9, _] },
];

export function createScore(ctx, index, outputs) {
  const score = SCORES[index];
  let step = 0;
  let next = ctx.currentTime + 1;

  function voice(semitone, when) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(score.gain, when + score.attack);
    g.gain.exponentialRampToValueAtTime(0.0001, when + score.length);
    let tail = g;
    if (score.cutoff) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = score.cutoff;
      g.connect(f);
      tail = f;
    }
    outputs.forEach((out) => tail.connect(out));
    const drift = (Math.random() - 0.5) * score.drift;
    for (const ratio of [1, score.over]) {
      const o = ctx.createOscillator();
      o.type = ratio === 1 ? score.wave : 'sine';
      o.frequency.value = score.root * ratio * 2 ** (semitone / 12);
      o.detune.value = drift;
      if (score.vibrato) {
        const lfo = ctx.createOscillator();
        const depth = ctx.createGain();
        lfo.frequency.value = score.vibrato;
        depth.gain.value = 9;
        lfo.connect(depth).connect(o.detune);
        lfo.start(when);
        lfo.stop(when + score.length);
      }
      o.connect(g);
      o.start(when);
      o.stop(when + score.length);
    }
  }

  /** Call often; schedules whatever falls due in the next moment. `presence` sours the tune. */
  return function tick(presence) {
    if (next < ctx.currentTime) next = ctx.currentTime + 0.05;
    while (next < ctx.currentTime + 0.3) {
      const cell = score.seq[step % score.seq.length];
      if (cell !== null) {
        for (const semitone of [cell].flat()) voice(semitone, next);
        if (Math.random() < presence * 0.12) voice([cell].flat()[0] + 6, next + score.step / 2);
      }
      step += 1;
      next += score.step * (1 + presence * 0.12 * Math.random());
    }
  };
}
