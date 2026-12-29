// The bud-headed man in a suit, and the couple who grew together.
import { body, noise } from './flesh.js';
import { prim, hole, limb, person, fingers, eye, socket, teeth, hair, orb, rope, growth, band, trousers, growthEye, stride, strike } from './anatomy.js';

/** 5. Suit trousers, a clean shirt, and where the face was, a bud of three petals. */
function smooth() {
  const rig = person({ thick: 1.0, seed: 51, neck: 0.062, head: [0.085, 0.09, 0.085], at: { head: [0, 1.7, 0.06], haL: [0.33, 0.7, 0.08], haR: [-0.34, 0.72, 0.1] } });
  delete rig.bones.jaw;
  rig.prims = rig.prims.filter((p) => p.bone !== 'jaw');
  // Three petals, each a thick tongue of scalp and face on its own hinge.
  const petals = [['petal0', 0, 1], ['petal1', -0.87, -0.5], ['petal2', 0.87, -0.5]];
  rig.prims.push(hole('head', [0, 1.74, 0.16], [0, 1.74, 0.3], 0.024, 0.02));
  const b = body({ ...rig, cell: 0.016, blend: 0.03,
    clothes: [band(1.0, 1.58, 0xc9c4b6, 0.45, 0.1), trousers(0x15161a, 1.02)],
    wounds: [[0, 1.74, 0.2, 0.13], [0, 1.6, 0.08, 0.1], [0.33, 0.75, 0.08, 0.14]],
    skin: { base: 0xb09486, blotch: 0x8a5a54, vein: 0x472c52, veins: 0.7 }, lumps: 0.007, material: { rough: 0.35, wet: 0.7, bump: 0.7 } });
  b.attach('head', orb(0.026, 0.026, 0.012, 'dark'), [0, 1.74, 0.105]);
  const skin = { base: 0xa87c70, blotch: 0x8a3a34, vein: 0x472c52, veins: 0.8 };
  const bud = petals.map(([name, x, y]) => {
    const part = growth(b, 'head', {
      bones: { [name]: [null, [x * 0.045, 1.74 + y * 0.045, 0.09]] },
      prims: [prim(name, [x * 0.055, 1.74 + y * 0.055, 0.09], [x * 0.07, 1.74 + y * 0.07, 0.17], 0.042, 0.036),
        prim(name, [x * 0.07, 1.74 + y * 0.07, 0.17], [x * 0.024, 1.74 + y * 0.024, 0.28], 0.036, 0.006)],
      wounds: [[x * 0.02, 1.74 + y * 0.02, 0.18, 0.1]],
    }, { skin, cell: 0.008, blend: 0.02, lumps: 0.006, material: { rough: 0.3, wet: 1 } });
    // Rows of hooked teeth down the inside of each petal.
    for (let i = 0; i < 9; i += 1) {
      for (const side of [-1, 1]) {
        const u = i / 8;
        const tooth = orb(0.0042, 0.0042, 0.018 - u * 0.008, 'enamel');
        tooth.rotation.set(y * 0.9, -x * 0.9, 0);
        const inward = 0.022 + 0.008 * Math.sin(u * 3);
        const wide = side * 0.022 * (1 - u * 0.8);
        part.attach(name, tooth, [x * inward - y * wide, 1.74 + y * inward + x * wide, 0.11 + u * 0.15]);
      }
    }
    return { part, x, y };
  });
  return {
    group: b.group,
    animate(t, { walk = 0, dist = 0, attack = 0 }) {
      const { bones } = b;
      const hit = strike(attack);
      const phase = dist * 3.4;
      // A shop dummy's walk: stiff, even, the arms not swinging at all.
      stride(bones, phase, { swing: 0.45 * walk, knee: 0.55 * walk });
      bones.hips.position.y = 0.98 + Math.abs(Math.cos(phase)) * 0.025 * walk;
      bones.spine.rotation.set(Math.max(0, hit) * 0.45, 0, 0);
      const open = attack > 0 ? Math.max(0, hit) * 1.7 : Math.max(0, Math.sin(t * 0.6) - 0.55) * 1.2;
      for (const { part, x, y } of bud) {
        part.holder.rotation.set(-y * open, x * open, 0);
        part.holder.scale.setScalar(1 + Math.max(0, hit) * 0.35);
      }
      bones.head.rotation.set(0, Math.sin(t * 0.3) * 0.45 * (1 - walk), Math.sin(t * 0.23) * 0.35 * (1 - walk));
      bones.armL1.rotation.set(-Math.max(0, hit) * 1.4, 0, 0.05);
      bones.armR1.rotation.set(-Math.max(0, hit) * 1.4, 0, -0.05);
    },
  };
}

