// Each place gets its own architecture, so that no two read as the same corridor.
import * as THREE from 'three';
import { CELL, SIZE } from './scene.js';
import { mat, glow } from './kit.js';

const dummy = new THREE.Object3D();

function many(scene, geometry, material, list, tint) {
  if (!list.length) return null;
  const mesh = new THREE.InstancedMesh(geometry, material, list.length);
  list.forEach(([x, y, z, ry = 0, sx = 1, sy = 1, sz = 1, rz = 0], i) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, ry, rz, 'YXZ');
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    if (tint) mesh.setColorAt(i, new THREE.Color(tint(i)));
  });
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}

/** Wall faces that border open floor, and passages one cell wide. */
function survey(grid) {
  const faces = [];
  const passages = [];
  const open = [];
  for (let i = SIZE; i < SIZE * (SIZE - 1); i += 1) {
    if (grid[i] === 1) continue;
    const x = ((i % SIZE) + 0.5) * CELL;
    const z = (Math.floor(i / SIZE) + 0.5) * CELL;
    open.push([x, z, i]);
    for (const [dx, dy, ry] of [[0, -1, 0], [1, 0, -Math.PI / 2], [0, 1, Math.PI], [-1, 0, Math.PI / 2]]) {
      if (grid[i + dx + dy * SIZE] === 1) faces.push({ x: x + dx * (CELL / 2), z: z + dy * (CELL / 2), ry, nx: -dx, nz: -dy, i });
    }
    if (grid[i - 1] === 1 && grid[i + 1] === 1) passages.push([x, z, 0]);
    else if (grid[i - SIZE] === 1 && grid[i + SIZE] === 1) passages.push([x, z, Math.PI / 2]);
  }
  return { faces, passages, open };
}

/** A wall-mounted placement, `out` metres proud of the face. */
const on = (f, y, out = 0.02, ...rest) => [f.x + f.nx * out, y, f.z + f.nz * out, f.ry, ...rest];

function arched(width, height) {
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, 0);
  shape.lineTo(-width / 2, height - width / 2);
  shape.absarc(0, height - width / 2, width / 2, Math.PI, 0, true);
  shape.lineTo(width / 2, 0);
  return new THREE.ShapeGeometry(shape, 24);
}

/** The wall that fills a passage above and beside a round arch. */
function archway(H) {
  const shape = new THREE.Shape();
  shape.moveTo(-CELL / 2, 0);
  shape.lineTo(-CELL / 2, H);
  shape.lineTo(CELL / 2, H);
  shape.lineTo(CELL / 2, 0);
  shape.lineTo(1.5, 0);
  const spring = Math.min(H - 1.8, 2);
  shape.lineTo(1.5, spring);
  shape.absarc(0, spring, 1.5, 0, Math.PI, false);
  shape.lineTo(-1.5, 0);
  return new THREE.ExtrudeGeometry(shape, { depth: 0.3, bevelEnabled: false, curveSegments: 24 });
}

const some = (list, every, offset = 0) => list.filter((_, n) => n % every === offset);

