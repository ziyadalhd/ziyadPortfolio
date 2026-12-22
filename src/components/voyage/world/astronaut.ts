import * as THREE from "three";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";

import { stops } from "../stops";
import { Hologram } from "./hologram";
import { softDot } from "./scenery";

/** Spots measured in the Blender model. */
const EMITTER = new THREE.Vector3(0.2445, 1.25, 0.356);
const NOZZLES = [-0.1, 0.1].map((x) => new THREE.Vector3(x, 1.03, -0.25));
const CYAN = "#38b6ff";
const AMBER = "#ff8a2a";
const LAMPS: [part: string, spot: number[], color: string, size: number][] = [
  ["Body", [-0.03, 0.4, 0.26], CYAN, 0.42],
  ["Head", [-0.153, 0.314, 0.15], AMBER, 0.3],
  ["Head", [0.153, 0.314, 0.15], AMBER, 0.3],
];

const { lerp: mix, clamp, damp, smoothstep } = THREE.MathUtils;
const LAST = stops.length - 1;

/** The guide: floats at every stop, watches the visitor, and flies between them. */
export class Astronaut {
  readonly group = new THREE.Group();
  private readonly body = new THREE.Group();
  private readonly parts: Record<string, THREE.Object3D> = {};
  private readonly flames: THREE.Object3D[] = [];
  private readonly hologram: Hologram;
  private readonly head = new THREE.Vector3();
  private readonly gaze = new THREE.Vector2();

  constructor(
    model: GLTF,
    private readonly side: number,
  ) {
    model.scene.traverse((part) => {
      this.parts[part.name] = part;
    });
    this.body.add(model.scene);
    // Turn around the waist rather than the feet.
    model.scene.position.y = -1;
    this.body.position.y = 1;

    const dot = softDot();
    const halo = (color: string, opacity: number) =>
      new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: dot,
          color,
          opacity,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          toneMapped: false,
        }),
      );
    for (const [part, spot, color, size] of LAMPS) {
      const lamp = halo(color, 0.75);
      lamp.position.fromArray(spot);
      lamp.scale.setScalar(size);
      this.parts[part].add(lamp);
    }
    this.hologram = new Hologram(dot);
    this.hologram.group.position.copy(EMITTER);
    model.scene.add(this.hologram.group);

    const cone = new THREE.ConeGeometry(0.045, 0.6, 18, 1, true);
    cone.rotateX(Math.PI).translate(0, -0.3, 0);
    for (const nozzle of NOZZLES) {
      const flame = new THREE.Group();
      flame.add(
        new THREE.Mesh(
          cone,
          new THREE.MeshBasicMaterial({
            color: new THREE.Color(1.2, 2.4, 4),
            transparent: true,
            opacity: 0.6,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          }),
        ),
      );
      const heat = halo("#4aa8ff", 0.9);
      heat.scale.setScalar(0.5);
      heat.position.y = -0.06;
      flame.add(heat);
      flame.position.copy(nozzle);
      this.flames.push(flame);
      model.scene.add(flame);
    }
    this.group.add(this.body);
  }

  /** `fly` runs 0 → 1 → 0 between two stops; `pointer` is null when nobody points. */
  update(
    time: number,
    delta: number,
    progress: number,
    dwell: number,
    fly: number,
    centre: number,
    camera: THREE.PerspectiveCamera,
    pointer: THREE.Vector2 | null,
  ) {
    const from = Math.min(Math.floor(progress), stops.length - 1);
    const to = Math.min(from + 1, stops.length - 1);
    const part = progress - from;
    const a = stops[from].pose;
    const b = stops[to].pose;
    const tall = camera.aspect < 0.8;
    const narrow = tall ? 0.34 : Math.min(1, camera.aspect / 1.6);
    const back = tall ? mix(1.3, 0.86, centre) : 1;
    const calm = 1 - fly;

    this.group.position.set(
      mix(a.x, b.x, part) * this.side * narrow * calm +
        Math.sin(time * 0.4) * 0.03,
      mix(a.y, b.y, part) * calm + fly * 0.55 + Math.sin(time * 0.75) * 0.04,
      // Flying, the astronaut pulls far ahead before the camera catches up.
      mix(a.z, b.z, part) * back - fly * 2.6,
    );
    const away = this.away(from, part, dwell);
    const turn = mix(mix(a.turn, b.turn, part), Math.PI, away) * this.side;
    this.body.rotation.set(
      mix(a.lean, b.lean, part) + Math.sin(time * 0.5) * 0.015 + fly * 0.62,
      turn,
      Math.sin(time * 0.45) * 0.025 - fly * 0.16 * this.side,
      "YXZ",
    );

    // Only the head follows the visitor; the body keeps its pose.
    this.watch(delta, camera, pointer);
    const { Head, LegLeft, LegRight, ArmRight } = this.parts;
    Head.rotation.set(
      -this.gaze.y * calm -
        fly * 0.5 +
        mix(a.nod ?? 0, b.nod ?? 0, part) * calm,
      clamp(this.gaze.x - turn * 0.8, -0.8, 0.8) * calm * (1 - away),
      0,
      "YXZ",
    );
    ArmRight.rotation.x = fly * 0.5;
    LegLeft.rotation.x = 0.16 + Math.sin(time * 0.55) * 0.04 + fly * 0.2;
    LegRight.rotation.x = -0.06 + Math.sin(time * 0.55 + 2) * 0.05;

    const near = stops[Math.round(progress)];
    this.hologram.update(time, delta, calm, near.color);
    for (const flame of this.flames) {
      flame.scale.set(1, 0.1 + fly * (1 + Math.sin(time * 41) * 0.12), 1);
      flame.visible = fly > 0.04;
    }
  }

  /** 1 while facing the world ahead, 0 once turned round to the visitor. */
  private away(from: number, part: number, dwell: number) {
    if (from === 0) return part;
    const leaving = from === LAST ? 0 : smoothstep(dwell, 0.28, 0.5);
    const facing = smoothstep(dwell, -0.44, -0.14) * (1 - leaving);
    const between = smoothstep(Math.min(part, 1 - part), 0.01, 0.08);
    return Math.max(1 - facing, between);
  }

  private watch(
    delta: number,
    camera: THREE.PerspectiveCamera,
    pointer: THREE.Vector2 | null,
  ) {
    let x = 0;
    let y = 0;
    if (pointer) {
      this.parts.Head.getWorldPosition(this.head).project(camera);
      x = Math.atan((pointer.x - this.head.x) * camera.aspect) * 0.6;
      y = clamp((pointer.y - this.head.y) * 0.3, -0.3, 0.2);
    }
    this.gaze.x = damp(this.gaze.x, x, 2.6, delta);
    this.gaze.y = damp(this.gaze.y, y, 2.6, delta);
  }
}
