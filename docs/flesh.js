// Bodies of one piece: tapered lengths of flesh melted together, meshed and skinned to bones,
// so a joint bends like skin instead of like a puppet's hinge.
import * as THREE from 'three';

const hash = (x, y, z) => {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
};
export function noise(x, y, z) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  const s = (t) => t * t * (3 - 2 * t);
  const fx = s(x - ix), fy = s(y - iy), fz = s(z - iz);
  const mix = (a, b, t) => a + (b - a) * t;
  const at = (dx, dy, dz) => hash(ix + dx, iy + dy, iz + dz);
  return mix(mix(mix(at(0, 0, 0), at(1, 0, 0), fx), mix(at(0, 1, 0), at(1, 1, 0), fx), fy),
    mix(mix(at(0, 0, 1), at(1, 0, 1), fx), mix(at(0, 1, 1), at(1, 1, 1), fx), fy), fz);
}

/** Distance to a round cone from a to b. */
function segment(px, py, pz, p) {
  const t = Math.max(0, Math.min(1, ((px - p.a[0]) * p.d[0] + (py - p.a[1]) * p.d[1] + (pz - p.a[2]) * p.d[2]) / p.len2));
  const x = px - p.a[0] - p.d[0] * t;
  const y = py - p.a[1] - p.d[1] * t;
  const z = pz - p.a[2] - p.d[2] * t;
  return Math.sqrt(x * x + y * y + z * z) - (p.r1 + (p.r2 - p.r1) * t);
}

/**
 * Surface nets over the melted primitives. `prims` are {bone, a, b, r1, r2, hole?}; holes are
 * carved out afterwards (mouths, sockets, wounds).
 */
