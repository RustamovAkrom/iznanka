// The things a task is about. Each comes back as { object, spin?, wheel?, lever?, eye?, light? }.
import * as THREE from 'three';
import { mat, glow, group, box, rod, ball, ring } from './kit.js';

const steel = () => mat(0x8a9096, { metalness: 0.85, roughness: 0.35 });
const dark = () => mat(0x17191c, { metalness: 0.4, roughness: 0.4 });

/** Something small that hangs in the air, turning, lit so it can be seen from far off. */
function floating(build) {
  const object = group();
  const spin = group();
  spin.position.y = 1.15;
  build(spin);
  spin.add(new THREE.PointLight(0xffdc80, 2.5, 7, 1.5));
  object.add(spin);
  return { object, spin };
}

const card = (w, h, color) => new THREE.Mesh(new THREE.PlaneGeometry(w, h),
  new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, toneMapped: false }));

function wheelOn(object, color, y, z, radius) {
  const wheel = group();
  wheel.position.set(0, y, z);
  ring(wheel, mat(color, { metalness: 0.6, roughness: 0.4 }), radius, 0.045, 0, 0, 0);
  for (let k = 0; k < 3; k += 1) box(wheel, mat(color, { metalness: 0.6 }), radius * 1.94, 0.04, 0.04, 0, 0, 0, 0, 0, k * 1.047);
  object.add(wheel);
  return wheel;
}

/** A small red lamp that shows a recording is being made. */
function tally(object, x, y, z) {
  const light = ball(object, glow(0xff2010), 0.05, x, y, z);
  light.visible = false;
  return light;
}

