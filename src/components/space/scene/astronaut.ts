import * as THREE from "three";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";

import { halo } from "./dot";
import { onVisor } from "./visor";

/** Spots measured in the Blender model. */
const NOZZLES = [-0.1, 0.1].map((x) => new THREE.Vector3(x, 1.03, -0.25));
const LAMPS: [part: string, spot: number[], color: string, size: number][] = [
  ["Body", [-0.03, 0.4, 0.26], "#38b6ff", 0.42],
  ["Head", [-0.153, 0.314, 0.15], "#ff8a2a", 0.3],
  ["Head", [0.153, 0.314, 0.15], "#ff8a2a", 0.3],
];
const SIZE = 0.62;
const GLOW = 0.75;
const { lerp } = THREE.MathUtils;

export type Flight = {
  place: THREE.Vector3;
  /** Lean, turn and roll, within `frame` if there is one. */
  turn: number[];
  thrust: number;
  frame?: THREE.Quaternion;
  size?: number;
  /** Looking at the visitor: 0 to 1. */
  facing?: number;
};

type Glass = THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;

/** The traveller who flies ahead of the visitor. */
export class Astronaut {
  readonly group = new THREE.Group();
  private readonly parts: Record<string, THREE.Object3D> = {};
  private readonly flames: THREE.Object3D[] = [];
  /** The glass as seen from afar, and the one that mirrors the Earth. */
  private readonly visor: Glass;
  private readonly mirror: THREE.Mesh<
    THREE.BufferGeometry,
    THREE.MeshBasicMaterial
  >;
  /** The glow on the chest, then its lights: they would blind a visitor who is close. */
  private readonly glow: THREE.SpriteMaterial;
  private readonly chest: THREE.MeshStandardMaterial[] = [];

  constructor(model: GLTF, dot: THREE.Texture, home: THREE.CubeTexture) {
    let visor: Glass;
    model.scene.traverse((part) => {
      this.parts[part.name] = part;
      const { material } = part as Glass;
      if (material?.name === "Visor") visor = part as Glass;
      if (material?.name === "Cyan light") this.chest.push(material);
      // After the station's hatch, which clears what is behind it.
      part.renderOrder = 5;
    });
    this.visor = visor!;
    this.mirror = new THREE.Mesh(
      this.visor.geometry,
      new THREE.MeshBasicMaterial({
        envMap: home,
        color: "#b4b4b4",
        side: THREE.DoubleSide,
      }),
    );
    this.mirror.renderOrder = 5;
    this.visor.add(this.mirror);
    // Turn around the waist rather than the feet.
    model.scene.position.y = -1;
    this.group.add(model.scene);
    this.group.visible = false;

    const lamps = LAMPS.map(([part, spot, color, size]) => {
      const lamp = halo(dot, color, size);
      lamp.material.opacity = GLOW;
      lamp.position.fromArray(spot);
      this.parts[part].add(lamp);
      return lamp.material;
    });
    this.glow = lamps[0];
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

  /** Where words lie on the visor. */
  get face() {
    return onVisor(this.parts.Head);
  }

  update(time: number, now: Flight | null) {
    this.group.visible = Boolean(now);
    if (!now) return;
    const { place, turn, thrust, frame, size = SIZE, facing = 0 } = now;
    this.group.scale.setScalar(size);
    this.group.position.copy(place);
    this.group.position.y +=
      ((Math.sin(time * 0.75) * 0.03 * size) / SIZE) * (1 - 0.6 * facing);
    // Up close, the words on the visor must hold almost still.
    const drift = 1 - 0.75 * facing;
    this.group.rotation.set(
      turn[0] + Math.sin(time * 0.5) * 0.02 * drift,
      turn[1],
      turn[2] + Math.sin(time * 0.45) * 0.03 * drift,
      "YXZ",
    );
    if (frame) this.group.quaternion.premultiply(frame);
    this.visor.material.visible = !facing;
    this.mirror.visible = facing > 0;
    if (frame) this.mirror.material.envMapRotation.setFromQuaternion(frame);
    for (const light of this.chest)
      light.emissiveIntensity = lerp(6, 0.9, facing);
    this.glow.opacity = lerp(GLOW, 0.15, facing);
    const { Head, LegLeft, LegRight, ArmRight } = this.parts;
    Head.rotation.x = -0.45 * (1 - facing);
    ArmRight.rotation.x = 0.5;
    LegLeft.rotation.x = 0.42 + Math.sin(time * 0.55) * 0.07;
    LegRight.rotation.x = 0.18 + Math.sin(time * 0.55 + 2) * 0.07;
    for (const flame of this.flames)
      flame.scale.set(1, thrust * (1 + Math.sin(time * 41) * 0.12), 1);
    this.group.updateMatrixWorld();
  }
}