function surface(prims, cell, blend, lumps) {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (const p of prims) {
    for (let k = 0; k < 3; k += 1) {
      min[k] = Math.min(min[k], p.a[k] - p.r1, p.b[k] - p.r2);
      max[k] = Math.max(max[k], p.a[k] + p.r1, p.b[k] + p.r2);
    }
  }
  const origin = min.map((v) => v - cell * 3);
  const n = max.map((v, k) => Math.ceil((v - origin[k]) / cell) + 4);
  const at = (x, y, z) => (z * n[1] + y) * n[0] + x;
  const field = new Float32Array(n[0] * n[1] * n[2]).fill(1);

  const splat = (p, apply, pad) => {
    const lo = [0, 1, 2].map((k) => Math.max(0, Math.floor((Math.min(p.a[k] - p.r1, p.b[k] - p.r2) - pad - origin[k]) / cell)));
    const hi = [0, 1, 2].map((k) => Math.min(n[k] - 1, Math.ceil((Math.max(p.a[k] + p.r1, p.b[k] + p.r2) + pad - origin[k]) / cell)));
    for (let z = lo[2]; z <= hi[2]; z += 1) for (let y = lo[1]; y <= hi[1]; y += 1) for (let x = lo[0]; x <= hi[0]; x += 1) {
      const i = at(x, y, z);
      field[i] = apply(field[i], segment(origin[0] + x * cell, origin[1] + y * cell, origin[2] + z * cell, p));
    }
  };
  const smin = (a, b) => {
    const h = Math.max(0, Math.min(1, 0.5 + (0.5 * (a - b)) / blend));
    return a + (b - a) * h - blend * h * (1 - h);
  };
  for (const p of prims) if (!p.hole) splat(p, smin, blend + cell * 3);
  for (const p of prims) if (p.hole) splat(p, (a, b) => Math.max(a, -b), cell * 3);

  const points = [];
  const index = new Int32Array(field.length).fill(-1);
  const corners = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
  const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const v = new Float32Array(8);
  for (let z = 0; z < n[2] - 1; z += 1) for (let y = 0; y < n[1] - 1; y += 1) for (let x = 0; x < n[0] - 1; x += 1) {
    let inside = 0;
    for (let c = 0; c < 8; c += 1) {
      v[c] = field[at(x + corners[c][0], y + corners[c][1], z + corners[c][2])];
      if (v[c] < 0) inside += 1;
    }
    if (inside === 0 || inside === 8) continue;
    let sx = 0, sy = 0, sz = 0, count = 0;
    for (const [a, b] of edges) {
      if ((v[a] < 0) === (v[b] < 0)) continue;
      const t = v[a] / (v[a] - v[b]);
      sx += corners[a][0] + (corners[b][0] - corners[a][0]) * t;
      sy += corners[a][1] + (corners[b][1] - corners[a][1]) * t;
      sz += corners[a][2] + (corners[b][2] - corners[a][2]) * t;
      count += 1;
    }
    index[at(x, y, z)] = points.length;
    points.push([origin[0] + (x + sx / count) * cell, origin[1] + (y + sy / count) * cell, origin[2] + (z + sz / count) * cell]);
  }

  const faces = [];
  const step = [1, n[0], n[0] * n[1]];
  for (let z = 1; z < n[2] - 1; z += 1) for (let y = 1; y < n[1] - 1; y += 1) for (let x = 1; x < n[0] - 1; x += 1) {
    const i = at(x, y, z);
    for (let axis = 0; axis < 3; axis += 1) {
      const inside = field[i] < 0;
      if (inside === (field[i + step[axis]] < 0)) continue;
      const u = step[(axis + 1) % 3];
      const w = step[(axis + 2) % 3];
      const q = [index[i - u - w], index[i - w], index[i], index[i - u]];
      if (q.includes(-1)) continue;
      if (!inside) q.reverse();
      faces.push(q[0], q[1], q[2], q[0], q[2], q[3]);
    }
  }
  // Take the stair steps out of the grid, then raise sinew and sag straight out of the skin.
  const around = points.map(() => new Set());
  for (let i = 0; i < faces.length; i += 3) {
    const [a, b, c] = [faces[i], faces[i + 1], faces[i + 2]];
    around[a].add(b).add(c); around[b].add(a).add(c); around[c].add(a).add(b);
  }
  for (let pass = 0; pass < 3; pass += 1) {
    const next = points.map((p, i) => {
      const sum = [0, 0, 0];
      for (const j of around[i]) for (let k = 0; k < 3; k += 1) sum[k] += points[j][k];
      return p.map((v, k) => (around[i].size ? v + (sum[k] / around[i].size - v) * 0.5 : v));
    });
    next.forEach((p, i) => { points[i] = p; });
  }
  const normals = points.map(() => [0, 0, 0]);
  for (let i = 0; i < faces.length; i += 3) {
    const [a, b, c] = [points[faces[i]], points[faces[i + 1]], points[faces[i + 2]]];
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    for (let j = 0; j < 3; j += 1) for (let k = 0; k < 3; k += 1) normals[faces[i + j]][k] += n[k];
  }
  points.forEach((p, i) => {
    const length = Math.hypot(...normals[i]) || 1;
    const amount = lumps * ((noise(p[0] * 17, p[1] * 9, p[2] * 17) - 0.5) + (noise(p[0] * 47, p[1] * 31, p[2] * 47) - 0.5) * 0.3);
    for (let k = 0; k < 3; k += 1) p[k] += (normals[i][k] / length) * amount;
  });
  return { points, faces };
}

/** Skin colour with blotches, veins and dirt gathered low down. */
function paint(points, { base, blotch, vein, veins = 0.5 }) {
  const colors = new Float32Array(points.length * 3);
  const a = new THREE.Color(base), b = new THREE.Color(blotch), c = new THREE.Color(vein), out = new THREE.Color();
  points.forEach(([x, y, z], i) => {
    out.copy(a).lerp(b, Math.max(0, Math.min(1, (noise(x * 7, y * 7, z * 7) - 0.42) * 3.5)));
    const line = 1 - Math.abs(noise(x * 13 + 5, y * 8, z * 13) - 0.5) * 2;
    out.lerp(c, Math.max(0, (line - 0.86) * 7) * veins);
    out.multiplyScalar(0.72 + noise(x * 60, y * 60, z * 60) * 0.5);
    colors.set([out.r, out.g, out.b], i * 3);
  });
  return colors;
}

