// Game flow: levels, walking and jumping, notes, the exit, balls, progress.
import * as THREE from 'three';
import { LEVELS } from './levels.js';
import { buildScene, relight, disposeScene, CELL, SIZE } from './scene.js';
import { generate, collide } from './core.js';
import { createPresence } from './presence.js';
import { startAudio, setVolume, pauseAudio, playLevel, updateAudio, footstep, chime, thud, updateForest } from './audio.js';
import { camera, torch, mount, draw, renderer, reflectRoom } from './render.js';
import { input, isTouch, lock, locked } from './input.js';
import { createCompass } from './compass.js';
import { createSurvival } from './survival.js';
import { createLife } from './life.js';
import { createObjective } from './objectives.js';
import { createHunt } from './hunt.js';
import { createFear } from './fear.js';
import { createStalker } from './stalker.js';
import { receiver, bedside } from './lab.js';
import { ORDER, ACTS, HAUNTS, STAFF, PROLOGUE, ENDINGS, BEDSIDE } from './story.js';
import { play as film, showing, skip, hidePaper } from './cinema.js';

const $ = (id) => document.getElementById(id);
const STORE = 'iznanka';
const save = Object.assign({ full: true, chapter: 0, run: 1, volume: 0.7, sense: 1, calm: matchMedia('(prefers-reduced-motion: reduce)').matches },
  JSON.parse(localStorage.getItem(STORE) || '{}'));
const persist = () => localStorage.setItem(STORE, JSON.stringify(save));

const player = { x: 0, z: 0, y: 0, vy: 0, vx: 0, vz: 0, yaw: 0, pitch: 0 };
let world = null;
let running = false;
let changing = false;
let time = 0;
let stride = 0;
let subtitleTimer = 0;
let lightTimer = 0;
let last = performance.now();

function say(text, seconds = 5) {
  $('subtitle').textContent = text;
  $('subtitle').classList.add('shown');
  subtitleTimer = seconds;
}

function glowing(color, opacity = 1) {
  return new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, side: THREE.DoubleSide, toneMapped: false });
}

function addExit(scene, spot, config) {
  const group = new THREE.Group();
  const frame = new THREE.MeshStandardMaterial({ color: 0x1a140c, roughness: 0.6 });
  for (const [w, h, x, y] of [[0.14, 2.5, -0.68, 1.25], [0.14, 2.5, 0.68, 1.25], [1.5, 0.14, 0, 2.52]]) {
    const part = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.18), frame);
    part.position.set(x, y, 0);
    group.add(part);
  }
  const leaf = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.4, 0.08), new THREE.MeshStandardMaterial({ color: 0x3a2414, roughness: 0.7 }));
  leaf.position.y = 1.2;
  const light = new THREE.PointLight(0x7dffb0, 1.2, 10, 1.4);
  light.position.y = 2.8;
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.12, 0.12), glowing(0x803020));
  lamp.position.y = 2.75;
  group.add(leaf, light, lamp);
  group.position.set(spot.x, 0, spot.z);
  group.scale.y = Math.min(1, (config.height - 0.1) / 2.85);
  scene.add(group);
  return { group, leaf, lamp, light, spot, open: false };
}

function addBalls(scene, grid, count) {
  const colors = [0xd8405a, 0xe8b23c, 0x3f9d78, 0x4c74c8];
  const balls = [];
  while (balls.length < count) {
    const x = 1 + Math.floor(Math.random() * (SIZE - 2));
    const z = 1 + Math.floor(Math.random() * (SIZE - 2));
    if (grid[z * SIZE + x] !== 0) continue;
    const near = balls.length < count / 2;
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 14), new THREE.MeshStandardMaterial({ color: colors[balls.length % 4], roughness: 0.3 }));
    mesh.castShadow = true;
    scene.add(mesh);
    balls.push({ mesh, x: near ? 6 + Math.random() * 11 : (x + Math.random()) * CELL, z: near ? 6 + Math.random() * 11 : (z + Math.random()) * CELL,
      y: 0.22 + Math.random(), vx: 0, vy: 0, vz: 0 });
  }
  return balls;
}

