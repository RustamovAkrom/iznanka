// Building blocks for the bestiary: a skeleton to vary, and the hard parts (eyes, teeth, hair).
import * as THREE from 'three';
import { body, noise } from './flesh.js';

export const prim = (bone, a, b, r1, r2 = r1) => ({ bone, a, b, r1, r2 });
export const hole = (bone, a, b, r1, r2 = r1) => ({ bone, a, b, r1, r2, hole: true });
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** A limb of three bones with swollen joints. Names are key + 1, 2, 3. */
export function limb(rig, key, parent, [root, mid, end, tip], [r0, r1, r2]) {
  const [a, b, c] = [`${key}1`, `${key}2`, `${key}3`];
  rig.bones[a] = [parent, root];
  rig.bones[b] = [a, mid];
  rig.bones[c] = [b, end];
  rig.prims.push(
    prim(a, root, lerp(root, mid, 0.45), r0, r1 * 0.75), prim(a, lerp(root, mid, 0.45), mid, r1 * 0.75, r1),
    prim(b, mid, lerp(mid, end, 0.35), r1, r1 * 0.95), prim(b, lerp(mid, end, 0.35), end, r1 * 0.95, r2),
    prim(c, end, tip, r2, r2 * 0.9));
  return c;
}

/** Fingers of unequal length, each with a knuckle that bends the wrong way now and then. */
export function fingers(rig, bone, at, dir, { count = 4, length = 0.2, thick = 0.014, spread = 0.04, seed = 1 } = {}) {
  for (let f = 0; f < count; f += 1) {
    const off = (f - (count - 1) / 2) * spread;
    const long = length * (0.65 + noise(f * 3.1, seed, 0) * 0.8);
    const knuckle = [at[0] + dir[0] * long * 0.5 + off, at[1] + dir[1] * long * 0.5, at[2] + dir[2] * long * 0.5 + (f % 2) * 0.015];
    const tip = [knuckle[0] + dir[0] * long * 0.4 + off * 0.8, knuckle[1] + dir[1] * long * 0.5, knuckle[2] + dir[2] * long * 0.2 + 0.05];
    rig.prims.push(prim(bone, at, knuckle, thick * 1.2, thick), prim(bone, knuckle, tip, thick, 0.003));
  }
}

/** A starved person to be distorted. `at` overrides any joint. */
export function person({ at = {}, thick = 1, arms = true, legs = true, neck = 0.05, head = [0.1, 0.13, 0.11], seed = 1 } = {}) {
  const j = {
    hips: [0, 0.98, 0], spine: [0, 1.18, -0.05], chest: [0, 1.42, -0.02], neck: [0, 1.6, 0.03], head: [0, 1.73, 0.08],
    shL: [0.2, 1.54, 0], elL: [0.29, 1.14, -0.04], haL: [0.32, 0.72, 0.06],
    shR: [-0.2, 1.54, 0], elR: [-0.31, 1.18, -0.02], haR: [-0.3, 0.78, 0.09],
    hiL: [0.11, 0.95, 0], knL: [0.14, 0.52, 0.06], anL: [0.14, 0.07, -0.02],
    hiR: [-0.11, 0.95, 0], knR: [-0.16, 0.5, 0.03], anR: [-0.13, 0.07, -0.01],
    ...at,
  };
  const t = thick;
  const rig = { bones: { hips: [null, j.hips], spine: ['hips', j.spine], chest: ['spine', j.chest], neck: ['chest', j.neck], head: ['neck', j.head] }, prims: [], joints: j };
  rig.prims.push(
    prim('hips', [-0.08, j.hips[1], 0], [0.08, j.hips[1], 0], 0.085 * t),
    prim('spine', j.hips, j.spine, 0.065 * t, 0.07 * t),
    prim('chest', j.spine, j.chest, 0.08 * t, 0.135 * t),
    prim('chest', j.chest, j.neck, 0.13 * t, 0.07 * t),
    prim('neck', j.neck, j.head, neck * t, neck * 0.85 * t));
  // Ribs and the knobs of the spine under the skin.
  for (let i = 0; i < 4; i += 1) {
    const y = j.chest[1] + 0.04 - i * 0.065;
    for (const s of [1, -1]) rig.prims.push(prim('chest', [s * 0.02, y - 0.03, j.chest[2] + 0.125 * t], [s * 0.125 * t, y + 0.02, j.chest[2] + 0.02], 0.012));
    rig.prims.push(prim('spine', [0, y - 0.14, j.spine[2] - 0.075 * t], [0, y - 0.13, j.spine[2] - 0.08 * t], 0.028));
  }
  const [hx, hy, hz] = j.head;
  const [w, h, d] = head;
  rig.prims.push(prim('head', [hx, hy + h * 0.35, hz - d * 0.15], [hx, hy + h * 0.1, hz + d * 0.1], w, w * 0.92));
  // The lower jaw has its own bone, so that it can drop much too far.
  rig.bones.jaw = ['head', [hx, hy - h * 0.1, hz]];
  rig.prims.push(prim('jaw', [hx, hy - h * 0.3, hz + d * 0.2], [hx, hy - h * 0.6, hz + d * 0.34], w * 0.68, w * 0.4));
  if (arms) {
    for (const [side, key, sh, el, ha] of [['L', 'armL', j.shL, j.elL, j.haL], ['R', 'armR', j.shR, j.elR, j.haR]]) {
      rig.prims.push(prim('chest', j.chest, sh, 0.085 * t, 0.055 * t));
      const hand = limb(rig, key, 'chest', [sh, el, ha, [ha[0], ha[1] - 0.09, ha[2] + 0.03]], [0.052 * t, 0.034 * t, 0.022 * t]);
      fingers(rig, hand, [ha[0], ha[1] - 0.08, ha[2] + 0.03], [0, -1, 0.2], { seed: seed + (side === 'L' ? 0 : 9), count: side === 'L' ? 4 : 5 });
    }
  }
  if (legs) {
    for (const [key, hi, kn, an] of [['legL', j.hiL, j.knL, j.anL], ['legR', j.hiR, j.knR, j.anR]]) {
      limb(rig, key, 'hips', [hi, kn, an, [an[0], 0.03, an[2] + 0.17]], [0.085 * t, 0.048 * t, 0.032 * t]);
    }
  }
  return rig;
}

