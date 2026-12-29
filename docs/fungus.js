// A sick growth: veins creeping over floor and walls, swollen sacs, pale pustules, thin stalks.
import * as THREE from 'three';
import { CELL, SIZE } from './scene.js';

/** Branching veins drawn once on a transparent canvas. */
function veins(seed) {
  let s = seed;
  const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647);
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  const core = g.createRadialGradient(256, 256, 10, 256, 256, 150);
  core.addColorStop(0, 'rgba(14,12,6,0.98)');
  core.addColorStop(0.6, 'rgba(38,30,16,0.8)');
  core.addColorStop(1, 'rgba(38,30,16,0)');
  g.fillStyle = core;
  g.fillRect(0, 0, 512, 512);
  g.lineCap = 'round';
  const branch = (x, y, angle, width, steps) => {
    for (let i = 0; i < steps; i += 1) {
      const nx = x + Math.cos(angle) * 13;
      const ny = y + Math.sin(angle) * 13;
      g.strokeStyle = rnd() < 0.2 ? 'rgba(86,38,44,0.9)' : 'rgba(16,14,7,0.92)';
      g.lineWidth = width * (1 - i / steps) + 1;
      g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke();
      x = nx;
      y = ny;
      angle += (rnd() - 0.5) * 1.1;
      if (width > 3 && rnd() < 0.18) branch(x, y, angle + (rnd() < 0.5 ? 1 : -1), width * 0.55, steps - i);
    }
  };
  for (let i = 0; i < 16; i += 1) branch(256, 256, (i / 16) * 6.283 + rnd() * 0.4, 12, 12 + Math.floor(rnd() * 7));
  for (let i = 0; i < 260; i += 1) {
    const a = rnd() * 6.283;
    const d = rnd() * 190;
    g.fillStyle = rnd() < 0.25 ? 'rgba(150,140,70,0.8)' : 'rgba(30,28,12,0.85)';
    g.beginPath(); g.arc(256 + Math.cos(a) * d, 256 + Math.sin(a) * d, 1 + rnd() * 6, 0, 7); g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** A sphere with a warty surface. */
function lumpy() {
  const geometry = new THREE.SphereGeometry(1, 28, 20);
  const p = geometry.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 1) {
    v.fromBufferAttribute(p, i);
    v.multiplyScalar(1 + 0.22 * Math.sin(v.x * 7) * Math.sin(v.y * 9 + 1) * Math.sin(v.z * 8 + 2) + 0.08 * Math.sin((v.x + v.y * 2) * 17));
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** Makes a material's instances swell and shrink, each at its own moment. */
function breathe(material, time) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.time = time;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform float time;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        transformed *= 1.0 + 0.07 * sin(time * 1.7 + instanceMatrix[3].x * 3.1 + instanceMatrix[3].z * 2.3);`);
  };
  return material;
}

/** `clusters` growths on open cells. Returns the patches that slow the player down. */
export function addFungus(scene, grid, clusters, time, rnd) {
  const hazards = [];
  if (!clusters) return hazards;
  const sacs = [];
  const pustules = [];
  const stalks = [];
  const decals = [veins(11), veins(97)].map((map) => new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false,
    roughness: 0.25, metalness: 0.1, polygonOffset: true, polygonOffsetFactor: -2 }));
  const flat = new THREE.PlaneGeometry(1, 1);
  const decal = (x, y, z, size, rx, ry) => {
    const mesh = new THREE.Mesh(flat, decals[Math.floor(rnd() * 2)]);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, 0, 'YXZ');
    mesh.scale.set(size, size, 1);
    scene.add(mesh);
  };
  const beside = [[0, -1, 0], [1, 0, -Math.PI / 2], [0, 1, Math.PI], [-1, 0, Math.PI / 2]];
  const spots = [];
  for (let i = SIZE * 4; i < SIZE * (SIZE - 1); i += 1) {
    if (grid[i] !== 0) continue;
    const wall = beside.find(([dx, dy]) => grid[i + dx + dy * SIZE] === 1);
    if (wall) spots.push([i, wall]);
  }
  for (let n = 0; n < clusters && spots.length; n += 1) {
    const [i, [dx, dy, turn]] = spots.splice(Math.floor(rnd() * spots.length), 1)[0];
    // The root of the growth sits in the corner of floor and wall.
    const x = ((i % SIZE) + 0.5) * CELL + dx * (CELL / 2 - 0.02);
    const z = (Math.floor(i / SIZE) + 0.5) * CELL + dy * (CELL / 2 - 0.02);
    const along = [Math.abs(dy), Math.abs(dx)];
    decal(x, 1.1, z, 3.2, 0, turn);
    decal(x - dx * 1.1, 0.016, z - dy * 1.1, 3.4, -Math.PI / 2, rnd() * 6);
    hazards.push({ x: x - dx * 1.1, z: z - dy * 1.1, r: 1.1 });
    for (let k = 0; k < 26; k += 1) {
      const spread = (rnd() - 0.5) * 2.4;
      const out = rnd() ** 2 * 1.2;
      const high = k < 14 ? rnd() * 0.25 : rnd() ** 2 * 2;
      const climbing = k >= 14;
      const depth = climbing ? 0.05 : 0.15 + out;
      const size = (0.07 + rnd() ** 2 * 0.3) * (climbing ? 0.7 : 1);
      const at = [x - dx * depth + along[0] * spread * (climbing ? 0.6 : 1), climbing ? high : size * 0.35, z - dy * depth + along[1] * spread * (climbing ? 0.6 : 1)];
      sacs.push([...at, size, size * (0.6 + rnd() * 0.7), size]);
      for (let j = 0; j < 3; j += 1) {
        const a = rnd() * 6.283;
        pustules.push([at[0] + Math.cos(a) * size * 0.8, at[1] + size * (rnd() * 0.7), at[2] + Math.sin(a) * size * 0.8, size * 0.2, size * 0.2, size * 0.2]);
      }
      if (k < 9) {
        const tall = 0.15 + rnd() * 0.5;
        stalks.push([at[0], tall / 2, at[2], 1, tall, 1]);
        pustules.push([at[0], tall, at[2], 0.04, 0.055, 0.04]);
      }
    }
  }
  const dummy = new THREE.Object3D();
  const add = (geometry, material, list) => {
    const mesh = new THREE.InstancedMesh(geometry, material, list.length);
    list.forEach(([x, y, z, sx, sy, sz], i) => {
      dummy.position.set(x, y, z);
      dummy.scale.set(sx, sy, sz);
      dummy.rotation.set((i % 7) * 0.07 - 0.2, i, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.receiveShadow = true;
    scene.add(mesh);
  };
  add(lumpy(), breathe(new THREE.MeshStandardMaterial({ color: 0x3a3418, roughness: 0.28, metalness: 0.15, emissive: 0x0b0a02 }), time), sacs);
  add(new THREE.SphereGeometry(1, 8, 6), breathe(new THREE.MeshStandardMaterial({ color: 0xb4a860, roughness: 0.2, emissive: 0x3c3a10 }), time), pustules);
  add(new THREE.CylinderGeometry(0.008, 0.022, 1, 5), new THREE.MeshStandardMaterial({ color: 0x5a5230, roughness: 0.5 }), stalks);
  return hazards;
}
