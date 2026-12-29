// The low one and the high one: a skinned thing on all fours, a patient on the ceiling.
import { body, noise } from './flesh.js';
import { prim, hole, person, fingers, eye, socket, teeth, hair, orb, rope, growth, trousers, band, strike } from './anatomy.js';

/** 3. Once a man in jeans. The top of the skull is gone and the tongue is as long as he is. */
function crawler() {
  const rig = person({ thick: 1.02, seed: 31, head: [0.1, 0.11, 0.12], at: {
    hips: [0, 0.6, -0.42], spine: [0, 0.68, -0.18], chest: [0, 0.68, 0.12], neck: [0, 0.66, 0.34], head: [0, 0.62, 0.52],
    shL: [0.22, 0.7, 0.14], elL: [0.52, 0.5, 0.22], haL: [0.5, 0.08, 0.52], shR: [-0.22, 0.7, 0.14], elR: [-0.52, 0.52, 0.18], haR: [-0.52, 0.08, 0.46],
    hiL: [0.14, 0.58, -0.44], knL: [0.42, 0.56, -0.18], anL: [0.4, 0.08, -0.54], hiR: [-0.14, 0.58, -0.44], knR: [-0.42, 0.56, -0.2], anR: [-0.42, 0.08, -0.58] } });
  // The brain: folds heaped where the crown should be.
  for (let i = 0; i < 46; i += 1) {
    const a = noise(i, 1, 0) * 6.28;
    const r = noise(i, 2, 0) * 0.085;
    const p = [Math.cos(a) * r, 0.705 + noise(i, 3, 0) * 0.035 - r * 0.2, 0.49 + Math.sin(a) * r];
    rig.prims.push(prim('head', p, [p[0] + 0.025, p[1], p[2] + 0.015], 0.02));
  }
  // Shoulders like a fighting dog.
  rig.prims.push(prim('chest', [0.11, 0.78, 0.1], [0.19, 0.74, 0.14], 0.11, 0.08), prim('chest', [-0.11, 0.78, 0.1], [-0.19, 0.74, 0.14], 0.11, 0.08));
  rig.prims.push(hole('head', [-0.04, 0.575, 0.66], [0.04, 0.575, 0.66], 0.024, 0.024));
  const b = body({ ...rig, clothes: [trousers(0x1b2433, 0.7)],
    wounds: [[0, 0.72, 0.5, 0.15], [0.1, 0.76, 0.05, 0.28], [-0.2, 0.7, 0.2, 0.22], [0.5, 0.3, 0.4, 0.3], [-0.5, 0.35, 0.3, 0.2]],
    skin: { base: 0x8a5a4c, blotch: 0x52140f, vein: 0x1d0a1c, veins: 0.9 }, lumps: 0.012, material: { rough: 0.3, wet: 1 } });
  const tongueRig = { bones: { root: [null, [0, 0.56, 0.58]] }, prims: [] };
  rope(tongueRig, 'tongue', 'root', [[0, 0.56, 0.58], [0.02, 0.5, 0.67], [0.05, 0.42, 0.73], [0.04, 0.33, 0.76], [-0.02, 0.26, 0.8]], 0.028, 0.008);
  const tongue = growth(b, 'jaw', tongueRig, { skin: { base: 0x8a2a2c, blotch: 0x4a0a10, vein: 0x200820, veins: 0.6 }, cell: 0.008, blend: 0.015, lumps: 0.005, material: { rough: 0.18, wet: 1 } });
  teeth(b, 'head', [0, 0.6, 0.635], { width: 0.055, height: 0.012, count: 13, length: 0.032 });
  teeth(b, 'jaw', [0, 0.545, 0.62], { width: 0.05, height: 0.012, count: 11, length: 0.028, down: false, seed: 12 });
  // Claws.
  for (const [bone, x, z] of [['armL3', 0.5, 0.56], ['armR3', -0.52, 0.5]]) {
    for (let f = -1; f <= 1; f += 1) {
      const claw = orb(0.012, 0.012, 0.085, 'enamel');
      claw.rotation.x = 0.55;
      b.attach(bone, claw, [x + f * 0.035, 0.035, z + 0.07]);
    }
  }
  return {
    group: b.group,
    animate(t, { walk = 0, dist = 0, attack = 0 }) {
      const { bones } = b;
      const hit = strike(attack);
      const phase = dist * 4.2;
      // Diagonal pairs, like a lizard: the spine swings from side to side.
      [['armL', 0], ['legR', 0.35], ['armR', Math.PI], ['legL', Math.PI + 0.35]].forEach(([key, lag]) => {
        const s = Math.sin(phase + lag);
        const lift = Math.max(0, Math.cos(phase + lag));
        bones[`${key}1`].rotation.set(-s * 0.55 * walk, 0, lift * 0.22 * walk * (key.endsWith('L') ? 1 : -1));
        bones[`${key}2`].rotation.x = -lift * 0.5 * walk;
      });
      bones.spine.rotation.y = Math.sin(phase) * 0.16 * walk;
      bones.chest.rotation.y = Math.sin(phase - 0.8) * 0.14 * walk;
      // It crouches, then leaps with the front limbs spread.
      const leap = Math.max(0, hit);
      bones.hips.position.set(0, 0.6 + Math.min(0, hit) * 0.25 + leap * 0.55, -0.42 + leap * 0.35);
      bones.hips.rotation.x = -leap * 0.45;
      bones.armL1.rotation.x -= leap * 1.3;
      bones.armR1.rotation.x -= leap * 1.3;
      bones.head.rotation.set(-walk * 0.1 - leap * 0.2, Math.sin(t * 0.7) * 0.5 * (1 - walk) * (1 - leap), 0);
      bones.jaw.rotation.x = 0.18 + leap * 0.75;
      // The tongue tastes the air, and whips out when it strikes.
      for (let i = 0; i < 4; i += 1) {
        const bone = tongue.bones[`tongue${i}`];
        bone.rotation.set(Math.sin(t * 2.1 - i * 0.9) * 0.28 - leap * 0.5, Math.sin(t * 1.4 - i * 1.1) * 0.35 * (1 - leap), 0);
        bone.scale.setScalar(i ? 1 : 1 + leap * 0.5);
      }
    },
  };
}

