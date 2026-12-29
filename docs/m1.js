// The Orderly's two: a dead woman who drifts, and a clerk whose neck kept growing.
import { body, noise } from './flesh.js';
import { prim, hole, person, eye, socket, teeth, hair, band, trousers, blade, growthEye, stride, strike } from './anatomy.js';

/** 1. A woman in what was a hospital gown. One forearm has become a blade of bone. */
function whisperer() {
  const rig = person({ thick: 0.82, seed: 11, head: [0.095, 0.13, 0.1], at: { head: [0.04, 1.73, 0.07], haL: [0.31, 0.66, 0.1], haR: [-0.34, 0.74, 0.12] } });
  // The gown: a torn bell of cloth from the hips almost to the floor.
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    const low = 0.22 + noise(i, 2, 0) * 0.3;
    rig.prims.push(prim('hips', [Math.cos(a) * 0.09, 1.0, Math.sin(a) * 0.07], [Math.cos(a) * 0.2, low, Math.sin(a) * 0.17], 0.06, 0.022));
  }
  rig.prims.push(prim('armR2', [-0.32, 1.15, -0.01], [-0.34, 0.8, 0.1], 0.052, 0.02), hole('jaw', [0.04, 1.69, 0.18], [0.045, 1.6, 0.17], 0.025, 0.03));
  const b = body({ ...rig, hollows: [socket([0.008, 1.755, 0.165], 0.028), socket([0.078, 1.755, 0.16], 0.028)],
    clothes: [band(0.1, 1.52, 0x8d9a8c, 0.24, 0.14)], wounds: [[-0.33, 0.98, 0.04, 0.17], [0.07, 1.68, 0.15, 0.06], [-0.06, 1.3, 0.12, 0.09]],
    skin: { base: 0x9aa09a, blotch: 0x4a4650, vein: 0x1b1a30, veins: 1 }, lumps: 0.012, material: { rough: 0.5, wet: 0.45 } });
  eye(b, 'head', [0.008, 1.755, 0.165], 0.028, 0.006);
  eye(b, 'head', [0.078, 1.755, 0.16], 0.028, 0);
  teeth(b, 'head', [0.042, 1.675, 0.17], { width: 0.028, count: 6, length: 0.012 });
  hair(b, 'head', [0.04, 1.76, 0.07], { count: 190, length: 0.85, radius: 0.1 });
  blade(b, 'armR3', [-0.34, 0.76, 0.12], { length: 0.55, width: 0.038, bend: 0.14 });
  return {
    group: b.group,
    animate(t, { walk = 0, dist = 0, attack = 0 }) {
      const { bones } = b;
      const hit = strike(attack);
      // It does not walk: it slides, leaning after its own head, the feet trailing.
      b.group.position.y = 0.06 + Math.sin(t * 1.4) * 0.025;
      bones.spine.rotation.set(0.1 + walk * 0.28 + hit * 0.3, -hit * 0.5, Math.sin(t * 0.8) * 0.05);
      bones.head.rotation.set(-walk * 0.2, Math.sin(t * 0.37) * 0.3, -0.5 + Math.sin(t * 0.6) * 0.1 + attack * 0.5);
      bones.neck.rotation.z = -0.2;
      ['legL', 'legR'].forEach((key, i) => {
        bones[`${key}1`].rotation.x = walk * 0.35 + Math.sin(dist * 2 + i * 2) * 0.06;
        bones[`${key}2`].rotation.x = walk * 0.4;
      });
      bones.armL1.rotation.set(-walk * 0.2 - hit * 0.9, 0, 0.1 + Math.sin(t * 0.9) * 0.05);
      // The blade goes up behind the shoulder, then comes across.
      bones.armR1.rotation.set(0.25 * walk - hit * 1.9, 0, -0.14 - Math.max(0, -hit) * 3.5);
      bones.armR2.rotation.x = -0.25 - Math.max(0, -hit) * 2 + Math.max(0, hit) * 0.2;
    },
  };
}

