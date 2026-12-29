// Each place asks for something different before its door will open.
import * as THREE from 'three';
import { DOCS } from './docs.js';
import { paper } from './cinema.js';
import { switchLamp } from './scene.js';
import { chime } from './audio.js';
import { sfx } from './sfx.js';
import { mat, glow, group, box, rod, ball, ring } from './kit.js';

const KINDS = ['notes', 'deliver', 'freeze', 'valves', 'stare', 'phones', 'order', 'deliver', 'notes', 'notes', 'stare',
  'notes', 'deliver', 'valves', 'freeze', 'freeze', 'order', 'phones', 'valves', 'order', 'phones', 'order', 'notes', 'valves', 'notes'];

const COLORS = [['красный', 0xff3020], ['зелёный', 0x30e060], ['синий', 3174655]];

const INFO = {
  notes: ['Записки', 'Найди три записки.'],
  freeze: ['Записки', 'Найди три записки. Когда свет гаснет — не шевелись.'],
  valves: ['Вентили', 'Закрути три вентиля: каждый держит три оборота. E.'],
  order: ['Рубильники', 'Три рубильника. Порядок важен.'],
  stare: ['Глаза', 'Найди три глаза. Смотри на каждый и не отворачивайся.'],
  deliver: ['Кубы на месте', 'Принеси три светящихся куба в круг у входа. E — поднять и бросить.'],
  phones: ['Звонки', 'Где-то звонит телефон. Иди на звук и сними трубку. E.'],
};

