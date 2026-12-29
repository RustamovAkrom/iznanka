// Playing the fear director's decisions: the figure, the eyes, the lamps and the sounds.
// When each happens, and whether, is written in Blood (fear.blood).
import * as THREE from 'three';
import { switchLamp } from './scene.js';
import { duck, tension, breath, sting, footstep, thud, whisper, heartbeat, play, panic } from './audio.js';
import { chaser, face } from './screamer.js';
import { sfx, beast } from './sfx.js';
import { director } from './brain.js';

// As numbered in fear.blood.
const BLACKOUT = 4, SLAM = 5, VOICE = 6, STALK = 7, WRITING = 9, ROLL = 10, RING = 11;
const CHASE_BEGINS = 1, CHASE_CAUGHT = 2, CHASE_ESCAPED = 3;
const CUE_STEP = 1, CUE_CREAK = 2, CUE_WHISPER = 3;

const LINES = [
  // Before something happens.
  'Воздух стал плотнее.', 'Гул изменил тон. Ты заметил?', 'Что-то только что перестало шуметь.',
  'Не останавливайся. Или остановись и послушай.', 'Кажется, этот угол ты уже видел.',
  // After it.
  'Отпустило. Пока.', 'Ничего не было. Правда?', 'Дыши.', 'Оно отошло. Не ушло.',
  // The hunters give up.
  'Они потеряли след. Ненадолго.'];

const WRITINGS = ['ОБЕРНИСЬ', 'ОНО СЧИТАЕТ ШАГИ', 'ТЫ УЖЕ БЫЛ ЗДЕСЬ', 'НЕ ВЕРЬ СТРЕЛКЕ', 'ТИШЕ', 'ВЫХОДА НЕ БЫЛО'];

/** Words scratched on a transparent sheet, to be laid on a wall. */
function scrawl() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const g = canvas.getContext('2d');
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.8),
    new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 0.35, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  mesh.visible = false;
  return {
    mesh,
    write(text) {
      g.clearRect(0, 0, 1024, 256);
      g.font = 'bold 92px Georgia, serif';
      g.textAlign = 'center';
      g.fillStyle = '#4a0604';
      // Letter by letter, each a little crooked, as a finger would draw them.
      const width = g.measureText(text).width;
      let x = 512 - Math.min(980, width) / 2;
      const squeeze = Math.min(1, 980 / width);
      for (const letter of text) {
        const w = g.measureText(letter).width * squeeze;
        g.save();
        g.translate(x + w / 2, 128 + (Math.random() - 0.5) * 22);
        g.rotate((Math.random() - 0.5) * 0.16);
        g.scale(squeeze, 1);
        g.fillText(letter, 0, 0);
        if (letter !== ' ' && Math.random() < 0.45) g.fillRect(-4 + Math.random() * 10, 0, 4, 30 + Math.random() * 90);
        g.restore();
        x += w;
      }
      map.needsUpdate = true;
    },
  };
}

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

