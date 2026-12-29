// Turns a grid from world.blood into a three.js scene.
import * as THREE from 'three';
import { texture, shadowTexture } from './textures.js';
import { decorate } from './decor.js';
import { createStructures } from './structures.js';
import { createWater } from './water.js';
import { occlusion, wallOcclusion, relief } from './realism.js';
import { architecture } from './architecture.js';
import { jungle } from './jungle.js';

export const CELL = 4.2;
export const SIZE = 57;
const SPAN = CELL * SIZE;
const dummy = new THREE.Object3D();
const black = new THREE.Color(0x0a0a0a);
const at = (i) => [((i % SIZE) + 0.5) * CELL, (Math.floor(i / SIZE) + 0.5) * CELL];
export const center = (x, y) => new THREE.Vector3((x + 0.5) * CELL, 0, (y + 0.5) * CELL);

function surface(name, rx, ry, extra = {}) {
  const map = texture(name, rx, ry);
  return new THREE.MeshStandardMaterial({ map, normalMap: relief(map), roughness: 0.82, ...extra });
}

function instances(geometry, material, placements, shadow = true) {
  const mesh = new THREE.InstancedMesh(geometry, material, Math.max(1, placements.length));
  mesh.count = placements.length;
  placements.forEach(([x, y, z, rx = 0, ry = 0], i) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(rx, ry, 0, 'YXZ');
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  });
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  return mesh;
}

function box(w, h, d, color, x, y, z, extra) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...extra }));
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}

const props = {
  chair: () => [box(0.55, 0.07, 0.55, 0x5b4a22, 0, 0.5, 0), box(0.55, 0.6, 0.07, 0x5b4a22, 0, 0.83, -0.25),
    ...[-0.23, 0.23].flatMap((x) => [-0.23, 0.23].map((z) => box(0.05, 0.5, 0.05, 0x2c2410, x, 0.25, z)))],
  desk: () => [box(1.5, 0.06, 0.8, 0x6e6a60, 0, 0.76, 0), box(0.06, 0.76, 0.75, 0x44423c, -0.7, 0.38, 0), box(0.06, 0.76, 0.75, 0x44423c, 0.7, 0.38, 0),
    box(0.6, 0.38, 0.05, 0x101216, 0, 1.05, -0.2, { emissive: 0x1c3a66 }), box(0.5, 0.06, 0.5, 0x222430, 0, 0.5, 0.65), box(0.5, 0.6, 0.07, 0x222430, 0, 0.85, 0.9)],
  car: () => [box(1.7, 0.62, 2.7, 0x565a5e, 0, 0.55, 0, { roughness: 0.95 }), box(1.55, 0.5, 1.4, 0x60646a, 0, 1.1, -0.15, { roughness: 0.95 }),
    ...[-0.8, 0.8].flatMap((x) => [-0.95, 0.95].map((z) => box(0.2, 0.55, 0.55, 0x0b0b0c, x, 0.28, z)))],
  block: () => [box(0.9, 0.9, 0.9, 0xc4586c, 0, 0.45, 0), box(0.55, 0.55, 0.55, 0x4d9b86, 0.1, 1.18, 0.05)],
  door: () => [box(0.14, 2.4, 0.14, 0xf2eee0, -0.6, 1.2, 0), box(0.14, 2.4, 0.14, 0xf2eee0, 0.6, 1.2, 0), box(1.34, 0.14, 0.14, 0xf2eee0, 0, 2.45, 0),
    box(1.05, 2.3, 0.07, 0x8a4a34, 0, 1.15, 0)],
};

function makeProp(kind) {
  const group = new THREE.Group();
  group.add(...props[kind]());
  return group;
}

