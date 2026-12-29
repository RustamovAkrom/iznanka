// Monsters six to ten.
import { body, noise } from './flesh.js';
import { prim, hole, limb, person, fingers, eye, socket, teeth, hair, orb, jerk, spasm, lurch } from './anatomy.js';
import { FIRST } from './beasts_a.js';

/** 6. Two people who were never separated. */
function joined() {
  const rig = person({ thick: 0.9, seed: 61, arms: false, at: { chest: [0.13, 1.4, 0], neck: [0.2, 1.57, 0.04], head: [0.25, 1.69, 0.09], spine: [0.04, 1.18, -0.05] } });
  const extra = (name, parent, at) => { rig.bones[name] = [parent, at]; };
  // The second one grows out of the side of the first.
  extra('chestB', 'spine', [-0.19, 1.3, 0.04]);
  extra('headB', 'chestB', [-0.4, 1.42, 0.14]);
  rig.prims.push(prim('spine', [0, 1.17, -0.04], [-0.19, 1.3, 0.04], 0.11, 0.12), prim('chestB', [-0.19, 1.3, 0.04], [-0.33, 1.38, 0.1], 0.1, 0.055),
    prim('headB', [-0.4, 1.45, 0.12], [-0.43, 1.41, 0.16], 0.105, 0.085), hole('headB', [-0.45, 1.39, 0.24], [-0.41, 1.34, 0.23], 0.03, 0.036),
    hole('head', [0.2, 1.64, 0.2], [0.31, 1.66, 0.19], 0.014, 0.018));
  const arm = (key, parent, points, seed) => {
    rig.prims.push(prim(parent, rig.bones[parent][1], points[0], 0.075, 0.05));
    const hand = limb(rig, key, parent, points, [0.05, 0.033, 0.022]);
    fingers(rig, hand, points[3], [0, -1, 0.2], { seed, count: 3 + (seed % 3) });
  };
  arm('armL', 'chest', [[0.34, 1.52, 0], [0.5, 1.12, 0], [0.47, 0.72, 0.1], [0.47, 0.64, 0.13]], 1);
  arm('armB', 'chestB', [[-0.34, 1.24, 0.06], [-0.56, 0.82, 0.12], [-0.5, 0.3, 0.3], [-0.5, 0.22, 0.33]], 2);
  arm('armC', 'chestB', [[-0.26, 1.42, -0.06], [-0.5, 1.7, -0.02], [-0.3, 2.0, 0.14], [-0.26, 1.94, 0.18]], 4);
  const hand = limb(rig, 'legC', 'hips', [[-0.05, 0.95, -0.08], [-0.34, 0.6, -0.26], [-0.44, 0.1, -0.2], [-0.5, 0.03, -0.05]], [0.06, 0.04, 0.026]);
  void hand;
  const b = body({ ...rig, hollows: [socket([0.22, 1.715, 0.19], 0.032), socket([0.3, 1.72, 0.18], 0.022), socket([-0.44, 1.455, 0.22], 0.026), [0.255, 1.665, 0.2, 0.075, 0.032, 0.03]], skin: { base: 0x87685c, blotch: 0x4a1a16, vein: 0x23101f, veins: 0.9 }, lumps: 0.038, blend: 0.07, material: { wet: 0.9 } });
  eye(b, 'head', [0.22, 1.715, 0.185], 0.03, 0.007);
  eye(b, 'head', [0.3, 1.72, 0.17], 0.02, 0.004);
  eye(b, 'headB', [-0.44, 1.455, 0.215], 0.022, 0.006);
  teeth(b, 'head', [0.255, 1.668, 0.2], { width: 0.055, count: 11, length: 0.02 });
  teeth(b, 'headB', [-0.43, 1.395, 0.232], { width: 0.035, count: 8, length: 0.022 });
  hair(b, 'headB', [-0.41, 1.45, 0.13], { count: 60, length: 0.45, radius: 0.1, seed: 66 });
  return {
    group: b.group,
    animate(t) {
      const { bones } = b;
      const u = lurch(t * 1.4, 6);
      bones.hips.position.set(Math.sin(u) * 0.06, 0.98 - Math.abs(Math.sin(u * 2)) * 0.05, 0);
      bones.spine.rotation.z = Math.sin(u) * 0.12;
      bones.head.rotation.set(jerk(t, 1, 2) * 0.3, jerk(t, 2, 1.4) * 0.5, -0.2 + spasm(t, 3) * 0.3);
      // The second head pulls the other way and fights to leave.
      bones.chestB.rotation.set(spasm(t, 4, 0.3) * 0.08, 0, 0.1 + Math.sin(u * 1.7) * 0.16);
      bones.headB.rotation.set(jerk(t, 5, 6) * 0.35, jerk(t, 6, 5) * 0.5, 0.5 + jerk(t, 7, 3) * 0.5);
      bones.armB1.rotation.x = Math.sin(u) * 0.45;
      bones.armB2.rotation.x = -0.2 - Math.max(0, Math.sin(u + 1)) * 0.5;
      bones.armC1.rotation.set(spasm(t, 8, 0.7) * 0.3, 0, jerk(t, 9, 4) * 0.35);
      bones.armC2.rotation.z = jerk(t, 10, 5) * 0.4;
      bones.armL1.rotation.x = Math.sin(u + 3) * 0.25;
      bones.legL1.rotation.x = Math.sin(u) * 0.2;
      bones.legC2.rotation.x = Math.max(0, Math.sin(u * 2)) * 0.4;
    },
  };
}

