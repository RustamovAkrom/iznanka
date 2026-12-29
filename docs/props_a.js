// Things of levels 12-16. Each builder stands its object on y = 0, facing +z.
import { mat, glow, group, box, rod, cone, ball, ring, picture } from './kit.js';

const pick = (rnd, list) => list[Math.floor(rnd() * list.length)];
const spines = [0x6a1c1c, 0x1c3a5a, 0x2a4a2a, 0x7a5a1a, 0x3a2040];

// --- library ---
function shelf(rnd) {
  const g = group();
  const wood = mat(0x3a2210);
  for (const x of [-1, 1]) box(g, wood, 0.08, 2.8, 0.5, x, 1.4, 0);
  for (let y = 0.1; y < 2.9; y += 0.55) {
    box(g, wood, 2, 0.06, 0.5, 0, y, 0);
    for (let x = -0.9; x < 0.85 && y < 2.5; x += 0.09 + rnd() * 0.05) {
      if (rnd() < 0.12) continue;
      const h = 0.28 + rnd() * 0.18;
      box(g, mat(pick(rnd, spines)), 0.07, h, 0.32, x, y + 0.03 + h / 2, 0, 0, 0, rnd() < 0.05 ? 0.35 : 0);
    }
  }
  g.rotation.z = (rnd() - 0.5) * 0.08;
  return { object: g, radius: 1.1 };
}

function book(rnd) {
  const g = group();
  box(g, mat(pick(rnd, spines)), 0.34, 0.09, 0.26, 0, 0.045, 0);
  box(g, mat(0xd8cca8), 0.32, 0.06, 0.25, 0.015, 0.045, 0.01);
  return { object: g, radius: 0, body: { r: 0.13, sound: 'thud', bounce: 0.2 } };
}

function globe() {
  const g = group();
  ball(g, mat(0x2a6a7a, { roughness: 0.25 }), 0.3, 0, 0.3, 0);
  ring(g, mat(0xb08a3c, { metalness: 0.9, roughness: 0.3 }), 0.31, 0.015, 0, 0.3, 0, 0, 0, 0.4);
  for (let i = 0; i < 7; i += 1) ball(g, mat(0x8a8a4a), 0.09, Math.cos(i * 2.3) * 0.23, 0.3 + Math.sin(i * 1.7) * 0.18, Math.sin(i * 2.3) * 0.23);
  return { object: g, radius: 0, body: { r: 0.3, sound: 'wood', roll: false } };
}

function ladder() {
  const g = group();
  const wood = mat(0x6a4626);
  for (const x of [-0.3, 0.3]) box(g, wood, 0.06, 3.4, 0.08, x, 1.65, -0.35, 0.22);
  for (let i = 0; i < 10; i += 1) box(g, wood, 0.6, 0.04, 0.08, 0, 0.25 + i * 0.3, -0.35 + (0.25 + i * 0.3 - 1.65) * 0.22);
  return { object: g, radius: 0.5 };
}

// --- toy town ---
function toyCar(rnd) {
  const g = group();
  const paint = mat(pick(rnd, [0xd82c24, 0x2468d8, 0xf2c41c, 0x2ca858, 0xf2f0e8, 0xe86ab0]), { roughness: 0.15, metalness: 0.4 });
  box(g, paint, 0.55, 0.22, 1, 0, 0.26, 0);
  box(g, paint, 0.48, 0.22, 0.45, 0, 0.47, -0.08);
  box(g, mat(0x10202c, { roughness: 0.05, metalness: 0.8 }), 0.49, 0.13, 0.32, 0, 0.48, -0.08);
  for (const x of [-0.29, 0.29]) {
    for (const z of [-0.32, 0.32]) {
      rod(g, mat(0x0c0c0e), 0.14, 0.09, x, 0.14, z, 0, 0, Math.PI / 2);
      rod(g, mat(0xc8ccd0, { metalness: 0.9, roughness: 0.2 }), 0.06, 0.1, x, 0.14, z, 0, 0, Math.PI / 2);
    }
  }
  for (const x of [-0.17, 0.17]) ball(g, glow(0xfff0a0), 0.045, x, 0.28, 0.5);
  return { object: g, radius: 0, body: { r: 0.42, sound: 'plastic', car: true, bounce: 0.6 } };
}