/** Wet, pored skin: a fine bump worked into the lighting. */
export function skinMaterial({ rough = 0.42, wet = 0.5, bump = 1.5, opacity = 1 } = {}) {
  const material = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: Math.min(1, rough + 0.14), clearcoat: wet * 0.45, clearcoatRoughness: 0.38,
    transparent: opacity < 1, opacity });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSkin;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSkin = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vSkin;
float skinHash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float skinNoise(vec3 p) {
  vec3 i = floor(p); vec3 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(skinHash(i), skinHash(i + vec3(1,0,0)), f.x), mix(skinHash(i + vec3(0,1,0)), skinHash(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(skinHash(i + vec3(0,0,1)), skinHash(i + vec3(1,0,1)), f.x), mix(skinHash(i + vec3(0,1,1)), skinHash(i + vec3(1,1,1)), f.x), f.y), f.z);
}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{
  float h = skinNoise(vSkin * 90.0) * 0.6 + skinNoise(vSkin * 33.0 + 7.0) + abs(skinNoise(vSkin * vec3(19.0, 7.0, 19.0)) - 0.5) * 2.4;
  vec3 dx = dFdx(-vViewPosition); vec3 dy = dFdy(-vViewPosition);
  vec3 r1 = cross(dy, normal); vec3 r2 = cross(normal, dx);
  float det = dot(dx, r1);
  vec3 grad = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2);
  normal = normalize(abs(det) * normal - grad * ${(0.0035 * bump).toFixed(5)});
}`);
  };
  material.customProgramCacheKey = () => `skin${bump}`;
  return material;
}

/**
 * `bones` is {name: [parent, [x, y, z]]} in the resting pose; parents come first.
 * Returns the group, its bones by name, and `attach` for rigid parts such as teeth and eyes.
 */
export function body({ bones, prims, hollows = [], clothes = [], wounds = [], skin, cell = 0.02, blend = 0.045, lumps = 0.022, material = {} }) {
  const names = Object.keys(bones);
  const made = {};
  for (const name of names) {
    const [parent, at] = bones[name];
    const bone = new THREE.Bone();
    bone.name = name;
    const from = parent ? bones[parent][1] : [0, 0, 0];
    bone.position.set(at[0] - from[0], at[1] - from[1], at[2] - from[2]);
    made[name] = bone;
    if (parent) made[parent].add(bone);
  }
  const thinnest = cell * 0.62;
  const shapes = prims.map((raw) => {
    const p = raw.hole ? raw : { ...raw, r1: Math.max(raw.r1, thinnest), r2: Math.max(raw.r2, thinnest) };
    const d = [p.b[0] - p.a[0], p.b[1] - p.a[1], p.b[2] - p.a[2]];
    return { ...p, d, len2: d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1e-6 };
  });
  const { points, faces } = surface(shapes, cell, blend, lumps);

  // Sockets and mouths: the skin sinks and goes raw and dark around them.
  const shade = new Float32Array(points.length);
  points.forEach((p, i) => {
    for (const [x, y, z, rx, ry, depth] of hollows) {
      if (Math.abs(p[2] - z) > 0.07) continue;
      const d = Math.hypot((p[0] - x) / rx, (p[1] - y) / ry);
      if (d >= 1.5) continue;
      const k = Math.max(0, 1 - (d / 1.5) ** 2);
      shade[i] = Math.max(shade[i], k);
      // A raised rim round the pit, like a swollen lid.
      p[2] += d < 1 ? -depth * (1 - d * d) : depth * 0.22 * Math.sin((d - 1) * 2 * Math.PI);
    }
  });

  const joints = new Uint16Array(points.length * 4);
  const weights = new Float32Array(points.length * 4);
  const solid = shapes.filter((p) => !p.hole);
  // A vertex follows its own length of flesh and the joints next to it, never a limb that merely
  // passes close by: that is what drags skin into webs when things move.
  const kin = names.map((name, k) => new Set([k, names.indexOf(bones[name][0]), ...names.map((other, j) => (bones[other][0] === name ? j : -1))]));
  points.forEach(([x, y, z], i) => {
    const near = new Map();
    const found = solid.map((p) => [names.indexOf(p.bone), Math.max(0, segment(x, y, z, p))]);
    const own = found.reduce((best, f) => (f[1] < best[1] ? f : best))[0];
    for (const [k, d] of found) {
      if (!kin[own].has(k)) continue;
      const w = 1 / (d + 0.012) ** 4;
      near.set(k, Math.max(near.get(k) ?? 0, w));
    }
    const top = [...near].sort((a, b) => b[1] - a[1]).slice(0, 4);
    const total = top.reduce((s, [, w]) => s + w, 0);
    top.forEach(([bone, w], k) => { joints[i * 4 + k] = bone; weights[i * 4 + k] = w / total; });
  });

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points.flat(), 3));
  const colors = paint(points, skin);
  shade.forEach((k, i) => {
    if (!k) return;
    const dark = Math.min(1, k * 1.5);
    colors[i * 3] *= 1 - dark * 0.82;
    colors[i * 3 + 1] *= 1 - dark * 0.95;
    colors[i * 3 + 2] *= 1 - dark * 0.95;
  });
  // What is left of the person: rags keep their own colour, and where the change has torn
  // through, the flesh is red and open.
  const tint = new THREE.Color();
  points.forEach(([x, y, z], i) => {
    for (const [wx, wy, wz, r] of wounds) {
      const d = Math.hypot(x - wx, y - wy, z - wz) / r + (noise(x * 23, y * 23, z * 23) - 0.5) * 0.9;
      if (d >= 1) continue;
      const k = Math.min(1, (1 - d) * 3);
      tint.set(noise(x * 40, y * 14, z * 40) > 0.55 ? 0x8a1510 : 0x3a0605);
      if (noise(x * 21, y * 60, z * 21) > 0.72) tint.set(0xa8766a);
      [tint.r, tint.g, tint.b].forEach((c, n) => { colors[i * 3 + n] += (c - colors[i * 3 + n]) * k; });
    }
    for (const cloth of clothes) {
      const torn = (noise(x * 11, y * 11, z * 11) - 0.5) * 0.16 + (noise(x * 37, y * 37, z * 37) - 0.5) * 0.06;
      if (!cloth.on(x, y + torn, z)) continue;
      if (noise(x * 9 + 3, y * 7, z * 9) < (cloth.holes ?? 0.24)) continue;
      tint.set(cloth.color).multiplyScalar(0.6 + noise(x * 130, y * 22, z * 130) * 0.55 + noise(x * 6, y * 6, z * 6) * 0.3);
      if (noise(x * 8, y * 8 + 9, z * 8) > 0.68) tint.lerp(new THREE.Color(0x2a0503), 0.75);
      colors.set([tint.r, tint.g, tint.b], i * 3);
      break;
    }
  });
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(joints, 4));
  geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weights, 4));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();

  const mesh = new THREE.SkinnedMesh(geometry, skinMaterial(material));
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  const roots = names.filter((name) => !bones[name][0]).map((name) => made[name]);
  mesh.add(...roots);
  mesh.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton(names.map((name) => made[name])));

  const group = new THREE.Group();
  group.add(mesh);
  return {
    group,
    bones: made,
    /** Hangs a rigid object on a bone at a place given in the resting pose. */
    attach(name, object, at) {
      const from = bones[name][1];
      object.position.set(at[0] - from[0], at[1] - from[1], at[2] - from[2]);
      made[name].add(object);
      return object;
    },
  };
}