function moveBalls(dt) {
  for (const b of world.balls) {
    const dx = b.x - player.x;
    const dz = b.z - player.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.6 && player.y < 0.5 && d > 0.001) {
      const push = 2 + Math.hypot(player.vx, player.vz);
      b.vx = (dx / d) * push;
      b.vz = (dz / d) * push;
      b.vy = 1.5;
    }
    b.vy -= 9.8 * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.z += b.vz * dt;
    if (b.y < 0.22) { b.y = 0.22; b.vy = Math.abs(b.vy) > 1 ? -b.vy * 0.62 : 0; b.vx *= 0.985; b.vz *= 0.985; }
    const before = { x: b.x, z: b.z };
    collide(b, 0.22);
    // A wall pushed it back: mirror the velocity along that axis.
    if (Math.abs(b.x - before.x) > 0.0001) b.vx *= -0.7;
    if (Math.abs(b.z - before.z) > 0.0001) b.vz *= -0.7;
    b.mesh.position.set(b.x, b.y, b.z);
    b.mesh.rotation.x += (b.vz * dt) / 0.22;
    b.mesh.rotation.z -= (b.vx * dt) / 0.22;
  }
}

function load(index) {
  // Leaving in the middle of an attack must not leave the player frozen in the next level.
  if (world?.stalker?.scaring) {
    changing = false;
    document.body.classList.remove('scare');
  }
  if (world) { world.water?.dispose(); world.hunt?.free(); world.fear.free(); disposeScene(world.scene); }
  const config = LEVELS[index];
  const layout = generate(config.layout ?? index, save.run * 97 + index);
  const built = buildScene(config, layout.grid, index, [layout.start, layout.exit, ...layout.notes]);
  world = { ...built, index, config, grid: layout.grid, found: 0 };
  world.exit = addExit(built.scene, layout.exit, config);
  if (config.core) {
    // No door here: the bed and the rings stand where it would be.
    world.exit.group.visible = false;
    world.bed = bedside(built.scene, layout.exit);
  }
  if (config.lab) world.rings = receiver(built.scene, config.core ? layout.exit : { x: layout.start.x + 5, z: layout.start.z + 5 }, config.height);
  world.balls = config.balls ? addBalls(built.scene, layout.grid, config.balls) : [];
  world.presence = createPresence(world, config, say);
  world.compass = createCompass(layout.grid, $('needle'), $('range'));
  world.survival = createSurvival(built.scene, layout.grid, layout.start, say, !config.jungle);
  world.start = layout.start;
  world.life = createLife(world, config, say);
  world.hunt = config.jungle ? createHunt(built.scene, layout.start, say) : null;
  $('healthRow').hidden = !world.hunt;
  $('blood').style.opacity = 0;
  $('crouch').hidden = !world.hunt;
  world.stalker = HAUNTS[index] ? createStalker(world, HAUNTS[index]) : null;
  $('healthRow').hidden = !world.hunt && !world.stalker;
  $('health').value = 100;
  hidePaper();
  world.fear = createFear(world, say, { calm: () => save.calm, caught: seized, monster: world.stalker });
  $('dread').style.opacity = 0;
  world.objective = createObjective(world, index, layout.notes, layout.start, say);
  Object.assign(player, { x: layout.start.x, z: layout.start.z, y: 0, vx: 0, vy: 0, vz: 0, pitch: 0 });
  // Face whichever way has more room.
  player.yaw = layout.grid[1 * SIZE + 3] === 1 ? Math.PI : -Math.PI / 2;
  torch.intensity = config.dark ? 40 : 0;
  lightTimer = 0;
  relight(built.lamps, player, 0);
  reflectRoom(built.scene, layout.start, config.reflect ?? 0.35);
  mount(built.scene, config);
  playLevel(config, index);
  $('place').textContent = `Глава ${ORDER.indexOf(index) + 1} из ${ORDER.length}. ${config.name}`;
  report();
  if (world.stalker) setTimeout(() => world.index === index && world.stalker.cry(0.7, 0.4, 0.85), 14000);
  // The task is already on screen; the description follows it.
  setTimeout(() => world.index === index && say(config.intro, 7), 9000);
}

function report() {
  const { objective } = world;
  $('notes').textContent = objective.found < 3 ? `${objective.label}: ${objective.found} из 3` : 'Дверь открыта';
}