/** 6. A man and a woman, caught mid-change into one. */
function joined() {
  const rig = person({ thick: 1.0, seed: 61, arms: false, at: { chest: [0.12, 1.4, 0], neck: [0.19, 1.57, 0.04], head: [0.23, 1.7, 0.09], spine: [0.04, 1.18, -0.05] } });
  const extra = (name, parent, at) => { rig.bones[name] = [parent, at]; };
  extra('chestB', 'spine', [-0.2, 1.3, 0.03]);
  extra('headB', 'chestB', [-0.38, 1.47, 0.14]);
  rig.prims.push(prim('spine', [0, 1.17, -0.04], [-0.2, 1.3, 0.03], 0.12, 0.13), prim('chestB', [-0.2, 1.3, 0.03], [-0.31, 1.4, 0.1], 0.11, 0.055),
    prim('headB', [-0.38, 1.52, 0.13], [-0.39, 1.47, 0.16], 0.095, 0.078), hole('headB', [-0.4, 1.45, 0.24], [-0.38, 1.41, 0.23], 0.024, 0.03));
  const arm = (key, parent, points, seed, thick = 1) => {
    rig.prims.push(prim(parent, rig.bones[parent][1], points[0], 0.08 * thick, 0.055 * thick));
    const hand = limb(rig, key, parent, points, [0.055 * thick, 0.036 * thick, 0.024 * thick]);
    fingers(rig, hand, points[3], [0, -1, 0.2], { seed, count: 4, thick: 0.013 * thick });
  };
  // One arm has outgrown the pair of them.
  arm('armL', 'chest', [[0.34, 1.52, 0], [0.55, 1.08, 0], [0.5, 0.52, 0.16], [0.5, 0.4, 0.2]], 1, 1.75);
  arm('armB', 'chestB', [[-0.34, 1.26, 0.06], [-0.52, 0.94, 0.1], [-0.46, 0.66, 0.28], [-0.46, 0.58, 0.31]], 2, 0.85);
  arm('armC', 'chestB', [[-0.26, 1.42, -0.06], [-0.46, 1.68, -0.02], [-0.3, 1.94, 0.14], [-0.27, 1.89, 0.18]], 4, 0.65);
  const b = body({ ...rig, hollows: [socket([0.205, 1.72, 0.185], 0.028), socket([0.27, 1.722, 0.178], 0.028), socket([-0.42, 1.515, 0.215], 0.026), socket([-0.355, 1.52, 0.215], 0.026)],
    clothes: [{ color: 0x5a1f1c, holes: 0.2, on: (x, y) => x < -0.13 && y > 1.0 && y < 1.42 }, band(1.0, 1.45, 0x7a7466, 0.3, 0.3), trousers(0x20242e, 1.04)],
    wounds: [[-0.08, 1.36, 0.1, 0.2], [0.34, 1.5, 0.02, 0.2], [-0.3, 1.42, 0.02, 0.13], [0.5, 0.5, 0.15, 0.2]],
    skin: { base: 0x9c7a6a, blotch: 0x682a22, vein: 0x2c1228, veins: 0.9 }, lumps: 0.018, material: { wet: 0.75 } });
  eye(b, 'head', [0.205, 1.72, 0.185], 0.028, 0.005);
  eye(b, 'head', [0.27, 1.722, 0.178], 0.028, 0.004);
  eye(b, 'headB', [-0.42, 1.515, 0.215], 0.026, 0.005);
  eye(b, 'headB', [-0.355, 1.52, 0.215], 0.026, 0.005);
  growthEye(b, 'chest', [0.33, 1.58, 0.07], 0.035);
  teeth(b, 'head', [0.232, 1.665, 0.19], { width: 0.036, count: 8, length: 0.014 });
  teeth(b, 'headB', [-0.39, 1.462, 0.228], { width: 0.028, count: 7, length: 0.016 });
  hair(b, 'headB', [-0.39, 1.53, 0.13], { count: 110, length: 0.5, radius: 0.095, seed: 66 });
  hair(b, 'head', [0.23, 1.73, 0.08], { count: 45, length: 0.12, radius: 0.098, seed: 67 });
  return {
    group: b.group,
    animate(t, { walk = 0, dist = 0, attack = 0 }) {
      const { bones } = b;
      const hit = strike(attack);
      const phase = dist * 2.4;
      // One leg steps, the other is dragged after it, and the big arm serves as a third.
      const step = Math.sin(phase);
      bones.legR1.rotation.x = -step * 0.6 * walk;
      bones.legR2.rotation.x = Math.max(0, Math.cos(phase)) * 1.1 * walk;
      bones.legL1.rotation.set(Math.max(0, -step) * 0.25 * walk, 0, 0.12 * walk);
      bones.hips.position.set(Math.sin(phase) * 0.07 * walk, 0.98 - Math.max(0, step) * 0.09 * walk, 0);
      bones.spine.rotation.set(walk * 0.22 + Math.max(0, hit) * 0.35, -hit * 0.4, -0.08 * walk * (1 - step));
      bones.head.rotation.set(Math.sin(t * 0.8) * 0.12, Math.sin(t * 0.55) * 0.4, -0.18);
      // The woman looks the other way, and weeps with her whole neck.
      bones.headB.rotation.set(0.15 + Math.sin(t * 1.3) * 0.18, -0.5 + Math.sin(t * 0.9) * 0.35, 0.35 + Math.sin(t * 0.7) * 0.2);
      bones.armL1.rotation.set(-walk * (0.3 + step * 0.4) - hit * 2.4, 0, 0.12 + Math.max(0, -hit) * 1.5);
      bones.armL2.rotation.x = -0.2 - Math.max(0, hit) * 0.3;
      bones.armB1.rotation.x = -walk * 0.35 - Math.max(0, hit) * 1.5 + Math.sin(t * 1.9) * 0.12;
      bones.armC1.rotation.set(-Math.max(0, hit), 0, Math.sin(t * 1.2) * 0.22);
      bones.jaw.rotation.x = 0.05 + Math.max(0, hit) * 0.6;
    },
  };
}

export const THREE_ = [
  { key: 'smooth', name: 'Гладкий', kind: 'человек-бутон', note: 'Идёт ровно, как манекен. Голова раскрывается тремя зубастыми лепестками.',
    damage: 45, attack: 'Заглатывает лепестками', cry: 'мокрый вой с хлопком', from: 'front', pace: () => 0.75, build: smooth },
  { key: 'joined', name: 'Сросшиеся', kind: 'двое, ставшие одним', note: 'Шагает одной ногой и тащит другую, опираясь на огромную руку.',
    damage: 40, attack: 'Удар гигантской рукой сверху', cry: 'мужской рёв и женский плач', from: 'side',
    pace: (t) => Math.max(0, Math.sin(t * 2.2)) * 1.3, build: joined },
];
