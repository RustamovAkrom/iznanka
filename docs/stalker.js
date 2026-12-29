// The level's own monster in the world: it peeks, it comes running, and when it reaches you it
// is suddenly the only thing there is.
import * as THREE from 'three';
import { BESTIARY } from './beasts.js';
import { play } from './audio.js';

const SCARE = 1.8;

export function createStalker(world, key) {
  const entry = BESTIARY.find((b) => b.key === key);
  const made = entry.build();
  const holder = new THREE.Group();
  holder.add(made.group);
  holder.scale.setScalar(Math.min(1, (world.config.height - 0.1) / 2.75));
  holder.visible = false;
  const lamp = new THREE.PointLight(0xffb8a0, 0, 4, 1.6);
  world.scene.add(holder, lamp);
  const head = holder.getObjectByName(key === 'grinner' ? 'spine' : 'head');
  const at = new THREE.Vector3();
  let dist = 0;
  let last = null;
  let scare = null;

  /** Stands (or runs) at a place, turned towards the player. */
  function place(x, z, player, running) {
    if (scare) return;
    const moved = last && running ? Math.hypot(x - last.x, z - last.z) : 0;
    dist += Math.min(moved, 1);
    last = { x, z };
    holder.visible = true;
    holder.position.set(x, 0, z);
    holder.rotation.y = Math.atan2(player.x - x, player.z - z);
    made.animate(performance.now() / 1000, { walk: running ? 1 : 0, dist, attack: 0 });
  }

  return {
    key,
    entry,
    place,
    hide() {
      if (scare) return;
      holder.visible = false;
      last = null;
    },
    cry(gain = 0.8, pan = 0, distance = 0.3) { play(`m_${key}`, { gain, pan, distance }); },
    scream(gain = 1.3, pan = 0, distance = 0.2) { play(`s_${key}`, { gain, pan, distance }); },
    get scaring() { return scare !== null; },
    /** Starts the attack; `done` is called when it is over. */
    strike(done) {
      scare = { t: 0, done };
      play(`s_${key}`, { gain: 1.5 });
      play('blow', { gain: 1.2 });
      document.body.classList.add('scare');
    },
    /** Called after the camera is set: holds the monster's face in front of it. */
    frame(dt, camera, player, calm) {
      if (!scare) return;
      scare.t += dt;
      const u = scare.t / SCARE;
      const forward = { x: -Math.sin(player.yaw), z: -Math.cos(player.yaw) };
      holder.visible = true;
      holder.rotation.set(0, player.yaw, 0);
      made.animate(performance.now() / 1000 * (calm ? 1 : 2), { walk: 0, dist, attack: 0.36 + u * 0.55 });
      holder.updateMatrixWorld(true);
      head.getWorldPosition(at);
      // Whatever shape it is, its face ends up where you are looking.
      const near = 1.25 - Math.min(1, u * 3) * 0.6;
      holder.position.x += camera.position.x + forward.x * near - at.x;
      holder.position.y += camera.position.y - 0.04 - at.y;
      holder.position.z += camera.position.z + forward.z * near - at.z;
      lamp.position.set(camera.position.x + forward.x * 0.2, camera.position.y - 0.35, camera.position.z + forward.z * 0.2);
      lamp.intensity = calm || Math.floor(scare.t * 5) % 2 ? 6 : 1.5;
      if (!calm) {
        camera.position.x += (Math.random() - 0.5) * 0.035;
        camera.position.y += (Math.random() - 0.5) * 0.035;
        camera.rotation.z = (Math.random() - 0.5) * 0.09;
      }
      if (u >= 1) {
        const { done } = scare;
        scare = null;
        lamp.intensity = 0;
        holder.visible = false;
        holder.position.y = 0;
        document.body.classList.remove('scare');
        done();
      }
    },
  };
}
