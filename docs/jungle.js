// A night forest from long before people, grown a little wrong: veins of light in bark and stone.
import * as THREE from 'three';
import { CELL, SIZE } from './scene.js';
import { relief } from './realism.js';

let seed = 1;
const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
const dummy = new THREE.Object3D();

function paint(size, draw, repeat = 1) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

const grain = (g, s, count, colors, w, h) => {
  for (let i = 0; i < count; i += 1) {
    g.fillStyle = colors[Math.floor(rnd() * colors.length)];
    g.fillRect(rnd() * s, rnd() * s, w * (0.4 + rnd()), h * (0.4 + rnd()));
  }
};

/** Branching circuits of light, painted as an emissive map. */
function veins(count) {
  return paint(512, (g, s) => {
    g.fillStyle = '#000';
    g.fillRect(0, 0, s, s);
    g.strokeStyle = '#38d8c0';
    for (let i = 0; i < count; i += 1) {
      let x = rnd() * s;
      let y = rnd() * s;
      g.lineWidth = 1 + rnd() * 2;
      g.beginPath();
      g.moveTo(x, y);
      for (let k = 0; k < 7; k += 1) {
        if (k % 2) x += (rnd() < 0.5 ? -1 : 1) * (10 + rnd() * 25);
        y += 14 + rnd() * 30;
        g.lineTo(x, y);
      }
      g.stroke();
      g.fillStyle = '#90ffe8';
      g.fillRect(x - 3, y - 3, 6, 6);
    }
  });
}

/** A frond drawn leaflet by leaflet on a clear background. */
function frond() {
  return paint(256, (g, s) => {
    g.strokeStyle = '#1c3418';
    g.lineWidth = 5;
    g.beginPath(); g.moveTo(s / 2, s); g.lineTo(s / 2, 8); g.stroke();
    for (let y = s - 14; y > 10; y -= 9) {
      const reach = 110 * Math.sin((y / s) * Math.PI) + 8;
      for (const side of [-1, 1]) {
        g.fillStyle = `hsl(${95 + rnd() * 55},${30 + rnd() * 25}%,${12 + rnd() * 15}%)`;
        g.beginPath();
        g.moveTo(s / 2, y);
        g.quadraticCurveTo(s / 2 + side * reach * 0.6, y - 22, s / 2 + side * reach, y - 30);
        g.quadraticCurveTo(s / 2 + side * reach * 0.5, y - 4, s / 2, y + 7);
        g.fill();
      }
    }
  });
}

/** Vertices sway with the wind, more the higher they are, and bend away from the player. */
function windy(material, uniforms, strength) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform float time, gust;\nuniform vec3 walker;')
      .replace('#include <project_vertex>', `
        vec4 world = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          world = instanceMatrix * world;
        #endif
        float high = max(position.y, 0.0);
        float wave = sin(time * 1.7 + world.x * 0.35 + world.z * 0.27) + 0.5 * sin(time * 4.3 + world.x * 1.9);
        world.x += wave * gust * high * ${strength.toFixed(3)};
        world.z += cos(time * 1.3 + world.z * 0.4) * gust * high * ${(strength * 0.6).toFixed(3)};
        vec2 away = world.xz - walker.xz;
        float near = max(0.0, 1.0 - length(away) / 1.3);
        world.xz += normalize(away + 0.001) * near * min(high, 1.0) * 0.55;
        vec4 mvPosition = viewMatrix * modelMatrix * world;
        gl_Position = projectionMatrix * mvPosition;`);
  };
  return material;
}

function scatter(scene, geometry, material, list, shadow = true) {
  const mesh = new THREE.InstancedMesh(geometry, material, Math.max(1, list.length));
  mesh.count = list.length;
  list.forEach(([x, y, z, ry = 0, sx = 1, sy = sx, sz = sx, rx = 0], i) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(rx, ry, 0, 'YXZ');
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  });
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}

