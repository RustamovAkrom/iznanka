// The bestiary on show: every monster side by side, or one close up with its voice and its attack.
import * as THREE from 'three';
import { BESTIARY } from './beasts_b.js';
import { startAudio, stage, play } from './audio.js';

const $ = (id) => document.getElementById(id);
const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x070605);
scene.fog = new THREE.Fog(0x070605, 4, 10);
const camera = new THREE.PerspectiveCamera(38, 1, 0.05, 30);

scene.add(new THREE.HemisphereLight(0x8c96a8, 0x1a100a, 0.7));
const key = new THREE.SpotLight(0xffe6c0, 38, 14, 0.7, 0.6);
key.position.set(1.4, 3.4, 2.6);
key.target.position.set(0, 1.1, 0);
key.castShadow = true;
key.shadow.bias = -0.0005;
const rim = new THREE.PointLight(0x5c86c8, 14, 8);
rim.position.set(-1.8, 2.2, -1.6);
const under = new THREE.PointLight(0x7a2014, 3, 5);
under.position.set(0.6, 0.2, 1.2);
const wall = new THREE.Mesh(new THREE.PlaneGeometry(30, 12), new THREE.MeshStandardMaterial({ color: 0x4a4232, roughness: 0.95 }));
wall.position.set(0, 3, -2.4);
wall.receiveShadow = true;
const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 20), new THREE.MeshStandardMaterial({ color: 0x1c1712, roughness: 0.6 }));
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(key, key.target, rim, under, wall, floor);

let chosen = -1;
let scare = 0;
const beasts = BESTIARY.map((entry) => {
  const made = entry.build();
  made.group.visible = false;
  scene.add(made.group);
  return { ...entry, ...made };
});

/** The bone called head, wherever it is hiding in the creature's tree. */
const headOf = (beast) => beast.group.getObjectByName('head');
const at = new THREE.Vector3();

function choose(i) {
  chosen = i;
  scare = 0;
  document.body.classList.remove('scare');
  [...$('tabs').children].forEach((b, k) => b.setAttribute('aria-pressed', String(k === i + 1)));
  $('about').textContent = i < 0 ? 'Десять обитателей изнанки. Выбери любого. Лучше в наушниках.' : `${beasts[i].name} (${beasts[i].kind}). ${beasts[i].note}`;
  $('voice').hidden = $('scare').hidden = i < 0;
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
$('voice').addEventListener('click', () => hear(`m_${beasts[chosen].key}`, 1));
$('scare').addEventListener('click', () => {
  scare = 1.6;
  document.body.classList.add('scare');
  hear(`s_${beasts[chosen].key}`, 1.4);
  setTimeout(() => play('blow', { gain: 1.2 }), 100);
});

const labels = beasts.map((b) => {
  const span = document.createElement('span');
  span.textContent = b.name;
  $('labels').append(span);
  return span;
});

/** `gape` above zero is a scream: the jaw unhinges. */
function show(i, t, gape = 0) {
  beasts.forEach((b, k) => { b.group.visible = k === i; });
  beasts[i].animate(t);
  const jaw = beasts[i].group.getObjectByName('jaw');
  if (jaw) {
    jaw.rotation.x = gape ? gape * (0.75 + Math.sin(t * 29) * 0.12) : Math.max(0, Math.sin(t * 1.7 + i) - 0.6) * 0.45;
    jaw.rotation.z = gape * Math.sin(t * 17) * 0.16;
  }
  // The faceless one has no jaw to speak of: its whole head comes apart.
  const [left, right] = ['lipL', 'lipR'].map((n) => beasts[i].group.getObjectByName(n));
  if (gape && left) {
    left.rotation.y = gape * (1.25 + Math.sin(t * 33) * 0.15);
    right.rotation.y = -gape * (1.05 + Math.sin(t * 27) * 0.2);
  }
}

function frame(ms) {
  requestAnimationFrame(frame);
  const t = ms / 1000;
  const width = innerWidth;
  const height = innerHeight;
  if ($('view').width !== Math.floor(width * renderer.getPixelRatio()) || $('view').height !== Math.floor(height * renderer.getPixelRatio())) renderer.setSize(width, height, false);
  $('labels').hidden = chosen >= 0;
  if (chosen < 0) {
    renderer.setScissorTest(true);
    const columns = width > height ? 5 : 2;
    const rows = Math.ceil(10 / columns);
    const top = 90;
    const w = width / columns;
    const h = (height - top - 70) / rows;
    beasts.forEach((b, i) => {
      const x = (i % columns) * w;
      const y = top + Math.floor(i / columns) * h;
      show(i, t + i * 3);
      camera.aspect = w / h;
      camera.fov = 38;
      camera.position.set(0, 1.35, Math.max(4, 2.3 / camera.aspect));
      camera.lookAt(0, 1.2, 0);
      camera.updateProjectionMatrix();
      renderer.setViewport(x, height - y - h, w, h);
      renderer.setScissor(x, height - y - h, w, h);
      renderer.render(scene, camera);
      labels[i].style.left = `${x + w / 2}px`;
      labels[i].style.top = `${y + h - 18}px`;
    });
    return;
  }
  renderer.setScissorTest(false);
  renderer.setViewport(0, 0, width, height);
  const beast = beasts[chosen];
  show(chosen, scare > 0 ? t * 3.5 : t, scare > 0 ? Math.min(1, (1.6 - scare) * 5) : 0);
  camera.aspect = width / height;
  if (scare > 0) {
    // It comes at you: the head fills the screen and the light stutters.
    scare -= 1 / 60;
    beast.group.updateMatrixWorld(true);
    headOf(beast).getWorldPosition(at);
    const u = Math.min(1, (1.6 - scare) / 0.22);
    const reach = 1.9 - u * 1.42 + Math.sin(t * 47) * 0.025;
    camera.fov = 38 + u * 26;
    camera.position.set(at.x + Math.sin(t * 31) * 0.02, at.y - 0.06 + Math.sin(t * 53) * 0.02, at.z + reach);
    camera.lookAt(at.x, at.y - 0.02, at.z);
    camera.rotation.z += Math.sin(t * 23) * 0.09;
    const flash = Math.floor(t * 5.5) % 2;
    key.intensity = flash ? 26 : 5;
    under.intensity = flash ? 2 : 14;
    if (scare <= 0) { document.body.classList.remove('scare'); key.intensity = 38; under.intensity = 3; }
  } else {
    key.intensity = 38;
    under.intensity = 3;
    camera.fov = 38;
    const around = Math.sin(t * 0.22) * 0.5;
    const far = Math.max(3.9, 2.4 / camera.aspect);
    camera.position.set(Math.sin(around) * far, 1.45, Math.cos(around) * far);
    camera.lookAt(0, 1.2, 0);
  }
  camera.updateProjectionMatrix();
  renderer.render(scene, camera);
}

choose(-1);
requestAnimationFrame(frame);
