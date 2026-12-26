import * as THREE from "three";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";

import { halo } from "./dot";

/** Spots measured in the Blender model. */
const NOZZLES = [-0.1, 0.1].map((x) => new THREE.Vector3(x, 1.03, -0.25));
const LAMPS: [part: string, spot: number[], color: string, size: number][] = [
  ["Body", [-0.03, 0.4, 0.26], "#38b6ff", 0.42],
  ["Head", [-0.153, 0.314, 0.15], "#ff8a2a", 0.3],
  ["Head", [0.153, 0.314, 0.15], "#ff8a2a", 0.3],
];
const SIZE = 0.62;

export type Flight = {
  place: THREE.Vector3;
  /** Lean, turn and roll, within `frame` if there is one. */
  turn: number[];
  thrust: number;
  frame?: THREE.Quaternion;
  size?: number;
};

/** The traveller who flies ahead of the visitor. */
export class Astronaut {
  readonly group = new THREE.Group();
  private readonly parts: Record<string, THREE.Object3D> = {};
  private readonly flames: THREE.Object3D[] = [];

  constructor(model: GLTF, dot: THREE.Texture) {
    model.scene.traverse((part) => {
      this.parts[part.name] = part;
      // After the station's hatch, which clears what is behind it.
      part.renderOrder = 5;
    });
    // Turn around the waist rather than the feet.
    model.scene.position.y = -1;
    this.group.add(model.scene);
    this.group.visible = false;

    for (const [part, spot, color, size] of LAMPS) {
      const lamp = halo(dot, color, size);
      lamp.material.opacity = 0.75;
      lamp.position.fromArray(spot);
      this.parts[part].add(lamp);
    }
    const cone = new THREE.ConeGeometry(0.045, 0.6, 18, 1, true);
    cone.rotateX(Math.PI).translate(0, -0.3, 0);
    const fire = new THREE.MeshBasicMaterial({
      color: new THREE.Color(1.2, 2.4, 4),
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    for (const nozzle of NOZZLES) {
      const flame = new THREE.Group();
      const heat = halo(dot, "#4aa8ff", 0.5);
      heat.position.y = -0.06;
      flame.add(new THREE.Mesh(cone, fire), heat);
      flame.position.copy(nozzle);
      this.flames.push(flame);
      model.scene.add(flame);
    }
  }

  update(time: number, now: Flight | null) {
    this.group.visible = Boolean(now);
    if (!now) return;
    const { place, turn, thrust, frame, size = SIZE } = now;
    this.group.scale.setScalar(size);
    this.group.position.copy(place);
    this.group.position.y += (Math.sin(time * 0.75) * 0.03 * size) / SIZE;
    this.group.rotation.set(
      turn[0] + Math.sin(time * 0.5) * 0.02,
      turn[1],
      turn[2] + Math.sin(time * 0.45) * 0.03,
      "YXZ",
    );
    if (frame) this.group.quaternion.premultiply(frame);
    const { Head, LegLeft, LegRight, ArmRight } = this.parts;
    Head.rotation.x = -0.45;
    ArmRight.rotation.x = 0.5;
    LegLeft.rotation.x = 0.42 + Math.sin(time * 0.55) * 0.07;
    LegRight.rotation.x = 0.18 + Math.sin(time * 0.55 + 2) * 0.07;
    for (const flame of this.flames)
      flame.scale.set(1, thrust * (1 + Math.sin(time * 41) * 0.12), 1);
  }
}