function robot(rnd) {
  const g = group();
  const tin = mat(0x8a96a0, { metalness: 0.85, roughness: 0.3 });
  box(g, tin, 0.6, 0.7, 0.4, 0, 0.75, 0);
  box(g, tin, 0.45, 0.35, 0.35, 0, 1.32, 0);
  for (const x of [-0.1, 0.1]) ball(g, glow(0xff5030), 0.05, x, 1.35, 0.19);
  for (const x of [-0.18, 0.18]) box(g, tin, 0.16, 0.4, 0.22, x, 0.2, 0);
  for (const x of [-0.4, 0.4]) box(g, tin, 0.12, 0.6, 0.14, x, 0.72, 0, (rnd() - 0.5) * 1.5);
  ring(g, mat(0xd8a830, { metalness: 0.8 }), 0.14, 0.035, 0, 0.8, -0.26);
  return { object: g, radius: 0.5, hint: 'завести', use: (item, { sound, say }) => { sound('metal'); item.spin = 4; say('Робот повернул голову. Сам.', 3); },
    tick: (item, dt) => { if (item.spin > 0) { item.spin -= dt; item.object.rotation.y += dt * item.spin * 2; } } };
}

function rocket() {
  const g = group();
  rod(g, mat(0xf0ece0, { roughness: 0.25 }), 0.35, 1.8, 0, 1.2, 0);
  cone(g, mat(0xd83028), 0.35, 0.7, 0, 2.45, 0);
  for (let i = 0; i < 3; i += 1) box(g, mat(0xd83028), 0.06, 0.7, 0.5, Math.sin(i * 2.09) * 0.45, 0.4, Math.cos(i * 2.09) * 0.45, 0, i * 2.09);
  ring(g, mat(0xb08a3c, { metalness: 0.9 }), 0.14, 0.03, 0, 1.6, 0.35);
  ball(g, mat(0x103048, { roughness: 0.05 }), 0.13, 0, 1.6, 0.27);
  return { object: g, radius: 0.55 };
}

// --- laundry ---
function washer(rnd) {
  const g = group();
  box(g, mat(pick(rnd, [0xe8e8e4, 0x9ad0d8, 0xf0b8c0, 0xf4e0a0]), { roughness: 0.25, metalness: 0.3 }), 1, 1.15, 0.8, 0, 0.58, 0);
  ring(g, mat(0xb8bcc0, { metalness: 0.95, roughness: 0.15 }), 0.3, 0.05, 0, 0.55, 0.41);
  const drum = group();
  drum.position.set(0, 0.55, 0.4);
  for (let i = 0; i < 4; i += 1) ball(drum, mat(pick(rnd, spines)), 0.09, Math.cos(i * 1.6) * 0.15, Math.sin(i * 1.6) * 0.15, 0.01);
  g.add(drum);
  box(g, glow(rnd() < 0.5 ? 0x30ff80 : 0xff5030), 0.08, 0.04, 0.02, 0.32, 1.02, 0.41);
  return { object: g, radius: 0.65, hint: 'включить', running: rnd() < 0.35,
    use: (item, { sound }) => { item.running = !item.running; sound(item.running ? 'metal' : 'thud'); },
    tick: (item, dt, { sound, time }) => {
      if (!item.running) return;
      drum.rotation.z += dt * 6;
      item.object.position.y = Math.abs(Math.sin(time * 23)) * 0.012;
      if (Math.random() < dt * 0.7) sound('rubber');
    } };
}

function basket(rnd) {
  const g = group();
  rod(g, mat(0x3a78b8, { roughness: 0.4 }), 0.28, 0.35, 0, 0.175, 0);
  for (let i = 0; i < 5; i += 1) ball(g, mat(pick(rnd, [0xd8d4cc, 0x8a3040, 0x304870])), 0.13, (rnd() - 0.5) * 0.25, 0.36, (rnd() - 0.5) * 0.25);
  return { object: g, radius: 0, body: { r: 0.3, sound: 'plastic', bounce: 0.3 } };
}

