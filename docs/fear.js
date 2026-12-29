// Playing the fear director's decisions: the figure, the eyes, the lamps and the sounds.
// When each happens, and whether, is written in Blood (fear.blood).
import * as THREE from 'three';
import { switchLamp } from './scene.js';
import { duck, tension, breath, sting, footstep, thud, whisper, heartbeat } from './audio.js';
import { sfx, beast } from './sfx.js';
import { director } from './brain.js';

// As numbered in fear.blood.
const BLACKOUT = 4, SLAM = 5, VOICE = 6, STALK = 7;
const CUE_STEP = 1, CUE_CREAK = 2, CUE_WHISPER = 3;

const LINES = [
  // Before something happens.
  'Воздух стал плотнее.', 'Гул изменил тон. Ты заметил?', 'Что-то только что перестало шуметь.',
  'Не останавливайся. Или остановись и послушай.', 'Кажется, этот угол ты уже видел.',
  // After it.
  'Отпустило. Пока.', 'Ничего не было. Правда?', 'Дыши.', 'Оно отошло. Не ушло.',
  // The hunters give up.
  'Они потеряли след. Ненадолго.'];

const side = () => (Math.random() < 0.5 ? -0.85 : 0.85);

/** A tall, thin shape with no face. Fog swallows it the way it swallows walls. */
function figure() {
  const group = new THREE.Group();
  const skin = new THREE.MeshBasicMaterial({ color: 0x010101 });
  const limb = (radius, length, x, y, tilt = 0) => {
    const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(radius, length, 4, 8), skin);
    mesh.position.set(x, y, 0);
    mesh.rotation.z = tilt;
    group.add(mesh);
    return mesh;
  };
  limb(0.075, 0.95, -0.11, 0.55, -0.02);
  limb(0.075, 0.95, 0.11, 0.55, 0.02);
  limb(0.17, 0.55, 0, 1.45);
  limb(0.045, 1.05, -0.27, 1.12, -0.09);
  limb(0.045, 1.05, 0.27, 1.12, 0.09);
  const head = limb(0.11, 0.1, 0.03, 2.08, -0.35);
  head.scale.set(1, 1.15, 0.9);
  group.visible = false;
  return group;
}

export function createFear(world, say, { calm }) {
  const { config } = world;
  const mind = director(world.index);
  const veil = document.getElementById('dread');
  const watcher = figure();
  const eyes = new THREE.Group();
  const glint = new THREE.MeshBasicMaterial({ color: 0xcfd6b0, toneMapped: false });
  for (const x of [-0.075, 0.075]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), glint);
    eye.position.x = x;
    eyes.add(eye);
  }
  eyes.visible = false;
  world.scene.add(watcher, eyes);
  watcher.scale.setScalar(Math.min(1.12, (config.height - 0.2) / 2.2));

  let menace = 0;
  let still = false;
  let dark = [];
  let clock = 0;

  const behind = (player, d) => ({ x: player.x + Math.sin(player.yaw) * d, z: player.z + Math.cos(player.yaw) * d });
  /** Lit lamps close enough to die in front of the player. */
  const nearby = (player) => (world.lamps ? world.lamps.spots.map((p, i) => [Math.hypot(p.x - player.x, p.z - player.z), i])
    .filter(([d, i]) => d < 30 && !world.lamps.off.has(i)) : []);

  const peaks = {
    // The lights die one after another, coming towards you.
    [BLACKOUT](player) {
      dark = nearby(player).sort((a, b) => b[0] - a[0]).map(([, i], k) => ({ i, off: k * 0.13, on: 3.4 + k * 0.05, out: false }));
      clock = 0;
    },
    [SLAM](player) {
      sfx('slam', behind(player, 4), player, 1.6);
      thud(side());
    },
    [VOICE]() {
      whisper(-0.9);
      setTimeout(() => whisper(0.9), 700);
    },
    // In the forest the only honest scare is an animal that is really there.
    [STALK](player) {
      beast('roar', behind(player, 14 + Math.random() * 10), player, 0.7);
      world.hunt.nudge(player);
    },
  };

  function lamps(dt) {
    clock += dt;
    dark = dark.filter((l) => {
      if (!l.out && clock >= l.off) { l.out = true; switchLamp(world.lamps, l.i, false); footstep('metal', 0, 0.4); }
      if (l.out && clock >= l.on) { switchLamp(world.lamps, l.i, true); return false; }
      return true;
    });
  }

  return {
    get menace() { return menace; },
    /** While true, the small random happenings hold their breath too. */
    get still() { return still; },
    free() { mind.free(); },
    /** Death or fainting earns a long rest. */
    relax() {
      mind.relax();
      menace = 0;
      watcher.visible = eyes.visible = false;
      duck(1, 2);
      tension(0);
    },
    update(dt, player, { sanity, exhausted }) {
      lamps(dt);
      const [level, unease, edges, quiet, fade, peak, cue, cueSide, cueDistance, line, air, airSide, beat, step, shock, retreat,
        figureOn, figureX, figureZ, eyesState, eyesX, eyesZ] = mind.step([dt, player.x, player.z, player.yaw, sanity, +exhausted,
        world.hunt?.state.danger ?? 0, +!!world.hunt, +(nearby(player).length > 1), +calm()]);
      menace = level;
      still = quiet === 1;

      watcher.visible = figureOn === 1;
      if (watcher.visible) {
        watcher.position.set(figureX, 0, figureZ);
        watcher.rotation.y = Math.atan2(player.x - figureX, player.z - figureZ);
      }
      eyes.visible = eyesState > 0;
      if (eyes.visible) {
        eyes.position.set(eyesX, Math.min(1.9, config.height - 0.4), eyesZ);
        eyes.rotation.y = Math.atan2(player.x - eyesX, player.z - eyesZ);
        eyes.scale.y = eyesState === 2 ? 0.05 : 1;
      }

      if (fade >= 0) duck(fade, fade < 1 ? 0.5 : 0.15);
      tension(unease);
      peaks[peak]?.(player);
      if (cue === CUE_STEP) footstep(config.surface, cueSide, 0.35);
      if (cue === CUE_CREAK) sfx(world.hunt ? 'wood' : 'creak', behind(player, cueDistance), player, 0.7);
      if (cue === CUE_WHISPER) whisper(cueSide);
      if (line) say(LINES[line - 1], 4);
      if (step) footstep(config.surface, 0.15, step * 1.6);
      if (air) breath(airSide, air);
      if (beat) heartbeat(beat);
      if (shock) sting(shock);
      if (retreat) world.hunt.retreat();
      veil.style.opacity = edges.toFixed(3);
    },
  };
}
