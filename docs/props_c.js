// Things of level 22, the dead mall.
import { mat, glow, group, box, rod, cone, ball } from './kit.js';

function cart() {
  const g = group();
  const wire = mat(0xb8bcc0, { metalness: 0.95, roughness: 0.25 });
  for (const x of [-0.3, 0.3]) {
    for (let z = -0.4; z <= 0.4; z += 0.16) rod(g, wire, 0.008, 0.45, x, 0.62, z);
    for (const y of [0.4, 0.62, 0.85]) box(g, wire, 0.015, 0.015, 0.85, x, y, 0);
    for (const z of [-0.35, 0.35]) { rod(g, wire, 0.012, 0.32, x, 0.24, z); ball(g, mat(0x101012), 0.07, x, 0.07, z); }
  }
  box(g, wire, 0.6, 0.015, 0.85, 0, 0.4, 0);
  rod(g, mat(0xc02820), 0.025, 0.66, 0, 0.98, -0.45, 0, 0, Math.PI / 2);
  return { object: g, radius: 0, body: { r: 0.45, sound: 'metal', car: true, bounce: 0.45 } };
}

function vending(rnd) {
  const g = group();
  box(g, mat([0x7a1418, 0x14386a, 0x1a5a3a][Math.floor(rnd() * 3)], { roughness: 0.25, metalness: 0.4 }), 1, 1.9, 0.75, 0, 0.95, 0);
  box(g, glow(0x486870), 0.66, 1.2, 0.02, -0.1, 1.15, 0.38);
  for (let y = 0; y < 4; y += 1) for (let x = 0; x < 4; x += 1) rod(g, mat([0xd83028, 0xf4c430, 0x3070d0][(x + y) % 3], { metalness: 0.6 }), 0.05, 0.14, -0.34 + x * 0.16, 0.72 + y * 0.28, 0.4);
  return { object: g, radius: 0.65, hint: 'нажать кнопку', use: (item, { sound, say }) => { sound('metal'); say('Банка упала. Ещё тёплая, как из руки.', 3); },
    tick: (item, dt, { sound }) => { if (Math.random() < dt * 0.04) sound('static', 0.25); } };
}

function palmTub(rnd) {
  const g = group();
  rod(g, mat(0x7a7268, { roughness: 0.9 }), 0.55, 0.55, 0, 0.275, 0);
  rod(g, mat(0x5a4a30), 0.07, 1.6, 0, 1.3, 0, 0, 0, (rnd() - 0.5) * 0.3);
  for (let i = 0; i < 9; i += 1) cone(g, mat(0x6a5a28, { roughness: 1 }), 0.1, 1.2, Math.cos(i * 0.7) * 0.4, 2, Math.sin(i * 0.7) * 0.4, Math.sin(i * 0.7) * 1.9, 0, -Math.cos(i * 0.7) * 1.9);
  return { object: g, radius: 0.65 };
}

function kiddieRide() {
  const g = group();
  box(g, mat(0x2a2a30, { metalness: 0.7 }), 0.9, 0.2, 1.1, 0, 0.1, 0);
  const horse = group();
  const paint = mat(0xe8e0d0, { roughness: 0.1 });
  box(horse, paint, 0.35, 0.4, 0.75, 0, 0.75, 0);
  box(horse, paint, 0.2, 0.55, 0.22, 0, 1.1, 0.38, 0.5);
  box(horse, paint, 0.2, 0.2, 0.4, 0, 1.36, 0.6, 0.2);
  for (const x of [-0.11, 0.11]) ball(horse, mat(0x040404, { roughness: 0.02 }), 0.035, x, 1.4, 0.66);
  rod(horse, mat(0xc8a050, { metalness: 0.9 }), 0.025, 1, 0, 0.65, 0);
  g.add(horse);
  return { object: g, radius: 0.75, hint: 'бросить монетку', run: 0,
    use: (item, { sound }) => { item.run = 9; sound('chime'); },
    tick: (item, dt, { time, sound }) => {
      if (Math.random() < dt * 0.006) item.run = 4;
      if (item.run <= 0) return;
      item.run -= dt;
      horse.rotation.x = Math.sin(time * 3) * 0.18;
      if (Math.random() < dt) sound('creak', 0.3);
    } };
}

export const SETS_C = { 21: [[cart, 22], [vending, 16], [palmTub, 16], [kiddieRide, 9]] };