function sheet(rnd) {
  const g = group();
  const steel = mat(0x909498, { metalness: 0.8, roughness: 0.3 });
  for (const x of [-1, 1]) rod(g, steel, 0.03, 2.3, x, 1.15, 0);
  rod(g, steel, 0.015, 2, 0, 2.28, 0, 0, 0, Math.PI / 2);
  const cloth = box(g, mat(pick(rnd, [0xe8e4dc, 0xc8d8e0, 0xe0c8c8]), { roughness: 0.95 }), 1.7, 1.6, 0.03, 0, 1.45, 0);
  return { object: g, radius: 0.9, tick: (item, dt, { time }) => { cloth.rotation.x = Math.sin(time * 0.9 + g.position.x) * 0.07; } };
}

// --- school ---
function desk(rnd) {
  const g = group();
  box(g, mat(0x8a6a3a), 0.9, 0.06, 0.6, 0, 0.72, 0);
  for (const x of [-0.4, 0.4]) box(g, mat(0x30343a, { metalness: 0.6 }), 0.05, 0.72, 0.5, x, 0.36, 0);
  box(g, mat(0x3a5a40), 0.4, 0.05, 0.4, 0, 0.45, 0.55);
  box(g, mat(0x3a5a40), 0.4, 0.45, 0.05, 0, 0.7, 0.76);
  if (rnd() < 0.5) box(g, mat(0xe8e4d4), 0.22, 0.01, 0.3, (rnd() - 0.5) * 0.4, 0.755, 0, 0, rnd());
  return { object: g, radius: 0.6 };
}

function blackboard(rnd) {
  const g = group();
  for (const x of [-1, 1]) box(g, mat(0x5a3a20), 0.08, 1.9, 0.4, x, 0.95, 0);
  const board = picture(2.1, 1.1, (c, w, h) => {
    c.fillStyle = '#1e3428'; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(235,240,225,.85)'; c.font = '17px serif';
    const line = pick(rnd, ['Я не буду оборачиваться', 'Дежурный: ТЫ', 'Кого сегодня нет?', '2 + 2 = 5 (проверь)', 'Звонка не будет']);
    for (let y = 26; y < h; y += 24) c.fillText(line, 10 + rnd() * 20, y);
  });
  board.position.set(0, 1.35, 0.03);
  g.add(board);
  return { object: g, radius: 0.9 };
}

function lockers() {
  const g = group();
  const steel = mat(0x4a6a8a, { metalness: 0.6, roughness: 0.45 });
  box(g, steel, 1.8, 2, 0.45, 0, 1, -0.05);
  const hinges = [];
  for (let i = 0; i < 3; i += 1) {
    const hinge = group();
    hinge.position.set(-0.9 + i * 0.6, 0, 0.19);
    box(hinge, mat(0x5a7c9c, { metalness: 0.6, roughness: 0.4 }), 0.57, 1.94, 0.03, 0.29, 1, 0);
    for (let k = 0; k < 4; k += 1) box(hinge, mat(0x1a242c), 0.3, 0.02, 0.01, 0.29, 1.7 - k * 0.07, 0.02);
    g.add(hinge);
    hinges.push(hinge);
  }
  return { object: g, radius: 0.85, hint: 'открыть шкафчик', open: 0,
    use: (item, { sound, say }) => { item.open = (item.open + 1) % 4; sound(item.open ? 'metal' : 'slam'); if (item.open === 2) say('Внутри тикает.', 3); },
    tick: (item, dt) => hinges.forEach((h, i) => { h.rotation.y += ((i < item.open ? -1.9 : 0) - h.rotation.y) * Math.min(1, dt * 5); }) };
}

function backpack(rnd) {
  const g = group();
  const cloth = mat(pick(rnd, [0xb83030, 0x2858a8, 0x28784a]), { roughness: 0.95 });
  box(g, cloth, 0.36, 0.42, 0.22, 0, 0.21, 0);
  box(g, cloth, 0.26, 0.2, 0.08, 0, 0.15, 0.15);
  ring(g, mat(0x18181a), 0.09, 0.02, 0, 0.45, 0);
  return { object: g, radius: 0, body: { r: 0.22, sound: 'thud', bounce: 0.15 } };
}

