// What keeps you going: sanity, breath, torch battery, almond water and a thin spot in the wall.
import * as THREE from 'three';
import { CELL, SIZE } from './scene.js';
import { chime, whisper, thud } from './audio.js';

const at = (i) => [((i % SIZE) + 0.5) * CELL, (Math.floor(i / SIZE) + 0.5) * CELL];

function bottle() {
  const group = new THREE.Group();
  const milk = new THREE.MeshStandardMaterial({ color: 0xf2e6c8, emissive: 0x6a5a30, roughness: 0.15 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.28, 16), milk);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.07, 0.1, 12), milk);
  neck.position.y = 0.19;
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.04, 12), new THREE.MeshStandardMaterial({ color: 0x3a70c0 }));
  cap.position.y = 0.26;
  group.add(body, neck, cap);
  return group;
}

export function createSurvival(scene, grid, spawn, say, solidWalls = true) {
  const open = [];
  for (let i = SIZE * 3; i < SIZE * (SIZE - 1); i += 1) if (grid[i] === 0) open.push(i);
  const pick = () => open[Math.floor(Math.random() * open.length)];
  const bottles = Array.from({ length: 14 }, () => {
    const [x, z] = at(pick());
    const mesh = bottle();
    mesh.position.set(x + 0.9, 0.16, z - 0.9);
    scene.add(mesh);
    return mesh;
  });

  // One stretch of wall is not quite there.
  const thin = !solidWalls ? [] : open.filter((i) => grid[i - SIZE] === 1 && Math.hypot(at(i)[0] - spawn.x, at(i)[1] - spawn.z) > 20);
  let glitch = null;
  if (thin.length) {
    const [x, z] = at(thin[Math.floor(Math.random() * thin.length)]);
    glitch = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 2.3), new THREE.MeshBasicMaterial({ color: 0x9ab0b8, transparent: true, opacity: 0.16, depthWrite: false, toneMapped: false }));
    glitch.position.set(x, 1.2, z - CELL / 2 + 0.03);
    scene.add(glitch);
  }

  const state = { sanity: 100, stamina: 100, battery: 100, tired: false };
  let warned = 100;

  return {
    state,
    /** Returns 'faint' when the mind gives out, or 'noclip' when the player steps through the wall. */
    update(dt, time, player, { running, dark, torchOn, sick }) {
      state.sanity = Math.max(0, state.sanity - dt * ((dark && !torchOn ? 0.75 : 0.22) + (sick ? 3 : 0)));
      state.stamina = Math.max(0, Math.min(100, state.stamina + dt * (running ? -13 : 9)));
      if (state.stamina === 0) state.tired = true;
      if (state.stamina > 35) state.tired = false;
      if (torchOn) state.battery = Math.max(0, state.battery - dt * 0.4);
      for (const mesh of bottles) {
        if (!mesh.visible) continue;
        mesh.rotation.y += dt;
        if (Math.hypot(player.x - mesh.position.x, player.z - mesh.position.z) < 1.1) {
          mesh.visible = false;
          state.sanity = Math.min(100, state.sanity + 28);
          state.battery = Math.min(100, state.battery + 35);
          state.stamina = 100;
          chime(false);
          say('Миндальная вода. Мысли снова твои.', 3);
        }
      }
      for (const [limit, line] of [[60, 'Стены будто дышат. Найди миндальную воду.'], [30, 'Ты слышишь своё имя. Найди воду.']]) {
        if (state.sanity < limit && warned > limit) { warned = limit; say(line, 4); whisper(Math.random() < 0.5 ? -0.8 : 0.8); }
      }
      if (state.sanity > 75) warned = 100;
      if (glitch) {
        glitch.material.opacity = 0.07 + 0.12 * Math.abs(Math.sin(time * 2.1) * Math.sin(time * 5.3));
        glitch.scale.x = 1 + 0.06 * Math.sin(time * 9);
        if (Math.hypot(player.x - glitch.position.x, player.z - glitch.position.z) < 0.6) {
          scene.remove(glitch);
          glitch = null;
          thud(0);
          return 'noclip';
        }
      }
      if (state.sanity === 0) { state.sanity = 60; warned = 100; thud(0); return 'faint'; }
      return null;
    },
    /** A random place to fall out into. */
    somewhere() {
      const [x, z] = at(pick());
      return { x, z };
    },
  };
}
