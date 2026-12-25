import * as THREE from "three";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";

import { corridorAt, HATCH, stationAt } from "./boarding";
import { farStation } from "./signal";

/**
 * The hatch, drawn twice: first to mark the pixels where it is in sight, then
 * to push those far away. The corridor shows there, although the hull is in
 * the way.
 */
function opening() {
  const shape = new THREE.CircleGeometry(0.16, 48);
  const mark = new THREE.MeshBasicMaterial({
    colorWrite: false,
    depthWrite: false,
    stencilWrite: true,
    stencilRef: 1,
    stencilZPass: THREE.ReplaceStencilOp,
  });
  const clear = new THREE.ShaderMaterial({
    vertexShader: /* glsl */ `
void main() {
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`,
    fragmentShader: /* glsl */ `
void main() {
  gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
  gl_FragDepth = 1.0;
}`,
    depthFunc: THREE.AlwaysDepth,
    stencilWrite: true,
    stencilRef: 1,
    stencilFunc: THREE.EqualStencilFunc,
  });
  return [mark, clear].map((material, i) => {
    const disc = new THREE.Mesh(shape, material);
    disc.position.copy(HATCH);
    disc.position.z += 0.005;
    disc.renderOrder = 1 + i;
    return disc;
  });
}

const meshes = (model: GLTF) => {
  const found: THREE.Mesh[] = [];
  model.scene.traverse((item) => {
    if (item instanceof THREE.Mesh) found.push(item);
  });
  return found;
};

const place = (part: THREE.Object3D, frame: THREE.Matrix4) =>
  frame.decompose(part.position, part.quaternion, part.scale);

/** The Experience Station: its hull outside, and the corridor within. */
export class Station {
  readonly hull = new THREE.Group();
  readonly corridor = new THREE.Group();
  private readonly walls: THREE.MeshBasicMaterial;
  private readonly hatch = opening();

  constructor(hull: GLTF, corridor: GLTF, light: THREE.Texture) {
    for (const { material } of meshes(hull)) {
      const paint = material as THREE.MeshStandardMaterial;
      paint.vertexColors = true;
      paint.side = THREE.DoubleSide;
    }
    this.hull.add(hull.scene, ...this.hatch);
    // The light is baked into the picture, already toned.
    this.walls = new THREE.MeshBasicMaterial({
      map: light,
      toneMapped: false,
      stencilWrite: true,
      stencilRef: 1,
      stencilFunc: THREE.EqualStencilFunc,
    });
    for (const mesh of meshes(corridor)) {
      mesh.material = this.walls;
      mesh.renderOrder = 3;
    }
    this.corridor.add(corridor.scene);
  }

  update(progress: number, aspect: number, inside: boolean) {
    // At the end it is seen once more, whole and closed.
    const far = progress > 4;
    this.hull.visible = far || (progress > 1 && progress <= 3 && !inside);
    for (const disc of this.hatch) disc.visible = !far;
    this.corridor.visible = progress > 2 && (inside || progress <= 3);
    this.walls.stencilWrite = !inside;
    place(
      this.hull,
      far
        ? farStation(progress, aspect)
        : stationAt(Math.min(progress, 2), aspect),
    );
    place(this.corridor, corridorAt(aspect));
  }
}
