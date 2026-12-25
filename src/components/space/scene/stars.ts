import * as THREE from "three";

import { randomizer } from "./random";

const BOX = 110;
const { damp } = THREE.MathUtils;

const vertexShader = /* glsl */ `
const float SIZE = ${BOX}.0;
attribute float seed;
uniform float time;
uniform float density;
uniform vec3 eye;
uniform vec4 words;
uniform float hush;
varying float vLight;
varying float vSeed;
void main() {
  vec3 at = position;
  // Now and then one star in thirty glides sideways, then rests again.
  float beat = time / (16.0 + fract(seed * 57.0) * 20.0) + fract(seed * 91.0);
  float glide = floor(beat) + smoothstep(0.45, 1.0, fract(beat));
  float roams = step(0.967, fract(seed * 23.0));
  at.x += roams * sign(fract(seed * 41.0) - 0.5) * glide * 5.0;
  // The box wraps around the visitor, so the stars never run out.
  at = mod(at - eye + SIZE * 0.5, SIZE) - SIZE * 0.5 + eye;
  vec4 spot = modelViewMatrix * vec4(at, 1.0);
  float away = -spot.z;
  float twinkle = 0.72 + 0.28 * sin(time * (0.6 + seed * 2.4) + seed * 90.0);
  vLight = twinkle * smoothstep(2.0, 9.0, away) * (1.0 - smoothstep(42.0, 55.0, away));
  vSeed = seed;
  gl_PointSize = clamp((1.0 + pow(seed, 9.0) * 4.0) * 38.0 / away, 1.8, 5.0) * density;
  gl_Position = projectionMatrix * spot;
  // None behind words: near Arabic letters they read as extra dots.
  vec2 aside = abs(gl_Position.xy / gl_Position.w - words.xy) / words.zw;
  vLight *= 1.0 - hush * (1.0 - smoothstep(0.9, 1.15, max(aside.x, aside.y)));
}`;

const fragmentShader = /* glsl */ `
varying float vLight;
varying float vSeed;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float shape = pow(max(1.0 - d, 0.0), 1.4) + smoothstep(0.42, 0.2, d);
  vec3 color = mix(vec3(0.72, 0.84, 1.0), vec3(1.0, 0.85, 0.7), fract(vSeed * 13.0));
  gl_FragColor = vec4(color * shape * vLight * (1.1 + pow(vSeed, 6.0) * 2.0), 1.0);
}`;

/** Small, quiet stars on pure black; a few of them wander. */
export class Stars {
  readonly points: THREE.Points;
  private readonly uniforms = {
    time: { value: 0 },
    density: { value: 1 },
    eye: { value: new THREE.Vector3() },
    words: { value: new THREE.Vector4(0, 0, 1, 1) },
    hush: { value: 0 },
  };

  constructor(count: number) {
    const random = randomizer(41);
    const spots = Float32Array.from(
      { length: count * 3 },
      () => (random() - 0.5) * BOX,
    );
    const seeds = Float32Array.from({ length: count }, () => random());
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(spots, 3));
    geometry.setAttribute("seed", new THREE.BufferAttribute(seeds, 1));
    this.points = new THREE.Points(
      geometry,
      new THREE.ShaderMaterial({
        uniforms: this.uniforms,
        vertexShader,
        fragmentShader,
        blending: THREE.AdditiveBlending,
        depthTest: false,
        depthWrite: false,
      }),
    );
    // Drawn first, so every world covers the stars behind it.
    this.points.renderOrder = -1;
    this.points.frustumCulled = false;
    this.points.matrixAutoUpdate = false;
  }

  setDensity(ratio: number) {
    this.uniforms.density.value = ratio * 1.17;
  }

  update(time: number, eye: THREE.Vector3) {
    this.uniforms.time.value = time;
    this.uniforms.eye.value
      .copy(eye)
      .applyMatrix4(this.points.matrixWorld.clone().invert());
  }

  /** Fade out behind words: the middle and half the size of their place. */
  quiet(words: THREE.Vector4 | null, delta: number) {
    const { hush, words: place } = this.uniforms;
    const goal = Number(words !== null);
    if (words) place.value.copy(words);
    hush.value = delta ? damp(hush.value, goal, 5, delta) : goal;
  }

  /** The visitor is set down elsewhere, and the sky comes along unchanged. */
  carry(move: THREE.Matrix4) {
    this.points.matrix.premultiply(move);
    this.points.updateMatrixWorld(true);
  }
}
