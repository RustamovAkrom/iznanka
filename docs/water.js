// Water that really mirrors the room, ripples where it is disturbed and darkens at a glance.
import * as THREE from 'three';

const RINGS = 12;

export function createWater(tint) {
  const target = new THREE.WebGLRenderTarget(512, 512, { type: THREE.HalfFloatType });
  const uniforms = {
    reflection: { value: target.texture },
    screen: { value: new THREE.Vector2(1, 1) },
    time: { value: 0 },
    tint: { value: new THREE.Color(tint) },
    height: { value: 0.1 },
    splashes: { value: Array.from({ length: RINGS }, () => new THREE.Vector3(0, 0, -100)) },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec3 vAt;
      void main() {
        vec4 p = vec4(position, 1.0);
        #ifdef USE_INSTANCING
          p = instanceMatrix * p;
        #endif
        p = modelMatrix * p;
        vAt = p.xyz;
        gl_Position = projectionMatrix * viewMatrix * p;
      }`,
    fragmentShader: `uniform sampler2D reflection; uniform vec2 screen; uniform float time; uniform vec3 tint;
      uniform vec3 splashes[${RINGS}]; varying vec3 vAt;
      void main() {
        vec2 slope = vec2(sin(vAt.x * 2.3 + time * 1.4) + sin((vAt.x + vAt.z) * 3.7 - time * 1.9),
                          cos(vAt.z * 2.7 + time * 1.1) + cos((vAt.x - vAt.z) * 4.1 + time * 1.6)) * 0.16;
        float crest = 0.0;
        for (int i = 0; i < ${RINGS}; i++) {
          float age = time - splashes[i].z;
          if (age < 0.0 || age > 3.0) continue;
          vec2 off = vAt.xz - splashes[i].xy;
          float d = length(off);
          float wave = sin((d - age * 1.6) * 16.0) * exp(-abs(d - age * 1.6) * 3.5) * (1.0 - age / 3.0);
          slope += off / (d + 0.01) * wave * 1.6;
          crest += max(wave, 0.0);
        }
        vec3 eye = normalize(cameraPosition - vAt);
        float fresnel = 0.12 + 0.88 * pow(1.0 - clamp(eye.y, 0.0, 1.0), 3.0);
        vec2 uv = gl_FragCoord.xy / screen;
        vec3 mirrored = texture2D(reflection, clamp(vec2(uv.x, 1.0 - uv.y) + slope * 0.018, 0.001, 0.999)).rgb;
        vec3 color = mix(tint * 0.18, mirrored, clamp(fresnel + 0.2, 0.0, 1.0)) + crest * 0.06;
        gl_FragColor = vec4(color, clamp(0.55 + fresnel * 0.4, 0.0, 0.95));
      }`,
  });

  const mirror = new THREE.PerspectiveCamera();
  const look = new THREE.Vector3();
  const size = new THREE.Vector2();
  let next = 0;

  return {
    material,
    /** A new ring starting at (x, z). */
    splash(x, z) {
      uniforms.splashes.value[next].set(x, z, uniforms.time.value);
      next = (next + 1) % RINGS;
    },
    /** Draws the upside-down view; call just before the main pass. `surfaces` are hidden meanwhile. */
    reflect(renderer, scene, camera, surfaces, time) {
      uniforms.time.value = time;
      renderer.getDrawingBufferSize(size);
      uniforms.screen.value.copy(size);
      const w = Math.max(2, Math.round(size.x / 2));
      const h = Math.max(2, Math.round(size.y / 2));
      if (target.width !== w || target.height !== h) target.setSize(w, h);
      const level = uniforms.height.value;
      camera.getWorldDirection(look);
      mirror.position.set(camera.position.x, 2 * level - camera.position.y, camera.position.z);
      mirror.up.set(0, 1, 0);
      mirror.lookAt(mirror.position.x + look.x, mirror.position.y - look.y, mirror.position.z + look.z);
      // Seen from below the surface; the shader samples this view upside down.
      mirror.fov = camera.fov;
      mirror.aspect = camera.aspect;
      mirror.near = camera.near;
      mirror.far = camera.far;
      mirror.updateProjectionMatrix();
      surfaces.forEach((s) => { s.visible = false; });
      const shadows = renderer.shadowMap.autoUpdate;
      renderer.shadowMap.autoUpdate = false;
      renderer.setRenderTarget(target);
      renderer.render(scene, mirror);
      renderer.setRenderTarget(null);
      renderer.shadowMap.autoUpdate = shadows;
      surfaces.forEach((s) => { s.visible = true; });
    },
    dispose() { target.dispose(); material.dispose(); },
  };
}