/** 7. A hunched patch of night with far too many teeth. */
function grinner() {
  const rig = person({ thick: 1.15, seed: 71, neck: 0.1, head: [0.19, 0.17, 0.15], at: {
    hips: [0, 0.72, -0.1], spine: [0, 0.96, -0.16], chest: [0, 1.22, -0.08], neck: [0, 1.31, 0.08], head: [0, 1.34, 0.22],
    shL: [0.28, 1.34, -0.02], elL: [0.55, 0.82, 0.06], haL: [0.46, 0.2, 0.34], shR: [-0.28, 1.34, -0.02], elR: [-0.6, 0.9, -0.04], haR: [-0.55, 0.3, 0.28],
    hiL: [0.14, 0.7, -0.1], knL: [0.3, 0.46, 0.18], anL: [0.24, 0.07, -0.02], hiR: [-0.14, 0.7, -0.1], knR: [-0.34, 0.42, 0.12], anR: [-0.28, 0.07, -0.06] } });
  rig.prims.push(hole('head', [-0.13, 1.3, 0.39], [0, 1.235, 0.41], 0.026, 0.05), hole('head', [0, 1.235, 0.41], [0.14, 1.325, 0.37], 0.05, 0.022));
  const b = body({ ...rig, hollows: [socket([0.075, 1.42, 0.36], 0.026), socket([-0.062, 1.44, 0.36], 0.026)], skin: { base: 0x050404, blotch: 0x100a0a, vein: 0x1a0202 }, lumps: 0.05, material: { rough: 0.75, wet: 0.15, bump: 2 } });
  b.attach('head', orb(0.14, 0.05, 0.05, 'flesh'), [0, 1.25, 0.31]);
  eye(b, 'head', [0.075, 1.42, 0.355], 0.022, 0.0045);
  eye(b, 'head', [-0.062, 1.44, 0.355], 0.022, 0.0035);
  teeth(b, 'head', [0, 1.29, 0.385], { width: 0.14, height: 0.045, count: 27, length: 0.036, seed: 72 });
  teeth(b, 'jaw', [0, 1.2, 0.375], { width: 0.12, height: 0.06, count: 23, length: 0.032, down: false, seed: 74 });
  return {
    group: b.group,
    animate(t) {
      const { bones } = b;
      const breath = Math.sin(lurch(t, 7) * 2.1);
      bones.chest.rotation.set(breath * 0.06, 0, spasm(t, 1, 0.2) * 0.05);
      bones.head.rotation.set(0.05 + spasm(t, 2, 0.25) * 0.1, jerk(t, 3, 0.9) * 0.3, jerk(t, 4, 1.2) * 0.55);
      bones.armL2.rotation.x = -Math.max(0, jerk(t, 5, 3)) * 0.35;
      bones.armR1.rotation.z = -Math.max(0, jerk(t, 6, 1.6)) * 0.3;
      bones.armR3.rotation.x = spasm(t, 7, 0.6) * 0.6;
      bones.hips.position.y = 0.72 + breath * 0.02;
    },
  };
}

