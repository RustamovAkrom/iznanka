// The one that walks on its arms, and the soldier who was opened.
import { body, noise } from './flesh.js';
import { prim, hole, limb, person, fingers, eye, socket, teeth, hair, orb, rope, band, trousers, growthEye, growth, strike } from './anatomy.js';

/** 9. A woman's torso carried off the ground by four long arms; her own legs just hang. */
function manyarms() {
  const rig = person({ thick: 0.95, seed: 91, arms: false, head: [0.085, 0.1, 0.095], at: {
    hips: [0, 1.02, -0.08], knL: [0.1, 0.58, -0.12], anL: [0.09, 0.2, -0.22], knR: [-0.11, 0.6, -0.05], anR: [-0.1, 0.24, -0.12] } });
  // Four to walk on.
  const walkers = [['w0', 0.17, 1.5, 0.08, 0.86, 1.62, 0.42], ['w1', -0.17, 1.5, 0.08, -0.9, 1.56, 0.36],
    ['w2', 0.12, 1.28, -0.1, 0.76, 1.34, -0.55], ['w3', -0.12, 1.28, -0.1, -0.72, 1.42, -0.6]];
  for (const [name, x, y, z, ex, ey, ez] of walkers) {
    const hand = limb(rig, name, y > 1.35 ? 'chest' : 'spine', [[x, y, z], [ex, ey, ez * 0.6], [ex * 1.08, 0.07, ez], [ex * 1.14, 0.03, ez + 0.1]], [0.05, 0.034, 0.024]);
    fingers(rig, hand, [ex * 1.08, 0.07, ez], [Math.sign(ex) * 0.8, -0.1, 0.5], { seed: x * 30 + y, count: 4, length: 0.16, thick: 0.012 });
  }
  // Two smaller ones, to take hold with.
  for (const [name, side] of [['g0', 1], ['g1', -1]]) {
    const hand = limb(rig, name, 'chest', [[side * 0.1, 1.38, 0.1], [side * 0.3, 1.16, 0.3], [side * 0.14, 1.26, 0.52], [side * 0.1, 1.24, 0.6]], [0.034, 0.024, 0.017]);
    fingers(rig, hand, [side * 0.14, 1.26, 0.52], [-side * 0.3, -0.2, 0.9], { seed: side + 5, count: 5, length: 0.15, thick: 0.009 });
  }
  rig.prims.push(hole('jaw', [-0.022, 1.66, 0.19], [0.028, 1.66, 0.19], 0.018, 0.022));
  const b = body({ ...rig, cell: 0.017, blend: 0.035, hollows: [socket([-0.04, 1.755, 0.172], 0.024), socket([0.04, 1.755, 0.172], 0.024)],
    clothes: [band(1.05, 1.48, 0x6a2830, 0.2, 0.2), trousers(0x2e2a36, 1.08)],
    wounds: [[0.18, 1.5, 0.06, 0.13], [-0.18, 1.5, 0.06, 0.13], [0.13, 1.28, -0.08, 0.11], [-0.13, 1.28, -0.08, 0.11]],
    skin: { base: 0xb09a8c, blotch: 0x6a3a34, vein: 0x3a1c40, veins: 0.8 }, lumps: 0.008 });
  eye(b, 'head', [-0.04, 1.755, 0.172], 0.024, 0.005);
  eye(b, 'head', [0.04, 1.755, 0.172], 0.024, 0.005);
  teeth(b, 'head', [0.002, 1.69, 0.19], { width: 0.03, count: 8, length: 0.018 });
  teeth(b, 'jaw', [0.002, 1.635, 0.188], { width: 0.03, count: 8, length: 0.018, down: false, seed: 93 });
  hair(b, 'head', [0, 1.76, 0.07], { count: 150, length: 0.55, radius: 0.092, seed: 95 });
  return {
    group: b.group,
    animate(t, { walk = 0, dist = 0, attack = 0 }) {
      const { bones } = b;
      const hit = strike(attack);
      const phase = dist * 4;
      // A spider's order: one arm lifts while three hold.
      ['w0', 'w3', 'w1', 'w2'].forEach((name, i) => {
        const s = Math.sin(phase + (i * Math.PI) / 2);
        const lift = Math.max(0, Math.cos(phase + (i * Math.PI) / 2)) ** 2;
        const side = name === 'w0' || name === 'w2' ? 1 : -1;
        bones[`${name}1`].rotation.set(-s * 0.32 * walk, 0, lift * 0.4 * walk * side);
        bones[`${name}2`].rotation.z = -lift * 0.25 * walk * side;
      });
      const rear = Math.max(0, hit);
      // To attack she rears up and throws the front pair wide.
      bones.hips.position.set(0, 1.02 + Math.sin(phase * 2) * 0.025 * walk + Math.sin(t * 1.1) * 0.015 + rear * 0.22, -0.08 + rear * 0.3);
      bones.hips.rotation.x = -rear * 0.35;
      bones.w01.rotation.z += rear * 1.2;
      bones.w11.rotation.z -= rear * 1.2;
      for (const [name, side] of [['g0', 1], ['g1', -1]]) {
        bones[`${name}1`].rotation.set(-rear * 0.7, side * (Math.min(0, hit) * 2 + Math.sin(t * 1.7 + side) * 0.14), 0);
        bones[`${name}2`].rotation.x = Math.sin(t * 2.3 + side * 2) * 0.2 - rear * 0.3;
      }
      ['legL', 'legR'].forEach((key, i) => { bones[`${key}1`].rotation.x = Math.sin(phase * 0.5 + i) * 0.14 * walk + Math.sin(t * 0.8 + i) * 0.05; });
      // The head stays level, whatever the body does.
      bones.head.rotation.set(rear * 0.3, Math.sin(t * 0.45) * 0.3 * (1 - rear), Math.sin(t * 0.3) * 0.5 * (1 - rear));
      bones.jaw.rotation.x = 0.06 + rear * 0.9;
    },
  };
}