function move(dt) {
  const { keys } = input;
  const axis = (a, b, c, d) => (keys.has(a) || keys.has(b) ? 1 : 0) - (keys.has(c) || keys.has(d) ? 1 : 0);
  player.yaw -= input.lookX * 0.0022 * save.sense;
  player.pitch = THREE.MathUtils.clamp(player.pitch - input.lookY * 0.0022 * save.sense, -1.45, 1.45);
  input.lookX = input.lookY = 0;
  player.yaw -= input.edge * 1.9 * dt * save.sense;
  let forward = axis('KeyW', 'ArrowUp', 'KeyS', 'ArrowDown') - input.stickY;
  let side = axis('KeyD', 'ArrowRight', 'KeyA', 'ArrowLeft') + input.stickX;
  const length = Math.max(1, Math.hypot(forward, side));
  forward /= length;
  side /= length;
  const wading = world.grid[Math.floor(player.z / CELL) * SIZE + Math.floor(player.x / CELL)] === 3 && player.y < 0.3;
  const inGoo = player.y < 0.1 && world.goo.some((g) => Math.hypot(player.x - g.x, player.z - g.z) < g.r);
  const { state } = world.survival;
  const running = !state.tired && (keys.has('ShiftLeft') || keys.has('ShiftRight') || Math.hypot(input.stickX, input.stickY) > 0.95);
  player.running = running && Math.hypot(player.vx, player.vz) > 4;
  const crouching = keys.has('KeyC') || input.crouch;
  player.crouching = crouching;
  const speed = (crouching ? 1.7 : running ? 6.4 : 3.6) * (wading ? 0.6 : 1) * (inGoo ? 0.45 : 1);
  const sin = Math.sin(player.yaw);
  const cos = Math.cos(player.yaw);
  const ease = 1 - Math.exp(-(player.y > world.life.ground(player.x, player.z) + 0.01 ? 2 : 11) * dt);
  player.vx += ((-sin * forward + cos * side) * speed - player.vx) * ease;
  player.vz += ((-cos * forward - sin * side) * speed - player.vz) * ease;
  const { life } = world;
  for (let i = 0; i < 4; i += 1) {
    const from = { x: player.x, z: player.z };
    player.x += (player.vx * dt) / 4;
    player.z += (player.vz * dt) / 4;
    collide(player, 0.34);
    life.pushOut(player, 0.34);
    for (const item of world.furniture) {
      const dx = player.x - item.position.x;
      const dz = player.z - item.position.z;
      const d = Math.hypot(dx, dz);
      // Loose things are solid too; the pieces on prop cells are handled by the grid.
      const reach = item.userData.radius + 0.34;
      if (item.userData.loose && d < reach && d > 0.001) { player.x += (dx / d) * (reach - d); player.z += (dz / d) * (reach - d); }
    }
    // A ledge higher than a step is a wall.
    if (life.ground(player.x, player.z) - player.y > 0.45) Object.assign(player, from);
  }
  const floor = life.ground(player.x, player.z);
  if (input.jump && player.y <= floor + 0.01) player.vy = 3.6;
  input.jump = false;
  player.vy -= 10 * dt;
  const falling = player.vy;
  player.y = Math.max(floor, player.y + player.vy * dt);
  if (player.y === floor) {
    if (falling < -2) footstep(wading ? 'water' : world.config.surface, 0, 1.6);
    player.vy = 0;
  }
  if (input.torch) torch.intensity = torch.intensity ? 0 : 40;
  input.torch = false;
  if (state.battery === 0) torch.intensity = 0;

  const walked = Math.hypot(player.vx, player.vz);
  const walking = walked > 0.6 && player.y === floor;
  if (walking) {
    const before = Math.floor(stride / Math.PI);
    stride += walked * dt * 2.1;
    if (Math.floor(stride / Math.PI) !== before) footstep(inGoo ? 'goo' : wading || world.wet.some((w) => Math.hypot(player.x - w.x, player.z - w.z) < w.r) ? 'water' : world.config.surface);
  }
  const bob = save.calm || !walking ? 0 : Math.sin(stride * 2) * 0.035;
  // The eyes sink smoothly into a crouch.
  player.eyes = (player.eyes ?? 1.6) + ((crouching ? 0.85 : 1.6) - (player.eyes ?? 1.6)) * Math.min(1, dt * 9);
  camera.position.set(player.x, player.eyes + player.y + bob, player.z);
  camera.rotation.set(player.pitch, player.yaw, 0);
  return walking;
}

