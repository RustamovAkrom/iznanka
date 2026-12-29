// What makes each place its own: puddles, toys, wrong furniture, dust.
import * as THREE from 'three';
import { CELL, SIZE } from './scene.js';
import { bird, bear } from './toys.js';
import { addFungus } from './fungus.js';
import { SETS_A } from './props_a.js';
import { SETS_B } from './props_b.js';
import { SETS_C } from './props_c.js';

const material = (color, extra) => new THREE.MeshStandardMaterial({ color, roughness: 0.65, ...extra });

function mesh(group, geometry, mat, x, y, z, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geometry, mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = m.receiveShadow = true;
  group.add(m);
  return m;
}
const block = (g, mat, w, h, d, x, y, z, rx, ry, rz) => mesh(g, new THREE.BoxGeometry(w, h, d), mat, x, y, z, rx, ry, rz);
const rod = (g, mat, r, h, x, y, z, rx, ry, rz) => mesh(g, new THREE.CylinderGeometry(r, r, h, 14), mat, x, y, z, rx, ry, rz);

/** A box whose edges have sagged, as if it were remembered badly. */
function soft(g, mat, w, h, d, x, y, z, amount) {
  const geometry = new THREE.BoxGeometry(w, h, d, 10, 6, 6);
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i += 1) {
    const px = p.getX(i);
    const py = p.getY(i);
    const pz = p.getZ(i);
    p.setXYZ(i, px + Math.sin(py * 5 + pz * 3) * amount * 0.5, py + Math.sin(px * 2.6 + pz * 2) * amount, pz + Math.sin(px * 4 + py * 2) * amount * 0.5);
  }
  geometry.computeVertexNormals();
  return mesh(g, geometry, mat, x, y, z);
}

function chair(mat) {
  const g = new THREE.Group();
  block(g, mat, 0.55, 0.07, 0.55, 0, 0.5, 0);
  block(g, mat, 0.55, 0.6, 0.07, 0, 0.83, -0.25);
  for (const x of [-0.23, 0.23]) for (const z of [-0.23, 0.23]) block(g, mat, 0.05, 0.5, 0.05, x, 0.25, z);
  return g;
}

const pastel = [0xd59a94, 0x7fb0a8, 0xc9b089, 0x9a8bb4, 0xb7765c];

function sofa(color, warp) {
  const g = new THREE.Group();
  const m = material(color, { roughness: 0.9 });
  soft(g, m, 2.1, 0.42, 0.85, 0, 0.35, 0, warp);
  soft(g, m, 2.1, 0.75, 0.25, 0, 0.82, -0.36, warp);
  for (const x of [-1.05, 1.05]) soft(g, m, 0.26, 0.6, 0.9, x, 0.52, 0, warp * 0.6);
  return g;
}

function floorLamp(bend) {
  const g = new THREE.Group();
  const brass = material(0xb08a48, { metalness: 0.8, roughness: 0.3 });
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 1.2, 0), new THREE.Vector3(bend * 0.2, 1.9, 0), new THREE.Vector3(bend, 2.1, bend * 0.4)]);
  mesh(g, new THREE.TubeGeometry(curve, 30, 0.03, 8), brass, 0, 0, 0);
  mesh(g, new THREE.ConeGeometry(0.3, 0.34, 20, 1, true), material(0xf0d8b0, { emissive: 0x80602a, side: THREE.DoubleSide }), bend, 2, bend * 0.4);
  rod(g, brass, 0.22, 0.05, 0, 0.03, 0);
  return g;
}

function palm() {
  const g = new THREE.Group();
  rod(g, material(0x9a5844), 0.25, 0.5, 0, 0.25, 0);
  const leaf = material(0x2f5a3a, { side: THREE.DoubleSide });
  for (let i = 0; i < 11; i += 1) mesh(g, new THREE.ConeGeometry(0.12, 1.3, 4), leaf, Math.cos(i) * 0.3, 1.1, Math.sin(i) * 0.3, Math.sin(i) * 0.7, 0, -Math.cos(i) * 0.7);
  return g;
}

