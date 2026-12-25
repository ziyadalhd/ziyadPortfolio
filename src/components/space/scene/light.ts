import * as THREE from "three";

const { clamp, lerp, smoothstep } = THREE.MathUtils;

/** At the Earth, the station, under its lamps, among the planets, at the end. */
const SUN = [
  { from: [-6, 3, -1], power: 5 },
  { from: [6, 6, 5], power: 3.4 },
  { from: [1, 6, 3], power: 1.5 },
  { from: [0, 3.4, 5], power: 3.4 },
  { from: [5, 3.6, 4], power: 3.4 },
];
const AIR = [
  { from: [-5, -1, -2], power: 0.8 },
  { from: [-2, -6, 1], power: 1.3 },
  { from: [0, 0.5, -6], power: 1.6 },
  { from: [0, 1, -6], power: 1.2 },
  { from: [-4, -1, -3], power: 1.2 },
];
const ROOM = [0.07, 0.22, 0.6, 0.5, 0.45];

/** Lights the solid parts: the astronaut, the station and what orbits planets. */
export class SunLight {
  readonly group = new THREE.Group();
  private readonly sun = new THREE.DirectionalLight("#ffe9d2");
  private readonly air = new THREE.DirectionalLight("#4b9dff");

  constructor() {
    this.group.add(this.sun, this.air);
  }

  /** The corridor, the project orbit and the end have their own up and down. */
  update(
    scene: THREE.Scene,
    progress: number,
    corridor: THREE.Matrix4,
    orbit: THREE.Matrix4,
    view: THREE.Matrix4,
  ) {
    const stage = clamp(Math.ceil(progress) - 2, 0, 3);
    const t = smoothstep(progress, stage + 1.1, stage + 1.9);
    const frames = [null, null, corridor, orbit, view];
    const at = (stops: typeof SUN, i: number) => {
      const from = new THREE.Vector3().fromArray(stops[i].from);
      const frame = frames[i];
      return frame ? from.transformDirection(frame).multiplyScalar(6) : from;
    };
    for (const [lamp, stops] of [
      [this.sun, SUN],
      [this.air, AIR],
    ] as const) {
      lamp.position.copy(at(stops, stage).lerp(at(stops, stage + 1), t));
      lamp.intensity = lerp(stops[stage].power, stops[stage + 1].power, t);
    }
    scene.environmentIntensity = lerp(ROOM[stage], ROOM[stage + 1], t);
  }
}
