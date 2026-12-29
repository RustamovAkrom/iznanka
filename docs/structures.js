// Doors that open and stairs that can be climbed.
import * as THREE from 'three';
import { CELL, SIZE } from './scene.js';
import { texture } from './textures.js';
import { sfx } from './sfx.js';

const OPENING = 1.7;

function slab(parent, material, w, h, d, x, y, z) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function createStructures(scene, grid, config, rnd) {
  const solids = []; // axis-aligned boxes: { x, z, hw, hd, door? }
  const doors = [];
  const decks = [];

  // --- doors, in one-cell passages ---
  const passages = [];
  for (let i = SIZE * 3; i < SIZE * (SIZE - 2); i += 1) {
    if (grid[i] !== 0) continue;
    const eastWest = grid[i - 1] === 1 && grid[i + 1] === 1 && grid[i - SIZE] === 0 && grid[i + SIZE] === 0;
    const northSouth = grid[i - SIZE] === 1 && grid[i + SIZE] === 1 && grid[i - 1] === 0 && grid[i + 1] === 0;
    if (eastWest || northSouth) passages.push([i, eastWest]);
  }
  const wallMaterial = new THREE.MeshStandardMaterial({ map: texture(config.wall, 0.4, 1), roughness: 0.85 });
  const wood = new THREE.MeshStandardMaterial({ map: texture('wood', 1, 1.5), roughness: 0.6 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xc8a050, metalness: 0.9, roughness: 0.25 });
  const H = config.height;
  for (let n = 0; n < (config.doorways ?? 0) && passages.length; n += 1) {
    const [i, eastWest] = passages.splice(Math.floor(rnd() * passages.length), 1)[0];
    const x = ((i % SIZE) + 0.5) * CELL;
    const z = (Math.floor(i / SIZE) + 0.5) * CELL;
    const frame = new THREE.Group();
    frame.position.set(x, 0, z);
    if (!eastWest) frame.rotation.y = Math.PI / 2;
    const jamb = (CELL - OPENING) / 2;
    for (const side of [-1, 1]) {
      const off = side * (OPENING / 2 + jamb / 2);
      slab(frame, wallMaterial, jamb, H, 0.24, off, H / 2, 0);
      solids.push(eastWest ? { x: x + off, z, hw: jamb / 2, hd: 0.12 } : { x, z: z - off, hw: 0.12, hd: jamb / 2 });
    }
    slab(frame, wallMaterial, OPENING, H - 2.5, 0.24, 0, 2.5 + (H - 2.5) / 2, 0);
    const hinge = new THREE.Group();
    hinge.position.set(-OPENING / 2, 0, 0);
    slab(hinge, wood, OPENING - 0.04, 2.48, 0.08, OPENING / 2, 1.25, 0);
    for (const face of [-0.08, 0.08]) slab(hinge, brass, 0.07, 0.07, 0.07, OPENING - 0.2, 1.1, face);
    frame.add(hinge);
    scene.add(frame);
    const leaf = eastWest ? { x, z, hw: OPENING / 2, hd: 0.06 } : { x, z, hw: 0.06, hd: OPENING / 2 };
    solids.push(leaf);
    doors.push({ x, z, hinge, leaf, open: false, swing: 0 });
  }

  // --- raised decks with a flight of steps, where there is room for them ---
  const rooms = [];
  for (let y = 3; y < SIZE - 3; y += 1) {
    for (let x = 3; x < SIZE - 3; x += 1) {
      let clear = true;
      for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) clear &&= grid[(y + dy) * SIZE + x + dx] === 0 || grid[(y + dy) * SIZE + x + dx] === 3;
      if (clear) rooms.push([x, y]);
    }
  }
  const rise = H >= 4.5 ? 2.2 : 1.2;
  const step = rise / Math.ceil(rise / 0.2);
  const plank = new THREE.MeshStandardMaterial({ map: texture(config.deck ?? 'wood', 1, 1), roughness: 0.7 });
  const rail = new THREE.MeshStandardMaterial({ color: 0x1c1a18, metalness: 0.7, roughness: 0.4 });
  const taken = [];
  for (let n = 0; n < (config.decks ?? 0) && rooms.length; n += 1) {
    // The first deck is the one nearest the entrance, so it gets found.
    const at = n === 0 ? 0 : Math.floor(rnd() * rooms.length);
    const [cx, cy] = rooms.splice(at, 1)[0];
    if (taken.some(([ox, oy]) => Math.abs(ox - cx) < 4 && Math.abs(oy - cy) < 4)) { n -= 1; continue; }
    taken.push([cx, cy]);
    const x = (cx + 0.5) * CELL;
    const z = (cy + 0.5) * CELL;
    const run = (rise / step) * 0.32;
    const deck = { x, z: z - 1.6, hw: 2, hd: 1.6, h: rise, run, step };
    decks.push(deck);
    slab(scene, plank, deck.hw * 2, 0.18, deck.hd * 2, x, rise - 0.09, deck.z);
    for (const dx of [-1.9, 1.9]) for (const dz of [-1.5, 1.5]) slab(scene, rail, 0.14, rise, 0.14, x + dx, rise / 2, deck.z + dz);
    for (let k = 0; k < rise / step; k += 1) {
      const top = rise - (k + 1) * step + step;
      slab(scene, plank, 1.6, 0.09, 0.34, x, top - step / 2, deck.z + deck.hd + (k + 0.5) * 0.32);
    }
    // Railings on the three closed sides.
    for (const [w, d, ox, oz] of [[4, 0.06, 0, -1.55], [0.06, 3.1, -1.95, 0], [0.06, 3.1, 1.95, 0]]) {
      slab(scene, rail, w, 0.06, d, x + ox, rise + 0.95, deck.z + oz);
      for (let p = -1; p <= 1; p += 0.5) slab(scene, rail, 0.05, 0.95, 0.05, x + ox + (w > 1 ? p * 1.95 : 0), rise + 0.47, deck.z + oz + (w > 1 ? 0 : p * 1.5));
    }
  }

  /** Height of whatever can be stood on at (x, z). */
  function ground(x, z) {
    let h = 0;
    for (const d of decks) {
      if (Math.abs(x - d.x) <= d.hw && Math.abs(z - d.z) <= d.hd) h = Math.max(h, d.h);
      const along = z - (d.z + d.hd);
      if (Math.abs(x - d.x) <= 0.85 && along > 0 && along < d.run) h = Math.max(h, d.h - Math.floor(along / 0.32) * d.step);
    }
    return h;
  }

  /** Pushes a body out of door frames and closed doors. */
  function pushOut(body, radius) {
    for (const s of solids) {
      if (s.gone) continue;
      const dx = body.x - s.x;
      const dz = body.z - s.z;
      const ox = s.hw + radius - Math.abs(dx);
      const oz = s.hd + radius - Math.abs(dz);
      if (ox <= 0 || oz <= 0) continue;
      if (ox < oz) body.x += dx < 0 ? -ox : ox;
      else body.z += dz < 0 ? -oz : oz;
    }
  }

  return {
    ground,
    pushOut,
    decks,
    doors,
    /** The door the player is looking at, if close enough to touch. */
    doorInReach(player) {
      return doors.find((d) => {
        const gap = Math.hypot(d.x - player.x, d.z - player.z);
        const facing = ((d.x - player.x) * -Math.sin(player.yaw) + (d.z - player.z) * -Math.cos(player.yaw)) / (gap || 1);
        return gap < 2.4 && facing > 0.5;
      });
    },
    toggle(door, player) {
      door.open = !door.open;
      door.leaf.gone = door.open;
      sfx(door.open ? 'creak' : 'slam', door, player);
    },
    update(dt, player) {
      for (const door of doors) {
        door.swing += ((door.open ? 1 : 0) - door.swing) * Math.min(1, dt * 3);
        door.hinge.rotation.y = door.swing * 1.75;
        // Far behind your back, a door you left open shuts itself.
        const gap = Math.hypot(door.x - player.x, door.z - player.z);
        const facing = (door.x - player.x) * -Math.sin(player.yaw) + (door.z - player.z) * -Math.cos(player.yaw);
        if (door.open && gap > 9 && gap < 18 && facing < 0 && Math.random() < dt * 0.15) this.toggle(door, player);
      }
    },
  };
}