const THINGS = {
  tape: () => floating((g) => { box(g, dark(), 0.42, 0.27, 0.08, 0, 0, 0); for (const x of [-0.1, 0.1]) ball(g, glow(0xd8d0b8), 0.045, x, 0, 0.04); box(g, glow(0xfff4c8), 0.3, 0.06, 0.01, 0, 0.09, 0.045); }),
  badge: () => floating((g) => { g.add(card(0.26, 0.36, 0xe8f0f8)); box(g, glow(0x50606c), 0.12, 0.13, 0.015, 0, 0.04, 0); box(g, glow(0x2060a0), 0.26, 0.05, 0.015, 0, -0.14, 0); }),
  fuse: () => floating((g) => { rod(g, glow(0xf0e0b0), 0.06, 0.28, 0, 0, 0); for (const y of [-0.16, 0.16]) rod(g, steel(), 0.072, 0.07, 0, y, 0); }),
  letter: () => floating((g) => { g.add(card(0.4, 0.27, 0xf4ecd8)); ball(g, glow(0xa02818), 0.035, 0, 0, 0.01); }),
  bone: () => floating((g) => { g.add(card(0.34, 0.2, 0xd8c890)); ring(g, steel(), 0.05, 0.008, -0.2, 0.1, 0); }),
  photo: () => floating((g) => { g.add(card(0.34, 0.42, 0xf8f4e8)); box(g, glow(0x8a7058), 0.27, 0.27, 0.012, 0, 0.045, 0); }),
  sheet: () => floating((g) => { g.add(card(0.34, 0.44, 0xfff4c8)); for (let k = 0; k < 5; k += 1) box(g, dark(), 0.24, 0.012, 0.012, 0, 0.13 - k * 0.065, 0); }),
  valve: () => { const object = group(); rod(object, mat(0x3a302a, { metalness: 0.8 }), 0.09, 1.1, 0, 0.55, 0); return { object, wheel: wheelOn(object, 0xa82014, 1.2, 0, 0.32) }; },
  tap: () => { const object = group(); rod(object, mat(0x6a5a30, { metalness: 0.8 }), 0.05, 0.8, 0, 0.4, 0); rod(object, mat(0x6a5a30, { metalness: 0.8 }), 0.04, 0.3, 0, 0.8, 0.14, Math.PI / 2); return { object, wheel: wheelOn(object, 0x207040, 0.92, 0, 0.17) }; },
  generator: () => { const object = group(); box(object, mat(0x8a6a10, { metalness: 0.5, roughness: 0.5 }), 1.1, 0.75, 0.6, 0, 0.45, 0); box(object, dark(), 1.2, 0.08, 0.7, 0, 0.05, 0); rod(object, steel(), 0.07, 0.6, -0.35, 1.05, 0); ball(object, glow(0xff8020), 0.05, 0.35, 0.88, 0.2); return { object, wheel: wheelOn(object, 0x22252a, 0.48, 0.34, 0.24) }; },
  reel: () => { const object = group(); rod(object, dark(), 0.04, 1, 0, 0.5, 0); box(object, dark(), 0.34, 0.3, 0.55, 0, 1.12, -0.1); rod(object, steel(), 0.08, 0.2, 0, 1.12, -0.46, Math.PI / 2); ball(object, glow(0xfff0c0), 0.06, 0, 1.12, -0.55); return { object, wheel: wheelOn(object, 0x9aa0a6, 1.38, 0.2, 0.22) }; },
  lever: (color) => leverOn(0x34383c, color),
  switch: (color) => leverOn(0x2a2018, color),
  brake: (color) => leverOn(0x5a666e, color),
  camera: () => { const object = group(); rod(object, dark(), 0.035, 1.6, 0, 0.8, 0); const eye = group(); eye.position.y = 1.7; box(eye, mat(0x6a7076, { metalness: 0.7 }), 0.3, 0.24, 0.42, 0, 0, 0); rod(eye, dark(), 0.1, 0.18, 0, 0, 0.27, Math.PI / 2); ball(eye, glow(0x80c0ff), 0.055, 0, 0, 0.36); const light = tally(eye, 0.1, 0.17, 0.18); object.add(eye); return { object, eye, light }; },
  board: () => { const object = group(); for (const x of [-0.6, 0.6]) rod(object, dark(), 0.03, 1.5, x, 0.75, 0); box(object, mat(0x14301f, { roughness: 0.8 }), 1.35, 0.85, 0.05, 0, 1.35, 0); for (let k = 0; k < 4; k += 1) box(object, glow(0x9aa89c), 0.9 - k * 0.12, 0.02, 0.01, -0.08, 1.6 - k * 0.15, 0.033); return { object, light: tally(object, 0.55, 1.86, 0) }; },
  chair: () => { const object = group(); const skin = mat(0x3a2a22, { roughness: 0.6 }); box(object, skin, 0.6, 0.1, 0.6, 0, 0.5, 0); box(object, skin, 0.6, 1, 0.1, 0, 1, -0.3); for (const x of [-0.27, 0.27]) { rod(object, steel(), 0.03, 0.5, x, 0.25, 0.25); rod(object, steel(), 0.03, 0.5, x, 0.25, -0.25); box(object, steel(), 0.08, 0.05, 0.5, x * 1.2, 0.72, 0); } box(object, dark(), 0.62, 0.06, 0.12, 0, 1.15, -0.25); return { object, light: tally(object, 0, 1.6, -0.3) }; },
  phone: () => { const object = group(); box(object, mat(0x2a1a10), 0.6, 0.9, 0.5, 0, 0.45, 0); box(object, mat(0x14100e, { roughness: 0.15 }), 0.34, 0.12, 0.24, 0, 0.96, 0); rod(object, mat(0x14100e, { roughness: 0.15 }), 0.05, 0.38, 0, 1.08, 0, 0, 0, Math.PI / 2); return { object }; },
  battery: () => { const object = group(); box(object, dark(), 0.42, 0.3, 0.26, 0, 0.15, 0); for (const x of [-0.12, 0.12]) rod(object, steel(), 0.035, 0.07, x, 0.33, 0); box(object, glow(0x40ff80), 0.3, 0.05, 0.27, 0, 0.18, 0); return { object }; },
  toy: (color) => { const object = group(); box(object, mat(color, { roughness: 0.5 }), 0.36, 0.36, 0.36, 0, 0.18, 0); box(object, glow(0xfff4d0), 0.2, 0.2, 0.37, 0, 0.18, 0); return { object }; },
  linen: () => { const object = group(); ball(object, mat(0xd0d4cc, { roughness: 0.95 }), 0.24, 0, 0.2, 0); ball(object, mat(0xd0d4cc, { roughness: 0.95 }), 0.08, 0, 0.45, 0); ring(object, glow(0x40c8ff), 0.1, 0.02, 0, 0.4, 0, Math.PI / 2); return { object }; },
  tank: () => { const object = group(); rod(object, mat(0xc8a020, { metalness: 0.7 }), 0.14, 0.55, 0, 0.3, 0); ball(object, mat(0xc8a020, { metalness: 0.7 }), 0.14, 0, 0.57, 0); rod(object, steel(), 0.04, 0.12, 0, 0.74, 0); ring(object, glow(0x40c8ff), 0.145, 0.015, 0, 0.35, 0, Math.PI / 2); return { object }; },
  drip: () => { const object = group(); box(object, mat(0x9ad8e8, { roughness: 0.1, transparent: true, opacity: 0.75 }), 0.22, 0.34, 0.1, 0, 0.19, 0); box(object, glow(0x70e0ff), 0.18, 0.16, 0.105, 0, 0.12, 0); rod(object, steel(), 0.012, 0.14, 0, 0.42, 0); return { object }; },
};

function leverOn(body, color) {
  const object = group();
  box(object, mat(body, { metalness: 0.8, roughness: 0.4 }), 0.5, 1.2, 0.3, 0, 0.6, 0);
  ball(object, glow(color), 0.12, 0, 1.36, 0);
  const lever = group();
  lever.position.set(0, 0.85, 0.17);
  rod(lever, mat(0xc8ccd0, { metalness: 0.9 }), 0.03, 0.4, 0, 0.18, 0.04, 0.3);
  object.add(lever);
  return { object, lever };
}

export const thingFor = (name, color) => THINGS[name](color);
