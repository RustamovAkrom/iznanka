// Things of levels 17-21.
import * as THREE from 'three';
import { mat, glow, group, mesh, box, rod, cone, ball, ring, picture } from './kit.js';

const pick = (rnd, list) => list[Math.floor(rnd() * list.length)];

// --- manor ---
function clock(rnd) {
  const g = group();
  const wood = mat(0x3a1c0c, { roughness: 0.3 });
  box(g, wood, 0.6, 2.3, 0.4, 0, 1.15, 0);
  cone(g, wood, 0.42, 0.35, 0, 2.47, 0, 0, Math.PI / 4);
  const face = picture(0.44, 0.44, (c, w) => {
    c.fillStyle = '#e8dcb4'; c.beginPath(); c.arc(w / 2, w / 2, w / 2, 0, 7); c.fill();
    c.strokeStyle = '#201408'; c.lineWidth = 8;
    for (const [a, l] of [[rnd() * 6, 60], [rnd() * 6, 95]]) { c.beginPath(); c.moveTo(w / 2, w / 2); c.lineTo(w / 2 + Math.cos(a) * l, w / 2 + Math.sin(a) * l); c.stroke(); }
  });
  face.position.set(0, 1.85, 0.21);
  const pendulum = group();
  pendulum.position.set(0, 1.45, 0.22);
  const brass = mat(0xc8a050, { metalness: 0.95, roughness: 0.2 });
  rod(pendulum, brass, 0.01, 0.7, 0, -0.35, 0);
  ball(pendulum, brass, 0.09, 0, -0.72, 0);
  g.add(face, pendulum);
  return { object: g, radius: 0.45, hint: 'ударить в часы', use: (item, { sound }) => sound('chime', 1.4),
    tick: (item, dt, { time, sound }) => {
      const swing = Math.sin(time * 3.14 + g.position.x);
      if (Math.sign(swing) !== item.side) { item.side = Math.sign(swing); sound('wood', 0.25); }
      pendulum.rotation.z = swing * 0.22;
    } };
}

function piano() {
  const g = group();
  const black = mat(0x0c0806, { roughness: 0.12, metalness: 0.3 });
  box(g, black, 1.7, 1.3, 0.55, 0, 0.65, -0.15);
  box(g, black, 1.7, 0.1, 0.35, 0, 0.72, 0.28);
  box(g, mat(0xe8e0c8, { roughness: 0.2 }), 1.55, 0.04, 0.2, 0, 0.79, 0.33);
  for (let i = 0; i < 22; i += 1) if (i % 7 !== 2 && i % 7 !== 6) box(g, black, 0.035, 0.03, 0.12, -0.73 + i * 0.069, 0.82, 0.29);
  box(g, mat(0x5a1018), 0.8, 0.08, 0.35, 0, 0.5, 0.8);
  for (const x of [-0.35, 0.35]) box(g, black, 0.06, 0.48, 0.3, x, 0.24, 0.8);
  return { object: g, radius: 1, hint: 'нажать клавиши', use: (item, { sound }) => sound('piano', 1.6),
    tick: (item, dt, { sound }) => { if (Math.random() < dt * 0.015) sound('piano', 0.4); } };
}

function portrait(rnd) {
  const g = group();
  for (const x of [-0.45, 0.45]) rod(g, mat(0x2a1a0c), 0.035, 1.8, x, 0.9, -0.1, 0.1);
  box(g, mat(0xa88038, { metalness: 0.8, roughness: 0.35 }), 1.05, 1.35, 0.07, 0, 1.55, 0);
  const paint = picture(0.9, 1.2, (c, w, h) => {
    c.fillStyle = '#1c140c'; c.fillRect(0, 0, w, h);
    c.fillStyle = pick(rnd, ['#3a2018', '#182430', '#2a2a18']); c.beginPath(); c.ellipse(w / 2, h, 110, 150, 0, 0, 7); c.fill();
    c.fillStyle = '#b89478'; c.beginPath(); c.ellipse(w / 2, h * 0.38, 52, 70, (rnd() - 0.5) * 0.3, 0, 7); c.fill();
    // Features are missing except the eyes, which are too clear.
    for (const x of [-20, 20]) { c.fillStyle = '#f4ece0'; c.beginPath(); c.ellipse(w / 2 + x, h * 0.36, 11, 6, 0, 0, 7); c.fill(); c.fillStyle = '#080404'; c.beginPath(); c.arc(w / 2 + x, h * 0.36, 4.5, 0, 7); c.fill(); }
  });
  paint.position.set(0, 1.55, 0.04);
  g.add(paint);
  return { object: g, radius: 0.55, watches: true };
}