const signatures = {
  // 0 yellow rooms: dead sockets and air grilles.
  0: ({ scene, faces }) => {
    many(scene, new THREE.BoxGeometry(0.14, 0.1, 0.02), mat(0xd8d0a8), some(faces, 7).map((f) => on(f, 0.4)));
    many(scene, new THREE.BoxGeometry(0.9, 0.4, 0.04), mat(0x3a3418, { metalness: 0.7 }), some(faces, 23, 5).map((f) => on(f, 2.9)));
  },
  // 1 pools: round arches, capsule windows of daylight, curved coping.
  1: ({ scene, faces, passages, H, config }) => {
    const tile = mat(0xd8ecea, { roughness: 0.12 });
    many(scene, archway(H), tile, some(passages, 2).map(([x, z, ry]) => [x, 0, z, ry]));
    many(scene, arched(0.55, 2), glow(0xcfeee8), some(faces, 9).flatMap((f) => [-0.9, 0, 0.9].map((o) => [f.x + f.nx * 0.03 - f.nz * o, config.height - 2.8, f.z + f.nz * 0.03 + f.nx * o, f.ry])));
  },
  // 2 parking: ventilation ducts and bay numbers.
  2: ({ scene, open, H }) => {
    many(scene, new THREE.CylinderGeometry(0.28, 0.28, CELL, 16).rotateZ(Math.PI / 2), mat(0x8a8e90, { metalness: 0.9, roughness: 0.35 }),
      open.filter(([, , i]) => Math.floor(i / SIZE) % 6 === 2).map(([x, z]) => [x, H - 0.35, z]));
  },
  // 3 heating: flanged elbows and dials.
  3: ({ scene, faces }) => {
    many(scene, new THREE.TorusGeometry(0.34, 0.07, 10, 24), mat(0x7a2014, { metalness: 0.6 }), some(faces, 11).map((f) => on(f, 1.4, 0.12)));
    many(scene, new THREE.CircleGeometry(0.14, 20), mat(0xd8d0b0, { emissive: 0x201808 }), some(faces, 11).map((f) => on(f, 1.95, 0.05)));
  },
  // 4 office: windows onto a night that has no city.
  4: ({ scene, faces }) => {
    many(scene, new THREE.PlaneGeometry(2.4, 1.5), mat(0x02040a, { roughness: 0.02, metalness: 1 }), some(faces, 6).map((f) => on(f, 1.9)));
    many(scene, new THREE.BoxGeometry(2.5, 0.07, 0.07), mat(0x303440, { metalness: 0.8 }), some(faces, 6).flatMap((f) => [1.15, 1.9, 2.65].map((y) => on(f, y, 0.05))));
  },
  // 5 hotel: wainscot, gilt frames, numbered brass.
  5: ({ scene, faces }) => {
    many(scene, new THREE.BoxGeometry(CELL, 1.05, 0.08), mat(0x2a140a, { roughness: 0.35 }), faces.map((f) => on(f, 0.52, 0.04)));
    many(scene, new THREE.BoxGeometry(CELL, 0.08, 0.14), mat(0x4a2812, { roughness: 0.3 }), faces.map((f) => on(f, 1.09, 0.06)));
    many(scene, new THREE.BoxGeometry(0.7, 0.9, 0.05), mat(0x8a6a2a, { metalness: 0.85, roughness: 0.3 }), some(faces, 8, 3).map((f) => on(f, 2.1, 0.03)));
    many(scene, new THREE.PlaneGeometry(0.54, 0.74), mat(0x100c0a, { roughness: 0.1 }), some(faces, 8, 3).map((f) => on(f, 2.1, 0.07)));
  },
  // 6 lights out: cables that hang to shoulder height.
  6: ({ scene, open, H }) => {
    many(scene, new THREE.CylinderGeometry(0.012, 0.012, 1, 5).translate(0, -0.5, 0), mat(0x08080a),
      some(open, 6).map(([x, z, i]) => [x + ((i % 5) - 2) * 0.5, H, z, i, 1, 0.5 + (i % 7) * 0.2, 1, ((i % 9) - 4) * 0.03]));
  },
  // 7 playroom: a painted sky overhead, a rainbow column, balloons, soft arches.
  7: ({ scene, open, passages, H }) => {
    many(scene, new THREE.SphereGeometry(1, 16, 10), mat(0xf4f6ff, { emissive: 0x3a4060, roughness: 1 }),
      some(open, 9).flatMap(([x, z, i]) => [0, 1, 2].map((k) => [x + k * 0.7, H + 0.05, z + (k % 2) * 0.5, 0, 0.8 - k * 0.15, 0.25, 0.6])));
    const bands = [0xe8383c, 0xf08830, 0xf4d430, 0x40b860, 0x3890d8, 0x8850c8];
    const columns = some(open, 140, 7);
    bands.forEach((c, k) => many(scene, new THREE.CylinderGeometry(0.6, 0.6, H / 6, 32), mat(c, { roughness: 0.2, emissive: c, emissiveIntensity: 0.18 }),
      columns.map(([x, z]) => [x, (k + 0.5) * (H / 6), z])));
    const bunch = some(open, 31, 3).flatMap(([x, z]) => Array.from({ length: 9 }, (_, k) => [x + Math.cos(k * 2.4) * 0.35, H - 0.4 - (k % 3) * 0.28, z + Math.sin(k * 2.4) * 0.35, 0, 1, 1.25, 1]));
    many(scene, new THREE.SphereGeometry(0.19, 20, 14), mat(0xffffff, { roughness: 0.08 }), bunch, (i) => bands[i % 6]);
    many(scene, archway(H), mat(0x8ab4e0), some(passages, 2).map(([x, z, ry]) => [x, 0, z, ry]));
  },
  // 8 suburb: picket fences.
  8: ({ scene, faces }) => {
    many(scene, new THREE.BoxGeometry(0.1, 0.9, 0.04), mat(0xc8c4b8), some(faces, 2).flatMap((f) => Array.from({ length: 10 }, (_, k) =>
      [f.x + f.nx * 0.7 - f.nz * (k * 0.4 - 1.8), 0.45, f.z + f.nz * 0.7 + f.nx * (k * 0.4 - 1.8), f.ry])));
  },
  // 9 field: white door frames that lead nowhere.
  9: ({ scene, open }) => {
    many(scene, arched(1.4, 3), mat(0x0a0c10, { roughness: 1, side: THREE.DoubleSide }), some(open, 83, 11).map(([x, z, i]) => [x, 0, z, i]));
    many(scene, new THREE.TorusGeometry(0.75, 0.09, 8, 32, Math.PI), mat(0xf4f0e8), some(open, 83, 11).map(([x, z, i]) => [x, 2.3, z, i]));
  },
  // 10 showroom: neon sale signs and pastel arches.
  10: ({ scene, faces, passages, H }) => {
    many(scene, archway(H), mat(0xc89488), passages.map(([x, z, ry]) => [x, 0, z, ry]));
    many(scene, new THREE.TorusGeometry(0.5, 0.025, 8, 32), glow(0xff7aa8), some(faces, 13).map((f) => on(f, 2.9, 0.06)));
  },
};

