import * as THREE from "three";

const { lerp, smoothstep } = THREE.MathUtils;

/** At the Earth, at the station, and under the lamps of its corridor. */
const SUN = [
  { from: [-6, 3, -1], power: 5 },
  { from: [6, 6, 5], power: 3.4 },
  { from: [1, 6, 3], power: 1.5 },
];
const AIR = [
  { from: [-5, -1, -2], power: 0.8 },
  { from: [-2, -6, 1], power: 1.3 },
  { from: [0, 0.5, -6], power: 1.6 },
];
const ROOM = [0.07, 0.22, 0.6];

/** Lights the solid parts: the astronaut and the station's hull. */
export class SunLight {
  readonly group = new THREE.Group();
  private readonly sun = new THREE.DirectionalLight("#ffe9d2");
  private readonly air = new THREE.DirectionalLight("#4b9dff");

  constructor() {
    this.group.add(this.sun, this.air);
  }

  update(scene: THREE.Scene, progress: number, corridor: THREE.Matrix4) {
    const stage = progress < 2 ? 0 : 1;
    const t = smoothstep(progress, stage + 1.1, stage + 1.9);
    for (const [lamp, stops] of [
      [this.sun, SUN],
      [this.air, AIR],
    ] as const) {
      const [a, b] = [stops[stage], stops[stage + 1]];
      const to = new THREE.Vector3().fromArray(b.from);
      // The last stop is lit by the corridor, which has its own up and down.
      if (stage) to.transformDirection(corridor).multiplyScalar(6);
      lamp.position.fromArray(a.from).lerp(to, t);
      lamp.intensity = lerp(a.power, b.power, t);
    }
    scene.environmentIntensity = lerp(ROOM[stage], ROOM[stage + 1], t);
  }
}