function candelabra(rnd) {
  const g = group();
  const brass = mat(0xb89040, { metalness: 0.9, roughness: 0.3 });
  rod(g, brass, 0.2, 0.05, 0, 0.03, 0);
  rod(g, brass, 0.03, 1.3, 0, 0.68, 0);
  const flames = [];
  for (const x of [-0.25, 0, 0.25]) {
    rod(g, brass, 0.015, 0.25, x / 2, 1.25, 0, 0, 0, x * 3);
    rod(g, mat(0xe8dcc0), 0.025, 0.2 + rnd() * 0.1, x, 1.45, 0);
    flames.push(cone(g, glow(0xffa030), 0.025, 0.09, x, 1.66, 0));
  }
  return { object: g, radius: 0.3, tick: (item, dt, { time }) => flames.forEach((f, i) => f.scale.set(1, 0.8 + 0.35 * Math.abs(Math.sin(time * 9 + i * 2.1)), 1)) };
}

// --- metro ---
function wagon() {
  const g = group();
  const paint = mat(0x2a5a8a, { metalness: 0.6, roughness: 0.35 });
  box(g, paint, 1.5, 2.1, 3.6, 0, 1.35, 0);
  box(g, mat(0xd8d8d0, { metalness: 0.5 }), 1.52, 0.18, 3.62, 0, 2.3, 0);
  for (const z of [-1.2, 0, 1.2]) for (const x of [-0.76, 0.76]) box(g, glow(z ? 0x605830 : 0x201c10), 0.02, 0.7, 0.8, x, 1.65, z);
  for (const z of [-1.3, 1.3]) for (const x of [-0.6, 0.6]) rod(g, mat(0x141416, { metalness: 0.8 }), 0.3, 0.15, x, 0.3, z, 0, 0, Math.PI / 2);
  return { object: g, radius: 1.15 };
}

function bench() {
  const g = group();
  for (let i = 0; i < 4; i += 1) box(g, mat(0x7a5028), 1.8, 0.05, 0.1, 0, 0.46, -0.18 + i * 0.12);
  for (let i = 0; i < 3; i += 1) box(g, mat(0x7a5028), 1.8, 0.1, 0.05, 0, 0.62 + i * 0.13, -0.26);
  for (const x of [-0.8, 0.8]) box(g, mat(0x1c1c20, { metalness: 0.8 }), 0.06, 0.46, 0.5, x, 0.23, 0);
  return { object: g, radius: 0.85 };
}

function turnstile() {
  const g = group();
  const steel = mat(0xa8acb0, { metalness: 0.9, roughness: 0.25 });
  box(g, steel, 0.25, 1, 0.9, -0.45, 0.5, 0);
  const arms = group();
  arms.position.set(-0.28, 0.85, 0);
  for (let i = 0; i < 3; i += 1) {
    const arm = group();
    arm.rotation.x = i * 2.09;
    rod(arm, steel, 0.025, 0.75, 0.38, -0.05, 0, 0, 0, Math.PI / 2);
    arms.add(arm);
  }
  box(g, glow(0x30ff60), 0.12, 0.02, 0.12, -0.45, 1.01, 0.3);
  g.add(arms);
  return { object: g, radius: 0.6, hint: 'крутануть', spin: 0, use: (item, { sound }) => { item.spin = 6; sound('metal'); },
    tick: (item, dt) => { if (item.spin > 0.05) { arms.rotation.x += item.spin * dt; item.spin *= Math.exp(-1.6 * dt); } } };
}

function newspaper(rnd) {
  const g = group();
  for (let i = 0; i < 4; i += 1) box(g, mat(0xc8c0a8, { roughness: 0.95 }), 0.4, 0.03, 0.3, (rnd() - 0.5) * 0.04, 0.02 + i * 0.032, 0, 0, rnd() * 0.3);
  return { object: g, radius: 0, body: { r: 0.14, sound: 'thud', bounce: 0.1 } };
}

// --- water park ---
function slide(rnd) {
  const g = group();
  const paint = mat(pick(rnd, [0xff3ca0, 0x20d8e8, 0xffd420]), { roughness: 0.08, metalness: 0.2 });
  const points = [[0, 3.4, -1], [0.7, 2.7, -0.4], [0.2, 2, 0.5], [-0.7, 1.3, 0.2], [-0.2, 0.7, -0.5], [0.4, 0.35, 0.9]];
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  mesh(g, new THREE.TubeGeometry(curve, 60, 0.3, 14), paint, 0, 0, 0);
  rod(g, mat(0x909498, { metalness: 0.9 }), 0.08, 3.4, 0, 1.7, -1);
  return { object: g, radius: 1.15 };
}

