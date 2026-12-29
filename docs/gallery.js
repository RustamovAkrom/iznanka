// The bestiary on show: every monster side by side, or one close up, walking, crying and attacking.
import * as THREE from 'three';
import { BESTIARY } from './beasts.js';
import { startAudio, stage, play } from './audio.js';

const ATTACK = 2.2; // seconds
const $ = (id) => document.getElementById(id);
const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.25;
renderer.shadowMap.enabled = true;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x070605);
scene.fog = new THREE.Fog(0x070605, 5, 12);
const camera = new THREE.PerspectiveCamera(38, 1, 0.05, 30);

const sky = new THREE.HemisphereLight(0x9aa4b8, 0x241810, 1.2);
const key = new THREE.SpotLight(0xffe6c0, 46, 16, 0.8, 0.6);
key.position.set(1.4, 3.4, 2.8);
key.target.position.set(0, 1, 0);
key.castShadow = true;
key.shadow.bias = -0.0005;
const rim = new THREE.PointLight(0x6c96d8, 16, 8);
rim.position.set(-1.8, 2.2, -1.4);
const under = new THREE.PointLight(0x7a2014, 3, 5);
under.position.set(0.6, 0.2, 1.2);
const wall = new THREE.Mesh(new THREE.PlaneGeometry(30, 12), new THREE.MeshStandardMaterial({ color: 0x5a513e, roughness: 0.95 }));
wall.position.set(0, 3, -2.8);
wall.receiveShadow = true;
const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 20), new THREE.MeshStandardMaterial({ color: 0x241d16, roughness: 0.6 }));
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(sky, key, key.target, rim, under, wall, floor);

const beasts = BESTIARY.map((entry) => {
  const made = entry.build();
  const holder = new THREE.Group();
  holder.add(made.group);
  holder.visible = false;
  scene.add(holder);
  return { ...entry, ...made, holder };
});

let chosen = -1;
let walking = true;
let attack = 0; // seconds into the attack, 0 when not attacking
let health = 100;
let dist = 0;
let spot = -1.4;
let heading = 1;
const at = new THREE.Vector3();

function about() {
  const b = beasts[chosen];
  $('about').textContent = chosen < 0 ? 'Десять обитателей изнанки. Выбери любого. Лучше в наушниках.' : `${b.name} — ${b.kind}. ${b.note}`;
  $('stats').textContent = chosen < 0 ? '' : `${b.attack} · урон ${b.damage} · крик: ${b.cry}`;
}

function choose(i) {
  chosen = i;
  attack = 0;
  health = 100;
  dist = 0;
  spot = -1.4;
  heading = 1;
  document.body.classList.remove('scare', 'hurt');
  [...$('tabs').children].forEach((b, k) => b.setAttribute('aria-pressed', String(k === i + 1)));
  for (const id of ['walk', 'voice', 'scare', 'life']) $(id).hidden = i < 0;
  $('health').value = health;
  about();
}

let staged = false;
function hear(name, gain) {
  startAudio(0.8);
  setTimeout(() => {
    if (!staged) { stage(); staged = true; }
    play(name, { gain, jitter: 0.03 });
  }, 80);
}

['Все', ...beasts.map((b) => b.name)].forEach((name, k) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = name;
  button.addEventListener('click', () => choose(k - 1));
  $('tabs').append(button);
});
$('walk').addEventListener('click', () => {
  walking = !walking;
  $('walk').textContent = walking ? 'Остановить' : 'Пусть идёт';
});
$('voice').addEventListener('click', () => hear(`m_${beasts[chosen].key}`, 1));
$('scare').addEventListener('click', () => {
  if (attack) return;
  attack = 0.001;
  if (health <= 0) health = 100;
  hear(`m_${beasts[chosen].key}`, 0.8);
});

const labels = beasts.map((b) => {
  const span = document.createElement('span');
  span.textContent = b.name;
  $('labels').append(span);
  return span;
});

const only = (i) => beasts.forEach((b, k) => { b.holder.visible = k === i; });
const light = (k, red) => { key.intensity = k; under.intensity = red; };