function arch(color) {
  const g = new THREE.Group();
  const m = material(color);
  mesh(g, new THREE.TorusGeometry(1.25, 0.18, 8, 28, Math.PI), m, 0, 1.6, 0);
  for (const x of [-1.25, 1.25]) block(g, m, 0.36, 1.6, 0.36, x, 0.8, 0);
  return g;
}

function television() {
  const g = new THREE.Group();
  block(g, material(0x5a3a22), 1.1, 0.5, 0.55, 0, 0.25, 0);
  soft(g, material(0x2a2826), 0.85, 0.68, 0.6, 0, 0.86, 0, 0.012);
  block(g, material(0x0a1210, { emissive: 0x284848, roughness: 0.15 }), 0.64, 0.48, 0.02, 0, 0.87, 0.31);
  return g;
}

/** One-off arrangements. Each returns a group facing +z and its solid radius. */
const pieces = {
  chairs: (rnd) => {
    const g = new THREE.Group();
    const m = material(0x6a5628);
    const tall = 3 + Math.floor(rnd() * 5);
    for (let i = 0; i < tall; i += 1) {
      const c = chair(m);
      c.position.set((rnd() - 0.5) * 0.5, i * 0.42, (rnd() - 0.5) * 0.5);
      c.rotation.set((rnd() - 0.5) * 0.9, rnd() * 6, (rnd() - 0.5) * 0.9);
      g.add(c);
    }
    return [g, 0.7];
  },
  stretched: (rnd) => {
    const c = chair(material(0x6a5628));
    c.scale.set(1 + rnd() * 0.3, 2.2 + rnd(), 1);
    c.rotation.z = (rnd() - 0.5) * 0.3;
    const g = new THREE.Group().add(c);
    return [g, 0.45];
  },
  sunk: (rnd) => {
    const s = sofa(0x8a7a3c, 0.06);
    s.position.y = -0.34;
    s.rotation.z = (rnd() - 0.5) * 0.5;
    return [new THREE.Group().add(s), 1.1];
  },
  goose: (rnd) => {
    const g = bird(true);
    const s = 0.8 + rnd() ** 2 * 1.3;
    g.scale.setScalar(s);
    return [g, Math.min(1.15, 0.65 * s)];
  },
  duck: (rnd) => {
    const g = bird(false);
    const s = 0.9 + rnd() ** 2 * 1.4;
    g.scale.setScalar(s);
    return [g, Math.min(1.15, 0.65 * s)];
  },
  tyres: (rnd) => {
    const g = new THREE.Group();
    const m = material(0x0e0e10, { roughness: 0.55 });
    for (let i = 0; i < 2 + Math.floor(rnd() * 5); i += 1) mesh(g, new THREE.TorusGeometry(0.4, 0.17, 10, 22), m, (rnd() - 0.5) * 0.15, 0.17 + i * 0.3, (rnd() - 0.5) * 0.15, Math.PI / 2);
    return [g, 0.6];
  },
  cones: (rnd) => {
    const g = new THREE.Group();
    const m = material(0xd85a14);
    for (let i = 0; i < 4; i += 1) {
      const x = (i - 1.5) * 0.5;
      const z = (rnd() - 0.5) * 0.5;
      mesh(g, new THREE.ConeGeometry(0.18, 0.7, 14), m, x, 0.38, z);
      block(g, m, 0.42, 0.05, 0.42, x, 0.03, z);
    }
    return [g, 1.1];
  },
  boiler: (rnd) => {
    const g = new THREE.Group();
    const iron = material(0x5a3424, { metalness: 0.75, roughness: 0.45 });
    rod(g, iron, 0.7, 2.1, 0, 1.05, 0);
    mesh(g, new THREE.SphereGeometry(0.7, 24, 10, 0, 6.3, 0, 1.57), iron, 0, 2.1, 0);
    for (const y of [0.3, 1.1, 1.9]) mesh(g, new THREE.TorusGeometry(0.72, 0.04, 6, 30), iron, 0, y, 0, Math.PI / 2);
    mesh(g, new THREE.TorusGeometry(0.24, 0.04, 8, 20), material(0x9a1c10, { metalness: 0.4 }), (rnd() - 0.5) * 0.4, 1.3, 0.78);
    mesh(g, new THREE.CircleGeometry(0.13, 20), material(0xd8d0b0, { emissive: 0x302818 }), 0.25, 1.75, 0.68, 0, 0.35);
    return [g, 0.85];
  },
  tower: (rnd) => {
    const g = new THREE.Group();
    const top = material(0x6e6a60);
    const screen = material(0x101216, { emissive: 0x1c3a66 });
    for (let i = 0; i < 4; i += 1) {
      const desk = new THREE.Group();
      block(desk, top, 1.5, 0.07, 0.8, 0, 0.76, 0);
      for (const x of [-0.7, 0.7]) block(desk, top, 0.06, 0.76, 0.75, x, 0.38, 0);
      if (rnd() < 0.7) block(desk, screen, 0.6, 0.38, 0.05, 0, 1.05, -0.2);
      desk.position.y = i * 0.8;
      desk.rotation.set(0, (rnd() - 0.5) * 1.2, (rnd() - 0.5) * 0.12);
      g.add(desk);
    }
    return [g, 0.95];
  },
  luggage: (rnd) => {
    const g = new THREE.Group();
    let y = 0;
    for (let i = 0; i < 3 + Math.floor(rnd() * 4); i += 1) {
      const h = 0.22 + rnd() * 0.2;
      block(g, material([0x3a2418, 0x602022, 0x24342c, 0x6a5a40][i % 4]), 0.8 + rnd() * 0.5, h, 0.45 + rnd() * 0.25, (rnd() - 0.5) * 0.2, y + h / 2, 0, 0, rnd() - 0.5);
      y += h;
    }
    return [g, 0.7];
  },
  longbed: () => {
    const g = new THREE.Group();
    soft(g, material(0x4a2c18), 1.3, 0.4, 3.2, 0, 0.25, 0, 0.04);
    soft(g, material(0xd8d2c4, { roughness: 0.95 }), 1.22, 0.22, 3.1, 0, 0.55, 0, 0.05);
    block(g, material(0x4a2c18), 1.4, 1.5, 0.1, 0, 0.75, -1.65);
    // Somebody shaped is under the blanket. Or it is just the folds.
    mesh(g, new THREE.CapsuleGeometry(0.22, 1.5, 6, 14), material(0xc8c2b4, { roughness: 0.95 }), 0.1, 0.66, 0.1, Math.PI / 2);
    return [g, 1.15];
  },
  corner: () => {
    const c = chair(material(0x3a3630));
    c.rotation.y = Math.PI;
    return [new THREE.Group().add(c), 0.45];
  },
  bear: (rnd) => {
    const g = bear();
    const s = 0.8 + rnd() * 0.8;
    g.scale.setScalar(s);
    return [g, Math.min(1.15, 0.75 * s)];
  },
  mailbox: (rnd) => {
    const g = new THREE.Group();
    rod(g, material(0x4a3020), 0.05, 1.1, 0, 0.55, 0);
    block(g, material(0x8a2a22, { metalness: 0.5 }), 0.3, 0.28, 0.55, 0, 1.22, 0, (rnd() - 0.5) * 0.3);
    return [g, 0.25];
  },
  swing: () => {
    const g = new THREE.Group();
    const steel = material(0x8a9098, { metalness: 0.8, roughness: 0.35 });
    rod(g, steel, 0.06, 2.6, 0, 2.4, 0, 0, 0, Math.PI / 2);
    for (const x of [-1.25, 1.25]) for (const z of [-0.5, 0.5]) rod(g, steel, 0.05, 2.6, x, 1.2, z, -z * 0.75);
    for (const x of [-0.5, 0.5]) {
      for (const side of [-0.2, 0.2]) rod(g, steel, 0.01, 1.8, x + side, 1.5, 0);
      block(g, material(0x20140c), 0.5, 0.05, 0.22, x, 0.6, 0);
    }
    return [g, 1.15];
  },
  giantchair: () => {
    const c = chair(material(0xd8d4c8));
    c.scale.setScalar(3.2);
    return [new THREE.Group().add(c), 1.15];
  },
  stairs: () => {
    const g = new THREE.Group();
    const m = material(0xd9d6cc);
    for (let i = 0; i < 16; i += 1) block(g, m, 1.4, 0.24, 0.42, 0, 0.12 + i * 0.3, -1 + i * 0.14);
    return [g, 1.15];
  },
  lounge: (rnd) => {
    const g = new THREE.Group();
    const s = sofa(pastel[Math.floor(rnd() * pastel.length)], 0.015 + rnd() ** 3 * 0.16);
    s.position.set(0, -(rnd() ** 3) * 0.55, -0.45);
    const lamp = floorLamp(0.2 + rnd() * 0.8);
    lamp.position.set(-1.25, 0, 0.1);
    const table = new THREE.Group();
    rod(table, material(0xd8cfc0, { roughness: 0.2 }), 0.45, 0.05, 0.1, 0.42, 0.55);
    rod(table, material(0x8a7a68), 0.06, 0.42, 0.1, 0.21, 0.55);
    g.add(s, lamp, table);
    return [g, 1.15];
  },
  swallowed: (rnd) => {
    // Two sofas that grew into one another and into the floor.
    const g = new THREE.Group();
    const a = sofa(pastel[Math.floor(rnd() * pastel.length)], 0.1);
    a.position.y = -0.2;
    const b = sofa(pastel[Math.floor(rnd() * pastel.length)], 0.12);
    b.position.set(0.2, 0.45, 0);
    b.rotation.set(0.2, 1.2, 0.5);
    g.add(a, b);
    return [g, 1.15];
  },
  tv: () => [television(), 0.6],
  palm: () => [palm(), 0.5],
  pebble: (rnd) => {
    const g = new THREE.Group();
    mesh(g, new THREE.DodecahedronGeometry(0.14), material(0x6a6e66, { roughness: 0.9 }), 0, 0.12, 0, rnd() * 3, rnd() * 3);
    return { object: g, radius: 0, body: { r: 0.14, sound: 'thud', bounce: 0.3 } };
  },
  arch: (rnd) => [arch(pastel[Math.floor(rnd() * pastel.length)]), 0],
};

