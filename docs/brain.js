// The page's side of brain.blood: handles to the minds and the two number buffers.
import { wasm, gridAt, cells } from './core.js';

const PACK_OUT = 57;
const FEAR_OUT = 22;
const inAt = wasm.blood_alloc(16 * 8, 16) >>> 0;
const packAt = wasm.blood_alloc(PACK_OUT * 8, 16) >>> 0;
const fearAt = wasm.blood_alloc(FEAR_OUT * 8, 16) >>> 0;

// Views are made afresh: the memory may have grown since the last call.
const view = (at, length) => new Float64Array(wasm.memory.buffer, at, length);
const put = (values) => { view(inAt, values.length).set(values); return values.length; };
const seed = () => (Math.random() * 0xffffffff) >>> 0;

export function hunters(start) {
  const handle = wasm.hunt_new(gridAt, cells, seed(), start.x, start.z);
  return {
    /** Numbers in: dt, x, z, pace, crouching, hiding, torch. */
    step(seen) {
      const length = put(seen);
      wasm.hunt_step(handle, gridAt, cells, inAt, length, packAt, PACK_OUT);
      return view(packAt, PACK_OUT);
    },
    noise(x, z, radius) { wasm.hunt_noise(handle, x, z, radius); },
    nudge(x, z) { wasm.hunt_nudge(handle, x, z); },
    retreat() { wasm.hunt_retreat(handle, gridAt, cells); },
    free() { wasm.hunt_free(handle); },
  };
}

export function director(level) {
  const handle = wasm.fear_new(seed(), level);
  return {
    /** Numbers in: dt, x, z, yaw, sanity, exhausted, hunted, forest, dimmable, calm. */
    step(seen) {
      const length = put(seen);
      wasm.fear_step(handle, gridAt, cells, inAt, length, fearAt, FEAR_OUT);
      return view(fearAt, FEAR_OUT);
    },
    relax() { wasm.fear_relax(handle); },
    free() { wasm.fear_free(handle); },
  };
}
