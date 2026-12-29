// Carries out the chapter's task: builds its three things and tells when each is done.
import * as THREE from 'three';
import { DOCS } from './docs.js';
import { TASKS } from './tasks.js';
import { thingFor } from './things.js';
import { paper } from './cinema.js';
import { switchLamp } from './scene.js';
import { chime } from './audio.js';
import { sfx } from './sfx.js';
import { glow, group, ring } from './kit.js';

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
  const task = TASKS[level];
  const { how } = task;
  const { scene, life } = world;
  let found = 0;
  let clock = 14;
  let dark = 0;
  const order = [0, 1, 2].sort(() => Math.random() - 0.5);
  let next = 0;

  // With the power out, most tubes stay dark until the generators run.
  const power = (stage) => world.lamps?.spots.forEach((_, i) => { if (i % 4 && i % 4 <= stage) switchLamp(world.lamps, i, true); });
  if (task.power) world.lamps?.spots.forEach((_, i) => { if (i % 4) switchLamp(world.lamps, i, false); });

  function progress() {
    paper(...DOCS[level][found]);
    found += 1;
    chime(false);
    if (task.power) power(found);
  }

  const items = spots.map((spot, i) => {
    const made = thingFor(task.thing, COLORS[i][1]);
    const g = made.object;
    const item = { ...made, spot, done: false, turns: 0, held: 0, i };
    g.position.set(spot.x, 0, spot.z);
    scene.add(g);
    if (how === 'carry') item.body = life.physics.add(g, spot.x, 0.24, spot.z, { r: 0.24, sound: 'glass', bounce: 0.35 });
    return item;
  });

  // The circle that the cubes belong in.
  const pad = { x: start.x + 1.6, z: start.z + 1.6 };
  if (how === 'carry') {
    const mark = group();
    ring(mark, glow(0x2080c0), 1.4, 0.05, 0, 0.03, 0, Math.PI / 2);
    mark.position.set(pad.x, 0, pad.z);
    scene.add(mark);
  }
  const sequence = () => `Порядок: ${order.map((i) => COLORS[i][0]).join(', ')}.`;
  say(how === 'levers' ? `${task.text} ${sequence()}` : task.text, 9);

  const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  /** A chain shows its things one at a time. */
  const reveal = () => { if (how === 'chain') items.forEach((item, i) => { item.object.visible = i === found && !item.done; }); };
  reveal();

  return {
    label: task.label,
    opened: task.open,
    total: 3,
    get found() { return found; },
    get blind() { return how === 'answer'; },
    /** Where the arrow should lead. */
    targets(player) {
      if (how === 'carry') {
        const left = items.filter((i) => !i.done);
        return left.some((i) => life.physics.held === i.body || gap(player, i.body) < 2.5) ? [pad] : left.map((i) => ({ x: i.body.x, z: i.body.z }));
      }
      if (how === 'levers') return [items[order[next] ?? 0].spot];
      if (how === 'answer' || how === 'chain') return [items[found]?.spot ?? spots[0]];
      return items.filter((i) => !i.done).map((i) => i.spot);
    },
    /** What E would do to a part of the task, if anything is in reach. */
    offer(player) {
      const near = items.find((i) => !i.done && gap(player, i.spot) < 2);
      if (!near) return null;
      if (how === 'turn') {
        return { label: 'крутить', act: () => {
          near.turns += 1;
          sfx('creak', near.spot, player);
          sfx(task.thing === 'generator' ? 'metal' : 'steam', near.object.position, player, 0.6);
          if (near.turns === 3) { near.done = true; progress(); }
        } };
      }
      if (how === 'levers') {
        return { label: `рычаг: ${COLORS[near.i][0]}`, act: () => {
          sfx('metal', near.spot, player);
          if (order[next] === near.i) { near.done = true; next += 1; progress(); return; }
          items.forEach((i) => { i.done = false; });
          next = 0;
          found = 0;
          say(`Неверно. ${sequence()}`, 5);
          sfx('static', near.object.position, player);
        } };
      }
      if (how === 'answer' && near.i === found) return { label: 'снять трубку', act: () => { near.done = true; progress(); clock = 1; } };
      return null;
    },
    update(dt, time, player, walking) {
      for (const item of items) {
        const { wheel, lever, eye, spin } = item;
        if (spin) {
          spin.rotation.y += dt * 1.2;
          spin.position.y = 1.15 + Math.sin(time * 1.6 + item.i * 2) * 0.08;
        }
        if (wheel) wheel.rotation.z += (item.turns * 2.1 - wheel.rotation.z) * Math.min(1, dt * 3);
        if (lever) lever.rotation.x += ((item.done ? 2.2 : 0) - lever.rotation.x) * Math.min(1, dt * 8);
        if (item.done) continue;
        const d = gap(player, item.spot);
        if ((how === 'take' || (how === 'chain' && item.i === found)) && d < 1.1) {
          item.done = true;
          scene.remove(item.object);
          progress();
          reveal();
        }
        if (how === 'watch') {
          eye?.lookAt(player.x, 1.6 + player.y, player.z);
          const facing = ((item.spot.x - player.x) * -Math.sin(player.yaw) + (item.spot.z - player.z) * -Math.cos(player.yaw)) / (d || 1);
          item.held = d < 6 && facing > 0.96 ? item.held + dt : 0;
          eye?.scale.setScalar(1 + item.held * 0.25);
          if (item.held > 3) { item.done = true; item.light.visible = true; progress(); }
        }
        if (how === 'record') {
          const before = item.held;
          item.held = d < 3 && !walking ? item.held + dt : 0;
          item.light.visible = item.held > 0 && Math.floor(item.held * 4) % 2 === 0;
          if (before === 0 && item.held > 0) say('Идёт запись. Не двигайся.', 3);
          if (item.held > 4) { item.done = true; item.light.visible = true; progress(); }
        }
        if (how === 'carry' && life.physics.held !== item.body && gap(item.body, pad) < 1.4) {
          item.done = true;
          item.body.x = pad.x + (found - 1) * 0.6;
          item.body.z = pad.z;
          item.body.vx = item.body.vz = 0;
          progress();
        }
      }
      if (how === 'answer' && found < 3) {
        clock -= dt;
        if (clock <= 0) { sfx('phone', items[found].spot, player, 2.5); clock = 2.6; }
      }
      if (task.freeze && world.lamps && found < 3) {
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