function swimRing(rnd) {
  const g = group();
  ring(g, mat(pick(rnd, [0xff5a48, 0x30c8ff, 0xffe030, 0x60e070]), { roughness: 0.15 }), 0.34, 0.13, 0, 0.13, 0, Math.PI / 2);
  return { object: g, radius: 0, floats: true, body: { r: 0.4, sound: 'rubber', bounce: 0.7 } };
}

function beachBall() {
  const g = group();
  const stripes = picture(1, 0.5, (c, w, h) => ['#e83030', '#f8f4e8', '#3068e0', '#f8f4e8', '#f8c820', '#f8f4e8'].forEach((s, i) => { c.fillStyle = s; c.fillRect((i * w) / 6, 0, w / 6 + 1, h); }));
  const sphere = ball(g, stripes.material, 0.35, 0, 0.35, 0);
  sphere.name = 'ball';
  return { object: g, radius: 0, floats: true, body: { r: 0.35, sound: 'rubber', bounce: 0.82, friction: 0.8 } };
}

function umbrella(rnd) {
  const g = group();
  rod(g, mat(0xd8d8d0, { metalness: 0.7 }), 0.03, 2.3, 0, 1.15, 0);
  cone(g, mat(pick(rnd, [0xe8387a, 0x38a8e8, 0xf0b020]), { side: 2 }), 1.1, 0.45, 0, 2.3, 0, 0, rnd() * 6);
  box(g, mat(0x40d0c0), 0.6, 0.08, 1.5, 0.7, 0.32, 0.1, 0, 0.3);
  return { object: g, radius: 1.1 };
}

// --- cinema ---
function seats(rnd) {
  const g = group();
  const red = mat(0x7a0c18, { roughness: 0.95 });
  for (let i = -1; i <= 1; i += 1) {
    const x = i * 0.65;
    box(g, red, 0.55, 0.12, 0.45, x, 0.45, 0, rnd() < 0.3 ? -1.1 : 0);
    box(g, red, 0.55, 0.75, 0.14, x, 0.85, -0.3, -0.12);
    box(g, mat(0x1c1410), 0.08, 0.6, 0.55, x - 0.32, 0.3, -0.05);
  }
  box(g, mat(0x1c1410), 0.08, 0.6, 0.55, 0.97, 0.3, -0.05);
  return { object: g, radius: 1.05 };
}

function screen(rnd) {
  const g = group();
  for (const x of [-1.2, 1.2]) rod(g, mat(0x18181c, { metalness: 0.8 }), 0.04, 2.6, x, 1.3, -0.03);
  const art = picture(2.6, 1.5, (c, w, h) => {
    for (let i = 0; i < 2600; i += 1) { const v = Math.floor(rnd() * 200); c.fillStyle = `rgb(${v},${v},${v + 20})`; c.fillRect(rnd() * w, rnd() * h, 3, 2); }
    c.fillStyle = '#060608'; c.beginPath(); c.arc(w * 0.62, h * 0.5, 18, 0, 7); c.fill(); c.fillRect(w * 0.62 - 20, h * 0.62, 40, 80);
  }, true);
  art.position.y = 1.75;
  g.add(art);
  return { object: g, radius: 0.5, tick: (item, dt, { time }) => { art.material.color.setScalar(0.65 + 0.12 * Math.sin(time * 11) + 0.08 * Math.sin(time * 4.7)); art.material.map.offset.y = Math.floor(time * 8) % 3 * 0.01; } };
}

function projector() {
  const g = group();
  const steel = mat(0x50545a, { metalness: 0.85, roughness: 0.35 });
  rod(g, steel, 0.06, 1.1, 0, 0.55, 0);
  box(g, steel, 0.4, 0.45, 0.7, 0, 1.35, 0);
  for (const z of [-0.2, 0.3]) ring(g, mat(0x18181a, { metalness: 0.7 }), 0.24, 0.035, 0, 1.82, z, 0, Math.PI / 2);
  cone(g, glow(0xfff4d0), 0.1, 0.2, 0, 1.35, 0.44, -Math.PI / 2);
  return { object: g, radius: 0.45, hint: 'включить проектор', use: (item, { sound, say }) => { sound('static'); say('На плёнке эта комната. И твоя спина.', 4); } };
}

