// The winged reptile and the long-necked plant eaters. Their movements are decided in wild.blood.
import * as THREE from 'three';
import { relief } from './realism.js';
import { loft, hide } from './dino.js';

function skinOf(base, stripe) {
  const map = hide(base, stripe);
  return new THREE.MeshStandardMaterial({ map, normalMap: relief(map, 4), vertexColors: true, roughness: 0.72 });
}

function add(parent, geometry, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

const pivot = (parent, x, y, z) => {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  parent.add(group);
  return group;
};

/** A leathery wing stretched from the arm bones, spanning `side` * 3 metres. */
function membrane(points, side) {
  const position = points.flatMap(([x, z]) => [x * side, 0, z]);
  const index = [];
  for (let i = 1; i < points.length - 1; i += 1) index.push(0, i, i + 1);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

export function pterosaur() {
  const skin = skinOf('#3b3230', 'rgba(8,4,4,0.6)');
  const leather = new THREE.MeshStandardMaterial({ color: 0x2c1c1a, side: THREE.DoubleSide, roughness: 0.6, transparent: true, opacity: 0.95 });
  const root = new THREE.Group();
  add(root, loft([[0, -0.7, 0.02, 0.02], [0, -0.35, 0.16, 0.18], [0.02, 0.2, 0.2, 0.22], [0.12, 0.55, 0.09, 0.1], [0.24, 0.85, 0.07, 0.08]]), skin);
  const head = pivot(root, 0, 0.26, 0.86);
  add(head, loft([[0, -0.05, 0.08, 0.09], [0.02, 0.2, 0.09, 0.09], [-0.02, 0.6, 0.035, 0.035], [-0.05, 1.05, 0.006, 0.006]]), skin);
  // The long crest behind the skull.
  add(head, loft([[0.04, 0.08, 0.03, 0.05], [0.18, -0.3, 0.015, 0.07], [0.27, -0.6, 0.004, 0.01]]), skin);
  const eye = new THREE.MeshBasicMaterial({ color: 0xffa030, toneMapped: false });
  for (const side of [-1, 1]) add(head, new THREE.SphereGeometry(0.022, 8, 8), eye, side * 0.085, 0.04, 0.14);
  const wings = [-1, 1].map((side) => {
    const inner = pivot(root, side * 0.17, 0.08, 0.15);
    add(inner, membrane([[0, 0.3], [1.3, 0.42], [1.35, -0.3], [0.7, -0.45], [0, -0.55]], side), leather);
    add(inner, loft([[0, 0, 0.06, 0.05], [0, 1.3, 0.035, 0.03]], 8), skin, 0, 0, 0.3).rotation.y = side * (Math.PI / 2 - 0.09);
    const outer = pivot(inner, side * 1.3, 0, 0.15);
    add(outer, membrane([[0, 0.27], [1.0, 0.12], [2.1, -0.55], [1.1, -0.35], [0.05, -0.45]], side), leather);
    add(outer, loft([[0, 0, 0.035, 0.03], [0, 2.2, 0.008, 0.008]], 8), skin, 0, 0, 0.27).rotation.y = side * (Math.PI / 2 + 0.38);
    return { inner, outer, side };
  });
  root.scale.setScalar(1.5);
  return {
    root,
    /** `flap` advances with effort; a dive folds the wings back. */
    animate(flap, diving) {
      for (const { inner, outer, side } of wings) {
        inner.rotation.z = side * (diving ? 0.35 : Math.sin(flap) * 0.5);
        outer.rotation.z = side * (diving ? -0.5 : Math.sin(flap - 0.9) * 0.55);
        inner.rotation.y = diving ? side * 0.5 : 0;
      }
    },
  };
}

export function sauropod() {
  const skin = skinOf('#4c5248', 'rgba(16,18,12,0.45)');
  const root = new THREE.Group();
  const body = pivot(root, 0, 0, 0);
  add(body, loft([[3.0, -1.9, 0.35, 0.4], [3.1, -1.1, 0.95, 1.05], [3.0, 0, 1.1, 1.25], [3.2, 1.1, 0.85, 1.0], [3.5, 1.8, 0.45, 0.55]]), skin);
  const tail = pivot(body, 0, 3.0, -1.8);
  add(tail, loft([[0, 0.1, 0.36, 0.4], [-0.4, -1.4, 0.24, 0.26], [-1.1, -2.9, 0.12, 0.13], [-1.6, -4.4, 0.02, 0.02]]), skin);
  const neck = pivot(body, 0, 3.5, 1.7);
  add(neck, loft([[-0.1, -0.1, 0.45, 0.55], [1.1, 0.9, 0.3, 0.34], [2.5, 1.6, 0.22, 0.24], [3.8, 2.2, 0.17, 0.18]]), skin);
  const head = pivot(neck, 0, 3.8, 2.2);
  add(head, loft([[0, -0.15, 0.17, 0.17], [0.03, 0.2, 0.22, 0.19], [-0.08, 0.65, 0.13, 0.11], [-0.12, 0.8, 0.03, 0.03]]), skin);
  const eye = new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.05 });
  for (const side of [-1, 1]) add(head, new THREE.SphereGeometry(0.05, 10, 8), eye, side * 0.19, 0.08, 0.2);
  const legs = [[-1, 1.2], [1, 1.2], [-1, -1.1], [1, -1.1]].map(([side, z]) => {
    const hip = pivot(body, side * 0.72, 2.7, z);
    add(hip, loft([[0.3, 0, 0.3, 0.5], [-0.7, 0.05, 0.3, 0.34], [-1.5, 0, 0.23, 0.26]]), skin);
    const knee = pivot(hip, 0, -1.45, 0);
    add(knee, loft([[0.1, 0, 0.23, 0.26], [-0.7, -0.02, 0.19, 0.2], [-1.25, 0.02, 0.27, 0.29]]), skin);
    return { hip, knee };
  });
  root.scale.setScalar(1.35);
  return {
    root,
    animate(stride, time) {
      legs.forEach(({ hip, knee }, i) => {
        const phase = stride + [0, Math.PI, Math.PI * 1.5, Math.PI * 0.5][i];
        hip.rotation.x = Math.sin(phase) * 0.28;
        knee.rotation.x = Math.max(0, Math.cos(phase)) * 0.4;
      });
      neck.rotation.y = Math.sin(time * 0.23) * 0.35;
      neck.rotation.x = 0.12 + Math.sin(time * 0.17) * 0.2;
      tail.rotation.y = Math.sin(time * 0.6) * 0.18;
    },
  };
}
