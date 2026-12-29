// Loose things: they fall, roll, bounce, get pushed, picked up and thrown.
import { collide } from './core.js';
import { sfx } from './sfx.js';

export function createPhysics(ground, pushOut, impact) {
  const bodies = [];
  let held = null;

  function add(mesh, x, y, z, options = {}) {
    const body = { mesh, x, y, z, vx: 0, vy: 0, vz: 0, r: 0.22, bounce: 0.55, friction: 2.5, sound: 'thud', roll: false, car: false,
      yaw: mesh.rotation.y, lift: 0, ...options };
    mesh.position.set(x, y - body.r + body.lift, z);
    bodies.push(body);
    return body;
  }

  const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

  function move(b, dt, player) {
    b.vy -= 9.8 * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.z += b.vz * dt;
    const floor = ground(b.x, b.z) + b.r;
    if (b.y < floor) {
      // A platform edge higher than the body is a wall, not a floor.
      if (floor - b.y > 0.5) { b.x -= b.vx * dt; b.z -= b.vz * dt; b.vx *= -b.bounce; b.vz *= -b.bounce; }
      else {
        if (b.vy < -1.6) { sfx(b.sound, b, player, Math.min(1, -b.vy / 6)); impact?.(b); }
        b.y = floor;
        b.vy = b.vy < -1 ? -b.vy * b.bounce : 0;
        const slow = Math.exp(-(b.car ? 0.5 : b.friction) * dt);
        b.vx *= slow;
        b.vz *= slow;
      }
    }
    const before = { x: b.x, z: b.z };
    collide(b, Math.min(1, b.r));
    pushOut(b, b.r);
    if (Math.abs(b.x - before.x) > 0.001) b.vx *= -b.bounce;
    if (Math.abs(b.z - before.z) > 0.001) b.vz *= -b.bounce;
  }

  return {
    add,
    bodies,
    get held() { return held; },
    update(dt, player) {
      for (const b of bodies) {
        if (b === held) {
          const fx = -Math.sin(player.yaw);
          const fz = -Math.cos(player.yaw);
          b.x = player.x + fx * (0.55 + b.r);
          b.z = player.z + fz * (0.55 + b.r);
          b.y = player.y + 1.15 + player.pitch * 0.7;
          b.vx = b.vy = b.vz = 0;
          b.mesh.position.set(b.x, b.y - b.r + b.lift, b.z);
          continue;
        }
        // Far things sleep.
        const speed = Math.hypot(b.vx, b.vy, b.vz);
        const d = distance(b, player);
        if (d > 45 && speed < 0.1) continue;
        if (d < b.r + 0.34 && Math.abs(b.y - player.y - 0.4) < 1) {
          const push = 1.4 + Math.hypot(player.vx, player.vz);
          b.vx = ((b.x - player.x) / (d || 1)) * push;
          b.vz = ((b.z - player.z) / (d || 1)) * push;
          if (!b.car) b.vy = Math.max(b.vy, 1.1);
          sfx(b.sound, b, player, 0.4);
        }
        move(b, dt, player);
        b.mesh.position.set(b.x, b.y - b.r + b.lift, b.z);
        const flat = Math.hypot(b.vx, b.vz);
        if (b.roll) {
          b.mesh.rotation.x += (b.vz * dt) / b.r;
          b.mesh.rotation.z -= (b.vx * dt) / b.r;
        } else if (flat > 0.3) {
          const heading = Math.atan2(b.vx, b.vz);
          const turn = Math.atan2(Math.sin(heading - b.yaw), Math.cos(heading - b.yaw));
          b.yaw += turn * Math.min(1, dt * (b.car ? 8 : 2));
          b.mesh.rotation.y = b.yaw;
        }
      }
      // Things knock into each other.
      for (let i = 0; i < bodies.length; i += 1) {
        const a = bodies[i];
        if (Math.abs(a.vx) + Math.abs(a.vz) < 0.2) continue;
        for (const b of bodies) {
          const d = distance(a, b);
          if (a === b || b === held || d > a.r + b.r || d < 0.001 || Math.abs(a.y - b.y) > a.r + b.r) continue;
          const nx = (b.x - a.x) / d;
          const nz = (b.z - a.z) / d;
          const hit = a.vx * nx + a.vz * nz;
          if (hit <= 0) continue;
          a.vx -= nx * hit;
          a.vz -= nz * hit;
          b.vx += nx * hit * 0.85;
          b.vz += nz * hit * 0.85;
          if (hit > 1) sfx(b.sound, b, player, Math.min(1, hit / 5));
        }
      }
    },
    /** The closest body in front of the player, within reach. */
    reachable(player) {
      return bodies.find((b) => {
        const d = distance(b, player);
        const facing = ((b.x - player.x) * -Math.sin(player.yaw) + (b.z - player.z) * -Math.cos(player.yaw)) / (d || 1);
        return d < 2 + b.r && facing > 0.6 && b.r < 0.6;
      });
    },
    take(body) { held = body; },
    throwHeld(player) {
      const b = held;
      held = null;
      const flat = Math.cos(player.pitch);
      b.vx = -Math.sin(player.yaw) * flat * 8 + player.vx;
      b.vz = -Math.cos(player.yaw) * flat * 8 + player.vz;
      b.vy = Math.sin(player.pitch) * 8 + 2;
    },
  };
}
