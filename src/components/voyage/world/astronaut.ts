import * as THREE from "three";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";

import { stops } from "../stops";
import { Hologram } from "./hologram";

/** Palm emitter and pack nozzles, measured in the Blender model. */
const EMITTER = new THREE.Vector3(0.2445, 1.24, 0.356);
const NOZZLES = [-0.1, 0.1].map((x) => new THREE.Vector3(x, 1.03, -0.25));

const mix = THREE.MathUtils.lerp;

/** The guide: idles at every stop, then turns and flies to the next one. */
export class Astronaut {
  readonly group = new THREE.Group();
  private readonly body = new THREE.Group();
  private readonly parts: Record<string, THREE.Object3D> = {};
  private readonly flames: THREE.Mesh[] = [];
  private readonly hologram: Hologram;

  constructor(
    model: GLTF,
    names: string[],
    private readonly side: number,
  ) {
    model.scene.traverse((part) => {
      this.parts[part.name] = part;
    });
    this.body.add(model.scene);
    // Turn around the waist rather than the feet.
    model.scene.position.y = -1;
    this.body.position.y = 1;

    this.hologram = new Hologram(names, side < 0);
    this.hologram.group.position.copy(EMITTER);
    model.scene.add(this.hologram.group);

    const flame = new THREE.ConeGeometry(0.045, 0.5, 20, 1, true);
    flame.translate(0, -0.25, 0);
    flame.rotateX(Math.PI);
    flame.translate(0, -0.5, 0);
    for (const nozzle of NOZZLES) {
      const mesh = new THREE.Mesh(
        flame,
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(1.4, 2.6, 4),
          transparent: true,
          opacity: 0.55,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      );
      mesh.position.copy(nozzle);
      this.flames.push(mesh);
      model.scene.add(mesh);
    }
    this.group.add(this.body);
  }

  /** `fly` runs 0 → 1 → 0 between two stops. */
  update(
    time: number,
    progress: number,
    fly: number,
    aspect: number,
    pointer: THREE.Vector2,
  ) {
    const from = Math.min(Math.floor(progress), stops.length - 1);
    const to = Math.min(from + 1, stops.length - 1);
    const part = progress - from;
    const a = stops[from].pose;
    const b = stops[to].pose;
    const tall = aspect < 0.8;
    const narrow = tall ? 0.34 : Math.min(1, aspect / 1.6);
    const back = tall ? 1.32 : 1;
    const x = mix(a.x, b.x, part) * this.side * narrow;
    const calm = 1 - fly;

    this.group.position.set(
      x + Math.sin(time * 0.43) * 0.05 + fly * 0.5 * this.side,
      mix(a.y, b.y, part) * (tall ? 0.94 : 1) +
        Math.sin(time * 0.8) * 0.045 +
        fly * 0.7,
      mix(a.z, b.z, part) * back - fly * 1.3,
    );
    const turn = mix(a.turn, b.turn, part) * this.side;
    this.body.rotation.set(
      mix(a.lean, b.lean, part) + Math.sin(time * 0.6) * 0.02 + fly * 1.12,
      turn * calm + fly * Math.PI * this.side + pointer.x * 0.1 * calm,
      Math.sin(time * 0.5) * 0.03 - fly * 0.16 * this.side,
      "YXZ",
    );

    const { Head, ArmLeft, ArmRight, LegLeft, LegRight } = this.parts;
    Head.rotation.set(
      -pointer.y * 0.14 * calm - fly * 0.5,
      (pointer.x * 0.32 + Math.sin(time * 0.37) * 0.1) * calm,
      0,
    );
    ArmLeft.rotation.x = Math.sin(time * 0.8 + 1) * 0.02;
    ArmRight.rotation.set(
      Math.sin(time * 0.7) * 0.07 + fly * 0.5,
      0,
      Math.sin(time * 0.55) * 0.06,
    );
    LegLeft.rotation.x = Math.sin(time * 0.62) * 0.06 + fly * 0.35;
    LegRight.rotation.x = Math.sin(time * 0.62 + 2) * 0.07 - fly * 0.05;

    this.hologram.group.visible = fly < 0.6;
    this.hologram.group.scale.setScalar(Math.max(0.001, 1 - fly * 1.6));
    this.hologram.update(time, progress, 0.12 - turn * calm * 0.75);
    for (const flame of this.flames) {
      const thrust = 0.05 + fly * (0.9 + Math.random() * 0.4);
      flame.scale.set(0.6 + fly * 0.6, thrust, 0.6 + fly * 0.6);
      flame.visible = fly > 0.04;
    }
  }
}