/** 8. Swollen, grey-blue, one arm grown so heavy that it drags. */
function drowned() {
  const rig = person({ thick: 1.2, seed: 81, neck: 0.09, at: { head: [-0.06, 1.69, 0.14], elL: [0.4, 1.02, 0], haL: [0.46, 0.34, 0.14], elR: [-0.32, 1.22, 0.02], haR: [-0.32, 0.86, 0.14] } });
  rig.prims.push(
    prim('spine', [0.03, 1.12, 0.05], [-0.01, 1.2, 0.09], 0.19, 0.17),
    prim('armL2', [0.41, 0.92, 0.02], [0.45, 0.55, 0.1], 0.125, 0.11), prim('armL3', [0.46, 0.33, 0.14], [0.48, 0.12, 0.2], 0.1, 0.06),
    prim('legL2', [0.14, 0.42, 0.05], [0.15, 0.2, 0], 0.095, 0.07),
    prim('head', [-0.13, 1.69, 0.13], [-0.11, 1.62, 0.16], 0.07, 0.05),
    hole('head', [-0.07, 1.63, 0.26], [-0.055, 1.55, 0.24], 0.032, 0.05));
  for (let i = 0; i < 26; i += 1) {
    const a = noise(i, 1, 0) * 6.28;
    const y = 0.95 + noise(i, 2, 0) * 0.65;
    const p = [Math.cos(a) * 0.15, y, Math.sin(a) * 0.14 + 0.02];
    rig.prims.push(prim(y > 1.3 ? 'chest' : 'spine', p, p, 0.018 + noise(i, 3, 0) * 0.028));
  }
  const b = body({ ...rig, hollows: [socket([-0.02, 1.73, 0.23], 0.024, 0.015), socket([-0.105, 1.715, 0.225], 0.034), [-0.063, 1.6, 0.25, 0.05, 0.07, 0.04]], skin: { base: 0x5f7370, blotch: 0x2a3338, vein: 0x10162e, veins: 1 }, lumps: 0.02, material: { rough: 0.25, wet: 1 } });
  const milk = orb(0.02, 0.017, 0.012, 'enamel');
  b.attach('head', milk, [-0.02, 1.73, 0.215]);
  eye(b, 'head', [-0.105, 1.715, 0.212], 0.028, 0);
  teeth(b, 'head', [-0.063, 1.655, 0.255], { width: 0.032, count: 6, length: 0.018 });
  hair(b, 'head', [-0.06, 1.72, 0.13], { count: 55, length: 0.55, radius: 0.11, seed: 88 });
  return {
    group: b.group,
    animate(t) {
      const { bones } = b;
      const u = lurch(t * 1.1, 8);
      bones.spine.rotation.set(0.1 + Math.sin(u * 0.8) * 0.05, 0, -0.08 + Math.sin(u * 0.5) * 0.07);
      bones.head.rotation.set(0.25 + spasm(t, 1, 0.3) * 0.18, Math.sin(u * 0.4) * 0.3, 0.45 + jerk(t, 2, 0.7) * 0.25);
      // It gags: the belly heaves and the whole body follows.
      const gag = Math.max(0, Math.sin(t * 1.9) - 0.8) * 5;
      bones.chest.rotation.x = gag * 0.22 + spasm(t, 3, 0.15) * 0.04;
      bones.neck.rotation.x = -gag * 0.35;
      bones.armL1.rotation.set(Math.sin(u * 0.6) * 0.1, 0, 0.04);
      bones.armR1.rotation.x = -gag * 0.9;
      bones.armR2.rotation.x = -gag * 1.2 + spasm(t, 4, 0.5) * 0.3;
      bones.legR2.rotation.x = Math.max(0, jerk(t, 5, 1.2)) * 0.25;
    },
  };
}