/** 10. A soldier in what is left of his uniform. The ribs have learnt to open. */
function hollow() {
  const rig = person({ thick: 0.95, seed: 101, head: [0.095, 0.115, 0.1], at: { neck: [0, 1.6, -0.04], head: [0.13, 1.57, -0.01], haL: [0.33, 0.6, 0.06], haR: [-0.36, 0.62, 0.04] } });
  rig.prims.push(hole('chest', [0, 1.47, 0.17], [0, 1.18, 0.14], 0.045, 0.062), hole('jaw', [0.135, 1.51, 0.1], [0.16, 1.48, 0.09], 0.018, 0.026));
  const b = body({ ...rig, hollows: [socket([0.095, 1.595, 0.085], 0.027), socket([0.172, 1.6, 0.08], 0.027)],
    clothes: [{ color: 0x3c4230, holes: 0.14, on: (x, y, z) => y > 1.0 && y < 1.55 && !(z > 0.02 && Math.abs(x) < 0.15 && y > 1.12) }, trousers(0x33382a, 1.04),
      band(0.03, 0.2, 0x14100c, 0.4, 0)],
    wounds: [[0, 1.33, 0.12, 0.22], [0.13, 1.63, 0.05, 0.08]],
    skin: { base: 0x8a8070, blotch: 0x4a342a, vein: 0x201418, veins: 0.9 }, lumps: 0.011, material: { rough: 0.5, wet: 0.45 } });
  b.attach('chest', orb(0.06, 0.16, 0.035, 'flesh'), [0, 1.33, 0.04]);
  const raw = { base: 0x7a3a30, blotch: 0x45100c, vein: 0x201418, veins: 1 };
  const [left, right] = [['sideL', 1], ['sideR', -1]].map(([name, s]) => {
    const prims = [prim(name, [s * 0.09, 1.5, 0.1], [s * 0.11, 1.33, 0.13], 0.045, 0.055), prim(name, [s * 0.11, 1.33, 0.13], [s * 0.072, 1.15, 0.1], 0.055, 0.03)];
    // The ribs themselves stand out as hooks once it opens.
    for (let i = 0; i < 4; i += 1) {
      const y = 1.45 - i * 0.075;
      prims.push(prim(name, [s * 0.09, y, 0.15], [s * 0.035, y - 0.015, 0.23], 0.015, 0.006));
    }
    const door = growth(b, 'chest', { bones: { [name]: [null, [s * 0.1, 1.33, 0.08]] }, prims, wounds: [[s * 0.04, 1.33, 0.16, 0.14]] },
      { skin: raw, cell: 0.011, blend: 0.025, lumps: 0.01, material: { rough: 0.3, wet: 1 } });
    for (let i = 0; i < 10; i += 1) {
      const tooth = orb(0.022 + noise(i, s, 1) * 0.02, 0.0055, 0.0055, 'enamel');
      tooth.rotation.z = -s * 0.25 + (noise(i, s, 3) - 0.5) * 0.5;
      door.attach(name, tooth, [s * 0.035, 1.17 + i * 0.034, 0.165]);
    }
    return door;
  });
  const gutRig = { bones: {}, prims: [] };
  gutRig.bones.root = [null, [0, 1.28, 0.06]];
  rope(gutRig, 'gut', 'root', [[0, 1.28, 0.06], [0.01, 1.24, 0.14], [0, 1.18, 0.19], [-0.02, 1.08, 0.2]], 0.028, 0.012);
  const gut = growth(b, 'chest', gutRig, { skin: raw, cell: 0.008, blend: 0.015, lumps: 0.006, material: { rough: 0.2, wet: 1 } });
  eye(b, 'head', [0.095, 1.595, 0.085], 0.027, 0.005);
  eye(b, 'head', [0.172, 1.6, 0.08], 0.027, 0);
  // Dog tags on their chain.
  b.attach('chest', orb(0.018, 0.028, 0.004, 'enamel'), [0.13, 1.32, 0.2]);
  return {
    group: b.group,
    animate(t, { walk = 0, dist = 0, attack = 0 }) {
      const { bones } = b;
      const hit = strike(attack);
      const phase = dist * 2.8;
      // Drunk on its feet: it pitches forward and catches itself, again and again.
      const fall = ((phase / (Math.PI * 2)) % 1 + 1) % 1;
      const tip = walk * (fall < 0.75 ? (fall / 0.75) ** 2 : 1 - (fall - 0.75) * 4);
      bones.hips.position.set(Math.sin(phase * 0.5) * 0.09 * walk, 0.98 - tip * 0.07, 0);
      bones.spine.rotation.set(tip * 0.42 - Math.max(0, hit) * 0.3, 0, Math.sin(phase * 0.5) * 0.14 * walk);
      ['legL', 'legR'].forEach((key, i) => {
        const s = Math.sin(phase + i * Math.PI);
        bones[`${key}1`].rotation.set(-s * 0.45 * walk - tip * 0.2, 0, (i ? -1 : 1) * 0.04);
        bones[`${key}2`].rotation.x = Math.max(0, Math.cos(phase + i * Math.PI)) * 0.8 * walk + tip * 0.3;
      });
      bones.armL1.rotation.set(-tip * 0.5 - Math.max(0, hit) * 1.2, 0, 0.1 + Math.max(0, hit) * 0.6);
      bones.armR1.rotation.set(-tip * 0.2 - Math.max(0, hit) * 1.2, 0, -0.1 - Math.max(0, hit) * 0.6);
      bones.head.rotation.set(tip * 0.4 - 0.1, Math.sin(t * 0.5) * 0.25, -0.5 - Math.sin(t * 0.7) * 0.25 + Math.sin(phase * 0.5) * 0.3 * walk);
      const open = attack > 0 ? Math.max(0, hit) : Math.max(0, Math.sin(t * 1.1) - 0.3) * 0.45;
      left.holder.rotation.y = open * 1.5;
      right.holder.rotation.y = -open * 1.4;
      // What lives inside reaches out for you.
      for (let i = 0; i < 3; i += 1) {
        gut.bones[`gut${i}`].rotation.set(Math.sin(t * 2 - i) * 0.25 - open * 0.55, Math.sin(t * 1.3 - i * 1.4) * 0.35, 0);
        gut.bones[`gut${i}`].scale.setScalar(i ? 1 : 1 + open * 0.8);
      }
      bones.jaw.rotation.x = 0.1 + open * 0.6;
    },
  };
}

export const FIVE = [
  { key: 'manyarms', name: 'Многорукая', kind: 'женщина-паук', note: 'Ходит на четырёх руках, свои ноги висят. Встаёт на дыбы и хватает.',
    damage: 35, attack: 'Хватает шестью руками', cry: 'треск и пронзительный визг', from: 'front', pace: () => 1.2, build: manyarms },
  { key: 'hollow', name: 'Пустой', kind: 'солдат со вскрытой грудью', note: 'Шатается и падает вперёд. Рёбра раскрываются, изнутри тянется отросток.',
    damage: 60, attack: 'Втягивает в грудную клетку', cry: 'хрип мёртвых лёгких', from: 'front',
    pace: (t) => 0.3 + Math.max(0, Math.sin(t * 1.9)) * 1.1, build: hollow },
];
