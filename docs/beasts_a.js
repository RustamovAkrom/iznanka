// Monsters one to five. Each faces +z and stands on y = 0.
import { body, noise } from './flesh.js';
import { prim, hole, person, fingers, eye, socket, teeth, hair, orb, jerk, spasm, lurch } from './anatomy.js';

/** 1. A shadow with no legs, its head broken sideways. */
function whisperer() {
  const rig = person({ legs: false, thick: 0.85, head: [0.095, 0.17, 0.1], at: {
    head: [0.05, 1.75, 0.07], elL: [0.38, 1.12, 0.02], haL: [0.34, 0.55, 0.18], elR: [-0.36, 1.2, 0], haR: [-0.45, 0.66, 0.1] }, seed: 11 });
  // Where legs should be there is only something torn, hanging.
  for (let i = 0; i < 11; i += 1) {
    const bone = `tail${i % 3}`;
    const x = (noise(i, 2, 0) - 0.5) * 0.3;
    const end = 0.12 + noise(i, 4, 0) * 0.6;
    rig.bones[bone] ??= ['hips', [((i % 3) - 1) * 0.08, 0.8, 0]];
    rig.prims.push(prim(bone, [x * 0.5, 0.98, 0], [x, 0.65, (noise(i, 6, 0) - 0.5) * 0.2], 0.055, 0.028),
      prim(bone, [x, 0.65, (noise(i, 6, 0) - 0.5) * 0.2], [x * 1.6, end, (noise(i, 8, 0) - 0.5) * 0.3], 0.028, 0.004));
  }
  rig.prims.push(hole('head', [0.05, 1.71, 0.19], [0.05, 1.62, 0.17], 0.03, 0.038));
  const b = body({ ...rig, hollows: [socket([0.013, 1.78, 0.17], 0.03), socket([0.09, 1.775, 0.165], 0.022)], skin: { base: 0x0a090b, blotch: 0x17141a, vein: 0x000000 }, lumps: 0.04, material: { rough: 0.6, wet: 0.25, opacity: 0.9 } });
  eye(b, 'head', [0.013, 1.78, 0.165], 0.024, 0.006);
  eye(b, 'head', [0.09, 1.775, 0.16], 0.018, 0.004);
  hair(b, 'head', [0.05, 1.78, 0.07], { count: 130, length: 0.7, radius: 0.105 });
  return {
    group: b.group,
    animate(t) {
      const { bones } = b;
      const u = lurch(t);
      b.group.position.y = 0.12 + Math.sin(u * 1.3) * 0.07;
      bones.spine.rotation.set(0.18 + Math.sin(u * 0.9) * 0.08, 0, 0.06);
      bones.neck.rotation.z = -0.55 - Math.max(0, jerk(t, 3, 1.3)) * 0.7;
      bones.head.rotation.set(spasm(t, 1) * 0.22, jerk(t, 2, 2) * 0.35, -0.6 + spasm(t, 5) * 0.3);
      bones.armL1.rotation.set(-0.25 + jerk(t, 4, 3) * 0.12, 0, 0.12);
      bones.armL3.rotation.x = spasm(t, 7, 0.55) * 0.5;
      bones.armR1.rotation.set(Math.sin(u * 0.7) * 0.2, 0, -0.06);
      bones.armR2.rotation.x = -0.6 - Math.max(0, jerk(t, 8, 2)) * 0.9;
      for (let i = 0; i < 3; i += 1) bones[`tail${i}`].rotation.set(Math.sin(u * 1.7 + i * 2) * 0.22, 0, Math.sin(u * 1.1 + i) * 0.2);
    },
  };
}