export function createFear(world, say, { calm, caught }) {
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
  const writing = scrawl();
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 16), new THREE.MeshStandardMaterial({ color: 0x8a1c22, roughness: 0.35 }));
  ball.castShadow = true;
  ball.visible = false;
  // A second figure for the dash, so it never disturbs the one that stands.
  const runner = figure();
  world.scene.add(watcher, runner, eyes, writing.mesh, ball);
  let roll = null;
  let lastRun = 0;
  for (const shape of [watcher, runner]) shape.scale.setScalar(Math.min(1.12, (config.height - 0.2) / 2.2));

  const thing = chaser(config.height);
  world.scene.add(thing.group);
  let strobe = 0;
  let chasing = false;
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
    [WRITING](player, spot) {
      writing.write(WRITINGS[spot.variant - 1]);
      writing.mesh.position.set(spot.x, Math.min(1.5, config.height - 0.8), spot.z);
      writing.mesh.rotation.y = spot.yaw;
      writing.mesh.visible = true;
      whisper(side());
    },
    [ROLL](player, spot) {
      roll = { x: spot.x, z: spot.z, dx: player.x - spot.x, dz: player.z - spot.z, t: 0 };
      sfx('rubber', spot, player, 1.4);
    },
    [RING](player, spot) {
      sfx(['phone', 'piano', 'chime'][spot.variant - 1], spot, player, 2.5);
    },
    // In the forest the only honest scare is an animal that is really there.
    [STALK](player) {
      beast('roar', behind(player, 14 + Math.random() * 10), player, 0.7);
      world.hunt.nudge(player);
    },
  };

  /** The ball comes to rest a step short of the player. */
  function rolling(dt, player) {
    if (!roll) return;
    roll.t = Math.min(1, roll.t + dt / 3.2);
    const eased = (1 - (1 - roll.t) ** 2) * 0.86;
    const x = roll.x + roll.dx * eased;
    const z = roll.z + roll.dz * eased;
    ball.visible = true;
    ball.position.set(x, 0.24, z);
    ball.rotation.x = (roll.dz * eased) / 0.24;
    ball.rotation.z = -(roll.dx * eased) / 0.24;
    if (roll.t === 1 && !roll.told) { roll.told = true; sfx('plastic', ball.position, player, 1); }
  }

  /** The chase itself: the figure, its footfalls, the screaming metal and the dying lights. */
  function pursuit(dt, player, on, x, z, event, stomp) {
    const pan = () => {
      const dx = x - player.x;
      const dz = z - player.z;
      return (dx * Math.cos(player.yaw) - dz * Math.sin(player.yaw)) / (Math.hypot(dx, dz) || 1);
    };
    const far = Math.min(0.7, Math.hypot(x - player.x, z - player.z) / 40);
    if (event === CHASE_BEGINS) {
      chasing = true;
      play('scream', { gain: 1.3, pan: pan(), distance: 0.25 });
      play('slam', { gain: 1.2, pan: pan(), delay: 0.25 });
      say('БЕГИ.', 2.5);
    }
    thing.group.visible = on;
    document.body.classList.toggle('chased', on && !calm());
    if (on) {
      thing.group.position.set(x, 0, z);
      thing.group.rotation.y = Math.atan2(player.x - x, player.z - z);
      thing.animate(performance.now() / 1000);
      const near = Math.max(0.35, Math.min(1, 1.25 - Math.hypot(x - player.x, z - player.z) / 18));
      panic(near);
      if (stomp) play('stomp', { gain: stomp, pan: pan(), distance: far });
      if (Math.random() < dt * 0.35) play('scream', { gain: 0.8, pan: pan(), distance: far, variant: 2 });
      // The tubes around you stutter, never faster than three times a second.
      strobe -= dt;
      if (strobe <= 0 && world.lamps && !calm()) {
        strobe = 0.34;
        const close = nearby(player).sort((a, b) => a[0] - b[0]).slice(0, 8);
        for (const [, i] of close) if (Math.random() < 0.5) dark.push({ i, off: clock, on: clock + 0.17, out: false });
      }
    } else if (chasing) {
      chasing = false;
      panic(0);
    }
    if (event === CHASE_CAUGHT) {
      face();
      play('blow', { gain: 1.4 });
      play('scream', { gain: 1.4, variant: 0 });
      caught();
    }
    if (event === CHASE_ESCAPED) {
      play('moan', { gain: 0.9, distance: 0.6 });
      say('Тишина. Оно потеряло тебя.', 4);
    }
  }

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
    free() { panic(0); document.body.classList.remove('chased'); mind.free(); },
    /** Death or fainting earns a long rest. */
    relax() {
      mind.relax();
      menace = 0;
      chasing = false;
      panic(0);
      document.body.classList.remove('chased');
      watcher.visible = eyes.visible = runner.visible = thing.group.visible = false;
      duck(1, 2);
      tension(0);
    },
    update(dt, player, { sanity, exhausted }) {
      lamps(dt);
      rolling(dt, player);
      const [level, unease, edges, quiet, fade, peak, cue, cueSide, cueDistance, line, air, airSide, beat, step, shock, retreat,
        figureOn, figureX, figureZ, eyesState, eyesX, eyesZ, running, runX, runZ, spotX, spotZ, spotYaw, variant, chaseOn, chaseX, chaseZ, chaseEvent, stomp] = mind.step([dt, player.x, player.z, player.yaw, sanity, +exhausted,
        world.hunt?.state.danger ?? 0, +!!world.hunt, +(nearby(player).length > 1), +calm()]);
      menace = level;
      still = quiet === 1 || chaseOn === 1;
      pursuit(dt, player, chaseOn === 1, chaseX, chaseZ, chaseEvent, stomp);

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

      if (running === 1) {
        // It runs sideways across the view, leaning into the dash.
        runner.rotation.set(0, Math.atan2(player.x - runX, player.z - runZ), lastRun < runX ? -0.22 : 0.22);
        runner.position.set(runX, Math.abs(Math.sin(runX * 3 + runZ * 3)) * 0.08, runZ);
        if (!runner.visible) footstep(config.surface, 0, 1.4);
        lastRun = runX;
      }
      runner.visible = running === 1;
      if (fade >= 0) duck(fade, fade < 1 ? 0.5 : 0.15);
      tension(unease);
      peaks[peak]?.(player, { x: spotX, z: spotZ, yaw: spotYaw, variant });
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