export function buildScene(config, grid, level, avoid) {
  const scene = new THREE.Scene();
  const H = config.height;
  const [fogColor, fogDensity] = config.fog;
  const gloom = config.grass ? 0.55 : 0.4;
  const haze = new THREE.Color(fogColor).multiplyScalar(gloom + 0.1);
  scene.fog = new THREE.FogExp2(haze, fogDensity * 0.9);
  scene.background = haze;
  const [skyColor, groundColor, skyPower] = config.sky;
  scene.add(new THREE.HemisphereLight(skyColor, groundColor, skyPower * gloom));

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(SPAN, SPAN), surface(config.floor, SPAN / 3, SPAN / 3,
    { roughness: config.floorGloss ?? (config.floor === 'pooltile' ? 0.12 : 0.85), aoMap: occlusion(grid, false), aoMapIntensity: 1 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(SPAN / 2, 0, SPAN / 2);
  floor.receiveShadow = true;
  scene.add(floor);
  if (config.ceiling) {
    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(SPAN, SPAN), surface(config.ceiling, SPAN / 3, SPAN / 3, { aoMap: occlusion(grid, true) }));
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(SPAN / 2, H, SPAN / 2);
    scene.add(ceiling);
  }

  // Walls that touch open space, plus contact shadows along their feet and heads.
  const walls = [];
  const pillars = [];
  const water = [];
  const shadows = [];
  const solid = (x, y) => x < 0 || y < 0 || x >= SIZE || y >= SIZE || grid[y * SIZE + x] === 1;
  for (let i = 0; i < SIZE * SIZE; i += 1) {
    const x = i % SIZE;
    const y = Math.floor(i / SIZE);
    const [px, pz] = at(i);
    const cell = grid[i];
    if (cell === 2) pillars.push([px, H / 2, pz]);
    if (cell === 3) water.push([px, 0.28, pz, -Math.PI / 2]);
    if (cell === 1) {
      if (!solid(x - 1, y) || !solid(x + 1, y) || !solid(x, y - 1) || !solid(x, y + 1)) walls.push([px, H / 2, pz]);
      continue;
    }
    for (const [dx, dy, turn] of [[0, -1, 0], [1, 0, -Math.PI / 2], [0, 1, Math.PI], [-1, 0, Math.PI / 2]]) {
      if (!solid(x + dx, y + dy)) continue;
      const sx = px + dx * (CELL / 2 - 0.3);
      const sz = pz + dy * (CELL / 2 - 0.3);
      shadows.push([sx, 0.006, sz, -Math.PI / 2, turn]);
    }
  }
  const tall = Math.max(1, H / 3);
  const lit = config.wall === 'house' ? 'houseGlow' : config.glow;
  const wallExtra = lit ? { emissiveMap: texture(lit, 1, 1), emissive: 0xffffff, emissiveIntensity: 1.3 } : {};
  if (!config.jungle) scene.add(instances(new THREE.BoxGeometry(CELL, H, CELL), surface(config.wall, config.wall === 'house' ? 1 : CELL / 3, config.wall === 'house' ? 1 : tall, { aoMap: wallOcclusion(), ...wallExtra }), walls));
  if (!config.jungle) scene.add(instances(config.round ? new THREE.CylinderGeometry(0.55, 0.55, H, 32) : new THREE.BoxGeometry(0.96, H, 0.96), surface(config.pillar, config.round ? 2 : 0.5, tall, { aoMap: wallOcclusion() }), pillars));
  if (!config.jungle) scene.add(instances(new THREE.PlaneGeometry(CELL, 0.6), new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false }), shadows, false));

  if (config.wall === 'house') {
    const roofs = walls.map(([x, , z]) => [x, H + 0.8, z, 0, Math.PI / 4]);
    scene.add(instances(new THREE.ConeGeometry(CELL * 0.72, 1.6, 4), new THREE.MeshStandardMaterial({ color: 0x2a2230 }), roofs, false));
  }

  const time = { value: 0 };
  let mirror = null;
  const surfaces = [];
  if (water.length) {
    mirror = createWater(config.water ?? 0x38b8c0);
    const sheet = instances(new THREE.PlaneGeometry(CELL, CELL), mirror.material, water.map(([x, , z, turn]) => [x, 0.1, z, turn]), false);
    scene.add(sheet);
    surfaces.push(sheet);
  }

  if (config.grass) {
    const blade = new THREE.ConeGeometry(0.03, 0.34, 3);
    blade.translate(0, 0.17, 0);
    const blades = [];
    for (let i = 0; i < 46000; i += 1) {
      const x = 3 + Math.random() * (SPAN - 6);
      const z = 3 + Math.random() * (SPAN - 6);
      if (grid[Math.floor(z / CELL) * SIZE + Math.floor(x / CELL)] === 0) blades.push([x, 0, z, (Math.random() - 0.5) * 0.5, Math.random() * 6]);
    }
    scene.add(instances(blade, new THREE.MeshStandardMaterial({ color: 0x7fae3e }), blades, false));
  }

  if (!config.ceiling) scene.add(sky(config));

  // Furniture on prop cells; the grid already makes it solid.
  const parked = [];
  if (config.prop) {
    for (let i = 0; i < SIZE * SIZE; i += 1) {
      if (grid[i] !== 4) continue;
      const item = makeProp(config.prop);
      const [px, pz] = at(i);
      item.position.set(px, 0, pz);
      item.rotation.y = ((i * 37) % 4) * (Math.PI / 2);
      scene.add(item);
      parked.push(item);
    }
  }
  if (config.wall !== 'house' && !config.jungle) addSkirting(scene, grid);

  if (config.doors) addDoors(scene, grid);
  if (config.pipes) addPipes(scene, grid, H);
  architecture(scene, config, grid, level, time);
  const forest = config.jungle ? jungle(scene, grid) : null;
  if (config.mist) addMist(scene, grid);
  const lamps = addLamps(scene, config, grid);
  let seed = 77 + level * 13;
  const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
  const structures = createStructures(scene, grid, config, rnd);
  // Nothing may stand on a note, the exit, a door or a deck.
  const cellOf = (p) => Math.floor(p.z / CELL) * SIZE + Math.floor(p.x / CELL);
  const taken = new Set(avoid.map(cellOf));
  structures.doors.forEach((d) => taken.add(cellOf(d)));
  for (const d of structures.decks) for (let dz = -1; dz <= 1; dz += 1) for (let dx = -1; dx <= 1; dx += 1) taken.add(cellOf({ x: d.x + dx * CELL, z: d.z + 1.6 + dz * CELL }));
  const { furniture, things, goo, wet, dust } = decorate(scene, config, level, grid, time, taken);
  return { scene, forest, furniture: parked.concat(furniture), lamps, water: mirror, surfaces, structures, things, time, goo, wet, dust };
}

