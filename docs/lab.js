// The institute's own rooms: the Receiver's rings, its cabinets, and the bed at the centre.
import * as THREE from 'three';
import { body } from './flesh.js';
import { person } from './anatomy.js';

const steel = new THREE.MeshStandardMaterial({ color: 0x8a929a, metalness: 0.9, roughness: 0.35 });
const glow = (color) => new THREE.MeshBasicMaterial({ color, toneMapped: false });

/** Three rings turning about one another. Returns the group; call `spin(t)`. */
export function receiver(scene, spot, height) {
  const group = new THREE.Group();
  const rings = [1.25, 1.05, 0.85].map((r, i) => {
    const ring = new THREE.Group();
    ring.add(new THREE.Mesh(new THREE.TorusGeometry(r, 0.05, 10, 60), steel));
    const coil = new THREE.Mesh(new THREE.TorusGeometry(r, 0.018, 8, 60, Math.PI * 0.7), glow(0x66d8ff));
    coil.rotation.z = i * 2.1;
    ring.add(coil);
    group.add(ring);
    return ring;
  });
  const light = new THREE.PointLight(0x66d8ff, 9, 9, 1.5);
  group.add(light);
  group.position.set(spot.x, Math.min(1.45, height / 2), spot.z);
  scene.add(group);
  return {
    group,
    spin(t, power = 1) {
      rings.forEach((ring, i) => { ring.rotation.set(t * (0.3 + i * 0.17) * power, t * (0.45 - i * 0.2) * power, 0); });
      light.intensity = power * (9 + Math.sin(t * 7) * 2);
    },
  };
}

/** The bed, and Vera in it, breathing. */
export function bedside(scene, spot) {
  const group = new THREE.Group();
  const linen = new THREE.MeshStandardMaterial({ color: 0xcfd4cc, roughness: 0.9 });
  const box = (w, h, d, x, y, z, material = linen) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };
  box(0.95, 0.16, 2.1, 0, 0.55, 0);
  box(1.0, 0.08, 2.16, 0, 0.45, 0, steel);
  for (const x of [-0.45, 0.45]) for (const z of [-1, 1]) box(0.07, 0.45, 0.07, x, 0.22, z, steel);
  box(0.55, 0.1, 0.35, 0, 0.68, -0.82);
  const rig = person({ thick: 1.05, at: { haL: [0.27, 0.78, 0.08], haR: [-0.27, 0.78, 0.08], elL: [0.27, 1.16, 0], elR: [-0.27, 1.16, 0] } });
  const sleeper = body({ ...rig, clothes: [{ color: 0xb8ccc4, holes: 0, on: (x, y) => y > 0.3 && y < 1.55 && Math.abs(x) < 0.26 }],
    skin: { base: 0xc9a896, blotch: 0xb08a80, vein: 0x8a6a7a, veins: 0.2 }, lumps: 0.003, material: { rough: 0.7, wet: 0.1, bump: 0.3 } });
  // Laid on her back, head on the pillow.
  sleeper.group.rotation.x = -Math.PI / 2;
  sleeper.group.position.set(0, 0.74, 0.92);
  group.add(sleeper.group);
  const sheet = box(0.93, 0.1, 1.15, 0, 0.8, 0.42);
  group.position.set(spot.x, 0, spot.z);
  scene.add(group);
  return { group, breathe(t) { sheet.scale.y = 1 + Math.sin(t * 1.3) * 0.12; } };
}