/** 2. A clerk in shirt and tie. One eye and the neck have left the rest of him behind. */
function peeper() {
  const rig = person({ thick: 0.78, neck: 0.055, seed: 23, head: [0.11, 0.135, 0.11], at: {
    hips: [0, 1.14, 0], spine: [0, 1.36, -0.05], chest: [0, 1.6, -0.02], neck: [0, 1.78, 0.02], head: [0, 2.0, 0.1],
    shL: [0.2, 1.72, 0], elL: [0.29, 1.2, -0.04], haL: [0.3, 0.66, 0.05], shR: [-0.22, 1.72, 0], elR: [-0.33, 1.26, -0.03], haR: [-0.35, 0.8, 0.1],
    hiL: [0.1, 1.11, 0], knL: [0.13, 0.6, 0.06], anL: [0.14, 0.07, -0.02], hiR: [-0.1, 1.11, 0], knR: [-0.15, 0.62, 0.02], anR: [-0.13, 0.07, 0] } });
  // The swelling that carries the second eye, up over the left of the skull and down the shoulder.
  rig.prims.push(prim('head', [0.07, 2.05, 0.11], [0.1, 2.02, 0.12], 0.082, 0.07), prim('neck', [0.04, 1.84, 0.07], [0.07, 1.93, 0.1], 0.05, 0.038),
    prim('chest', [0.19, 1.72, 0.02], [0.23, 1.68, 0.03], 0.095, 0.07), hole('jaw', [-0.035, 1.94, 0.22], [0.02, 1.935, 0.215], 0.016, 0.018));
  const b = body({ ...rig, hollows: [socket([-0.045, 2.03, 0.205], 0.026), socket([0.085, 2.04, 0.19], 0.045, 0.03)],
    clothes: [{ color: 0x2a0d0a, holes: 0, on: (x, y, z) => Math.abs(x) < 0.028 && y > 1.2 && y < 1.73 && z > 0.02 }, band(1.16, 1.74, 0xb4ab94, 0.3, 0.16), trousers(0x1c1b1f, 1.18)],
    wounds: [[0.11, 2.07, 0.14, 0.11], [0.22, 1.72, 0.06, 0.13], [0.06, 1.88, 0.1, 0.07]],
    skin: { base: 0xa08878, blotch: 0x6a4034, vein: 0x3a1a36, veins: 0.8 }, lumps: 0.012 });
  eye(b, 'head', [-0.045, 2.03, 0.205], 0.026, 0.005);
  growthEye(b, 'head', [0.085, 2.04, 0.18], 0.042);
  growthEye(b, 'chest', [0.23, 1.7, 0.09], 0.028);
  teeth(b, 'head', [-0.008, 1.955, 0.215], { width: 0.042, count: 9, length: 0.012 });
  teeth(b, 'jaw', [-0.008, 1.915, 0.212], { width: 0.04, count: 8, length: 0.011, down: false, seed: 8 });
  hair(b, 'head', [-0.02, 2.04, 0.08], { count: 45, length: 0.14, radius: 0.11, seed: 25 });
  return {
    group: b.group,
    animate(t, { walk = 0, dist = 0, attack = 0 }) {
      const { bones } = b;
      const hit = strike(attack);
      const phase = dist * 2.6;
      // Long careful stilt steps; standing still, it cranes to one side.
      stride(bones, phase, { swing: 0.42 * walk, knee: 1.5 * walk });
      const lean = (1 - walk) * (0.5 + 0.5 * Math.sin(t * 0.55));
      bones.hips.position.y = 1.14 + Math.abs(Math.sin(phase)) * 0.05 * walk;
      bones.spine.rotation.set(0.06 + walk * 0.1, 0, lean * 0.18);
      bones.neck.rotation.set(Math.max(0, hit) * 0.9 - 0.1 * walk, 0, lean * 0.45 + Math.sin(phase) * 0.06 * walk);
      // The strike of a snake: the neck draws in, then shoots out.
      bones.head.position.set(0, 0.22 + lean * 0.14 + Math.max(0, hit) * 0.3 + Math.min(0, hit) * 0.2, 0.08 + hit * 0.45);
      bones.head.rotation.set(Math.sin(t * 0.9) * 0.08 - hit * 0.5, 0, -lean * 0.95);
      bones.armL1.rotation.set(Math.sin(phase) * 0.25 * walk, 0, 0.06 + lean * 0.12);
      bones.armR1.rotation.set(-Math.sin(phase) * 0.25 * walk - lean * 0.5, 0, -0.08);
      bones.armR2.rotation.x = -lean * 0.5;
      bones.jaw.rotation.x = attack > 0 ? Math.max(0, hit) * 0.9 : 0.04;
    },
  };
}

export const ONE = [
  { key: 'whisperer', name: 'Шептун', kind: 'мёртвая пациентка', note: 'Скользит по полу в рваной сорочке. Рубит костяным клинком.',
    damage: 25, attack: 'Удар клинком сбоку', cry: 'захлёбывающийся шёпот', from: 'side', pace: () => 0.8, build: whisperer },
  { key: 'peeper', name: 'Подглядчик', kind: 'клерк с мутацией', note: 'Шагает как на ходулях, замирая. Голова выстреливает на шее.',
    damage: 30, attack: 'Бросок головой, как у змеи', cry: 'щелчки и визг', from: 'front',
    pace: (t) => (Math.sin(t * 1.3) > -0.25 ? 0.9 : 0), build: peeper },
];