function sky(config) {
  const night = config.night ? 1 : 0;
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { night: { value: night }, horizon: { value: new THREE.Color(config.fog[0]) } },
    vertexShader: 'varying vec3 d; void main() { d = normalize(position); gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position.z = gl_Position.w * 0.9999; }',
    fragmentShader: `uniform float night; uniform vec3 horizon; varying vec3 d;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y); }
      void main() {
        vec3 top = mix(vec3(0.20, 0.45, 0.85), vec3(0.004, 0.008, 0.03), night);
        vec3 c = mix(horizon, top, pow(max(d.y, 0.0), 0.55));
        vec2 p = d.xz / (d.y + 0.18);
        float cloud = smoothstep(0.5, 0.8, noise(p * 2.0) * 0.6 + noise(p * 6.0) * 0.3 + noise(p * 17.0) * 0.1);
        c = mix(c, mix(vec3(1.0), vec3(0.03, 0.04, 0.09), night), cloud * step(0.0, d.y));
        c += night * step(0.995, hash(floor(p * 90.0))) * (1.0 - cloud) * 0.8;
        // A moon (or a sun) that is a little too large and too round.
        float disc = dot(d, normalize(vec3(0.4, 0.45, -0.8)));
        c += smoothstep(0.9975, 0.998, disc) * mix(vec3(1.0, 0.95, 0.8), vec3(0.8, 0.85, 0.95), night);
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(200, 32, 16), material);
  dome.frustumCulled = false;
  return dome;
}

function addDoors(scene, grid) {
  const doors = [];
  for (let i = SIZE; i < SIZE * (SIZE - 1); i += 1) {
    if (grid[i] !== 1 || i % 2) continue;
    const [px, pz] = at(i);
    if (grid[i + SIZE] === 0) doors.push([px, 1.15, pz + CELL / 2 + 0.02]);
    else if (grid[i - SIZE] === 0) doors.push([px, 1.15, pz - CELL / 2 - 0.02, 0, Math.PI]);
  }
  scene.add(instances(new THREE.BoxGeometry(1.1, 2.3, 0.05), surface('wood', 1, 2), doors, false));
  scene.add(instances(new THREE.SphereGeometry(0.05), new THREE.MeshStandardMaterial({ color: 0xd8b060, metalness: 0.9, roughness: 0.25 }),
    doors.map(([x, , z, , turn]) => [x + 0.38, 1.1, z + (turn ? -0.07 : 0.07)]), false));
}

function addPipes(scene, grid, H) {
  const along = [];
  for (let i = SIZE; i < SIZE * (SIZE - 1); i += 1) {
    if (grid[i] !== 0) continue;
    const [px, pz] = at(i);
    const horizontal = grid[i - 1] === 0 || grid[i + 1] === 0;
    for (const off of [-1.5, 1.55]) {
      along.push(horizontal ? [px, H - 0.25, pz + off, 0, Math.PI / 2] : [px + off, H - 0.25, pz, 0, 0]);
    }
  }
  const pipe = new THREE.CylinderGeometry(0.12, 0.12, CELL, 10);
  pipe.rotateX(Math.PI / 2);
  scene.add(instances(pipe, new THREE.MeshStandardMaterial({ color: 0x6b4634, metalness: 0.7, roughness: 0.4 }), along, false));
}

/** Banks of fog lying over the street. */
function addMist(scene, grid) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const soft = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  soft.addColorStop(0, 'rgba(190,200,220,0.5)');
  soft.addColorStop(1, 'rgba(190,200,220,0)');
  g.fillStyle = soft;
  g.fillRect(0, 0, 128, 128);
  const material = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: 0.3, depthWrite: false });
  for (let i = SIZE; i < SIZE * (SIZE - 1); i += 7) {
    if (grid[i] !== 0) continue;
    const sprite = new THREE.Sprite(material);
    const [x, z] = at(i);
    sprite.position.set(x, 0.5 + (i % 5) * 0.2, z);
    sprite.scale.set(9, 2.2, 1);
    scene.add(sprite);
  }
}

/** Dark skirting boards: they give walls a base and a scale. */
function addSkirting(scene, grid) {
  const boards = [];
  for (let i = SIZE; i < SIZE * (SIZE - 1); i += 1) {
    if (grid[i] === 1) continue;
    const [px, pz] = at(i);
    for (const [dx, dy, turn] of [[0, -1, 0], [1, 0, Math.PI / 2], [0, 1, 0], [-1, 0, Math.PI / 2]]) {
      if (grid[i + dx + dy * SIZE] === 1) boards.push([px + dx * (CELL / 2 - 0.02), 0.09, pz + dy * (CELL / 2 - 0.02), 0, turn]);
    }
  }
  scene.add(instances(new THREE.BoxGeometry(CELL, 0.18, 0.05), new THREE.MeshStandardMaterial({ color: 0x18130c, roughness: 0.6 }), boards, false));
}

/** Glowing fixtures everywhere; only the nearest ones get a real light (see `relight`). */
function addLamps(scene, config, grid) {
  if (!config.lamp) return null;
  const [color, power, spacing, style] = config.lamp;
  const H = config.height;
  const spots = [];
  for (let y = 1; y < SIZE - 1; y += 1) {
    for (let x = 1; x < SIZE - 1; x += 1) {
      const cell = grid[y * SIZE + x];
      if ((cell === 0 || cell === 3) && (x + (spacing > 4 ? 2 : 1)) % spacing === 1 && y % spacing === 1) {
        spots.push(new THREE.Vector3((x + 0.5) * CELL, style === 'street' ? 4.2 : style === 'sconce' ? 2.3 : H - 0.04, (y + 0.5) * CELL));
      }
    }
  }
  const shapes = {
    panel: () => new THREE.BoxGeometry(1.4, 0.05, 0.7), skylight: () => new THREE.BoxGeometry(2.4, 0.05, 2.4),
    tube: () => new THREE.BoxGeometry(2.2, 0.08, 0.12), bulb: () => new THREE.SphereGeometry(0.11, 10, 8),
    sconce: () => new THREE.SphereGeometry(0.17, 12, 10), street: () => new THREE.SphereGeometry(0.28, 14, 10),
  };
  const glow = new THREE.MeshBasicMaterial({ toneMapped: false });
  const fixtures = instances(shapes[style](), glow, spots.map((p) => [p.x, p.y, p.z]), false);
  const tint = new THREE.Color(color).multiplyScalar(1.5);
  spots.forEach((_, i) => fixtures.setColorAt(i, tint));
  scene.add(fixtures);
  if (style === 'street') {
    scene.add(instances(new THREE.CylinderGeometry(0.07, 0.09, 4.2), new THREE.MeshStandardMaterial({ color: 0x15171c }), spots.map((p) => [p.x, 2.1, p.z]), false));
  }
  const pool = Array.from({ length: 8 }, () => {
    const light = new THREE.PointLight(color, 0, spacing * CELL * 1.7, 1.6);
    scene.add(light);
    return light;
  });
  const lamps = { spots, fixtures, pool, tint, power: power * 1.15, off: new Set(), flicker: new Map(), next: 2 };
  // Some fixtures have been dead for a long time.
  spots.forEach((_, i) => { if (i % 6 === 3) switchLamp(lamps, i, false); });
  return lamps;
}

export function relight(lamps, position, time) {
  if (!lamps) return;
  const near = lamps.spots.map((p, i) => [(p.x - position.x) ** 2 + (p.z - position.z) ** 2, i]).sort((a, b) => a[0] - b[0]);
  // Now and then a nearby tube stutters. Never more than three dips a second.
  if (time > 0 && time > lamps.next) {
    const pickable = near.slice(0, 6).filter(([, i]) => !lamps.off.has(i));
    if (pickable.length) lamps.flicker.set(pickable[Math.floor(Math.random() * pickable.length)][1], time);
    lamps.next = time + 1.5 + Math.random() * 4.5;
  }
  for (const [i, began] of lamps.flicker) {
    const age = time - began;
    const dark = age < 1.6 && (age < 0.14 || (age > 0.42 && age < 0.56) || (age > 0.9 && age < 1.45));
    lamps.fixtures.setColorAt(i, dark || lamps.off.has(i) ? black : lamps.tint);
    lamps.fixtures.instanceColor.needsUpdate = true;
    if (age >= 1.6 || time <= 0) lamps.flicker.delete(i); else lamps.flicker.set(i, began);
  }
  lamps.pool.forEach((light, k) => {
    const entry = near[k];
    if (!entry) { light.intensity = 0; return; }
    const i = entry[1];
    light.position.copy(lamps.spots[i]);
    light.position.y -= 0.25;
    // Some tubes are dying; their shimmer is slow and shallow on purpose.
    const dying = i % 11 === 3 ? 0.8 + 0.2 * Math.sin(time * 7 + i) * Math.sin(time * 2.3) : 1;
    const age = time - (lamps.flicker.get(i) ?? -10);
    const stutter = age < 0.14 || (age > 0.42 && age < 0.56) || (age > 0.9 && age < 1.45) ? 0.05 : 1;
    light.intensity = lamps.off.has(i) ? 0 : lamps.power * dying * stutter;
  });
}

export function switchLamp(lamps, index, on) {
  if (on) lamps.off.delete(index); else lamps.off.add(index);
  lamps.fixtures.setColorAt(index, on ? lamps.tint : black);
  lamps.fixtures.instanceColor.needsUpdate = true;
}

export function disposeScene(scene) {
  scene.traverse((o) => {
    o.geometry?.dispose();
    for (const m of [o.material].flat()) {
      if (!m) continue;
      m.map?.dispose();
      m.dispose();
    }
  });
}