/** Joins coincident corners so lighting flows smoothly across faces. */
function mergeVertices(shape) {
  const p = shape.attributes.position, uv = shape.attributes.uv;
  const seen = new Map(), position = [], coords = [], index = [];
  const count = shape.index ? shape.index.count : p.count;
  for (let k = 0; k < count; k += 1) {
    const i = shape.index ? shape.index.getX(k) : k;
    const key = [p.getX(i), p.getY(i), p.getZ(i), uv.getX(i), uv.getY(i)].map((n) => n.toFixed(4)).join();
    if (!seen.has(key)) {
      seen.set(key, position.length / 3);
      position.push(p.getX(i), p.getY(i), p.getZ(i));
      coords.push(uv.getX(i), uv.getY(i));
    }
    index.push(seen.get(key));
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(coords, 2));
  out.setIndex(index);
  return out;
}

/** A boulder or a trunk: a smooth shape roughened by a few waves. */
function rough(shape, amount, scale) {
  // Shared corners give smooth shading; unmerged faces read as cut blocks.
  shape.deleteAttribute('normal');
  const geometry = mergeVertices(shape);
  const p = geometry.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 1) {
    v.fromBufferAttribute(p, i);
    const n = Math.sin(v.x * scale) * Math.sin(v.y * scale * 1.3 + 2) * Math.sin(v.z * scale * 0.8 + 4) + 0.45 * Math.sin((v.x + v.y * 2 - v.z) * scale * 2.7);
    const flat = Math.hypot(v.x, v.z) || 1;
    v.x += (v.x / flat) * n * amount;
    v.z += (v.z / flat) * n * amount;
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geometry.computeVertexNormals();
  return geometry;
}

