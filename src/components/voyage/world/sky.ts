import * as THREE from "three";

import {
  starFragment,
  starVertex,
  streakFragment,
  streakVertex,
} from "./shaders";

const BOX = 110;

/** Deterministic random numbers, so the sky looks the same on every visit. */
export function randomizer(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/** Drifting stars that stretch into streaks while the visitor travels. */
export class Sky {
  readonly group = new THREE.Group();
  private readonly shared = {
    drift: { value: new THREE.Vector3() },
    eye: { value: new THREE.Vector3() },
    time: { value: 0 },
    travel: { value: new THREE.Vector3() },
    density: { value: 1 },
  };
  private readonly backdrop: THREE.Mesh;

  constructor(count: number, nebula: THREE.Texture) {
    const random = randomizer(41);
    const spots = Float32Array.from(
      { length: count * 3 },
      () => random() * BOX,
    );
    const seeds = Float32Array.from({ length: count }, () => random());

    const points = new THREE.BufferGeometry();
    points.setAttribute("position", new THREE.BufferAttribute(spots, 3));
    points.setAttribute("seed", new THREE.BufferAttribute(seeds, 1));

    const pairs = Math.floor(count / 7);
    const lineSpots = new Float32Array(pairs * 6);
    const tails = new Float32Array(pairs * 2);
    for (let i = 0; i < pairs; i++) {
      const spot = spots.subarray(i * 3, i * 3 + 3);
      lineSpots.set(spot, i * 6);
      lineSpots.set(spot, i * 6 + 3);
      tails[i * 2 + 1] = 1;
    }
    const lines = new THREE.BufferGeometry();
    lines.setAttribute("position", new THREE.BufferAttribute(lineSpots, 3));
    lines.setAttribute("tail", new THREE.BufferAttribute(tails, 1));

    const look = {
      uniforms: this.shared,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    };
    const stars = new THREE.Points(
      points,
      new THREE.ShaderMaterial({
        ...look,
        vertexShader: starVertex,
        fragmentShader: starFragment,
      }),
    );
    const streaks = new THREE.LineSegments(
      lines,
      new THREE.ShaderMaterial({
        ...look,
        vertexShader: streakVertex,
        fragmentShader: streakFragment,
      }),
    );
    this.backdrop = new THREE.Mesh(
      new THREE.SphereGeometry(900, 48, 24),
      new THREE.MeshBasicMaterial({
        map: nebula,
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
      }),
    );
    this.backdrop.renderOrder = -10;
    for (const item of [this.backdrop, stars, streaks]) {
      item.frustumCulled = false;
      this.group.add(item);
    }
  }

  setDensity(value: number) {
    this.shared.density.value = value;
  }

  update(time: number, camera: THREE.Vector3, travel: THREE.Vector3) {
    this.shared.time.value = time;
    this.shared.drift.value.set(time * 0.55, time * 0.12, time * 1.5);
    this.shared.eye.value.copy(camera);
    this.shared.travel.value.copy(travel);
    this.backdrop.position.copy(camera);
    this.backdrop.rotation.y = time * 0.004;
  }
}
