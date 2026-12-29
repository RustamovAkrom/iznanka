// The part of the game written in Blood (world.blood), loaded as WebAssembly.
import { SIZE, CELL } from './scene.js';

const { instance } = await WebAssembly.instantiateStreaming(fetch(new URL('./world.wasm', import.meta.url)));
const wasm = instance.exports;
wasm.__wasm_call_ctors();

const cells = SIZE * SIZE;
const bytes = cells + 10;
const gridAt = wasm.blood_alloc(bytes, 16) >>> 0;
const pointAt = wasm.blood_alloc(16, 16) >>> 0;

export function generate(level, seed) {
  wasm.generate(level, seed, gridAt, bytes);
  const out = new Uint8Array(wasm.memory.buffer, gridAt, bytes).slice();
  const spot = (k) => ({ x: (out[cells + k * 2] + 0.5) * CELL, z: (out[cells + k * 2 + 1] + 0.5) * CELL });
  return { grid: out.subarray(0, cells), start: spot(0), exit: spot(1), notes: [spot(2), spot(3), spot(4)] };
}

/** Pushes a body of `radius` metres out of walls. `generate` must have filled the grid. */
export function collide(body, radius) {
  const point = new Float64Array(wasm.memory.buffer, pointAt, 2);
  point[0] = body.x / CELL;
  point[1] = body.z / CELL;
  wasm.collide(pointAt, 2, gridAt, cells, radius / CELL);
  body.x = point[0] * CELL;
  body.z = point[1] * CELL;
}

/** The loaded module and the current level's grid, for the minds in brain.js. */
export { wasm, gridAt, cells };