/** 2. Too tall, too thin, one eye larger: it looks round corners on a neck that keeps going. */
function peeper() {
  const rig = person({ thick: 0.62, neck: 0.055, head: [0.15, 0.17, 0.13], at: {
    hips: [0, 1.25, 0], spine: [0, 1.48, -0.07], chest: [0, 1.74, -0.04], neck: [0, 1.93, 0.02], head: [0, 2.2, 0.14],
    shL: [0.18, 1.86, 0], elL: [0.26, 1.2, -0.04], haL: [0.27, 0.5, 0.05],
    shR: [-0.18, 1.86, 0], elR: [-0.3, 1.34, -0.03], haR: [-0.33, 0.74, 0.1],
    hiL: [0.09, 1.22, 0], knL: [0.12, 0.66, 0.06], anL: [0.13, 0.07, -0.02], hiR: [-0.09, 1.22, 0], knR: [-0.15, 0.68, 0.02], anR: [-0.12, 0.07, 0] }, seed: 23 });
  rig.prims.push(hole('head', [-0.08, 2.11, 0.29], [0.075, 2.13, 0.28], 0.013, 0.017));
  const b = body({ ...rig, hollows: [socket([0.06, 2.235, 0.27], 0.052), socket([-0.062, 2.215, 0.272], 0.028), [0, 2.115, 0.27, 0.1, 0.035, 0.035]], skin: { base: 0x8f897e, blotch: 0x55463f, vein: 0x2a1a2a, veins: 0.9 }, lumps: 0.018 });
  eye(b, 'head', [0.06, 2.235, 0.27], 0.052, 0.009);
  eye(b, 'head', [-0.062, 2.215, 0.272], 0.026, 0.004);
  teeth(b, 'head', [0, 2.135, 0.268], { width: 0.075, count: 15, length: 0.016 });
  teeth(b, 'jaw', [0, 2.1, 0.262], { width: 0.07, count: 13, length: 0.014, down: false, seed: 8 });
  return {
    group: b.group,
    animate(t) {
      const { bones } = b;
      const out = 0.5 + 0.5 * Math.sin(lurch(t, 2) * 0.8);
      bones.spine.rotation.set(0.08, 0, out * 0.22);
      bones.chest.rotation.z = out * 0.25;
      bones.neck.rotation.z = out * 0.5 + spasm(t, 2, 0.2) * 0.04;
      bones.head.position.y = 0.27 + out * 0.16;
      bones.head.rotation.set(jerk(t, 5, 1.5) * 0.15, 0, -out * 1.25 + jerk(t, 6, 2.5) * 0.25);
      bones.armL1.rotation.z = 0.05 + out * 0.15;
      bones.armR1.rotation.set(-out * 0.7, 0, -0.1);
      bones.armR3.rotation.x = spasm(t, 9, 0.6) * 0.45;
      bones.armL3.rotation.z = spasm(t, 10, 0.4) * 0.4;
    },
  };
}

/** 3. A person on all fours, belly to the ceiling, head turned right over. */
function crawler() {
  const rig = person({ thick: 0.8, seed: 31, head: [0.1, 0.13, 0.11], at: {
    hips: [0, 0.66, -0.4], spine: [0, 0.74, -0.18], chest: [0, 0.68, 0.14], neck: [0, 0.6, 0.34], head: [0, 0.44, 0.48],
    shL: [0.2, 0.62, 0.18], elL: [0.56, 0.74, 0.3], haL: [0.66, 0.07, 0.56], shR: [-0.2, 0.62, 0.18], elR: [-0.5, 0.86, 0.02], haR: [-0.58, 0.07, 0.38],
    hiL: [0.13, 0.64, -0.42], knL: [0.52, 0.94, -0.42], anL: [0.54, 0.07, -0.7], hiR: [-0.13, 0.64, -0.42], knR: [-0.46, 0.8, -0.2], anR: [-0.7, 0.07, -0.56] } });
  rig.prims.push(hole('head', [-0.045, 0.49, 0.6], [0.045, 0.49, 0.6], 0.028, 0.034));
  const b = body({ ...rig, hollows: [socket([0.045, 0.41, 0.585], 0.028), socket([-0.048, 0.402, 0.58], 0.028), [0, 0.49, 0.6, 0.065, 0.045, 0.04]], skin: { base: 0x7d6a5c, blotch: 0x3d1c18, vein: 0x1c0f22, veins: 0.8 }, lumps: 0.024, material: { wet: 0.8 } });
  // Upside down: the eyes sit below the mouth.
  eye(b, 'head', [0.045, 0.41, 0.585], 0.028, 0.007);
  eye(b, 'head', [-0.048, 0.402, 0.58], 0.028, 0.005);
  teeth(b, 'head', [0, 0.515, 0.585], { width: 0.045, count: 9, length: 0.035 });
  teeth(b, 'head', [0, 0.462, 0.59], { width: 0.045, count: 9, length: 0.03, down: false, seed: 12 });
  hair(b, 'head', [0, 0.42, 0.45], { count: 80, length: 0.4, radius: 0.1, seed: 33 });
  return {
    group: b.group,
    animate(t) {
      const { bones } = b;
      const u = lurch(t * 2.2, 3);
      // Four limbs that never agree on whose turn it is.
      [['armL', 0, 1], ['armR', 2.4, -1], ['legL', 4.1, 1], ['legR', 1.1, -1]].forEach(([key, phase, side], i) => {
        const s = Math.sin(u * (1 + i * 0.13) + phase);
        bones[`${key}1`].rotation.set(s * 0.28, 0, Math.max(0, s) * 0.3 * side);
        bones[`${key}2`].rotation.x = Math.max(0, Math.sin(u * 1.3 + phase)) * 0.45 + spasm(t, i, 0.15) * 0.2;
      });
      bones.hips.position.y = 0.66 + Math.abs(Math.sin(u)) * 0.05;
      bones.spine.rotation.z = Math.sin(u * 0.6) * 0.14;
      bones.head.rotation.set(spasm(t, 4) * 0.25, jerk(t, 7, 2) * 0.6, jerk(t, 8, 3) * 0.9);
    },
  };
}

