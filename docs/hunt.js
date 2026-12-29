// The hunters: they wander, hear, see, stalk and run you down. Fog, ferns and stillness hide you.
import { CELL, SIZE } from './scene.js';
import { collide } from './core.js';
import { theropod } from './dino.js';
import { beast } from './sfx.js';

const cellOf = (x, z) => Math.floor(z / CELL) * SIZE + Math.floor(x / CELL);
const walkable = (c) => c === 0 || c === 3;
const centre = (i) => ({ x: ((i % SIZE) + 0.5) * CELL, z: (Math.floor(i / SIZE) + 0.5) * CELL });

const KINDS = {
  raptor: { heavy: false, walk: 1.5, run: 5.7, sight: 20, reach: 1.7, damage: 28, radius: 0.55, voice: 1, step: 0.35 },
  rex: { heavy: true, walk: 1.7, run: 5.1, sight: 26, reach: 3.9, damage: 65, radius: 1.3, voice: 0.45, step: 1 },
};

export function createHunt(scene, grid, start, say) {
  const open = [];
  for (let i = 0; i < grid.length; i += 1) if (grid[i] === 0) open.push(i);
  const far = () => {
    const good = open.filter((i) => Math.hypot(centre(i).x - start.x, centre(i).z - start.z) > 55);
    return centre(good[Math.floor(Math.random() * good.length)]);
  };

  /** Next cell on the shortest way from `from` to `to`. */
  function toward(from, to) {
    const source = cellOf(to.x, to.z);
    const goal = cellOf(from.x, from.z);
    if (source === goal || !walkable(grid[source])) return to;
    const parent = new Int32Array(grid.length).fill(-1);
    parent[source] = source;
    const queue = [source];
    for (let head = 0; head < queue.length; head += 1) {
      const at = queue[head];
      for (const next of [at - 1, at + 1, at - SIZE, at + SIZE]) {
        if (parent[next] >= 0 || !walkable(grid[next])) continue;
        parent[next] = at;
        if (next === goal) return at === source ? to : centre(at);
        queue.push(next);
      }
    }
    return to;
  }

  /** Is there rock or trunk between the two? */
  function hidden(a, b) {
    const d = Math.hypot(b.x - a.x, b.z - a.z);
    for (let k = 1.5; k < d - 1; k += 1) {
      const x = a.x + ((b.x - a.x) * k) / d;
      const z = a.z + ((b.z - a.z) * k) / d;
      const c = grid[cellOf(x, z)];
      if (c === 1 || (c === 2 && Math.hypot((x % CELL) - CELL / 2, (z % CELL) - CELL / 2) < 0.9)) return true;
    }
    return false;
  }

  const animals = ['raptor', 'raptor', 'raptor', 'raptor', 'raptor', 'rex'].map((name) => {
    const kind = KINDS[name];
    const model = theropod(kind.heavy);
    scene.add(model.root);
    const at = far();
    return { name, kind, model, x: at.x, z: at.z, yaw: Math.random() * 6, mode: 'wander', goal: far(), way: null, think: 0,
      alert: 0, memory: 0, stride: 0, rage: 0, cool: 0, bite: 0, voice: 3 + Math.random() * 12, speed: 0 };
  });

  const state = { health: 100, danger: 0 };
  let grace = 14;
  let warned = false;

  return {
    state,
    animals,
    /** The director sends one towards the player; it still has to find them. */
    nudge(player) {
      const a = animals.filter((x) => x.mode !== 'chase').sort((p, q) => Math.hypot(p.x - player.x, p.z - player.z) - Math.hypot(q.x - player.x, q.z - player.z))[0];
      if (!a) return;
      a.mode = 'search';
      a.goal = { x: player.x + (Math.random() - 0.5) * 16, z: player.z + (Math.random() - 0.5) * 16 };
      a.way = null;
      a.memory = 22;
    },
    /** After a long chase they give up for a while. */
    retreat() {
      grace = 9;
      for (const a of animals) Object.assign(a, { mode: 'wander', alert: 0, goal: far(), way: null });
    },
    /** A loud thing happened at `at`, audible within `radius` metres. */
    noise(at, radius) {
      for (const a of animals) {
        if (a.mode === 'chase' || Math.hypot(a.x - at.x, a.z - at.z) > radius) continue;
        a.mode = 'search';
        a.goal = { x: at.x, z: at.z };
        a.memory = 9;
      }
    },
    /** Returns 'dead' when the player is killed. */
    update(dt, time, player, { crouching, hiding, torchOn, walking }) {
      grace -= dt;
      state.danger = 0;
      state.health = Math.min(100, state.health + dt * 1.2);
      const pace = walking ? Math.hypot(player.vx, player.vz) : 0;
      const earshot = pace > 4.5 ? 24 : pace > 2.5 ? 10 : pace > 0.3 ? 3 : 0;
      for (const a of animals) {
        const { kind } = a;
        const dx = player.x - a.x;
        const dz = player.z - a.z;
        const d = Math.hypot(dx, dz) || 0.01;
        const facing = (dx * Math.sin(a.yaw) + dz * Math.cos(a.yaw)) / d;
        let range = kind.sight * (crouching ? 0.55 : 1) * (hiding ? 0.3 : 1) * (torchOn ? 1.5 : 1);
        if (a.mode === 'chase') range *= 1.5;
        const sees = grace <= 0 && d < range && (facing > 0.35 || d < 3.5) && !hidden(a, player);
        const hears = grace <= 0 && d < earshot * (kind.heavy ? 1.2 : 1);
        // Suspicion fills before a chase begins, faster when close.
        a.alert = Math.max(0, Math.min(1, a.alert + dt * (sees ? 0.5 + 8 / Math.max(3, d) : hears ? 0.45 : -0.18)));

        if (a.alert >= 1 && a.mode !== 'chase') {
          a.mode = 'chase';
          beast('roar', a, player, kind.voice);
          if (!warned) { say('Оно тебя увидело. Беги, прячься в папоротниках, пригнись (C).', 6); warned = true; }
        } else if (a.alert > 0.25 && a.mode === 'wander') {
          a.mode = 'search';
          a.goal = { x: player.x, z: player.z };
          a.memory = 7;
          beast('growl', a, player, kind.voice);
        }

        if (a.mode === 'chase') {
          if (sees || hears || d < 4) { a.goal = { x: player.x, z: player.z }; a.memory = 5; }
          else { a.memory -= dt; if (a.memory <= 0) { a.mode = 'search'; a.memory = 8; a.alert = 0.3; } }
        } else if (a.mode === 'search') {
          a.memory -= dt;
          if (a.memory <= 0) { a.mode = 'wander'; a.goal = far(); }
        } else if (Math.hypot(a.goal.x - a.x, a.goal.z - a.z) < 3) {
          a.goal = far();
          a.way = null;
        }

        a.think -= dt;
        if (a.think <= 0 || !a.way) { a.way = toward(a, a.goal); a.think = 0.25 + Math.random() * 0.15; }
        const wx = a.way.x - a.x;
        const wz = a.way.z - a.z;
        const gap = Math.hypot(wx, wz);
        const arrived = Math.hypot(a.goal.x - a.x, a.goal.z - a.z) < (a.mode === 'chase' ? kind.reach * 0.7 : 1.5);
        const want = arrived || gap < 0.2 ? 0 : a.mode === 'chase' ? kind.run : a.mode === 'search' ? kind.walk * 1.5 : kind.walk;
        a.speed += (want - a.speed) * Math.min(1, dt * 3);
        if (gap > 0.2) {
          const turn = Math.atan2(Math.sin(Math.atan2(wx, wz) - a.yaw), Math.cos(Math.atan2(wx, wz) - a.yaw));
          a.yaw += Math.max(-dt * 5, Math.min(dt * 5, turn));
          a.x += Math.sin(a.yaw) * a.speed * dt;
          a.z += Math.cos(a.yaw) * a.speed * dt;
          collide(a, kind.radius);
        }

        // Jaws reach the player; the body never passes through them.
        const near = Math.hypot(player.x - a.x, player.z - a.z);
        const room = kind.reach * 0.9;
        if (near < room && near > 0.01) {
          a.x = player.x - ((player.x - a.x) / near) * room;
          a.z = player.z - ((player.z - a.z) / near) * room;
        }

        const before = Math.floor(a.stride / Math.PI);
        a.stride += a.speed * dt * (kind.heavy ? 1.05 : 2.1);
        if (a.speed > 0.4 && Math.floor(a.stride / Math.PI) !== before) beast(kind.heavy ? 'stomp' : 'patter', a, player, kind.step);
        a.voice -= dt;
        if (a.voice <= 0) { beast(a.mode === 'wander' ? (kind.heavy ? 'growl' : 'chirp') : 'growl', a, player, kind.voice); a.voice = 5 + Math.random() * 11; }

        a.cool -= dt;
        a.bite = Math.max(0, a.bite - dt * 2.4);
        a.rage += ((a.mode === 'chase' ? 1 : a.alert * 0.6) - a.rage) * Math.min(1, dt * 3);
        if (d < kind.reach && a.cool <= 0 && a.mode === 'chase') {
          a.cool = 1.8;
          a.bite = 1;
          state.health -= kind.damage;
          beast('bite', a, player, 1);
        }
        a.model.root.position.set(a.x, 0, a.z);
        a.model.root.rotation.y = a.yaw;
        a.model.animate(a.stride, a.speed, a.rage, time + a.x, a.bite);
        state.danger = Math.max(state.danger, a.mode === 'chase' ? 1 : a.alert * 0.7 + (d < 14 ? 0.25 : 0));
      }
      if (state.health <= 0) {
        state.health = 100;
        grace = 14;
        for (const a of animals) { Object.assign(a, far(), { mode: 'wander', alert: 0, goal: far(), way: null, speed: 0 }); }
        return 'dead';
      }
      return null;
    },
  };
}
