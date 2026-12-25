import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

/** Loads what lies in /public/space, ready to draw without a pause. */
export class Assets {
  private readonly models = new GLTFLoader();

  constructor(private readonly renderer: THREE.WebGLRenderer) {}

  model(name: string) {
    return this.models.loadAsync(`/space/${name}.glb`);
  }

  /** Decoded away from the main thread and uploaded before its first frame. */
  async texture(name: string, flip = true) {
    const loader = new THREE.ImageBitmapLoader();
    if (flip) loader.setOptions({ imageOrientation: "flipY" });
    const map = new THREE.Texture(
      await loader.loadAsync(`/space/${name}.webp`),
    );
    map.flipY = false;
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    map.needsUpdate = true;
    this.renderer.initTexture(map);
    return map;
  }
}