/** What stands in each level: [piece, how many]. Indexed by level. */
const SETS = [
  [['chairs', 14], ['stretched', 16], ['sunk', 8]],
  [['goose', 30], ['duck', 14]],
  [['tyres', 18], ['cones', 14]],
  [['boiler', 26]],
  [['tower', 24], ['tv', 8]],
  [['luggage', 22], ['longbed', 10]],
  [['corner', 34]],
  [['bear', 22]],
  [['mailbox', 34], ['swing', 8]],
  [['pebble', 70]],
  [['lounge', 34], ['swallowed', 14], ['tv', 14], ['palm', 18], ['arch', 26]],
];
const LATE = { ...SETS_A, ...SETS_B, ...SETS_C };

/** Clusters of growth per level: only a few places are sick. */
const SICK = [4, 0, 0, 14, 0, 0, 10, 0, 0, 0, 7];
const PUDDLES = [55, 0, 16, 14, 0, 0, 0, 0, 0, 0, 0];

function reflection(fog) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = `#${new THREE.Color(fog).getHexString()}`;
  g.fillRect(0, 0, 256, 128);
  g.fillStyle = '#fff6d0';
  for (let x = 8; x < 256; x += 42) for (let y = 12; y < 50; y += 22) g.fillRect(x, y, 18, 6);
  const t = new THREE.CanvasTexture(c);
  t.mapping = THREE.EquirectangularReflectionMapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function puddleMask() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#000';
  g.fillRect(0, 0, 128, 128);
  g.filter = 'blur(3px)';
  g.fillStyle = '#fff';
  for (let i = 0; i < 9; i += 1) {
    g.beginPath();
    g.ellipse(64 + Math.cos(i * 2.4) * (i * 3.4), 64 + Math.sin(i * 2.4) * (i * 2.6), 26 - i * 1.4, 18 - i, i, 0, 7);
    g.fill();
  }
  return new THREE.CanvasTexture(c);
}

