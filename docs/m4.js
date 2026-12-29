// The one whose chest became a mouth, and the fisherman who came back.
import { body, noise } from './flesh.js';
import { prim, hole, person, eye, socket, teeth, hair, orb, band, trousers, growthEye, stride, strike } from './anatomy.js';

/** 7. A big man in a hoodie. The face is small and dead now; the mouth that matters is his belly. */
function grinner() {
  const rig = person({ thick: 1.3, seed: 71, neck: 0.075, head: [0.09, 0.11, 0.1], at: {
    hips: [0, 0.82, -0.14], spine: [0, 1.05, -0.14], chest: [0, 1.3, -0.04], neck: [0, 1.5, 0.08], head: [0.08, 1.6, 0.16],
    shL: [0.34, 1.42, 0], elL: [0.6, 0.94, 0.08], haL: [0.55, 0.36, 0.3], shR: [-0.34, 1.42, 0], elR: [-0.62, 0.96, 0.02], haR: [-0.58, 0.38, 0.26],
    hiL: [0.17, 0.8, -0.14], knL: [0.28, 0.46, 0.08], anL: [0.26, 0.07, -0.08], hiR: [-0.17, 0.8, -0.14], knR: [-0.3, 0.45, 0.04], anR: [-0.28, 0.07, -0.1] } });
  // The two lips of the belly, each on its own hinge: upper on the chest, lower on the hips.
  rig.bones.upper = ['chest', [0, 1.22, 0.04]];
  rig.bones.lower = ['spine', [0, 0.98, 0.02]];
  rig.prims.push(prim('upper', [-0.16, 1.24, 0.08], [0, 1.27, 0.17], 0.09, 0.085), prim('upper', [0, 1.27, 0.17], [0.16, 1.24, 0.08], 0.085, 0.09),
    prim('lower', [-0.15, 0.95, 0.08], [0, 0.9, 0.16], 0.085, 0.08), prim('lower', [0, 0.9, 0.16], [0.15, 0.95, 0.08], 0.08, 0.085),
    hole('spine', [-0.17, 1.09, 0.2], [0.17, 1.09, 0.2], 0.065, 0.065), hole('spine', [-0.09, 1.09, 0.11], [0.09, 1.09, 0.11], 0.07, 0.07));
  const b = body({ ...rig, hollows: [socket([0.052, 1.625, 0.255], 0.022), socket([0.112, 1.625, 0.25], 0.022)],
    clothes: [{ color: 0x232a26, holes: 0.12, on: (x, y, z) => y > 1.2 && y < 1.55 && Math.abs(x) < 0.55 && !(z > 0.08 && y < 1.32 && Math.abs(x) < 0.2) }, trousers(0x2a241c, 0.9)],
    wounds: [[0, 1.09, 0.16, 0.27], [-0.34, 1.46, 0, 0.16], [0.08, 1.56, 0.2, 0.07]],
    skin: { base: 0x8c7568, blotch: 0x55201c, vein: 0x26101c, veins: 0.9 }, lumps: 0.022, material: { wet: 0.7 } });
  eye(b, 'head', [0.052, 1.625, 0.255], 0.022, 0);
  eye(b, 'head', [0.112, 1.625, 0.25], 0.022, 0);
  b.attach('spine', orb(0.13, 0.055, 0.02, 'dark'), [0, 1.09, 0.055]);
  // Down the gullet, more rows, each smaller than the last.
  for (const [z, width, seed] of [[0.14, 0.11, 75], [0.085, 0.075, 76]]) {
    teeth(b, 'spine', [0, 1.14, z], { width, height: -0.01, count: 11, length: 0.035, seed });
    teeth(b, 'spine', [0, 1.04, z], { width, height: -0.01, count: 10, length: 0.035, down: false, seed: seed + 9 });
  }
  teeth(b, 'upper', [0, 1.195, 0.225], { width: 0.14, height: -0.02, count: 15, length: 0.06, seed: 72 });
  teeth(b, 'lower', [0, 0.975, 0.215], { width: 0.13, height: -0.02, count: 13, length: 0.055, down: false, seed: 74 });
  growthEye(b, 'chest', [-0.22, 1.5, 0.1], 0.038);
  return {
    group: b.group,
    animate(t, { walk = 0, dist = 0, attack = 0 }) {
      const { bones } = b;
      const hit = strike(attack);
      const phase = dist * 2.1;
      // A gorilla's gait: both fists down together, then the legs swung through between them.
      const arms = Math.sin(phase);
      bones.armL1.rotation.set(-arms * 0.6 * walk, 0, 0.05);
      bones.armR1.rotation.set(-arms * 0.6 * walk, 0, -0.05);
      bones.armL2.rotation.x = bones.armR2.rotation.x = -Math.max(0, Math.cos(phase)) * 0.55 * walk;
      stride(bones, phase + Math.PI, { swing: 0.35 * walk, knee: 0.6 * walk, lag: -Math.PI });
      bones.hips.position.y = 0.82 + Math.abs(Math.sin(phase)) * 0.09 * walk;
      bones.spine.rotation.x = Math.max(0, Math.cos(phase)) * 0.18 * walk;
      // The belly breathes, and when it strikes it opens as wide as a man.
      const open = attack > 0 ? Math.max(0, hit) : Math.max(0, Math.sin(t * 1.5)) * 0.2;
      bones.upper.rotation.x = -open * 0.85;
      bones.lower.rotation.x = open * 0.95;
      bones.chest.rotation.x = -open * 0.3;
      bones.head.rotation.set(0.3 + Math.sin(t * 0.9) * 0.08, 0, -0.45 + Math.sin(t * 0.6) * 0.12);
      if (attack > 0) {
        bones.armL1.rotation.set(-Math.max(0, hit) * 0.9, 0, 0.1 + Math.max(0, hit) * 0.9);
        bones.armR1.rotation.set(-Math.max(0, hit) * 0.9, 0, -0.1 - Math.max(0, hit) * 0.9);
      }
    },
  };
}