async function advance() {
  changing = true;
  chime(true);
  thud(0);
  $('fade').classList.add('dark');
  await new Promise((resolve) => setTimeout(resolve, 1500));
  const position = ORDER.indexOf(world.index) + 1;
  save.chapter = Math.max(save.chapter, position);
  persist();
  load(ORDER[position]);
  $('fade').classList.remove('dark');
  await chapter(position);
  changing = false;
}

/** The cards before a level: the act it opens, then who was lost here. */
function chapter(position) {
  const index = ORDER[position];
  const cards = [];
  const act = ACTS.find((a) => a.from === position);
  if (act) cards.push([act.title, act.line]);
  const who = HAUNTS[index];
  cards.push([`Глава ${position + 1}. ${LEVELS[index].name}`, who ? `Личное дело: ${STAFF[who]}.\nСтатус: не найден.` : LEVELS[index].intro]);
  return film(cards, { onCard: (i) => { if (i === 0) thud(0); } });
}

/** At the bedside the only choice there ever was. */
async function decide() {
  changing = true;
  hidePaper();
  document.exitPointerLock?.();
  $('choiceText').textContent = BEDSIDE;
  $('choice').hidden = false;
  const answer = await new Promise((resolve) => {
    $('choiceOff').onclick = () => resolve('off');
    $('choiceStay').onclick = () => resolve('stay');
  });
  $('choice').hidden = true;
  $('fade').classList.add('dark');
  if (answer === 'off') thud(0);
  await film(ENDINGS[answer], { onCard: () => chime(answer === 'off') });
  // Another tape, another rescuer.
  save.run += 1;
  save.chapter = 0;
  save.seenIntro = false;
  persist();
  load(ORDER[0]);
  $('fade').classList.remove('dark');
  changing = false;
  openMenu();
  document.querySelector('.lead').textContent = answer === 'off'
    ? 'Ты отключил Приёмник. Но кассета осталась. Можно посмотреть ещё раз.'
    : 'Ты остался. Следующий спасатель уже в пути.';
}

/** Hunters, the forest around them, and what they do to you. */
function wild(dt, walking) {
  const gust = world.forest.update(dt, time, player);
  const { hunt, forest } = world;
  const crouching = !!player.crouching;
  const hiding = crouching && forest.hides.some((h) => Math.hypot(player.x - h.x, player.z - h.z) < h.r);
  const before = hunt.state.health;
  const event = hunt.update(dt, time, player, { crouching, hiding, torchOn: torch.intensity > 0, walking });
  updateForest(dt, gust, hunt.state.danger);
  if (hunt.state.health < before || event) splatter();
  const wounded = (100 - hunt.state.health) / 100;
  $('blood').style.opacity = Math.max(wounded * 0.9, Number($('blood').style.opacity) - dt * 0.25);
  $('health').value = hunt.state.health;
  if (hiding && hunt.state.danger > 0) $('hint').textContent = 'Ты скрыт в папоротнике';
  if (event === 'dead') {
    world.fear.relax();
    $('blood').style.opacity = 1;
    footstep('goo', 0, 3);
    blink(world.start, 'Тебя разорвали. Ты очнулся у входа. Сделанное не пропало.');
  }
}

/** Fresh drops on the eyes. */
function splatter() {
  const spots = Array.from({ length: 16 }, () => {
    const side = Math.random() < 0.5;
    const x = side ? (Math.random() < 0.5 ? Math.random() * 25 : 75 + Math.random() * 25) : Math.random() * 100;
    const y = side ? Math.random() * 100 : (Math.random() < 0.5 ? Math.random() * 22 : 78 + Math.random() * 22);
    const r = 1 + Math.random() ** 2 * 9;
    return `radial-gradient(circle at ${x}% ${y}%, rgb(110 0 0 / 92%) 0, rgb(80 0 0 / 70%) ${r * 0.6}%, transparent ${r}%)`;
  });
  $('blood').style.backgroundImage = `${spots.join(',')}, radial-gradient(ellipse at center, transparent 45%, rgb(90 0 0 / 80%) 100%)`;
}