// --- greenhouse ---
function planter(rnd) {
  const g = group();
  box(g, mat(0x8a4a30, { roughness: 0.9 }), 1.6, 0.5, 0.8, 0, 0.25, 0);
  const heads = [];
  for (let i = 0; i < 7; i += 1) {
    const x = -0.65 + i * 0.21;
    const h = 0.6 + rnd() * 1.5;
    rod(g, mat(0x2a5a2c), 0.025, h, x, 0.5 + h / 2, (rnd() - 0.5) * 0.4);
    const head = group();
    head.position.set(x, 0.5 + h, 0);
    const petal = mat(pick(rnd, [0xe8487a, 0xf2a020, 0x8a4ae0, 0xf4f0e8, 0x30a8e0]), { emissive: 0x180810 });
    for (let k = 0; k < 7; k += 1) ball(head, petal, 0.1, Math.cos(k * 0.9) * 0.14, Math.sin(k * 0.9) * 0.14, 0);
    ball(head, mat(0x1a0c04, { roughness: 0.1 }), 0.09, 0, 0, 0.03);
    g.add(head);
    heads.push(head);
  }
  return { object: g, radius: 0.95, tick: (item, dt, { player }) => {
    const dx = player.x - g.position.x;
    const dz = player.z - g.position.z;
    if (dx * dx + dz * dz > 150) return;
    // The flower heads follow whoever walks past.
    for (const head of heads) head.rotation.y += (Math.atan2(dx, dz) - g.rotation.y - head.rotation.y) * Math.min(1, dt * 0.8);
  } };
}

function fountain() {
  const g = group();
  const stone = mat(0x9aa090, { roughness: 0.85 });
  rod(g, stone, 0.95, 0.35, 0, 0.175, 0);
  rod(g, mat(0x2a7a8a, { roughness: 0.03, metalness: 0.7 }), 0.85, 0.02, 0, 0.36, 0);
  rod(g, stone, 0.14, 1.1, 0, 0.8, 0);
  rod(g, stone, 0.45, 0.12, 0, 1.38, 0);
  const drops = Array.from({ length: 14 }, () => ball(g, mat(0xbfe8f0, { roughness: 0.02, metalness: 0.5 }), 0.025, 0, 1.4, 0));
  return { object: g, radius: 1.1, tick: (item, dt, { time, sound }) => {
    drops.forEach((d, i) => { const t = (time * 0.8 + i / 14) % 1; d.position.set(Math.cos(i * 2.4) * t * 0.7, 1.45 - t * t * 1.05, Math.sin(i * 2.4) * t * 0.7); });
    if (Math.random() < dt * 3) sound('drip', 1.6);
  } };
}

function wateringCan() {
  const g = group();
  const tin = mat(0x4a8a6a, { metalness: 0.7, roughness: 0.35 });
  rod(g, tin, 0.18, 0.3, 0, 0.15, 0);
  rod(g, tin, 0.03, 0.35, 0, 0.22, 0.28, 1);
  ring(g, tin, 0.13, 0.02, 0, 0.32, -0.08, 0, Math.PI / 2);
  return { object: g, radius: 0, body: { r: 0.2, sound: 'metal', bounce: 0.35 } };
}

function toadstool(rnd) {
  const g = group();
  for (let i = 0; i < 5; i += 1) {
    const h = 0.2 + rnd() * 0.8;
    const x = (rnd() - 0.5) * 0.9;
    const z = (rnd() - 0.5) * 0.9;
    rod(g, mat(0xe8e0c8), 0.05, h, x, h / 2, z);
    cone(g, mat(0x2a9ac8, { emissive: 0x145070 }), 0.12 + h * 0.2, 0.18, x, h + 0.06, z);
  }
  return { object: g, radius: 0.6 };
}

export const SETS_A = {
  11: [[shelf, 46], [book, 30], [globe, 7], [ladder, 9]],
  12: [[toyCar, 46], [robot, 12], [rocket, 10]],
  13: [[washer, 42], [basket, 16], [sheet, 12]],
  14: [[desk, 40], [blackboard, 12], [lockers, 14], [backpack, 14]],
  15: [[planter, 30], [fountain, 8], [wateringCan, 12], [toadstool, 18]],
};
