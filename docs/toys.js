// Huge bath toys. They never move while you can see them (see presence.js: only unseen ones turn).
import * as THREE from 'three';

const skin = (color, roughness = 0.18) => new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.02 });

function part(group, geometry, material, x, y, z, sx = 1, sy = 1, sz = 1) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.scale.set(sx, sy, sz);
  mesh.castShadow = mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

/** A goose (long neck) or a duck (short neck), facing +z, about 2 m tall before scaling. */
export function bird(goose) {
  const group = new THREE.Group();
  const body = skin(goose ? 0xeeeae0 : 0xf2c41c);
  const orange = skin(0xe87818, 0.3);
  const black = skin(0x050505, 0.02);
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const ball = new THREE.SphereGeometry(1, 28, 20);
  part(group, ball, body, 0, 0.55, -0.1, 0.55, 0.45, 0.8);
  for (const side of [-1, 1]) {
    part(group, ball, body, side * 0.47, 0.62, -0.18, 0.14, 0.28, 0.55).rotation.x = 0.15;
    part(group, ball, orange, side * 0.24, 0.07, 0.45, 0.16, 0.06, 0.28);
  }
  part(group, new THREE.ConeGeometry(0.26, 0.55, 20), body, 0, 0.75, -0.85).rotation.x = -1.15;
  const top = goose ? 1.75 : 1.15;
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.65, 0.4), new THREE.Vector3(0, (top + 0.65) / 2, goose ? 0.72 : 0.55),
    new THREE.Vector3(0, top - 0.1, goose ? 0.45 : 0.45), new THREE.Vector3(0, top, 0.55)]);
  part(group, new THREE.TubeGeometry(curve, 24, goose ? 0.15 : 0.22, 16), body, 0, 0, 0);
  const head = goose ? 0.24 : 0.36;
  part(group, ball, body, 0, top, 0.57, head, head, head * 1.1);
  part(group, new THREE.ConeGeometry(head * 0.55, head * 1.6, 16), orange, 0, top - head * 0.12, 0.57 + head * 1.6, 1, 1, 0.65).rotation.x = Math.PI / 2;
  for (const side of [-1, 1]) {
    // Eyes a little too large, with a wet glint.
    part(group, ball, black, side * head * 0.72, top + head * 0.25, 0.57 + head * 0.66, head * 0.24, head * 0.24, head * 0.24);
    part(group, ball, white, side * head * 0.74, top + head * 0.34, 0.57 + head * 0.9, head * 0.05, head * 0.05, head * 0.05);
  }
  return group;
}

/** A sitting plush bear with one button eye missing. */
export function bear() {
  const group = new THREE.Group();
  const fur = skin(0x7a5434, 0.95);
  const pad = skin(0xb89468, 0.95);
  const black = skin(0x060404, 0.05);
  const ball = new THREE.SphereGeometry(1, 24, 18);
  part(group, ball, fur, 0, 0.75, 0, 0.62, 0.72, 0.55);
  part(group, ball, pad, 0, 0.7, 0.42, 0.34, 0.45, 0.16);
  part(group, ball, fur, 0.05, 1.68, 0.05, 0.46, 0.42, 0.42).rotation.z = -0.3;
  part(group, ball, pad, 0.05, 1.58, 0.44, 0.19, 0.15, 0.13);
  part(group, ball, black, 0.05, 1.63, 0.56, 0.06, 0.045, 0.03);
  part(group, ball, black, -0.12, 1.8, 0.42, 0.065, 0.065, 0.04);
  for (const side of [-1, 1]) {
    part(group, ball, fur, side * 0.36, 2.02, 0, 0.17, 0.17, 0.09);
    part(group, ball, fur, side * 0.66, 0.85, 0.15, 0.18, 0.48, 0.2).rotation.z = side * 0.55;
    part(group, ball, fur, side * 0.42, 0.2, 0.55, 0.22, 0.2, 0.55).rotation.y = side * 0.25;
    part(group, ball, pad, side * 0.55, 0.21, 1.05, 0.17, 0.17, 0.06);
  }
  return group;
}