export function decorate(scene, config, level, grid, time, taken) {
  let seed = 1234 + level * 97;
  const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
  const open = [];
  for (let i = SIZE * 4; i < SIZE * (SIZE - 1); i += 1) if ((grid[i] === 0 || grid[i] === 3) && !taken.has(i)) open.push(i);
  const free = [...open];
  const take = () => free.splice(Math.floor(rnd() * free.length), 1)[0];
  const at = (i) => [((i % SIZE) + 0.5) * CELL, (Math.floor(i / SIZE) + 0.5) * CELL];

  const furniture = [];
  const things = [];
  for (const [kind, count] of SETS[level] ?? LATE[level] ?? []) {
    for (let n = 0; n < count && free.length; n += 1) {
      const i = take();
      const [x, z] = at(i);
      // Early pieces are [object, radius]; later ones also carry behaviour.
      const made = typeof kind === 'function' ? kind(rnd) : pieces[kind](rnd);
      const thing = Array.isArray(made) ? { object: made[0], radius: made[1] } : made;
      const { object: item, radius } = thing;
      item.position.set(x, grid[i] === 3 && (kind === 'goose' || kind === 'duck') ? 0.1 : 0, z);
      item.rotation.y = Math.floor(rnd() * 4) * (Math.PI / 2) + (rnd() - 0.5) * 0.4;
      item.userData = { loose: radius > 0, radius };
      scene.add(item);
      things.push(thing);
      if (!thing.body) furniture.push(item);
    }
  }
  // A door that opens onto the ceiling.
  if (level === 0) {
    for (let n = 0; n < 10 && free.length; n += 1) {
      const [x, z] = at(take());
      const g = new THREE.Group();
      block(g, material(0x6a4a2a), 1.1, 0.08, 2.3, x, config.height - 0.05, z);
      mesh(g, new THREE.SphereGeometry(0.06), material(0xd8b060, { metalness: 0.9 }), x + 0.38, config.height - 0.13, z);
      scene.add(g);
    }
  }

  const wet = [];
  if (PUDDLES[level]) {
    const water = new THREE.MeshStandardMaterial({ color: 0x141204, roughness: 0.27, metalness: 0.5, envMap: reflection(config.fog[0]),
      envMapIntensity: 0.7, alphaMap: puddleMask(), transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
    const flat = new THREE.PlaneGeometry(1, 1);
    for (let n = 0; n < PUDDLES[level]; n += 1) {
      const [x, z] = at(open[Math.floor(rnd() * open.length)]);
      const size = 2 + rnd() * 2.8;
      const puddle = new THREE.Mesh(flat, water);
      puddle.position.set(x + (rnd() - 0.5) * 2, 0.008, z + (rnd() - 0.5) * 2);
      puddle.rotation.set(-Math.PI / 2, 0, rnd() * 6);
      puddle.scale.set(size, size, 1);
      scene.add(puddle);
      wet.push({ x: puddle.position.x, z: puddle.position.z, r: size * 0.3 });
    }
  }

  const goo = addFungus(scene, grid, SICK[level], time, rnd);

  // Dust hanging in the air catches the light.
  const count = 2600;
  const positions = new Float32Array(count * 3);
  for (let n = 0; n < count; n += 1) {
    const [x, z] = at(open[Math.floor(rnd() * open.length)]);
    positions.set([x + (rnd() - 0.5) * CELL, 0.2 + rnd() * (config.height - 0.4), z + (rnd() - 0.5) * CELL], n * 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const dust = new THREE.Points(geometry, new THREE.PointsMaterial({ color: 0xd8ceb0, size: 0.014, transparent: true, opacity: 0.45, depthWrite: false }));
  scene.add(dust);
  if (config.jungle) dust.visible = false;

  return { furniture, things, goo, wet, dust };
}
