// Small helpers for building things out of simple shapes.
import * as THREE from 'three';

const cache = new Map();

/** Materials are shared, so hundreds of things cost few programs and uploads. */
export function mat(color, extra = {}) {
  const key = `${color}${JSON.stringify(extra)}`;
  if (!cache.has(key)) cache.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.65, ...extra }));
  return cache.get(key);
}

export const glow = (color) => mat(0x000000, { emissive: color, emissiveIntensity: 1.4 });
export const group = () => new THREE.Group();

export function mesh(parent, geometry, material, x, y, z, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}

export const box = (p, m, w, h, d, x, y, z, rx, ry, rz) => mesh(p, new THREE.BoxGeometry(w, h, d), m, x, y, z, rx, ry, rz);
export const rod = (p, m, r, h, x, y, z, rx, ry, rz) => mesh(p, new THREE.CylinderGeometry(r, r, h, 14), m, x, y, z, rx, ry, rz);
export const cone = (p, m, r, h, x, y, z, rx, ry, rz) => mesh(p, new THREE.ConeGeometry(r, h, 16), m, x, y, z, rx, ry, rz);
export const ball = (p, m, r, x, y, z) => mesh(p, new THREE.SphereGeometry(r, 18, 14), m, x, y, z);
export const ring = (p, m, r, tube, x, y, z, rx, ry, rz) => mesh(p, new THREE.TorusGeometry(r, tube, 10, 28), m, x, y, z, rx, ry, rz);

/** A flat picture painted on the spot: signs, boards, portraits, screens. */
export function picture(width, height, draw, glowing = false) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = Math.round((256 * height) / width);
  draw(c.getContext('2d'), c.width, c.height);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const material = glowing ? new THREE.MeshBasicMaterial({ map }) : new THREE.MeshStandardMaterial({ map, roughness: 0.7 });
  return new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
}
