// Theropods built as continuous skins lofted along a spine, so there are no visible joints of balls.
import * as THREE from 'three';
import { relief } from './realism.js';

/** A tube through `rings` of [y, z, halfWidth, halfHeight], shaded dark above and pale below. */
export function loft(rings, sides = 28) {
  const smooth = new THREE.CatmullRomCurve3(rings.map((r) => new THREE.Vector3(0, r[0], r[1])), false, 'catmullrom', 0.4);
  const steps = (rings.length - 1) * 6;
  const position = [];
  const uv = [];
  const color = [];
  const index = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const at = t * (rings.length - 1);
    const a = rings[Math.floor(at)];
    const b = rings[Math.min(rings.length - 1, Math.ceil(at))];
    const k = at % 1;
    const p = smooth.getPoint(t);
    const tangent = smooth.getTangent(t);
    const w = a[2] + (b[2] - a[2]) * k;
    const h = a[3] + (b[3] - a[3]) * k;
    for (let j = 0; j <= sides; j += 1) {
      const angle = (j / sides) * Math.PI * 2;
      const up = Math.cos(angle);
      const side = Math.sin(angle);
      // The ring stands square to the spine.
      position.push(side * w, p.y + up * h * tangent.z, p.z - up * h * tangent.y);
      uv.push((j / sides) * 3, t * rings.length * 0.8);
      const shade = 0.55 + (1 - up) * 0.36;
      color.push(shade, shade * (0.96 + (up < -0.4 ? 0.04 : 0)), shade * 0.9);
      if (i < steps && j < sides) {
        const q = i * (sides + 1) + j;
        index.push(q, q + sides + 1, q + 1, q + 1, q + sides + 1, q + sides + 2);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** Overlapping scales, dark tiger stripes and old scars. */
export function hide(base, stripe) {
  let s = 99;
  const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647);
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = base;
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9; i += 1) {
    g.fillStyle = stripe;
    g.beginPath();
    g.ellipse(rnd() * 512, i * 58 + rnd() * 20, 110 + rnd() * 120, 9 + rnd() * 13, (rnd() - 0.5) * 0.3, 0, 7);
    g.fill();
  }
  for (let y = 0; y < 512; y += 9) {
    for (let x = (y % 18) / 2; x < 512; x += 10) {
      g.fillStyle = `rgba(${rnd() < 0.5 ? '0,0,0' : '210,200,160'},${0.08 + rnd() * 0.2})`;
      g.beginPath();
      g.arc(x + rnd() * 3, y + rnd() * 3, 3 + rnd() * 2, 0, 7);
      g.fill();
    }
  }
  g.strokeStyle = 'rgba(150,70,60,0.8)';
  g.lineWidth = 3;
  for (let i = 0; i < 9; i += 1) {
    const x = rnd() * 512;
    const y = rnd() * 512;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + 30 + rnd() * 40, y + rnd() * 30); g.stroke();
  }
  const map = new THREE.CanvasTexture(c);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

function add(parent, geometry, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

const pivot = (parent, x, y, z) => {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
};

/** `heavy` builds the great hunter; otherwise the quick pack animal. Faces +z, hips about 1 unit up. */
export function theropod(heavy) {
  const map = hide(heavy ? '#4a3a2a' : '#56603c', heavy ? 'rgba(14,8,4,0.6)' : 'rgba(20,14,6,0.75)');
  const skin = new THREE.MeshStandardMaterial({ map, normalMap: relief(map, 5), vertexColors: true, roughness: 0.62, metalness: 0.05 });
  const mouth = new THREE.MeshStandardMaterial({ color: 0x3a0806, roughness: 0.2 });
  const ivory = new THREE.MeshStandardMaterial({ color: 0xc8bc96, roughness: 0.3 });
  const claw = new THREE.MeshStandardMaterial({ color: 0x14100c, roughness: 0.25 });
  const root = new THREE.Group();
  const body = pivot(root, 0, 0, 0);
  const bulk = heavy ? 1.25 : 1;

  add(body, loft([[1.02, -0.55, 0.17, 0.2], [1.04, -0.2, 0.25, 0.31], [1.0, 0.18, 0.27, 0.36], [1.06, 0.5, 0.2, 0.28], [1.2, 0.7, 0.12, 0.16]]
    .map(([y, z, w, h]) => [y, z, w * bulk, h * bulk])), skin);

  const tail = pivot(body, 0, 1.02, -0.5);
  const tailSkin = loft([[0, 0, 0.17 * bulk, 0.2 * bulk], [0.03, -0.45, 0.11, 0.13], [0.06, -0.95, 0.065, 0.075], [0.1, -1.45, 0.03, 0.035], [0.14, -1.85, 0.004, 0.004]]);
  add(tail, tailSkin, skin);
  const rest = tailSkin.attributes.position.array.slice();

  const neck = pivot(body, 0, 1.18, 0.64);
  add(neck, loft([[-0.02, -0.04, 0.13 * bulk, 0.18 * bulk], [0.14, 0.14, 0.1 * bulk, 0.13 * bulk], [0.27, 0.27, 0.085 * bulk, 0.1 * bulk]]), skin);
  const head = pivot(neck, 0, 0.29, 0.29);
  const long = heavy ? 1.05 : 1;
  add(head, loft([[0, -0.08, 0.09, 0.1], [0.03, 0.1, 0.13, 0.115], [0, 0.3, 0.085, 0.075], [-0.015, 0.52 * long, 0.055, 0.052], [-0.03, 0.6 * long, 0.012, 0.012]]
    .map(([y, z, w, h]) => [y, z, w * bulk, h * bulk])), skin);
  const jaw = pivot(head, 0, -0.07, 0.04);
  add(jaw, loft([[0, -0.02, 0.085, 0.045], [-0.02, 0.25, 0.065, 0.035], [-0.015, 0.5 * long, 0.03, 0.022]].map(([y, z, w, h]) => [y, z, w * bulk, h * bulk])), skin);
  add(jaw, new THREE.BoxGeometry(0.08 * bulk, 0.012, 0.4), mouth, 0, 0.025 * bulk, 0.25);
  const tooth = new THREE.ConeGeometry(0.011, heavy ? 0.075 : 0.05, 6);
  for (let i = 0; i < 9; i += 1) {
    const z = 0.16 + i * 0.045;
    const wide = (0.082 - i * 0.0055) * bulk;
    for (const side of [-1, 1]) {
      add(head, tooth, ivory, side * wide, -0.066 * bulk, z).rotation.x = Math.PI;
      add(jaw, tooth, ivory, side * wide * 0.85, 0.04 * bulk, z - 0.04);
    }
  }
  const eyeGlow = new THREE.MeshStandardMaterial({ color: 0x201000, emissive: 0xc08010, emissiveIntensity: 1.6, roughness: 0.05 });
  for (const side of [-1, 1]) {
    add(head, new THREE.SphereGeometry(0.026, 12, 10), eyeGlow, side * 0.108 * bulk, 0.065 * bulk, 0.14);
    add(head, new THREE.BoxGeometry(0.006, 0.038, 0.008), claw, side * (0.108 * bulk + 0.025), 0.065 * bulk, 0.14);
    // A heavy brow ridge gives the face its scowl.
    add(head, loft([[0, 0.06, 0.02, 0.012], [0.015, 0.15, 0.032, 0.022], [0, 0.23, 0.01, 0.008]]), skin, side * 0.095 * bulk, 0.1 * bulk, 0);
  }

  const talon = new THREE.ConeGeometry(0.022, 0.1, 8);
  const legs = [-1, 1].map((side) => {
    const hip = pivot(body, side * 0.22 * bulk, 1.0, -0.08);
    add(hip, loft([[0.08, -0.02, 0.09, 0.16], [-0.2, 0.08, 0.1 * bulk, 0.17 * bulk], [-0.46, 0.2, 0.055, 0.07]]), skin);
    const knee = pivot(hip, 0, -0.46, 0.2);
    add(knee, loft([[0.02, 0.0, 0.06 * bulk, 0.075 * bulk], [-0.18, -0.16, 0.042, 0.055], [-0.34, -0.3, 0.035, 0.04]]), skin);
    const ankle = pivot(knee, 0, -0.34, -0.3);
    add(ankle, loft([[0, 0, 0.038 * bulk, 0.042 * bulk], [-0.16, 0.08, 0.03, 0.033], [-0.19, 0.2, 0.05, 0.03]]), skin);
    for (const toe of [-1, 0, 1]) {
      add(ankle, loft([[-0.19, 0.18, 0.025, 0.026], [-0.2, 0.34, 0.018, 0.02]]), skin, toe * 0.055, 0, 0).rotation.y = toe * 0.1;
      add(ankle, talon, claw, toe * 0.09, -0.2, 0.39).rotation.x = Math.PI / 2 + 0.35;
    }
    if (!heavy) add(ankle, new THREE.TorusGeometry(0.07, 0.016, 6, 12, 2.2), claw, -side * 0.07, -0.13, 0.19).rotation.y = Math.PI / 2;
    return { hip, knee, ankle };
  });

  const arms = [-1, 1].map((side) => {
    const shoulder = pivot(body, side * 0.19 * bulk, 0.96, 0.42);
    const size = heavy ? 0.55 : 1;
    add(shoulder, loft([[0, 0, 0.055 * size, 0.07 * size], [-0.2 * size, 0.02, 0.035 * size, 0.04 * size], [-0.26 * size, 0.2 * size, 0.022 * size, 0.025 * size]]), skin);
    for (const finger of [-1, 0, 1]) add(shoulder, talon, claw, finger * 0.03 * size, -0.28 * size, 0.25 * size).rotation.x = 2.2;
    return shoulder;
  });

  root.scale.setScalar(heavy ? 2.7 : 1.3);

  return {
    root,
    head,
    /** `stride` advances with distance walked; `rage` 0..1 lowers the head and opens the jaws. */
    animate(stride, speed, rage, time, bite) {
      const swing = Math.min(1, speed / 3);
      legs.forEach((leg, i) => {
        const phase = stride + i * Math.PI;
        const lift = Math.max(0, Math.cos(phase));
        leg.hip.rotation.x = Math.sin(phase) * 0.55 * swing - rage * 0.05;
        leg.knee.rotation.x = lift * 0.75 * swing;
        leg.ankle.rotation.x = -lift * 0.9 * swing - Math.sin(phase) * 0.2 * swing;
      });
      body.position.y = Math.abs(Math.sin(stride)) * 0.05 * swing - rage * 0.06 + Math.sin(time * 1.9) * 0.006;
      body.rotation.z = Math.sin(stride) * 0.04 * swing;
      body.rotation.x = rage * 0.06;
      const p = tailSkin.attributes.position;
      for (let i = 0; i < p.count; i += 1) {
        const far = -rest[i * 3 + 2] / 1.85;
        p.array[i * 3] = rest[i * 3] + Math.sin(time * (1.4 + swing * 3) - far * 3) * far * far * 0.32;
      }
      p.needsUpdate = true;
      neck.rotation.x = rage * 0.35 - (1 - rage) * 0.04 * Math.sin(time * 0.7);
      neck.rotation.y = (1 - rage) * Math.sin(time * 0.47) * 0.35;
      head.rotation.x = -rage * 0.3 + bite * 0.5;
      jaw.rotation.x = 0.04 + rage * 0.22 + (bite > 0 ? Math.sin(bite * Math.PI) * 0.6 : 0);
      arms.forEach((arm, i) => { arm.rotation.x = Math.sin(stride + i * Math.PI) * 0.25 * swing - rage * 0.4; });
    },
  };
}
