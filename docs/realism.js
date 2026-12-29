// What makes surfaces read as real: occlusion in corners, relief from the paint itself,
// and reflections captured from the room you are standing in.
import * as THREE from 'three';
import { CELL, SIZE } from './scene.js';

/** A floor or ceiling occlusion map: corners and the feet of walls get no bounced light. */
export function occlusion(grid, flipY) {
  const scale = 8;
  const side = SIZE * scale;
  const c = document.createElement('canvas');
  c.width = c.height = side;
  const g = c.getContext('2d');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, side, side);
  g.filter = `blur(${scale * 0.45}px)`;
  g.fillStyle = '#000';
  for (let i = 0; i < grid.length; i += 1) {
    const solid = grid[i] === 1 || grid[i] === 2 || grid[i] === 4;
    if (!solid) continue;
    const grow = grid[i] === 1 ? scale * 0.22 : -scale * 0.3;
    const y = Math.floor(i / SIZE);
    g.fillRect((i % SIZE) * scale - grow, (flipY ? SIZE - 1 - y : y) * scale - grow, scale + grow * 2, scale + grow * 2);
  }
  const map = new THREE.CanvasTexture(c);
  map.channel = 0;
  return map;
}

/** Walls darken toward the floor and the ceiling. */
export function wallOcclusion() {
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 128;
  const g = c.getContext('2d');
  const shade = g.createLinearGradient(0, 0, 0, 128);
  for (const [at, v] of [[0, 90], [0.16, 215], [0.3, 255], [0.72, 255], [0.9, 180], [1, 50]]) shade.addColorStop(at, `rgb(${v},${v},${v})`);
  g.fillStyle = shade;
  g.fillRect(0, 0, 4, 128);
  return new THREE.CanvasTexture(c);
}

const normals = new WeakMap();

/** A normal map derived from a painted texture, so grout, grain and seams catch the light. */
export function relief(map, strength = 2) {
  let canvas = normals.get(map.image);
  if (!canvas) {
    const { width: w, height: h } = map.image;
    const source = map.image.getContext('2d').getImageData(0, 0, w, h).data;
    canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const g = canvas.getContext('2d');
    const out = g.createImageData(w, h);
    const lum = (x, y) => {
      const i = (((y + h) % h) * w + ((x + w) % w)) * 4;
      return (source[i] * 0.3 + source[i + 1] * 0.6 + source[i + 2] * 0.1) / 255;
    };
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const dx = (lum(x - 1, y) - lum(x + 1, y)) * strength;
        const dy = (lum(x, y + 1) - lum(x, y - 1)) * strength;
        const length = Math.hypot(dx, dy, 1);
        out.data.set([(dx / length) * 127 + 128, (dy / length) * 127 + 128, (1 / length) * 127 + 128, 255], (y * w + x) * 4);
      }
    }
    g.putImageData(out, 0, 0);
    normals.set(map.image, canvas);
  }
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.copy(map.repeat);
  t.anisotropy = 8;
  return t;
}

let generator = null;
let current = null;

/** Photographs the room around `at` once and lets every surface reflect it. */
export function captureRoom(renderer, scene, at, strength) {
  generator ??= new THREE.PMREMGenerator(renderer);
  current?.dispose();
  const target = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType });
  const camera = new THREE.CubeCamera(0.1, 60, target);
  camera.position.set(at.x, 1.8, at.z);
  scene.environment = null;
  camera.update(renderer, scene);
  current = generator.fromCubemap(target.texture);
  target.dispose();
  scene.environment = current.texture;
  scene.environmentIntensity = strength;
}