/** The monster got you: it fills your sight, and takes its own share of your health. */
function seized() {
  const { stalker } = world;
  changing = true;
  hidePaper();
  player.pitch = 0;
  stalker.strike(() => {
    const { state } = world.survival;
    state.sanity = Math.max(5, state.sanity - 18);
    const health = $('health').value - stalker.entry.damage;
    if (health <= 0) {
      $('health').value = 100;
      world.fear.relax();
      blink(world.start, `${stalker.entry.name} разрывает тебя. Ты очнулся у входа. Сорок седьмой раз? Сорок восьмой?`);
    } else {
      $('health').value = health;
      blink(world.survival.somewhere(), `${stalker.entry.attack}. Ты вырвался и не помнишь как.`);
    }
  });
}

/** The E key: whatever is in front of you. */
function interact() {
  const offer = world.life.offer(player);
  if (input.use) offer?.act();
  input.use = false;
  const next = world.life.offer(player);
  $('hint').textContent = next ? (isTouch ? next.label : `E — ${next.label}`) : '';
  $('use').disabled = !next;
}

function goals(dt, walking) {
  const { objective } = world;
  objective.update(dt, time, player, walking);
  if (world.found !== objective.found) {
    world.found = objective.found;
    report();
  }
  const { exit } = world;
  if (!exit.open && world.found === 3) {
    exit.open = true;
    exit.lamp.material.color.set(0x7dffb0);
    exit.light.intensity = 14;
    exit.leaf.material = glowing(0xd8fff0);
    say(objective.opened, 7);
  }
  const gap = Math.hypot(player.x - exit.spot.x, player.z - exit.spot.z);
  if (world.config.core) { if (exit.open && gap < 2.2 && !changing) decide(); }
  else if (exit.open && gap < 1 && !changing) advance();

  const done = world.found >= 3;
  if (objective.blind && !done) {
    $('needle').style.opacity = 0.15;
    $('range').textContent = 'Слушай звонок';
  } else {
    $('needle').style.opacity = 1;
    world.compass(player, done ? [exit.spot] : objective.targets(player), done ? 'Дверь' : 'Цель');
  }
}

/** A short blackout, then the player is somewhere else. */
async function blink(spot, line) {
  changing = true;
  $('fade').classList.add('dark');
  await new Promise((resolve) => setTimeout(resolve, 1300));
  Object.assign(player, { x: spot.x, z: spot.z, y: 0, vx: 0, vy: 0, vz: 0 });
  $('fade').classList.remove('dark');
  say(line, 5);
  changing = false;
}

function survive(dt) {
  const { survival } = world;
  const sick = world.goo.some((g) => Math.hypot(player.x - g.x, player.z - g.z) < g.r + 1.5);
  const event = survival.update(dt, time, player, { running: player.running, dark: world.config.dark, torchOn: torch.intensity > 0, sick });
  if (event === 'noclip') blink(survival.somewhere(), 'Ты прошёл сквозь стену. Это другое место. Или то же самое.');
  if (event === 'faint') world.fear.relax();
  if (event === 'faint') blink(world.start, 'Ты очнулся там же, где вошёл. Сделанное не пропало.');
  for (const key of ['sanity', 'stamina', 'battery']) $(key).value = survival.state[key];
  $('batteryRow').hidden = !world.config.dark && torch.intensity === 0;
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (subtitleTimer > 0) {
    subtitleTimer -= dt;
    if (subtitleTimer <= 0) $('subtitle').classList.remove('shown');
  }
  if (!world) return;
  // Each brake takes a third of the rings' speed.
  world.rings?.spin(time + now / 1000, world.config.core ? 1 - (world.found || 0) * 0.33 : 1);
  world.bed?.breathe(now / 1000);
  if (running && world.stalker?.scaring) {
    // Nothing else moves while it has you.
    time += dt;
    camera.position.set(player.x, 1.6 + player.y, player.z);
    camera.rotation.set(0, player.yaw, 0);
    world.stalker.frame(dt, camera, player, save.calm);
    input.lookX = input.lookY = 0;
  } else if (running && !showing()) {
    time += dt;
    const walking = changing ? false : move(dt);
    if (!changing) goals(dt, walking);
    if (!changing) survive(dt);
    if (world.hunt && !changing) wild(dt, walking);
    moveBalls(dt);
    if (!changing) interact();
    world.life.update(dt, time, player);
    world.time.value = save.calm ? 0 : time;
    world.dust.position.set(Math.sin(time * 0.11) * 0.4, Math.sin(time * 0.17) * 0.12, Math.cos(time * 0.09) * 0.4);
    $('capture').hidden = isTouch || locked();
    world.presence.update(dt, player, walking, world.found, world.fear.still);
    if (!changing) world.fear.update(dt, player, { sanity: world.survival.state.sanity, exhausted: world.survival.state.tired });
    updateAudio(world.presence.level, dt);
  } else {
    if (running) updateAudio(0.3, dt);
    input.lookX = input.lookY = 0;
    // Behind the menu the camera slowly looks around.
    player.yaw += dt * 0.05;
    camera.position.set(player.x, 1.6, player.z);
    camera.rotation.set(0, player.yaw, 0);
  }
  document.body.classList.toggle('playing', running);
  if (world.waterTime) world.waterTime.value = time;
  lightTimer -= dt;
  if (lightTimer <= 0) { lightTimer = 0.1; relight(world.lamps, player, save.calm ? 0 : time); }
  // The less of your mind is left, the more the picture swims.
  const lost = Math.max(0, (50 - world.survival.state.sanity) / 50);
  const fov = 74 + (save.calm ? 0 : Math.sin(time * 1.3) * lost * 5);
  if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
  world.water?.reflect(renderer, world.scene, camera, world.surfaces, time);
  draw(dt, time, running ? Math.max(world.presence.level, world.fear.menace, lost) : 0.2, save.calm);
}