/** 4. It hangs from the ceiling by its feet and turns, slowly, then not slowly. */
function hanger() {
  const rig = person({ thick: 0.78, seed: 41, at: { haL: [0.24, 2.32, 0.08], elL: [0.27, 1.95, 0.02], haR: [-0.4, 0.62, 0.14], elR: [-0.34, 1.08, 0],
    anL: [0.05, 0.05, 0], anR: [-0.19, 0.3, -0.12], knR: [-0.33, 0.55, 0.08] } });
  rig.prims.push(hole('head', [0, 1.69, 0.19], [0.005, 1.62, 0.18], 0.035, 0.042));
  const b = body({ ...rig, hollows: [socket([0.042, 1.765, 0.19], 0.032), socket([-0.044, 1.77, 0.19], 0.032), [0, 1.66, 0.2, 0.05, 0.065, 0.045]], skin: { base: 0x6c6258, blotch: 0x2e1d22, vein: 0x17121f, veins: 0.9 }, lumps: 0.02 });
  eye(b, 'head', [0.042, 1.765, 0.185], 0.03, 0.006);
  eye(b, 'head', [-0.044, 1.77, 0.185], 0.03, 0.006);
  teeth(b, 'head', [0, 1.71, 0.2], { width: 0.032, count: 7, length: 0.022 });
  teeth(b, 'jaw', [0, 1.615, 0.19], { width: 0.032, count: 7, length: 0.026, down: false });
  // The hair is hung from a holder that is turned over, so it falls towards the floor.
  const fall = new (b.group.constructor)();
  b.attach('head', fall, [0, 1.74, 0.07]);
  fall.rotation.z = Math.PI;
  hair({ attach: (_, object) => fall.add(object) }, 'head', [0, 0, 0], { count: 140, length: 0.85, radius: 0.1, seed: 44 });
  const flip = new (b.group.constructor)();
  b.group.rotation.z = Math.PI;
  b.group.position.y = 2.75;
  flip.add(b.group);
  return {
    group: flip,
    ceiling: true,
    animate(t) {
      const { bones } = b;
      const u = lurch(t, 4);
      flip.rotation.set(Math.sin(u * 0.8) * 0.04, Math.sin(u * 0.45) * 0.7 + spasm(t, 2, 0.15) * 0.1, Math.sin(u * 1.1) * 0.05);
      bones.head.rotation.set(-0.3 + jerk(t, 3, 1.5) * 0.3, jerk(t, 4, 0.8) * 1.6, spasm(t, 6) * 0.3);
      bones.armR1.rotation.set(Math.sin(u * 1.4) * 0.3, 0, jerk(t, 5, 4) * 0.15);
      bones.armR3.rotation.x = spasm(t, 8, 0.6) * 0.8;
      bones.armL2.rotation.z = spasm(t, 9, 0.3) * 0.25;
      bones.legR2.rotation.x = Math.max(0, jerk(t, 10, 2)) * 0.6;
    },
  };
}