const ball = new THREE.SphereGeometry(1, 14, 10);
const lit = new THREE.MeshBasicMaterial({ color: 0xcfd8c0, toneMapped: false });
const enamel = new THREE.MeshPhysicalMaterial({ color: 0x9a8a62, roughness: 0.25, clearcoat: 1 });
const flesh = new THREE.MeshPhysicalMaterial({ color: 0x1d0203, roughness: 0.2, clearcoat: 1 });
const void_ = new THREE.MeshBasicMaterial({ color: 0x000000 });
const wetBall = new THREE.MeshPhysicalMaterial({ color: 0x3b332b, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.02 });
const strand = new THREE.MeshStandardMaterial({ color: 0x050404, roughness: 0.5 });

export function orb(x, y = x, z = x, kind = 'dark') {
  const mesh = new THREE.Mesh(ball, { lit, dark: void_, ball: wetBall, flesh, enamel }[kind]);
  mesh.scale.set(x, y, z);
  return mesh;
}

/** A wet eyeball deep in its pit: it only catches the light, with the faintest point of its own. */
export function eye(body, bone, at, socket = 0.028, pupil = 0.007) {
  const size = socket * 0.56;
  body.attach(bone, orb(size, size, size, 'ball'), [at[0], at[1], at[2] - socket * 0.42]);
  if (pupil) body.attach(bone, orb(pupil * 0.42, pupil * 0.42, pupil * 0.3, 'lit'), [at[0] + size * 0.2, at[1] - size * 0.1, at[2] - socket * 0.42 + size]);
}

/** The pit for an eye, in the form `body` wants. */
export const socket = (at, r, depth = r * 1.1) => [at[0], at[1], at[2], r * 1.15, r, depth];

/** A crooked row of needle teeth around part of an oval. */
export function teeth(body, bone, centre, { width = 0.06, height = 0.02, count = 12, length = 0.035, down = true, seed = 3 } = {}) {
  const needle = new THREE.ConeGeometry(0.0065, 1, 6);
  for (let i = 0; i < count; i += 1) {
    const u = (i / (count - 1)) * 2 - 1;
    const long = length * (0.35 + noise(i * 1.7, seed, 0.5) * 1.5);
    const tooth = new THREE.Mesh(needle, enamel);
    tooth.scale.y = long;
    tooth.rotation.set((noise(i, seed, 2) - 0.5) * 0.7, 0, (noise(i, seed, 4) - 0.5) * 0.8 + (down ? Math.PI : 0));
    body.attach(bone, tooth, [centre[0] + u * width, centre[1] + (down ? -1 : 1) * (u * u * height + long / 2), centre[2] - u * u * 0.025]);
  }
}

/** Lank strands hanging from a bone. */
export function hair(body, bone, centre, { count = 90, length = 0.5, radius = 0.1, seed = 5 } = {}) {
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * Math.PI * 2;
    const r = radius * (0.7 + noise(i, seed, 1) * 0.4);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r - 0.02;
    // Leave a gap over the face, but not a tidy one.
    if (z > radius * 0.55 && noise(i, seed, 9) < 0.8) continue;
    const long = length * (0.4 + noise(i, seed, 3));
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(x * 0.5, 0.05, z * 0.5), new THREE.Vector3(x * 1.15, -0.04, z * 1.15),
      new THREE.Vector3(x * 1.2 + (noise(i, seed, 6) - 0.5) * 0.1, -long * 0.6, z * 1.2), new THREE.Vector3(x + (noise(i, seed, 7) - 0.5) * 0.18, -long, z)]);
    body.attach(bone, new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.0022, 3), strand), centre);
  }
}