function openMenu() {
  skip();
  running = false;
  document.exitPointerLock?.();
  pauseAudio(true);
  $('menu').hidden = false;
  $('capture').hidden = true;
  input.edge = 0;
  $('subtitle').classList.remove('shown');
  $('hud').hidden = true;
  $('touch').hidden = true;
  $('play').textContent = save.seenIntro ? 'Продолжить' : 'Начать';
  $('levels').replaceChildren(...ORDER.map((index, i) => {
    const level = LEVELS[index];
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = i + 1;
    button.title = level.name;
    button.setAttribute('aria-label', `Глава ${i + 1}: ${level.name}`);
    button.disabled = i > save.chapter;
    button.addEventListener('click', () => enter(index));
    return button;
  }));
}

function enter(index) {
  startAudio(save.volume);
  pauseAudio(false);
  if (!world || world.index !== index) load(index); else playLevel(world.config, world.index);
  $('menu').hidden = true;
  $('hud').hidden = false;
  $('touch').hidden = !isTouch;
  input.keys.clear();
  document.activeElement?.blur();
  running = true;
  lock();
  opening(index);
  // Full screen keeps the mouse inside the game.
  if (save.full && !isTouch) document.documentElement.requestFullscreen?.().then(lock).catch(() => {});
}

for (const id of ['volume', 'sense']) {
  $(id).value = save[id];
  $(id).addEventListener('input', () => { save[id] = Number($(id).value); setVolume(save.volume); persist(); });
}
$('calm').checked = save.calm;
$('calm').addEventListener('change', () => { save.calm = $('calm').checked; persist(); });
$('full').checked = save.full;
$('full').addEventListener('change', () => { save.full = $('full').checked; persist(); });
$('play').addEventListener('click', () => enter(ORDER[save.chapter] ?? ORDER[0]));

let told = null;
/** The film before the first step; chapter cards when a level is begun from the menu. */
async function opening(index) {
  if (told === world) return;
  told = world;
  const position = ORDER.indexOf(index);
  if (position === 0 && !save.seenIntro) {
    await film(PROLOGUE, { onCard: (i) => (i === 3 ? thud(0) : chime(false)) });
    save.seenIntro = true;
    persist();
  }
  await chapter(position);
}
$('menuButton').addEventListener('click', openMenu);
addEventListener('keydown', (e) => { if (e.code === 'Escape' && running) openMenu(); });
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && running && !isTouch) openMenu(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && running) openMenu(); });

openMenu();
load(ORDER[Math.min(save.chapter, ORDER.length - 1)]);
requestAnimationFrame(frame);