// The later levels: one strong motif each.
Object.assign(signatures, {
  11: ({ scene, open, H }) => many(scene, new THREE.BoxGeometry(CELL, 0.25, 0.3), mat(0x2a1608), open.filter(([, , i]) => Math.floor(i / SIZE) % 3 === 0).map(([x, z]) => [x, H - 0.13, z])),
  12: ({ scene, faces }) => many(scene, new THREE.CircleGeometry(0.45, 24), mat(0xffffff, { roughness: 0.2 }), some(faces, 5).map((f) => on(f, 3.2)), (i) => [0xe84838, 0xf4c430, 0x48a858, 0x3878d8][i % 4]),
  13: ({ scene, faces }) => many(scene, new THREE.TorusGeometry(0.34, 0.06, 10, 32), mat(0xc8ccd0, { metalness: 1, roughness: 0.15 }), some(faces, 3).map((f) => on(f, 2.5, 0.05))),
  14: ({ scene, faces }) => {
    many(scene, new THREE.PlaneGeometry(0.6, 0.8), mat(0xe8e0c8), some(faces, 6).map((f) => on(f, 1.8)));
    many(scene, new THREE.CircleGeometry(0.3, 32), mat(0xf4f0e4, { emissive: 0x181810 }), some(faces, 41, 9).map((f) => on(f, 3, 0.04)));
  },
  15: ({ scene, open, H }) => many(scene, new THREE.ConeGeometry(0.16, 1, 6).rotateX(Math.PI), mat(0x2a5a30, { roughness: 0.8 }),
    some(open, 2).flatMap(([x, z, i]) => [0, 1, 2].map((k) => [x + ((i * (k + 3)) % 7 - 3) * 0.4, H - 0.5 - k * 0.1, z + ((i * (k + 5)) % 9 - 4) * 0.35, i, 0.6, 0.5 + ((i + k) % 5) * 0.3, 0.6]))),
  16: ({ scene, faces }) => {
    many(scene, new THREE.BoxGeometry(0.16, 2.8, 0.14), mat(0x2a1608, { roughness: 0.3 }), some(faces, 2).map((f) => on(f, 1.4, 0.07)));
    many(scene, arched(1.1, 1.9), mat(0x05070c, { roughness: 0.03, metalness: 1 }), some(faces, 9, 4).map((f) => on(f, 1.2, 0.03)));
  },
  17: ({ scene, faces }) => {
    many(scene, new THREE.BoxGeometry(2.2, 0.55, 0.08), mat(0x101c30, { emissive: 0x0c2048 }), some(faces, 14).map((f) => on(f, 3.1, 0.05)));
    many(scene, new THREE.BoxGeometry(CELL, 0.06, 0.4), mat(0xd8b020), some(faces, 1).map((f) => on(f, 0.02, 0.6)));
  },
  18: ({ scene, faces, H }) => [[0xff3cb0, 2.6], [0x30e8ff, H - 1.2]].forEach(([c, y]) => many(scene, new THREE.BoxGeometry(CELL, 0.07, 0.07), glow(c), some(faces, 1).map((f) => on(f, y, 0.08)))),
  19: ({ scene, open, faces }) => {
    many(scene, new THREE.BoxGeometry(0.12, 0.03, 0.5), glow(0xff9a40), some(open, 5).map(([x, z]) => [x, 0.02, z]));
    many(scene, new THREE.PlaneGeometry(1.1, 1.6), mat(0x1a1420, { roughness: 0.05, metalness: 0.6 }), some(faces, 12).map((f) => on(f, 1.9, 0.03)));
  },
  20: ({ scene, faces }) => {
    many(scene, new THREE.BoxGeometry(CELL, 0.12, 0.1), mat(0xc8ccd0, { metalness: 0.9, roughness: 0.25 }), faces.map((f) => on(f, 0.95, 0.08)));
    many(scene, new THREE.BoxGeometry(0.5, 0.18, 0.05), glow(0x30c060), some(faces, 17).map((f) => on(f, 2.7, 0.04)));
  },
  // 21 dead mall: dark shop windows, shutters and blank signs.
  21: ({ scene, faces }) => {
    many(scene, new THREE.PlaneGeometry(3.6, 2.4), mat(0x04060a, { roughness: 0.04, metalness: 0.9 }), some(faces, 2).map((f) => on(f, 1.35)));
    many(scene, new THREE.BoxGeometry(0.1, 2.5, 0.12), mat(0x8a8478, { metalness: 0.6 }), some(faces, 2).flatMap((f) => [-1.8, 0, 1.8].map((o) => [f.x + f.nx * 0.06 - f.nz * o, 1.3, f.z + f.nz * 0.06 + f.nx * o, f.ry])));
    many(scene, new THREE.BoxGeometry(3.6, 0.5, 0.14), mat(0x58504a), some(faces, 2).map((f) => on(f, 2.85, 0.07)));
    many(scene, new THREE.BoxGeometry(1.6, 0.22, 0.02), glow(0x804028), some(faces, 26, 4).map((f) => on(f, 2.85, 0.16)));
  },
});

export function architecture(scene, config, grid, level) {
  signatures[level]?.({ scene, config, H: config.height, ...survey(grid) });
}