/** Held still, then thrown somewhere else: a value in -1..1 that jumps a few times a second. */
export const jerk = (t, seed, rate = 7) => {
  const k = Math.floor(t * rate + noise(seed, Math.floor(t * rate * 0.37), 0) * 2);
  return noise(k * 1.37, seed * 3.1, 0.5) * 2 - 1;
};
/** Nothing, nothing, nothing, then a violent shudder. */
export const spasm = (t, seed, often = 0.35) => (noise(Math.floor(t * 2.3), seed, 3) < often ? Math.sin(t * 61 + seed) * 1 : 0);
/** Time that advances in uneven lurches. */
export const lurch = (t, seed = 1) => t + (noise(t * 3.1, seed, 0) - 0.5) * 0.45;

// The half that is still human wears its clothes; the other half has grown.

export const band = (low, high, color, width = 9, holes) => ({ color, holes, on: (x, y) => y > low && y < high && Math.abs(x) < width });
export const trousers = (color, top = 1.04) => band(0.12, top, color, 0.34);

/** A chain of bones along points, each segment thinner: tongues, feelers, ropes of flesh. */
export function rope(rig, key, parent, points, r0, r1) {
  let from = parent;
  for (let i = 0; i < points.length - 1; i += 1) {
    const name = `${key}${i}`;
    rig.bones[name] = [from, points[i]];
    const at = (k) => r0 + ((r1 - r0) * k) / (points.length - 1);
    rig.prims.push(prim(name, points[i], points[i + 1], at(i), at(i + 1)));
    from = name;
  }
  return points.length - 1;
}

/** A long curved blade of bone, hung from a hand. */
export function blade(body, bone, from, { length = 0.5, width = 0.035, bend = 0.12, tilt = 0 } = {}) {
  const shape = new THREE.Shape();
  shape.moveTo(-width, 0);
  shape.quadraticCurveTo(-width * 1.2 + bend * 0.4, -length * 0.6, bend, -length);
  shape.quadraticCurveTo(width * 0.6 + bend * 0.3, -length * 0.55, width, 0);
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.008, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2 });
  const mesh = new THREE.Mesh(geometry, enamel);
  mesh.rotation.y = Math.PI / 2 + tilt;
  mesh.castShadow = true;
  body.attach(bone, mesh, from);
  return mesh;
}

/** A swelling with a lidless eye in it: the sure sign that something else lives here. */
export function growthEye(body, bone, at, size = 0.045) {
  body.attach(bone, orb(size, size, size, 'ball'), at);
  body.attach(bone, orb(size * 0.45, size * 0.45, size * 0.2, 'lit'), [at[0], at[1], at[2] + size * 0.88]);
  body.attach(bone, orb(size * 0.16, size * 0.4, size * 0.1, 'dark'), [at[0], at[1], at[2] + size * 1.04]);
}

/** A walk for two legs. `phase` comes from the distance covered, so the feet keep their ground. */
export function stride(bones, phase, { swing = 0.5, knee = 0.9, lag = 0 } = {}, keys = ['legL', 'legR']) {
  keys.forEach((key, i) => {
    const s = Math.sin(phase + i * Math.PI + lag * i);
    const c = Math.cos(phase + i * Math.PI + lag * i);
    bones[`${key}1`].rotation.x = -s * swing;
    bones[`${key}2`].rotation.x = Math.max(0, c) * knee;
  });
}

/** 0 → 1 → 0 with a slow draw back and a sudden release. */
export const strike = (a) => {
  if (a <= 0) return 0;
  if (a < 0.35) return -0.35 * Math.sin((a / 0.35) * Math.PI * 0.5);
  if (a < 0.55) return -0.35 + 1.35 * ((a - 0.35) / 0.2) ** 2;
  return Math.max(0, 1 - ((a - 0.55) / 0.45) ** 2);
};

/**
 * A part that must move far from the body it grows on (a petal, a tongue, a rib door) is meshed
 * by itself, so no skin can stretch between the two. `rig` has its own bones, the first a root.
 */
export function growth(host, bone, rig, options) {
  const made = body({ ...rig, ...options });
  const pivot = Object.values(rig.bones)[0][1];
  const holder = new THREE.Group();
  made.group.position.set(-pivot[0], -pivot[1], -pivot[2]);
  holder.add(made.group);
  host.attach(bone, holder, pivot);
  return { holder, bones: made.bones, attach: made.attach };
}
