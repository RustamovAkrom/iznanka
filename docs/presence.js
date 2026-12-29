// No monsters. Only small things that happen where you are not looking.
import * as THREE from 'three';
import { footstep, whisper, thud, knock, heartbeat } from './audio.js';
import { switchLamp, CELL, SIZE } from './scene.js';

const THOUGHTS = ['Не оборачивайся.', 'Кто-то только что перестал дышать.', 'Здесь было два шага. Твой один.',
  'Ты это уже проходил?', 'Оно не злое. Оно внимательное.', 'Позади стало тише.', 'Свет там горел.',
  'Ты здесь один. Ты здесь один. Ты здесь один.', 'Кто-то ждёт, пока ты отвернёшься.'];

const toward = new THREE.Vector3();

export function createPresence(world, config, say) {
  let level = 0.1;
  let timer = 9;
  let beat = 0;
  let stare = 0;
  let echo = 0;
  let wasWalking = false;
  let prints = [];
  const darkened = new Map();
  const printMaterial = new THREE.MeshBasicMaterial({ color: 0x050505, transparent: true, opacity: 0.4, depthWrite: false });
  const printShape = new THREE.CircleGeometry(0.11, 12);

  /** Is the point behind the player or outside the view cone? */
  const unseen = (point, player) => {
    toward.set(point.x - player.x, 0, point.z - player.z).normalize();
    return toward.x * -Math.sin(player.yaw) + toward.z * -Math.cos(player.yaw) < 0.35;
  };
  const behindPan = () => (Math.random() < 0.5 ? -0.8 : 0.8);

  function lampsOut(player) {
    const { lamps } = world;
    if (!lamps) return false;
    const behind = lamps.spots.map((p, i) => [Math.hypot(p.x - player.x, p.z - player.z), i])
      .filter(([d, i]) => d > 5 && d < 34 && !lamps.off.has(i) && unseen(lamps.spots[i], player))
      .sort((a, b) => b[0] - a[0]).slice(0, 4);
    behind.forEach(([, i], k) => {
      darkened.set(i, 7 + k * 0.6);
      switchLamp(lamps, i, false);
    });
    if (behind.length) footstep('metal', behindPan(), 0.5);
    return behind.length > 0;
  }

  function turnFurniture(player) {
    let moved = 0;
    for (const item of world.furniture) {
      const d = Math.hypot(item.position.x - player.x, item.position.z - player.z);
      if (d > 3 && d < 20 && unseen(item.position, player) && moved < 5) {
        item.rotation.y = Math.atan2(player.x - item.position.x, player.z - item.position.z);
        moved += 1;
      }
    }
    if (moved) footstep('carpet', behindPan(), 1.4);
    return moved > 0;
  }

  function footprints(player) {
    const fx = -Math.sin(player.yaw);
    const fz = -Math.cos(player.yaw);
    for (let i = 0; i < 9; i += 1) {
      // They start behind you and walk past your side.
      const along = -5 + i * 0.7;
      const side = 0.9 + (i % 2) * 0.28;
      const x = player.x + fx * along + fz * side;
      const z = player.z + fz * along - fx * side;
      if (world.grid[Math.floor(z / CELL) * SIZE + Math.floor(x / CELL)] !== 0) continue;
      const mark = new THREE.Mesh(printShape, printMaterial);
      mark.rotation.x = -Math.PI / 2;
      mark.scale.set(1, 1.7, 1);
      mark.position.set(x, 0.012, z);
      mark.visible = false;
      world.scene.add(mark);
      prints.push({ mark, wait: i * 0.45, life: 22 });
    }
    return true;
  }

  const events = [
    lampsOut, turnFurniture, footprints,
    () => { whisper(behindPan()); return true; },
    () => { thud(behindPan()); return true; },
    () => { knock(behindPan()); return true; },
    () => { say(THOUGHTS[Math.floor(Math.random() * THOUGHTS.length)]); return true; },
  ];

  return {
    get level() { return level; },
    /** `found` raises the attention paid to the player as notes are collected. */
    update(dt, player, walking, found) {
      level += (Math.min(1, 0.15 + found * 0.22 + (config.dark ? 0.25 : 0)) - level) * dt * 0.2;
      // Your steps go on for a moment after you stop.
      if (wasWalking && !walking && Math.random() < 0.3 + level * 0.3) echo = 2;
      wasWalking = walking;
      if (echo > 0) {
        footstep(config.surface, behindPan(), 0.7, 0.45);
        if (echo > 1) footstep(config.surface, behindPan(), 0.45, 0.95);
        echo = 0;
      }
      timer -= dt;
      if (timer <= 0) {
        timer = 14 - level * 8 + Math.random() * 10;
        const start = Math.floor(Math.random() * events.length);
        for (let k = 0; k < events.length && !events[(start + k) % events.length](player); k += 1);
      }
      // Toys and chairs are never seen moving, yet they end up facing you.
      stare -= dt;
      if (stare <= 0) {
        stare = 1.5 + Math.random() * 3;
        for (const item of world.furniture) {
          const d = Math.hypot(item.position.x - player.x, item.position.z - player.z);
          if (item.userData.radius && d > 4 && d < 26 && Math.random() < 0.35 && unseen(item.position, player)) {
            item.rotation.y = Math.atan2(player.x - item.position.x, player.z - item.position.z);
          }
        }
      }
      beat -= dt;
      if (level > 0.45 && beat <= 0) { heartbeat((level - 0.4) * 0.8); beat = 1.3 - level * 0.45; }
      for (const [i, left] of darkened) {
        if (left - dt > 0) darkened.set(i, left - dt);
        else { darkened.delete(i); switchLamp(world.lamps, i, true); }
      }
      prints = prints.filter((p) => {
        p.wait -= dt;
        if (p.wait <= 0 && !p.mark.visible) { p.mark.visible = true; footstep(config.surface, behindPan(), 0.35); }
        if (p.wait <= 0) p.life -= dt;
        if (p.life > 0) return true;
        world.scene.remove(p.mark);
        return false;
      });
    },
  };
}