export function createObjective(world, level, spots, start, say) {
  const kind = KINDS[level];
  const [label, task] = INFO[kind];
  const { scene, life } = world;
  let found = 0;
  let clock = 14;
  let dark = 0;
  const order = [0, 1, 2].sort(() => Math.random() - 0.5);
  let next = 0;

  const place = (object, spot) => {
    object.position.set(spot.x, 0, spot.z);
    scene.add(object);
    return object;
  };

  function progress() {
    paper(...DOCS[level][found]);
    found += 1;
    chime(false);
  }

  const items = spots.map((spot, i) => {
    const g = group();
    const item = { spot, done: false, object: g, turns: 0, held: 0, i };
    if (kind === 'notes' || kind === 'freeze') {
      const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.44), new THREE.MeshBasicMaterial({ color: 0xfff4c8, side: THREE.DoubleSide, toneMapped: false }));
      paper.position.y = 1.15;
      paper.add(new THREE.PointLight(0xffdc80, 2.5, 7, 1.5));
      g.add(paper);
      item.paper = paper;
    } else if (kind === 'valves') {
      rod(g, mat(0x3a302a, { metalness: 0.8 }), 0.09, 1.1, 0, 0.55, 0);
      item.wheel = group();
      item.wheel.position.y = 1.2;
      ring(item.wheel, mat(0xa82014, { metalness: 0.6, roughness: 0.4 }), 0.32, 0.045, 0, 0, 0);
      for (let k = 0; k < 3; k += 1) box(item.wheel, mat(0xa82014, { metalness: 0.6 }), 0.62, 0.04, 0.04, 0, 0, 0, 0, 0, k * 1.047);
      g.add(item.wheel);
    } else if (kind === 'order') {
      box(g, mat(0x34383c, { metalness: 0.8, roughness: 0.4 }), 0.5, 1.2, 0.3, 0, 0.6, 0);
      item.lamp = ball(g, glow(COLORS[i][1]), 0.12, 0, 1.36, 0);
      item.lever = group();
      item.lever.position.set(0, 0.85, 0.17);
      rod(item.lever, mat(0xc8ccd0, { metalness: 0.9 }), 0.03, 0.4, 0, 0.18, 0.04, 0.3);
      g.add(item.lever);
    } else if (kind === 'stare') {
      item.eye = group();
      item.eye.position.y = 1.7;
      ball(item.eye, mat(0xe8e0d4, { roughness: 0.05 }), 0.26, 0, 0, 0);
      ball(item.eye, mat(0x5a1c10, { roughness: 0.02 }), 0.12, 0, 0, 0.18);
      ball(item.eye, mat(0x020202, { roughness: 0.01 }), 0.06, 0, 0, 0.26);
      g.add(item.eye);
    } else if (kind === 'phones') {
      box(g, mat(0x2a1a10), 0.6, 0.9, 0.5, 0, 0.45, 0);
      box(g, mat(0x14100e, { roughness: 0.15 }), 0.34, 0.12, 0.24, 0, 0.96, 0);
      rod(g, mat(0x14100e, { roughness: 0.15 }), 0.05, 0.38, 0, 1.08, 0, 0, 0, Math.PI / 2);
    } else {
      box(g, glow(0x40c8ff), 0.36, 0.36, 0.36, 0, 0.18, 0);
      g.position.set(spot.x, 0, spot.z);
      scene.add(g);
      item.body = life.physics.add(g, spot.x, 0.24, spot.z, { r: 0.24, sound: 'glass', bounce: 0.35 });
      return item;
    }
    place(g, spot);
    return item;
  });

  // The circle that the cubes belong in.
  const pad = { x: start.x + 1.6, z: start.z + 1.6 };
  if (kind === 'deliver') {
    const mark = group();
    ring(mark, glow(0x2080c0), 1.4, 0.05, 0, 0.03, 0, Math.PI / 2);
    place(mark, pad);
  }
  say(kind === 'order' ? `${task} Порядок: ${order.map((i) => COLORS[i][0]).join(', ')}.` : task, 9);

  const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

  return {
    label,
    total: 3,
    get found() { return found; },
    get blind() { return kind === 'phones'; },
    /** Where the arrow should lead. */
    targets(player) {
      if (kind === 'deliver') {
        const left = items.filter((i) => !i.done);
        return left.some((i) => life.physics.held === i.body || gap(player, i.body) < 2.5) ? [pad] : left.map((i) => ({ x: i.body.x, z: i.body.z }));
      }
      if (kind === 'order') return [items[order[next] ?? 0].spot];
      if (kind === 'phones') return [items[found]?.spot ?? spots[0]];
      return items.filter((i) => !i.done).map((i) => i.spot);
    },
    /** What E would do to a part of the task, if anything is in reach. */
    offer(player) {
      const near = items.find((i) => !i.done && gap(player, i.spot) < 2);
      if (!near) return null;
      if (kind === 'valves') {
        return { label: 'крутить вентиль', act: () => {
          near.turns += 1;
          sfx('creak', near.spot, player);
          sfx('steam', near.object.position, player, 0.6);
          if (near.turns === 3) { near.done = true; progress(); }
        } };
      }
      if (kind === 'order') {
        return { label: `рубильник: ${COLORS[near.i][0]}`, act: () => {
          sfx('metal', near.spot, player);
          if (order[next] === near.i) { near.done = true; next += 1; progress(); return; }
          items.forEach((i) => { i.done = false; });
          next = 0;
          found = 0;
          say(`Неверно. Порядок: ${order.map((i) => COLORS[i][0]).join(', ')}.`, 5);
          sfx('static', near.object.position, player);
        } };
      }
      if (kind === 'phones' && near.i === found) return { label: 'снять трубку', act: () => { near.done = true; progress(); clock = 1; } };
      return null;
    },
    update(dt, time, player, walking) {
      for (const item of items) {
        if (item.paper && !item.done) {
          item.paper.rotation.y += dt * 1.2;
          item.paper.position.y = 1.15 + Math.sin(time * 1.6 + item.i * 2) * 0.08;
          if (gap(player, item.spot) < 1.1) { item.done = true; scene.remove(item.object); progress(); }
        }
        if (item.wheel) item.wheel.rotation.z += (item.turns * 2.1 - item.wheel.rotation.z) * Math.min(1, dt * 3);
        if (item.lever) item.lever.rotation.x += ((item.done ? 2.2 : 0) - item.lever.rotation.x) * Math.min(1, dt * 8);
        if (item.eye && !item.done) {
          item.eye.lookAt(player.x, 1.6 + player.y, player.z);
          const d = gap(player, item.spot);
          const facing = ((item.spot.x - player.x) * -Math.sin(player.yaw) + (item.spot.z - player.z) * -Math.cos(player.yaw)) / (d || 1);
          item.held = d < 6 && facing > 0.96 ? item.held + dt : 0;
          item.eye.scale.setScalar(1 + item.held * 0.25);
          if (item.held > 3) { item.done = true; scene.remove(item.object); progress(); }
        }
        if (item.body && !item.done && life.physics.held !== item.body && gap(item.body, pad) < 1.4) {
          item.done = true;
          item.body.x = pad.x + (found - 1) * 0.6;
          item.body.z = pad.z;
          item.body.vx = item.body.vz = 0;
          progress();
        }
      }
      if (kind === 'phones' && found < 3) {
        clock -= dt;
        if (clock <= 0) { sfx('phone', items[found].spot, player, 2.5); clock = 2.6; }
      }
      if (kind === 'freeze' && world.lamps && found < 3) {
        clock -= dt;
        if (dark > 0) {
          dark -= dt;
          if (walking) world.survival.state.sanity = Math.max(0, world.survival.state.sanity - dt * 9);
          if (dark <= 0) world.lamps.spots.forEach((_, i) => { if (i % 6 !== 3) switchLamp(world.lamps, i, true); });
        } else if (clock <= 0) {
          dark = 3.5;
          clock = 16 + Math.random() * 12;
          world.lamps.spots.forEach((_, i) => switchLamp(world.lamps, i, false));
          say('Не шевелись.', 3);
          sfx('slam', player, player);
        }
      }
    },
  };
}