/** 9. A trunk with arms wherever there was room for one. */
function manyarms() {
  const rig = person({ thick: 0.95, seed: 91, arms: false, head: [0.085, 0.1, 0.095] });
  const spec = [[0.16, 1.52, 1, 0.55, 0.3], [-0.15, 1.55, -1, 0.75, 0.55], [0.13, 1.3, 1, 0.45, -0.2], [-0.14, 1.34, -1, 0.5, -0.35],
    [0.1, 1.12, 1, 0.35, -0.5], [-0.09, 1.66, -1, 0.3, 0.75], [0.05, 1.45, 1, 0.25, 0.95]];
  spec.forEach(([x, y, side, reach, lift], i) => {
    const root = [x, y, i % 2 ? -0.06 : 0.02];
    const mid = [x + side * reach * 0.6, y + lift * 0.45, -0.1 + noise(i, 1, 0) * 0.2];
    const end = [x + side * reach * (0.8 + noise(i, 2, 0) * 0.5), y + lift * 0.3 - 0.35, 0.15 + noise(i, 3, 0) * 0.35];
    const tip = [end[0] + side * 0.05, end[1] - 0.05, end[2] + 0.05];
    const hand = limb(rig, `a${i}_`, y > 1.35 ? 'chest' : 'spine', [root, mid, end, tip], [0.04, 0.026, 0.017]);
    fingers(rig, hand, tip, [side * 0.4, -0.7, 0.5], { seed: i + 2, count: 3 + (i % 3), length: 0.17, thick: 0.01 });
  });
  rig.prims.push(hole('head', [-0.03, 1.69, 0.19], [0.035, 1.68, 0.19], 0.022, 0.026));
  const b = body({ ...rig, hollows: [[0, 1.685, 0.19, 0.06, 0.04, 0.035], socket([0.035, 1.76, 0.17], 0.02, 0.012)], skin: { base: 0x9c8578, blotch: 0x5a2c28, vein: 0x311a33, veins: 0.7 }, lumps: 0.018, blend: 0.035, cell: 0.017 });
  teeth(b, 'head', [0.002, 1.708, 0.2], { width: 0.04, count: 9, length: 0.022 });
  teeth(b, 'jaw', [0.002, 1.66, 0.2], { width: 0.04, count: 9, length: 0.022, down: false, seed: 93 });
  return {
    group: b.group,
    animate(t) {
      const { bones } = b;
      for (let i = 0; i < 7; i += 1) {
        const u = lurch(t * (1.2 + i * 0.37), i);
        bones[`a${i}_1`].rotation.set(Math.sin(u + i) * 0.25, jerk(t, i, 2 + i * 0.4) * 0.3, jerk(t, i + 20, 1.5) * 0.2);
        bones[`a${i}_2`].rotation.x = Math.sin(u * 1.7 + i * 2) * 0.35;
        bones[`a${i}_3`].rotation.set(spasm(t, i, 0.4) * 0.7, 0, 0);
      }
      bones.head.rotation.set(jerk(t, 30, 8) * 0.2, jerk(t, 31, 6) * 0.3, jerk(t, 32, 1) * 0.6);
      bones.hips.position.y = 0.98 + Math.sin(t * 1.3) * 0.03;
    },
  };
}

