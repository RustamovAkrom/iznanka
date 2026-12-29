// The hunters' bodies and voices. What they see, hear and decide is written in Blood (hunt.blood).
import { theropod } from './dino.js';
import { pterosaur, sauropod } from './fauna.js';
import { beast } from './sfx.js';
import { hunters } from './brain.js';

// Sound bits and event bits, as in hunt.blood.
const ROAR = 1, GROWL = 2, CHIRP = 4, STEP = 8, BITE = 16;
const SCREECH = 32, CALL = 64;
const DIED = 1, SPOTTED = 2, SWOOPED = 4;

export function createHunt(scene, start, say) {
  const mind = hunters(start);
  const animals = Array.from({ length: 6 }, (_, i) => {
    const heavy = i === 5;
    const model = theropod(heavy);
    model.root.visible = false;
    scene.add(model.root);
    return { heavy, model, x: 0, z: 0, mode: 0, voice: heavy ? 0.45 : 1, step: heavy ? 1 : 0.35 };
  });
  const flyer = pterosaur();
  const grazers = [sauropod(), sauropod()];
  for (const { root } of [flyer, ...grazers]) { root.visible = false; scene.add(root); }
  const state = { health: 100, danger: 0 };
  let dived = false;

  return {
    state,
    animals,
    /** A loud thing happened at `at`, audible within `radius` metres. */
    noise(at, radius) { mind.noise(at.x, at.z, radius); },
    nudge(player) { mind.nudge(player.x, player.z); },
    retreat() { mind.retreat(); },
    free() { mind.free(); },
    /** Returns 'dead' when the player is killed. */
    update(dt, time, player, { crouching, hiding, torchOn, walking }) {
      const pace = walking ? Math.hypot(player.vx, player.vz) : 0;
      const out = mind.step([dt, player.x, player.z, pace, +crouching, +hiding, +torchOn]);
      const [health, danger, events] = out;
      Object.assign(state, { health, danger });
      animals.forEach((a, i) => {
        const [x, z, yaw, stride, speed, rage, bite, sounds, mode] = out.subarray(3 + i * 9, 12 + i * 9);
        Object.assign(a, { x, z, mode });
        a.model.root.visible = true;
        a.model.root.position.set(x, 0, z);
        a.model.root.rotation.y = yaw;
        a.model.animate(stride, speed, rage, time + x, bite);
        if (sounds & ROAR) beast('roar', a, player, a.voice);
        if (sounds & GROWL) beast('growl', a, player, a.voice);
        if (sounds & CHIRP) beast('chirp', a, player, a.voice);
        if (sounds & STEP) beast(a.heavy ? 'stomp' : 'patter', a, player, a.step);
        if (sounds & BITE) beast('bite', a, player, 1);
      });
      const [fx, fy, fz, fyaw, flap, fsounds] = out.subarray(57, 63);
      flyer.root.visible = true;
      // Nose down while it drops.
      const diving = fy < flyer.root.position.y - 0.05;
      flyer.root.position.set(fx, fy, fz);
      flyer.root.rotation.set(diving ? 0.45 : 0, fyaw, 0, 'YXZ');
      flyer.animate(flap, diving);
      if (fsounds & SCREECH) beast('screech', { x: fx, z: fz }, player, 1);
      if (diving && !dived && Math.hypot(fx - player.x, fz - player.z) < 20) say('Сверху! Прячься в папоротниках.', 3);
      dived = diving;
      grazers.forEach((g, i) => {
        const [x, z, yaw, stride, sounds] = out.subarray(63 + i * 5, 68 + i * 5);
        g.root.visible = true;
        g.root.position.set(x, 0, z);
        g.root.rotation.y = yaw;
        g.animate(stride, time + i * 7);
        if (sounds & STEP) beast('stomp', { x, z }, player, 1);
        if (sounds & CALL) beast('moan', { x, z }, player, 1);
      });
      if (events & SWOOPED) say('Его крик услышали все.', 4);
      if (events & SPOTTED) say('Оно тебя увидело. Беги, прячься в папоротниках, пригнись (C).', 6);
      return events & DIED ? 'dead' : null;
    },
  };
}
