import * as THREE from "three";

import { Earth, type EarthMaps } from "./earth";

/** The glass of the helmet, measured in the Blender model. */
export const VISOR = { width: 0.29, height: 0.184 };
/** Its middle, from the head's joint. */
const GLASS = new THREE.Matrix4().makeTranslation(0, 0.2, 0.205);

/** Where words lie on the glass, in the world. */
export const onVisor = (head: THREE.Object3D) =>
  head.matrixWorld.clone().multiply(GLASS);

function lamp(
  color: string,
  strength: number,
  place: number[],
  size: number[],
) {
  const light = new THREE.Mesh(
    new THREE.PlaneGeometry(size[0], size[1]),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(strength),
      side: THREE.DoubleSide,
    }),
  );
  light.position.fromArray(place);
  light.lookAt(0, 0, 0);
  return light;
}

/** What an astronaut facing home sees: the Earth below, and two lamps. */
export function homeReflection(
  renderer: THREE.WebGLRenderer,
  maps: EarthMaps,
): THREE.CubeTexture {
  const earth = new Earth(10, maps);
  earth.sun.set(0.35, 0.75, 0.6).normalize();
  // Under the chin and beyond: only its horizon crosses the glass.
  earth.group.position.set(0, -9.64, -4.47);
  earth.face(-45, 47);
  const view = new THREE.Scene();
  // A mirror swaps left and right; the Earth should still be recognised.
  view.scale.x = -1;
  view.add(
    earth.group,
    lamp("#ffe2c4", 1.4, [-4, 1.6, -5], [0.8, 4]),
    lamp("#cfe6ff", 1.4, [4, 1.6, -5], [0.8, 4]),
  );
  const mirror = new THREE.WebGLCubeRenderTarget(512, {
    type: THREE.HalfFloatType,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
  });
  new THREE.CubeCamera(0.1, 60, mirror).update(renderer, view);
  return mirror.texture;
}