/** 8. A fisherman in his waders. One arm is now a club of swollen flesh and barnacles. */
function drowned() {
  const rig = person({ thick: 1.18, seed: 81, neck: 0.085, at: { head: [-0.06, 1.7, 0.13], elL: [0.42, 1.04, 0], haL: [0.5, 0.42, 0.14], elR: [-0.32, 1.22, 0.02], haR: [-0.32, 0.86, 0.14] } });
  rig.prims.push(prim('spine', [0.03, 1.12, 0.05], [-0.01, 1.2, 0.08], 0.17, 0.155),
    prim('armL1', [0.28, 1.45, 0], [0.4, 1.12, 0], 0.11, 0.1), prim('armL2', [0.43, 0.98, 0.02], [0.49, 0.58, 0.1], 0.13, 0.17),
    prim('armL2', [0.49, 0.58, 0.1], [0.51, 0.34, 0.16], 0.17, 0.11),
    hole('jaw', [-0.075, 1.64, 0.25], [-0.055, 1.56, 0.23], 0.028, 0.044));
  for (let i = 0; i < 34; i += 1) {
    const a = noise(i, 1, 0) * 6.28;
    const u = noise(i, 2, 0);
    const p = [0.4 + u * 0.11 + Math.cos(a) * 0.13, 1.0 - u * 0.62, 0.08 + Math.sin(a) * 0.13];
    rig.prims.push(prim('armL2', p, p, 0.02 + noise(i, 3, 0) * 0.028));
  }
  const b = body({ ...rig, hollows: [socket([-0.02, 1.73, 0.225], 0.022, 0.014), socket([-0.105, 1.718, 0.22], 0.03)],
    clothes: [{ color: 0x3a3a16, holes: 0.1, on: (x, y) => y > 0.1 && y < 1.3 && x < 0.26 && x > -0.26 },
      { color: 0x14242c, holes: 0.3, on: (x, y) => y >= 1.3 && y < 1.55 && x < 0.2 }],
    wounds: [[0.45, 0.7, 0.1, 0.4], [-0.08, 1.62, 0.22, 0.06]],
    skin: { base: 0x6d827c, blotch: 0x343c48, vein: 0x121a36, veins: 1 }, lumps: 0.015, material: { rough: 0.22, wet: 1 } });
  b.attach('head', orb(0.019, 0.016, 0.012, 'enamel'), [-0.02, 1.73, 0.21]);
  eye(b, 'head', [-0.105, 1.718, 0.22], 0.03, 0);
  teeth(b, 'head', [-0.065, 1.66, 0.248], { width: 0.03, count: 6, length: 0.016 });
  hair(b, 'head', [-0.06, 1.73, 0.12], { count: 60, length: 0.45, radius: 0.108, seed: 88 });
  for (let i = 0; i < 16; i += 1) {
    const a = noise(i, 5, 0) * 3.1;
    const u = noise(i, 6, 0);
    b.attach('armL2', orb(0.022, 0.016, 0.022, 'enamel'), [0.49 + Math.cos(a) * 0.15, 0.75 - u * 0.4, 0.12 + Math.sin(a) * 0.14]);
  }
  return {
    group: b.group,
    animate(t, { walk = 0, dist = 0, attack = 0 }) {
      const { bones } = b;
      const hit = strike(attack);
      const phase = dist * 2.2;
      // Step, then heave the dead weight of the arm up alongside.
      const step = Math.sin(phase);
      stride(bones, phase, { swing: 0.3 * walk, knee: 0.45 * walk });
      bones.hips.position.y = 0.98 - Math.max(0, -step) * 0.07 * walk;
      bones.spine.rotation.set(0.12 * walk + Math.max(0, hit) * 0.55, -hit * 0.35, -0.12 - step * 0.13 * walk - Math.min(0, hit) * 0.5);
      bones.head.rotation.set(0.2 + Math.sin(t * 0.7) * 0.1, Math.sin(t * 0.4) * 0.3, 0.42);
      // The club trails behind on the floor until it is swung over the top.
      bones.armL1.rotation.set(Math.max(0, step) * 0.45 * walk - Math.max(0, -hit) * 6 - Math.max(0, hit) * 1.5, 0, 0.03);
      bones.armL2.rotation.x = -Math.max(0, -step) * 0.2 * walk;
      bones.armR1.rotation.x = -step * 0.3 * walk - Math.max(0, hit) * 0.6;
      const gag = Math.max(0, Math.sin(t * 1.7) - 0.75) * 4;
      bones.chest.rotation.x = gag * 0.16;
      bones.neck.rotation.x = -gag * 0.22;
      bones.jaw.rotation.x = 0.12 + gag * 0.4 + Math.max(0, hit) * 0.7;
    },
  };
}

export const FOUR = [
  { key: 'grinner', name: 'Чрево', kind: 'здоровяк с пастью в животе', note: 'Идёт по-горильи на кулаках. Живот раскрывается зубастой пастью.',
    damage: 50, attack: 'Обхватывает и кусает животом', cry: 'хохот, переходящий в рёв', from: 'front',
    pace: (t) => 0.5 + Math.max(0, Math.sin(t * 2.1)) * 1.3, build: grinner },
  { key: 'drowned', name: 'Утопленник', kind: 'рыбак с разбухшей рукой', note: 'Делает шаг и подтягивает тяжёлую руку-дубину по полу.',
    damage: 55, attack: 'Удар дубиной сверху', cry: 'бульканье и крик из воды', from: 'below',
    pace: (t) => Math.max(0, Math.sin(t * 2.2)) * 0.9, build: drowned },
];
