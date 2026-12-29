// Renderer, camera, flashlight and the film-like finishing pass.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { captureRoom } from './realism.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

export const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('view'), powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;

export const camera = new THREE.PerspectiveCamera(74, 1, 0.05, 260);
camera.rotation.order = 'YXZ';

export const torch = new THREE.SpotLight(0xfff0d0, 0, 26, 0.5, 0.55, 1.3);
torch.castShadow = true;
torch.shadow.mapSize.set(1024, 1024);
torch.shadow.bias = -0.002;

const film = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, time: { value: 0 }, dread: { value: 0 }, grain: { value: 1 } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float time, dread, grain; varying vec2 vUv;
    void main() {
      vec2 off = vUv - 0.5;
      float edge = dot(off, off);
      vec2 split = off * edge * (0.008 + dread * 0.022);
      vec3 c = vec3(texture2D(tDiffuse, vUv + split).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - split).b);
      c = mix(c, vec3(dot(c, vec3(0.3, 0.6, 0.1))), dread * 0.45);
      c *= 1.0 - edge * (0.75 + dread * 1.1);
      float n = fract(sin(dot(vUv * 913.0 + fract(time) * 17.0, vec2(12.9898, 78.233))) * 43758.5453);
      c += (n - 0.5) * (0.035 + dread * 0.05) * grain;
      gl_FragColor = vec4(c, 1.0);
    }`,
});

let composer = null;
let ratio = Math.min(devicePixelRatio, 1.5);
let slow = 0;
let quick = 0;
const best = Math.min(devicePixelRatio, 1.5);

function resize() {
  renderer.setPixelRatio(ratio);
  renderer.setSize(innerWidth, innerHeight, false);
  composer?.setPixelRatio(ratio);
  composer?.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);

export function mount(scene, config) {
  scene.add(camera);
  camera.add(torch, torch.target);
  torch.position.set(0.25, -0.2, 0);
  torch.target.position.set(0, 0, -4);
  renderer.toneMappingExposure = config.exposure;
  // Passes own GPU buffers of their own; free them when the level changes.
  composer?.passes.forEach((pass) => pass !== film && pass.dispose?.());
  composer?.dispose();
  composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), config.night || config.dark ? 0.7 : 0.35, 0.6, 0.85));
  composer.addPass(new OutputPass());
  composer.addPass(film);
  resize();
}

/** Reflections for this level, seen from the entrance. */
export function reflectRoom(scene, at, strength) {
  captureRoom(renderer, scene, at, strength);
}

export function draw(dt, time, dread, calm) {
  film.uniforms.time.value = calm ? 0 : time;
  film.uniforms.dread.value = dread;
  film.uniforms.grain.value = calm ? 0.3 : 1;
  composer.render(dt);
  // Give up resolution before giving up smoothness.
  slow = dt > 0.028 ? slow + dt : Math.max(0, slow - dt * 0.5);
  if (slow > 2 && ratio > 0.6) { ratio = Math.max(0.6, ratio * 0.8); slow = 0; resize(); }
  quick = dt < 0.019 ? quick + dt : 0;
  if (quick > 8 && ratio < best) { ratio = Math.min(best, ratio * 1.15); quick = 0; resize(); }
}
