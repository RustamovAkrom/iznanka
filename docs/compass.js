// The arrow leads along the walkable path, not through walls.
import { CELL, SIZE } from './scene.js';

const cellOf = (x, z) => Math.floor(z / CELL) * SIZE + Math.floor(x / CELL);
const walkable = (c) => c === 0 || c === 3;

export function createCompass(grid, arrow, label) {
  const fields = new Map();

  /** Steps from every cell to `target`, computed once per target. */
  function field(target) {
    let dist = fields.get(target);
    if (dist) return dist;
    dist = new Int32Array(SIZE * SIZE).fill(-1);
    dist[target] = 0;
    const queue = [target];
    for (let head = 0; head < queue.length; head += 1) {
      const at = queue[head];
      for (const next of [at - 1, at + 1, at - SIZE, at + SIZE]) {
        if (next >= 0 && next < dist.length && dist[next] < 0 && walkable(grid[next])) {
          dist[next] = dist[at] + 1;
          queue.push(next);
        }
      }
    }
    fields.set(target, dist);
    return dist;
  }

  /** Can a body walk straight there? Checked on both sides of its shoulders. */
  function clear(ax, az, bx, bz) {
    const length = Math.hypot(bx - ax, bz - az);
    const sx = (-(bz - az) / (length || 1)) * 0.4;
    const sz = ((bx - ax) / (length || 1)) * 0.4;
    for (let d = 0; d <= length; d += 0.4) {
      const x = ax + ((bx - ax) * d) / (length || 1);
      const z = az + ((bz - az) * d) / (length || 1);
      if (!walkable(grid[cellOf(x + sx, z + sz)]) || !walkable(grid[cellOf(x - sx, z - sz)])) return false;
    }
    return true;
  }

  return function update(player, targets, what) {
    const here = cellOf(player.x, player.z);
    let best = null;
    for (const target of targets) {
      const steps = field(cellOf(target.x, target.z))[here];
      if (steps >= 0 && (!best || steps < best.steps)) best = { target, steps };
    }
    if (!best) return;
    const dist = field(cellOf(best.target.x, best.target.z));
    // Walk down the field and aim at the farthest point still in a straight line.
    let at = here;
    let aim = null;
    for (let k = 0; k < 12 && dist[at] > 0; k += 1) {
      at = [at - 1, at + 1, at - SIZE, at + SIZE].find((n) => dist[n] === dist[at] - 1) ?? at;
      const x = ((at % SIZE) + 0.5) * CELL;
      const z = (Math.floor(at / SIZE) + 0.5) * CELL;
      if (aim && !clear(player.x, player.z, x, z)) break;
      aim = { x, z };
    }
    if (!aim || dist[at] === 0) aim = clear(player.x, player.z, best.target.x, best.target.z) ? best.target : aim ?? best.target;
    let angle = Math.atan2(-(aim.x - player.x), -(aim.z - player.z)) - player.yaw;
    angle = Math.atan2(Math.sin(angle), Math.cos(angle));
    arrow.style.rotate = `${-angle}rad`;
    const turn = Math.abs(angle);
    const where = turn < 0.45 ? 'прямо' : turn > 2.4 ? 'назад' : angle > 0 ? 'налево' : 'направо';
    label.textContent = `${what}: ${where}, ${Math.max(1, Math.round(best.steps * CELL))} м`;
  };
}
