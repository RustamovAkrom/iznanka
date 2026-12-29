// Everything in a level that moves or answers: loose things, doors, devices, drips and ripples.
import * as THREE from 'three';
import { createPhysics } from './physics.js';
import { sfx } from './sfx.js';

export function createLife(world, config, say) {
  const { scene, structures, things, water, grid } = world;
  const physics = createPhysics(structures.ground, structures.pushOut, (body) => world.hunt?.noise(body, 26));
  const devices = [];
  for (const thing of things) {
    const { object, body } = thing;
    if (body) {
      const floats = thing.floats && water;
      physics.add(object, object.position.x, body.r, object.position.z, { roll: false, lift: floats ? 0.05 : 0, ...body });
    } else if (thing.use || thing.tick || thing.watches) devices.push(thing);
  }

  // Drops from a damp ceiling: each one rings where it lands.
  const drops = [];
  if (config.drips) {
    const bead = new THREE.SphereGeometry(0.02, 6, 6);
    const skin = new THREE.MeshStandardMaterial({ color: 0xbfd8e0, roughness: 0.02, metalness: 0.6 });
    for (let i = 0; i < 16; i += 1) {
      const mesh = new THREE.Mesh(bead, skin);
      mesh.scale.y = 3;
      scene.add(mesh);
      drops.push({ mesh, x: 0, z: 0, y: -1, speed: 0, wait: Math.random() * 6 });
    }
  }
  const waterAt = (x, z) => grid[Math.floor(z / 4.2) * 57 + Math.floor(x / 4.2)] === 3;
  let lap = 0;
  let wake = 0;

  function sound(name, at, player, volume) { sfx(name, at, player, volume); }

  /** What pressing E would do right now. */
  function offer(player) {
    const task = world.objective?.offer(player);
    if (task) return task;
    if (physics.held) return { label: 'бросить', act: () => { physics.throwHeld(player); sound('plastic', player, player, 0.5); } };
    const door = structures.doorInReach(player);
    if (door) return { label: door.open ? 'закрыть дверь' : 'открыть дверь', act: () => structures.toggle(door, player) };
    const device = devices.find((d) => {
      if (!d.use) return false;
      const { x, z } = d.object.position;
      const gap = Math.hypot(x - player.x, z - player.z);
      return gap < d.radius + 1.3 && ((x - player.x) * -Math.sin(player.yaw) + (z - player.z) * -Math.cos(player.yaw)) / (gap || 1) > 0.6;
    });
    if (device) {
      return { label: device.hint, act: () => device.use(device, { player, say, sound: (name, v) => sound(name, device.object.position, player, v) }) };
    }
    const body = physics.reachable(player);
    if (body) return { label: 'поднять', act: () => { physics.take(body); sound(body.sound, player, player, 0.6); } };
    return null;
  }

  return {
    physics,
    offer,
    ground: structures.ground,
    pushOut: structures.pushOut,
    update(dt, time, player) {
      structures.update(dt, player);
      physics.update(dt, player);
      for (const device of devices) {
        const at = device.object.position;
        const near = (at.x - player.x) ** 2 + (at.z - player.z) ** 2 < 900;
        if (device.tick && near) device.tick(device, dt, { time, player, sound: (name, v) => sound(name, at, player, v) });
        // A portrait turns to you only while you are not looking at it.
        if (device.watches && near && (at.x - player.x) * -Math.sin(player.yaw) + (at.z - player.z) * -Math.cos(player.yaw) < 0) {
          device.object.rotation.y = Math.atan2(player.x - at.x, player.z - at.z);
        }
      }
      for (const drop of drops) {
        if (drop.wait > 0) {
          drop.wait -= dt;
          if (drop.wait <= 0) {
            drop.x = player.x + (Math.random() - 0.5) * 16;
            drop.z = player.z + (Math.random() - 0.5) * 16;
            drop.y = config.height;
            drop.speed = 0;
          }
          continue;
        }
        drop.speed += 9.8 * dt;
        drop.y -= drop.speed * dt;
        drop.mesh.position.set(drop.x, drop.y, drop.z);
        if (drop.y <= 0.08) {
          if (water && waterAt(drop.x, drop.z)) water.splash(drop.x, drop.z);
          sound('drip', drop, player, 1.3);
          drop.wait = 0.5 + Math.random() * 5;
          drop.mesh.position.y = -1;
        }
      }
      if (!water) return;
      // Ripples and splashing where you and floating things move through water.
      wake -= dt;
      const wading = waterAt(player.x, player.z) && player.y < 0.3;
      if (wading && Math.hypot(player.vx, player.vz) > 0.6 && wake <= 0) { water.splash(player.x, player.z); wake = 0.28; }
      for (const b of physics.bodies) {
        if (b.y < b.r + 0.1 && Math.hypot(b.vx, b.vz) > 0.8 && waterAt(b.x, b.z) && Math.random() < dt * 5) {
          water.splash(b.x, b.z);
          sound('splash', b, player, 0.35);
        }
      }
      lap -= dt;
      if (lap <= 0) {
        lap = 0.6 + Math.random() * 1.8;
        const at = { x: player.x + (Math.random() - 0.5) * 14, z: player.z + (Math.random() - 0.5) * 14 };
        if (waterAt(at.x, at.z)) { sound('drip', at, player, 0.8); water.splash(at.x, at.z); }
      }
    },
  };
}