export function jungle(scene, grid) {
  const SPAN = CELL * SIZE;
  seed = 4242;
  const uniforms = { time: { value: 0 }, gust: { value: 1 }, walker: { value: new THREE.Vector3() } };
  const rocks = [];
  const trees = [];
  const open = [];
  for (let i = 0; i < SIZE * SIZE; i += 1) {
    const x = ((i % SIZE) + 0.5) * CELL;
    const z = (Math.floor(i / SIZE) + 0.5) * CELL;
    if (grid[i] === 1) for (let k = 0; k < 3; k += 1) rocks.push([x + (rnd() - 0.5) * 1.4, rnd() * 0.6, z + (rnd() - 0.5) * 1.4, rnd() * 6, 1.6 + rnd() * 1.1, 1 + rnd() * 1.8, 1.6 + rnd() * 1.1]);
    else if (grid[i] === 2) trees.push([x, z]);
    else if (grid[i] === 0) open.push([x, z]);
  }
  const spot = () => {
    const [x, z] = open[Math.floor(rnd() * open.length)];
    return [x + (rnd() - 0.5) * CELL * 0.9, z + (rnd() - 0.5) * CELL * 0.9];
  };

  const stone = paint(512, (g, s) => {
    g.fillStyle = '#4c5048'; g.fillRect(0, 0, s, s);
    grain(g, s, 16000, ['#383c36', '#62665c', '#2c302a', '#74786c'], 4, 4);
    grain(g, s, 900, ['#27401c', '#35522a', '#1e3416'], 12, 9);
  }, 2);
  const glowRock = veins(9);
  scatter(scene, rough(new THREE.IcosahedronGeometry(1, 4), 0.22, 3.1), new THREE.MeshStandardMaterial({ map: stone, normalMap: relief(stone, 2.2),
    roughness: 0.8, emissive: 0xffffff, emissiveMap: glowRock, emissiveIntensity: 0.35 }), rocks);

  const bark = paint(512, (g, s) => {
    g.fillStyle = '#2a1e16'; g.fillRect(0, 0, s, s);
    grain(g, s, 2600, ['#171009', '#3a2a1e', '#4a382a', '#100a06'], 7, 46);
    grain(g, s, 260, ['#24381a'], 14, 20);
  });
  const trunk = rough(new THREE.CylinderGeometry(0.42, 0.95, 1, 24, 24), 0.09, 9);
  trunk.translate(0, 0.5, 0);
  const tall = trees.map(([x, z]) => [x, 0, z, rnd() * 6, 0.7 + rnd() * 0.5, 9 + rnd() * 8, 0.7 + rnd() * 0.5]);
  scatter(scene, trunk, new THREE.MeshStandardMaterial({ map: bark, normalMap: relief(bark, 5), roughness: 0.92,
    emissive: 0xffffff, emissiveMap: veins(5), emissiveIntensity: 0.55 }), tall);
  const root = rough(new THREE.ConeGeometry(0.28, 2.2, 8, 8), 0.05, 7);
  root.translate(0, 1.1, 0);
  scatter(scene, root, new THREE.MeshStandardMaterial({ map: bark, roughness: 0.95 }),
    tall.flatMap(([x, , z, ry]) => [0, 1, 2, 3, 4].map((k) => [x + Math.cos(ry + k * 1.26) * 0.5, 0.45, z + Math.sin(ry + k * 1.26) * 0.5, -ry - k * 1.26 + Math.PI / 2, 1, 0.8 + rnd() * 0.4, 1, -1.25])));

  // Crowns and ferns are the same frond at different sizes.
  const leaf = new THREE.PlaneGeometry(1, 2, 2, 8);
  leaf.translate(0, 1, 0);
  const bend = leaf.attributes.position;
  for (let i = 0; i < bend.count; i += 1) bend.setZ(i, (bend.getY(i) / 2) ** 2 * 0.9);
  leaf.computeVertexNormals();
  const fronds = frond();
  const leafMaterial = windy(new THREE.MeshStandardMaterial({ map: fronds, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.7 }), uniforms, 0.045);
  scatter(scene, leaf, leafMaterial, tall.flatMap(([x, , z, , , h]) => Array.from({ length: 11 }, (_, k) =>
    [x, h - 0.4 - (k % 3) * 0.5, z, k * 0.571 + rnd(), 1.8 + rnd(), 2 + rnd(), 1.8, 0.9 + rnd() * 0.5])), false);

  const ferns = [];
  const hides = [];
  for (let n = 0; n < 420; n += 1) {
    const [x, z] = spot();
    if (n % 3 === 0) hides.push({ x, z, r: 1.3 });
    const size = n % 3 === 0 ? 0.95 : 0.45 + rnd() * 0.3;
    for (let k = 0; k < 7; k += 1) ferns.push([x, 0, z, k * 0.9 + rnd(), size, size * (0.6 + rnd() * 0.3), size, 0.35 + rnd() * 0.5]);
  }
  scatter(scene, leaf, leafMaterial, ferns, false);

  const blade = new THREE.PlaneGeometry(0.035, 0.6, 1, 4);
  blade.translate(0, 0.3, 0);
  const tip = blade.attributes.position;
  for (let i = 0; i < tip.count; i += 1) {
    const up = tip.getY(i) / 0.6;
    tip.setX(i, tip.getX(i) * (1 - up * 0.85));
    tip.setZ(i, up * up * 0.2);
  }
  blade.computeVertexNormals();
  const blades = [];
  for (let n = 0; n < 9000; n += 1) {
    const [x, z] = spot();
    for (let k = 0; k < 5; k += 1) blades.push([x + (rnd() - 0.5) * 0.5, 0, z + (rnd() - 0.5) * 0.5, rnd() * 6, 1, 0.5 + rnd() * 0.9, 1]);
  }
  scatter(scene, blade, windy(new THREE.MeshStandardMaterial({ color: 0x46683a, side: THREE.DoubleSide, roughness: 0.65 }), uniforms, 0.22), blades, false);

  // Glowing caps and drifting spores that ride the same wind.
  const caps = [];
  for (let n = 0; n < 500; n += 1) {
    const [x, z] = spot();
    caps.push([x, 0.08, z, 0, 0.06 + rnd() * 0.1]);
  }
  scatter(scene, new THREE.ConeGeometry(1, 0.7, 12), new THREE.MeshStandardMaterial({ color: 0x0a2028, emissive: 0x20b0c8, emissiveIntensity: 1.1 }), caps, false);

  const count = 2200;
  const at = new Float32Array(count * 3);
  for (let n = 0; n < count; n += 1) {
    const [x, z] = spot();
    at.set([x, 0.2 + rnd() * 5, z], n * 3);
  }
  const sporeGeometry = new THREE.BufferGeometry();
  sporeGeometry.setAttribute('position', new THREE.BufferAttribute(at, 3));
  const spores = new THREE.Points(sporeGeometry, new THREE.PointsMaterial({ color: 0x9ae8b0, size: 0.04, transparent: true, opacity: 0.6, depthWrite: false }));
  scene.add(spores);

  // Low banks of mist that creep downwind.
  const puff = paint(128, (g, s) => {
    const r = g.createRadialGradient(64, 64, 4, 64, 64, 64);
    r.addColorStop(0, 'rgba(150,180,170,0.55)');
    r.addColorStop(1, 'rgba(150,180,170,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, s, s);
  });
  const mistMaterial = new THREE.SpriteMaterial({ map: puff, transparent: true, opacity: 0.22, depthWrite: false });
  const mist = Array.from({ length: 260 }, () => {
    const sprite = new THREE.Sprite(mistMaterial);
    const [x, z] = spot();
    sprite.position.set(x, 0.3 + rnd() * 1.2, z);
    sprite.scale.set(7 + rnd() * 8, 1.6 + rnd() * 2, 1);
    scene.add(sprite);
    return sprite;
  });

  // Old kills: ribs, and the ground still dark under them.
  const bone = new THREE.MeshStandardMaterial({ color: 0xc8bc9c, roughness: 0.55 });
  const blood = new THREE.MeshStandardMaterial({ color: 0x300404, roughness: 0.12, metalness: 0.2, transparent: true, opacity: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 });
  for (let n = 0; n < 16; n += 1) {
    const [x, z] = spot();
    const carcass = new THREE.Group();
    carcass.position.set(x, 0, z);
    carcass.rotation.y = rnd() * 6;
    for (let k = 0; k < 6; k += 1) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(0.45 - Math.abs(k - 2.5) * 0.05, 0.035, 6, 16, Math.PI * 0.85), bone);
      rib.position.set(0, 0.05, k * 0.2);
      rib.rotation.z = 0.25 * (k % 2 ? 1 : -1);
      carcass.add(rib);
    }
    const skull = new THREE.Mesh(rough(new THREE.SphereGeometry(0.22, 16, 12), 0.03, 14), bone);
    skull.position.set(0.1, 0.16, 1.45);
    skull.scale.set(0.8, 0.7, 1.5);
    carcass.add(skull);
    for (let k = 0; k < 7; k += 1) {
      const pool = new THREE.Mesh(new THREE.CircleGeometry(0.15 + rnd() * 0.45, 18), blood);
      pool.rotation.x = -Math.PI / 2;
      pool.position.set((rnd() - 0.5) * 1.6, 0.014 + k * 0.001, (rnd() - 0.2) * 1.6);
      carcass.add(pool);
    }
    scene.add(carcass);
  }

  const moon = new THREE.DirectionalLight(0xb0d0f0, 2.4);
  moon.castShadow = true;
  moon.shadow.mapSize.set(1024, 1024);
  Object.assign(moon.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, far: 80 });
  moon.shadow.bias = -0.0015;
  moon.shadow.normalBias = 0.05;
  scene.add(moon, moon.target);

  return {
    /** Ferns tall enough to hide in. */
    hides,
    update(dt, time, player) {
      // Gusts build and die; grass, fronds, spores and mist all feel the same one.
      const gust = 0.55 + 0.45 * Math.sin(time * 0.31) + 0.35 * Math.max(0, Math.sin(time * 0.83 + 2));
      uniforms.time.value = time;
      uniforms.gust.value = gust;
      uniforms.walker.value.set(player.x, 0, player.z);
      for (const sprite of mist) {
        sprite.position.x += gust * dt * 0.8;
        if (sprite.position.x > SPAN - 4) sprite.position.x = 4;
      }
      spores.position.set(Math.sin(time * 0.3) * gust, Math.sin(time * 0.5) * 0.25, Math.cos(time * 0.23) * gust);
      moon.position.set(player.x + 12, 30, player.z - 18);
      moon.target.position.set(player.x, 0, player.z);
      return gust;
    },
  };
}