/** 4. Still in the straitjacket, walking the ceiling on the arm that tore free and on its feet. */
function hanger() {
  const rig = person({ thick: 0.9, seed: 41, at: { haL: [-0.1, 1.2, 0.17], elL: [0.27, 1.2, 0.08], haR: [-0.42, 2.45, 0.1], elR: [-0.36, 2.0, 0.02],
    anL: [0.06, 0.05, 0], anR: [-0.19, 0.22, -0.1], knR: [-0.31, 0.55, 0.08] } });
  rig.prims.push(prim('armR2', [-0.37, 1.95, 0.03], [-0.41, 2.35, 0.09], 0.075, 0.035), prim('chest', [-0.16, 1.56, 0], [-0.3, 1.72, 0.01], 0.11, 0.07),
    hole('jaw', [0, 1.66, 0.19], [0.005, 1.59, 0.18], 0.028, 0.036));
  const b = body({ ...rig, hollows: [socket([0.042, 1.745, 0.185], 0.028), socket([-0.044, 1.75, 0.185], 0.028)],
    clothes: [band(1.0, 1.58, 0xaea690, 0.24, 0.1), trousers(0x8a8878, 1.02),
      ...[1.12, 1.3, 1.46].map((y) => ({ color: 0x3a2a18, holes: 0, on: (x, v) => Math.abs(v - y) < 0.022 && Math.abs(x) < 0.22 }))],
    wounds: [[-0.36, 2.05, 0.05, 0.4], [-0.22, 1.66, 0.04, 0.16]],
    skin: { base: 0x8d7d72, blotch: 0x4e2630, vein: 0x22132c, veins: 0.9 }, lumps: 0.012 });
  eye(b, 'head', [0.042, 1.745, 0.185], 0.028, 0.005);
  eye(b, 'head', [-0.044, 1.75, 0.185], 0.028, 0.005);
  teeth(b, 'head', [0, 1.69, 0.195], { width: 0.032, count: 7, length: 0.016 });
  teeth(b, 'jaw', [0, 1.6, 0.185], { width: 0.032, count: 7, length: 0.02, down: false });
  const fall = new (b.group.constructor)();
  b.attach('head', fall, [0, 1.74, 0.07]);
  fall.rotation.z = Math.PI;
  hair({ attach: (_, object) => fall.add(object) }, 'head', [0, 0, 0], { count: 130, length: 0.75, radius: 0.1, seed: 44 });
  const flip = new (b.group.constructor)();
  b.group.rotation.z = Math.PI;
  b.group.position.y = 2.75;
  flip.add(b.group);
  return {
    group: flip,
    ceiling: true,
    animate(t, { walk = 0, dist = 0, attack = 0 }) {
      const { bones } = b;
      const hit = strike(attack);
      const phase = dist * 2.8;
      // One hook of an arm reaches, grips and hauls; the rest of the body swings behind it.
      const reach = Math.sin(phase);
      flip.rotation.set(Math.sin(phase - 1) * 0.12 * walk, Math.sin(t * 0.4) * 0.35 * (1 - walk), Math.sin(phase * 0.5) * 0.09 * walk + Math.sin(t * 1.1) * 0.02);
      bones.armR1.rotation.set(-reach * 0.55 * walk, 0, -Math.max(0, Math.cos(phase)) * 0.25 * walk);
      ['legL', 'legR'].forEach((key, i) => {
        bones[`${key}1`].rotation.x = Math.sin(phase * 0.5 + i * Math.PI) * 0.3 * walk;
        bones[`${key}2`].rotation.x = Math.max(0, Math.sin(phase * 0.5 + i * 3)) * 0.35 * walk;
      });
      // The attack: it lets itself down, jerking to a stop face to face with you.
      const drop = Math.max(0, hit);
      flip.position.y = -drop * 0.75 - Math.sin(drop * 9) * 0.04;
      bones.head.rotation.set(-0.35 - drop * 0.5, Math.sin(t * 0.5) * 0.7 * (1 - drop), Math.PI * 0.0);
      bones.jaw.rotation.x = 0.1 + drop * 0.8;
      bones.armR1.rotation.z -= drop * 2.3;
    },
  };
}

export const TWO = [
  { key: 'crawler', name: 'Ползун', kind: 'освежёванный, с открытым мозгом', note: 'Бегает рывками, как ящерица, и замирает. Прыгает, выбрасывая язык.',
    damage: 35, attack: 'Прыжок и удар языком', cry: 'рвущийся визг', from: 'below',
    pace: (t) => ((t % 3.2) < 1.3 ? 2.6 : 0), build: crawler },
  { key: 'hanger', name: 'Висельник', kind: 'потолочный в смирительной рубашке', note: 'Перебирается по потолку на одной разросшейся руке.',
    damage: 30, attack: 'Падает лицом к лицу', cry: 'два голоса разом', from: 'above', pace: () => 0.55, build: hanger },
];

export { fingers };