/** 5. Smooth, pale, no face at all: until the head opens down the middle. */
function smooth() {
  const rig = person({ thick: 0.92, seed: 51, neck: 0.06, head: [0.11, 0.16, 0.11], at: { haL: [0.3, 0.6, 0.08], haR: [-0.34, 0.9, 0.12] } });
  rig.bones.lipL = ['head', [0.02, 1.7, 0.08]];
  rig.bones.lipR = ['head', [-0.02, 1.7, 0.08]];
  for (const [bone, s] of [['lipL', 1], ['lipR', -1]]) {
    rig.prims.push(prim(bone, [s * 0.05, 1.83, 0.11], [s * 0.06, 1.7, 0.14], 0.055, 0.062), prim(bone, [s * 0.06, 1.7, 0.14], [s * 0.035, 1.57, 0.14], 0.062, 0.032));
  }
  rig.prims.push(hole('head', [0, 1.86, 0.2], [0, 1.53, 0.19], 0.012, 0.01), hole('head', [0, 1.79, 0.19], [0, 1.6, 0.18], 0.02, 0.016));
  const b = body({ ...rig, skin: { base: 0xb9ab9d, blotch: 0x93706a, vein: 0x4a3552, veins: 0.6 }, lumps: 0.009, material: { rough: 0.35, wet: 0.7, bump: 0.6 } });
  b.attach('head', orb(0.07, 0.16, 0.035, 'flesh'), [0, 1.7, 0.095]);
  // A second ring of teeth, down in the throat.
  teeth(b, 'head', [0, 1.73, 0.135], { width: 0.035, count: 9, length: 0.04, seed: 55 });
  teeth(b, 'head', [0, 1.66, 0.135], { width: 0.035, count: 9, length: 0.04, down: false, seed: 56 });
  for (const [bone, s] of [['lipL', 1], ['lipR', -1]]) {
    for (let i = 0; i < 14; i += 1) {
      const y = 1.575 + i * 0.02;
      const tooth = orb(0.035 + noise(i, s, 0) * 0.035, 0.006, 0.006, 'enamel');
      tooth.rotation.z = (noise(i, s, 2) - 0.5) * 0.9;
      b.attach(bone, tooth, [s * 0.014, y, 0.168]);
    }
  }
  return {
    group: b.group,
    animate(t) {
      const { bones } = b;
      const open = Math.max(0, Math.sin(lurch(t, 5) * 0.9) - 0.2) + Math.abs(spasm(t, 1, 0.2)) * 0.25;
      bones.lipL.rotation.y = open * 0.95;
      bones.lipR.rotation.y = -open * 0.8;
      bones.head.rotation.set(-open * 0.25, jerk(t, 2, 1) * 0.3, jerk(t, 3, 1.7) * 0.45);
      bones.neck.rotation.z = -jerk(t, 3, 1.7) * 0.15;
      bones.chest.rotation.set(Math.sin(t * 5.3) * 0.025, 0, spasm(t, 4, 0.2) * 0.07);
      bones.armL1.rotation.set(spasm(t, 6) * 0.15, 0, 0.08 + open * 0.3);
      bones.armR2.rotation.x = -0.5 - Math.max(0, jerk(t, 7, 3)) * 1.1;
      bones.armR3.rotation.y = jerk(t, 8, 9) * 0.6;
    },
  };
}

export const FIRST = [
  { key: 'whisperer', name: 'Шептун', kind: 'астральная тень', note: 'Без ног, голова сломана набок. Парит, дёргает шеей.', build: whisperer },
  { key: 'peeper', name: 'Подглядчик', kind: 'наблюдатель', note: 'Выглядывает из-за угла, шея всё тянется.', build: peeper },
  { key: 'crawler', name: 'Ползун', kind: 'вывернутый', note: 'На четвереньках брюхом вверх, голова перевёрнута.', build: crawler },
  { key: 'hanger', name: 'Висельник', kind: 'потолочный', note: 'Свисает с потолка и медленно поворачивается к тебе.', build: hanger },
  { key: 'smooth', name: 'Гладкий', kind: 'безликий', note: 'Лица нет, пока голова не раскрывается пополам.', build: smooth },
];

export { fingers };