/** All ten in their own frames, each walking on the spot. */
function grid(t, width, height) {
  renderer.setScissorTest(true);
  const columns = width > height ? 5 : 2;
  const top = 90;
  const w = width / columns;
  const h = (height - top - 80) / Math.ceil(10 / columns);
  light(46, 3);
  beasts.forEach((b, i) => {
    const x = (i % columns) * w;
    const y = top + Math.floor(i / columns) * h;
    only(i);
    b.holder.position.set(0, 0, 0);
    b.holder.rotation.y = 0.35;
    b.animate(t + i * 3, { walk: 0.6, dist: (t + i) * b.pace(t + i) * 0.5, attack: 0 });
    camera.aspect = w / h;
    camera.fov = 38;
    camera.position.set(0, 1.3, Math.max(3.9, 2.3 / camera.aspect));
    camera.lookAt(0, 1.15, 0);
    camera.updateProjectionMatrix();
    renderer.setViewport(x, height - y - h, w, h);
    renderer.setScissor(x, height - y - h, w, h);
    renderer.render(scene, camera);
    labels[i].style.left = `${x + w / 2}px`;
    labels[i].style.top = `${y + h - 18}px`;
  });
}

function single(t, dt) {
  const b = beasts[chosen];
  only(chosen);
  const far = Math.max(4.3, 2.6 / camera.aspect);
  let struck = 0;
  if (attack) {
    const before = attack / ATTACK;
    attack += dt;
    struck = Math.min(1, attack / ATTACK);
    // The blow lands a little past the middle.
    if (before < 0.5 && struck >= 0.5) {
      health = Math.max(0, health - b.damage);
      $('health').value = health;
      document.body.classList.add('scare', 'hurt');
      hear(`s_${b.key}`, 1.4);
      play('blow', { gain: 1.1 });
    }
  }
  const moving = walking && !attack;
  const speed = moving ? b.pace(t) : 0;
  dist += speed * dt;
  spot += speed * dt * heading * 0.6;
  if (spot > 0.7) { spot = 0.7; heading = -1; }
  if (spot < -1.8) { spot = -1.8; heading = 1; }
  b.holder.position.set(0, 0, spot);
  b.holder.rotation.y = attack || !walking ? 0 : heading > 0 ? 0 : Math.PI;
  b.animate(t, { walk: moving ? 1 : 0, dist, attack: struck });

  // Close in: from the wind-up the creature covers the ground to your face.
  const rush = THREE.MathUtils.smoothstep(struck, 0.36, 0.52) * (1 - THREE.MathUtils.smoothstep(struck, 0.82, 1));
  camera.fov = 38 + rush * 24;
  const around = Math.sin(t * 0.22) * 0.55 * (1 - rush) + (b.from === 'side' ? 0.6 : 0) * (attack ? 1 - rush : 0);
  camera.position.set(Math.sin(around) * far, 1.45, Math.cos(around) * far);
  camera.lookAt(0, 1.1, 0);
  if (rush > 0) {
    b.holder.updateMatrixWorld(true);
    b.holder.getObjectByName(b.key === 'grinner' ? 'spine' : 'head').getWorldPosition(at);
    const height = b.from === 'below' ? -0.34 : b.from === 'above' ? 0.3 : -0.02;
    const near = { manyarms: 1.15, joined: 1.15, grinner: 1.25, hollow: 0.95 }[b.key] ?? 0.72;
    const eye = new THREE.Vector3(at.x + (b.from === 'side' ? 0.3 : 0), at.y + height, at.z + near);
    camera.position.lerp(eye, rush);
    camera.lookAt(at.x, at.y * rush + 1.1 * (1 - rush), at.z);
    camera.position.x += Math.sin(t * 37) * 0.018 * rush;
    camera.position.y += Math.sin(t * 53) * 0.018 * rush;
    camera.rotation.z += Math.sin(t * 19) * 0.08 * rush;
    const flash = Math.floor(t * 5) % 2;
    light(flash ? 34 : 9, flash ? 2 : 12);
  } else light(46, 3);
  if (struck >= 0.85) document.body.classList.remove('scare', 'hurt');
  if (struck >= 1) {
    attack = 0;
    if (health <= 0) { $('stats').textContent = 'Ты мёртв. Нажми «Атака», чтобы начать заново.'; } else about();
  }
  camera.updateProjectionMatrix();
  renderer.render(scene, camera);
}

let last = 0;
function frame(ms) {
  requestAnimationFrame(frame);
  const t = ms / 1000;
  const dt = Math.min(0.05, t - last);
  last = t;
  const width = innerWidth;
  const height = innerHeight;
  if ($('view').width !== Math.floor(width * renderer.getPixelRatio()) || $('view').height !== Math.floor(height * renderer.getPixelRatio())) renderer.setSize(width, height, false);
  $('labels').hidden = chosen >= 0;
  if (chosen < 0) { grid(t, width, height); return; }
  renderer.setScissorTest(false);
  renderer.setViewport(0, 0, width, height);
  camera.aspect = width / height;
  single(t, dt);
}

choose(-1);
requestAnimationFrame(frame);