function popcorn() {
  const g = group();
  rod(g, mat(0xc82020), 0.13, 0.28, 0, 0.14, 0);
  for (let i = 0; i < 9; i += 1) ball(g, mat(0xf4e4a8), 0.05, Math.cos(i * 2.4) * 0.07, 0.3, Math.sin(i * 2.4) * 0.07);
  return { object: g, radius: 0, body: { r: 0.16, sound: 'plastic', bounce: 0.3 } };
}

// --- hospital ---
function gurney() {
  const g = group();
  const steel = mat(0xb0b4b8, { metalness: 0.9, roughness: 0.3 });
  box(g, mat(0xd8e0dc, { roughness: 0.95 }), 0.6, 0.14, 1.6, 0, 0.78, 0);
  box(g, mat(0xf0f0ea), 0.45, 0.1, 0.3, 0, 0.9, -0.6);
  for (const x of [-0.27, 0.27]) for (const z of [-0.7, 0.7]) { rod(g, steel, 0.025, 0.65, x, 0.4, z); ball(g, mat(0x101012), 0.07, x, 0.07, z); }
  return { object: g, radius: 0, body: { r: 0.6, sound: 'metal', car: true, bounce: 0.35 } };
}

function dripStand() {
  const g = group();
  const steel = mat(0xc0c4c8, { metalness: 0.9, roughness: 0.25 });
  rod(g, steel, 0.02, 1.8, 0, 0.9, 0);
  for (let i = 0; i < 4; i += 1) rod(g, steel, 0.015, 0.5, Math.cos(i * 1.57) * 0.12, 0.04, Math.sin(i * 1.57) * 0.12, Math.sin(i * 1.57) * 1.45, 0, -Math.cos(i * 1.57) * 1.45);
  box(g, mat(0x902030, { roughness: 0.05, transparent: true, opacity: 0.75 }), 0.16, 0.26, 0.07, 0.12, 1.62, 0);
  return { object: g, radius: 0.25, tick: (item, dt, { sound }) => { if (Math.random() < dt * 0.25) sound('drip', 0.7); } };
}

function curtain(rnd) {
  const g = group();
  const cloth = mat(0x7aa89c, { roughness: 0.95 });
  for (let i = 0; i < 12; i += 1) box(g, cloth, 0.18, 1.7, 0.04, -0.93 + i * 0.17, 1.2, Math.sin(i * 1.9) * 0.07, 0, Math.sin(i * 1.9) * 0.6);
  rod(g, mat(0xc0c4c8, { metalness: 0.9 }), 0.015, 2.1, 0, 2.08, 0, 0, 0, Math.PI / 2);
  for (const x of [-1, 1]) rod(g, mat(0xc0c4c8, { metalness: 0.9 }), 0.025, 2.1, x, 1.05, 0);
  // Sometimes there are feet behind it.
  if (rnd() < 0.4) for (const x of [-0.15, 0.15]) box(g, mat(0x181410), 0.14, 0.09, 0.3, x, 0.05, -0.35);
  return { object: g, radius: 0.95 };
}

function nursePhone() {
  const g = group();
  box(g, mat(0xd8d4c8), 1.4, 1, 0.6, 0, 0.5, 0);
  const red = mat(0xa81818, { roughness: 0.2 });
  box(g, red, 0.34, 0.1, 0.24, 0, 1.06, 0);
  rod(g, red, 0.05, 0.36, 0, 1.17, 0, 0, 0, Math.PI / 2);
  return { object: g, radius: 0.8, hint: 'снять трубку', ringing: 0,
    use: (item, { sound, say }) => { item.ringing = 0; sound('static', 0.6); say('В трубке дышат. Потом твоим голосом: «не оборачивайся».', 5); },
    tick: (item, dt, { sound }) => {
      if (Math.random() < dt * 0.012) item.ringing = 8;
      if (item.ringing > 0) { item.ringing -= dt; if (Math.floor(item.ringing / 2) !== item.bell) { item.bell = Math.floor(item.ringing / 2); sound('phone'); } }
    } };
}

export const SETS_B = {
  16: [[clock, 20], [piano, 7], [portrait, 26], [candelabra, 22]],
  17: [[wagon, 14], [bench, 24], [turnstile, 14], [newspaper, 20]],
  18: [[slide, 14], [swimRing, 30], [beachBall, 18], [umbrella, 16]],
  19: [[seats, 60], [screen, 10], [projector, 8], [popcorn, 26]],
  20: [[gurney, 18], [dripStand, 20], [curtain, 22], [nursePhone, 9]],
};