/** 10. Starved to the bone, the chest split open, the head left hanging. */
function hollow() {
  const rig = person({ thick: 0.66, seed: 101, head: [0.09, 0.12, 0.1], at: { neck: [0, 1.6, -0.06], head: [0.16, 1.54, -0.02], haL: [0.33, 0.55, 0.06], haR: [-0.36, 0.58, 0.04] } });
  rig.bones.sideL = ['chest', [0.03, 1.33, 0.05]];
  rig.bones.sideR = ['chest', [-0.03, 1.33, 0.05]];
  for (const [bone, s] of [['sideL', 1], ['sideR', -1]]) {
    rig.prims.push(prim(bone, [s * 0.075, 1.5, 0.08], [s * 0.1, 1.33, 0.11], 0.06, 0.07), prim(bone, [s * 0.1, 1.33, 0.11], [s * 0.06, 1.14, 0.07], 0.07, 0.04));
  }
  rig.prims.push(hole('chest', [0, 1.47, 0.16], [0, 1.18, 0.13], 0.04, 0.055), hole('head', [0.17, 1.49, 0.09], [0.19, 1.45, 0.08], 0.02, 0.028));
  const b = body({ ...rig, hollows: [socket([0.125, 1.565, 0.08], 0.03), socket([0.2, 1.575, 0.075], 0.028)], skin: { base: 0x70665a, blotch: 0x3a2a20, vein: 0x1c1410, veins: 0.8 }, lumps: 0.017, material: { rough: 0.55, wet: 0.35 } });
  b.attach('chest', orb(0.05, 0.15, 0.035, 'flesh'), [0, 1.33, 0.04]);
  for (const [bone, s] of [['sideL', 1], ['sideR', -1]]) {
    for (let i = 0; i < 9; i += 1) {
      const tooth = orb(0.028 + noise(i, s, 1) * 0.02, 0.006, 0.006, 'enamel');
      tooth.rotation.z = -s * 0.25 + (noise(i, s, 3) - 0.5) * 0.6;
      b.attach(bone, tooth, [s * 0.028, 1.17 + i * 0.038, 0.135]);
    }
  }
  eye(b, 'head', [0.125, 1.565, 0.075], 0.028, 0.005);
  eye(b, 'head', [0.2, 1.575, 0.07], 0.026, 0);
  return {
    group: b.group,
    animate(t) {
      const { bones } = b;
      const gape = 0.5 + 0.5 * Math.sin(lurch(t, 10) * 1.6);
      bones.sideL.rotation.y = gape * 0.55 + spasm(t, 1, 0.2) * 0.2;
      bones.sideR.rotation.y = -gape * 0.4;
      bones.head.rotation.set(jerk(t, 2, 1) * 0.3, jerk(t, 3, 0.8) * 0.4, -0.5 - Math.abs(Math.sin(t * 0.9)) * 0.4 + spasm(t, 4) * 0.2);
      bones.spine.rotation.set(0.06, 0, Math.sin(t * 0.7) * 0.1 + spasm(t, 5, 0.15) * 0.06);
      bones.armL1.rotation.z = jerk(t, 6, 2) * 0.1;
      bones.armR2.rotation.x = -Math.max(0, jerk(t, 7, 1.4)) * 1.4;
      bones.armL3.rotation.x = spasm(t, 8, 0.7) * 0.7;
      bones.legL2.rotation.x = Math.max(0, spasm(t, 9, 0.25)) * 0.3;
    },
  };
}

export const BESTIARY = [...FIRST,
  { key: 'joined', name: 'Сросшиеся', kind: 'двое в одном', note: 'Две головы тянут в разные стороны.', build: joined },
  { key: 'grinner', name: 'Ухмылка', kind: 'тьма', note: 'Горбатое чёрное пятно и слишком много зубов.', build: grinner },
  { key: 'drowned', name: 'Утопленник', kind: 'раздутый', note: 'Одна рука волочится, тело давится водой.', build: drowned },
  { key: 'manyarms', name: 'Многорукий', kind: 'паук из рук', note: 'Семь рук, и каждая двигается сама.', build: manyarms },
  { key: 'hollow', name: 'Пустой', kind: 'вскрытый', note: 'Грудь раскрывается, внутри зубы.', build: hollow },
];
