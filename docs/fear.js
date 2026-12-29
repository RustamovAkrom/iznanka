// The fear director. It never shows its numbers; it only decides when to do what.
//
// quiet -> build -> hush -> peak -> relief, then again. The ideas behind it:
// tension needs release or the player goes numb; what might be there frightens
// more than what is; silence before an event matters more than its volume; and
// whatever hunts you should be sent away after it has pressed too long.
import * as THREE from 'three';
import { switchLamp, CELL, SIZE } from './scene.js';
import { duck, tension, breath, sting, footstep, thud, whisper, heartbeat } from './audio.js';
import { sfx, beast } from './sfx.js';

const between = (a, b) => a + Math.random() * (b - a);
const side = () => (Math.random() < 0.5 ? -0.85 : 0.85);

const OMENS = ['Воздух стал плотнее.', 'Гул изменил тон. Ты заметил?', 'Что-то только что перестало шуметь.',
  'Не останавливайся. Или остановись и послушай.', 'Кажется, этот угол ты уже видел.'];
const AFTER = ['Отпустило. Пока.', 'Ничего не было. Правда?', 'Дыши.', 'Оно отошло. Не ушло.'];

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
  const { config, grid } = world;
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

  // Later levels press harder and rest less.
  const depth = Math.min(1, world.index / 21);
  let phase = 'quiet';
  let left = between(20, 30);
  let cue = 0;
  let menace = 0;
  let beat = 0;
  let air = 0;
  let chased = 0;
  let last = '';
  let seen = 0;
  let age = 0;
  let steps = [];
  let dark = [];

  const enter = (name, seconds) => { phase = name; left = seconds; };

  const open = (x, z) => {
    const c = grid[Math.floor(z / CELL) * SIZE + Math.floor(x / CELL)];
    return c === 0 || c === 3;
  };
  const sightline = (from, to) => {
    const d = Math.hypot(to.x - from.x, to.z - from.z);
    for (let k = 0.6; k <= d; k += 0.6) {
      if (!open(from.x + ((to.x - from.x) * k) / d, from.z + ((to.z - from.z) * k) / d)) return false;
    }
    return true;
  };
  /** A visible spot ahead but off the centre of the view: the corner of the eye. */
  function glimpse(player, near, far) {
    for (let i = 0; i < 60; i += 1) {
      const angle = player.yaw + between(0.22, 0.6) * (Math.random() < 0.5 ? -1 : 1);
      const d = between(near, far);
      const spot = { x: player.x - Math.sin(angle) * d, z: player.z - Math.cos(angle) * d };
      if (open(spot.x, spot.z) && sightline(player, spot)) return spot;
    }
    return null;
  }
  /** How directly the player is looking at a point: 1 is dead centre. */
  const gaze = (point, player) => {
    const d = Math.hypot(point.x - player.x, point.z - player.z) || 1;
    return (-(point.x - player.x) * Math.sin(player.yaw) - (point.z - player.z) * Math.cos(player.yaw)) / d;
  };
  const behind = (player, d) => ({ x: player.x + Math.sin(player.yaw) * d, z: player.z + Math.cos(player.yaw) * d });

  const peaks = {
    watcher(player) {
      const spot = glimpse(player, 13, 28);
      if (!spot) return false;
      watcher.position.set(spot.x, 0, spot.z);
      watcher.scale.setScalar(Math.min(1.12, (config.height - 0.2) / 2.2));
      watcher.rotation.y = Math.atan2(player.x - spot.x, player.z - spot.z);
      watcher.visible = true;
      seen = age = 0;
      return true;
    },
    eyes(player) {
      const spot = glimpse(player, 11, 22);
      if (!spot) return false;
      eyes.position.set(spot.x, Math.min(1.9, config.height - 0.4), spot.z);
      eyes.rotation.y = Math.atan2(player.x - spot.x, player.z - spot.z);
      eyes.visible = true;
      age = 0;
      return true;
    },
    approach() {
      // Steps come up from behind, faster and louder, then stop. Then breathing.
      let at = 0;
      steps = Array.from({ length: 9 }, (_, i) => {
        at += 0.52 - i * 0.035;
        return { at, loud: 0.3 + i * 0.16 };
      });
      steps.push({ at: at + 1.4, breath: true });
      age = 0;
      return true;
    },
    blackout(player) {
      const { lamps } = world;
      if (!lamps || calm()) return false;
      // The lights die one after another, coming towards you.
      const near = lamps.spots.map((p, i) => [Math.hypot(p.x - player.x, p.z - player.z), i])
        .filter(([d, i]) => d < 30 && !lamps.off.has(i)).sort((a, b) => b[0] - a[0]);
      if (near.length < 2) return false;
      dark = near.map(([, i], k) => ({ i, off: k * 0.13, on: 3.4 + k * 0.05, state: 0 }));
      age = 0;
      return true;
    },
    slam(player) {
      sfx('slam', behind(player, 4), player, 1.6);
      thud(side());
      sting(0.5);
      return true;
    },
    voice() {
      whisper(-0.9);
      setTimeout(() => whisper(0.9), 700);
      return true;
    },
    // In the forest the only honest scare is an animal that is really there.
    stalk(player) {
      beast('roar', behind(player, between(14, 24)), player, 0.7);
      world.hunt.nudge(player);
      return true;
    },
  };

  function strike(player) {
    const names = (world.hunt ? ['stalk', 'approach', 'eyes'] : ['watcher', 'eyes', 'approach', 'blackout', 'slam', 'voice'])
      .filter((n) => n !== last);
    names.sort(() => Math.random() - 0.5);
    // The first peak of a level is never the loudest one.
    last = names.find((n) => peaks[n](player)) ?? '';
    menace = Math.min(1, menace + 0.45);
  }

  function props(dt, player) {
    age += dt;
    if (watcher.visible) {
      const d = Math.hypot(watcher.position.x - player.x, watcher.position.z - player.z);
      if (gaze(watcher.position, player) > 0.985) seen += dt;
      // Look straight at it, or come closer, and it was never there.
      if (seen > 0.45 || d < 10 || age > 11) {
        watcher.visible = false;
        if (seen > 0.45 || d < 10) { sting(0.35); menace = Math.min(1, menace + 0.3); }
      }
    }
    if (eyes.visible) {
      const blink = age > 1.3 && age < 1.45;
      eyes.scale.y = blink ? 0.05 : 1;
      if (age > 2.8 || Math.hypot(eyes.position.x - player.x, eyes.position.z - player.z) < 8) eyes.visible = false;
    }
    steps = steps.filter((s) => {
      if (age < s.at) return true;
      if (s.breath) { breath(side() * 0.6, 1); menace = Math.min(1, menace + 0.2); }
      else footstep(config.surface, 0.15, s.loud * 1.6);
      return false;
    });
    dark = dark.filter((l) => {
      if (l.state === 0 && age >= l.off) { l.state = 1; switchLamp(world.lamps, l.i, false); footstep('metal', 0, 0.4); }
      if (l.state === 1 && age >= l.on) { switchLamp(world.lamps, l.i, true); return false; }
      return true;
    });
  }

  return {
    get menace() { return menace; },
    /** While true, the small random happenings hold their breath too. */
    get still() { return phase === 'hush' || phase === 'relief'; },
    /** Death or fainting earns a long rest. */
    relax() {
      enter('relief', 30);
      menace = 0;
      watcher.visible = eyes.visible = false;
      steps = [];
      duck(1, 2);
      tension(0);
    },
    update(dt, player, { sanity, exhausted }) {
      left -= dt;
      props(dt, player);
      const hunted = world.hunt?.state.danger ?? 0;
      // Pressed for too long: the hunters lose interest, so fear can rise again.
      chased = hunted >= 1 ? chased + dt : Math.max(0, chased - dt * 2);
      if (chased > 22) {
        chased = 0;
        world.hunt.retreat();
        enter('relief', 22);
        say('Они потеряли след. Ненадолго.', 4);
      }

      if (phase === 'quiet' && left <= 0) {
        enter('build', between(18, 30) - depth * 8);
        cue = 3;
        if (Math.random() < 0.5) say(OMENS[Math.floor(Math.random() * OMENS.length)], 4);
      } else if (phase === 'build') {
        cue -= dt;
        if (cue <= 0) {
          // Small uncertain cues, closer together as the moment comes.
          cue = 1.5 + left * 0.18;
          const pick = Math.floor(Math.random() * 3);
          if (pick === 0) footstep(config.surface, side(), 0.35);
          else if (pick === 1) sfx(world.hunt ? 'wood' : 'creak', behind(player, between(5, 12)), player, 0.7);
          else whisper(side());
        }
        if (left <= 0 && hunted < 0.5) { enter('hush', between(2.6, 4)); duck(0.04, 0.5); }
        else if (left <= 0) enter('quiet', 12);
      } else if (phase === 'hush' && left <= 0) {
        duck(1, 0.15);
        strike(player);
        enter('peak', 9);
      } else if (phase === 'peak' && left <= 0) {
        enter('relief', between(18, 28) - depth * 6);
        if (Math.random() < 0.35) say(AFTER[Math.floor(Math.random() * AFTER.length)], 3);
      } else if (phase === 'relief' && left <= 0) {
        enter('quiet', between(10, 24) - depth * 6);
      }

      const target = Math.max(hunted, phase === 'build' ? 0.55 : phase === 'hush' ? 0.75 : sanity < 40 ? 0.5 : 0);
      menace += (target - menace) * Math.min(1, dt * (target > menace ? 0.25 : 0.12));
      tension(phase === 'hush' ? 0 : menace);

      // Your own body gives the state away: heart, breath, the edges of sight.
      beat -= dt;
      if ((menace > 0.5 || phase === 'hush') && beat <= 0) { heartbeat(0.25 + menace * 0.5); beat = 1.25 - menace * 0.6; }
      air -= dt;
      if ((menace > 0.65 || exhausted) && air <= 0) { breath(0, exhausted ? 0.6 : menace * 0.45); air = exhausted ? 1.3 : 2.6 - menace; }
      const pulse = calm() ? 0 : Math.max(0, beat) * 0.12;
      veil.style.opacity = Math.min(0.85, Math.max(0, menace - 0.2) * 0.8 + pulse * menace).toFixed(3);
    },
  };
}
