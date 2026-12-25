import * as THREE from "three";

import { halo } from "./dot";
import { EARTH_RADIUS } from "./journey";

const LATITUDE = THREE.MathUtils.degToRad(21.42);
const LONGITUDE = THREE.MathUtils.degToRad(39.83);
/** Makkah on the globe, before the globe turns. */
const PLACE = new THREE.Vector3(
  Math.cos(LATITUDE) * Math.cos(LONGITUDE),
  Math.sin(LATITUDE),
  -Math.cos(LATITUDE) * Math.sin(LONGITUDE),
);
const UP = new THREE.Vector3(0, 1, 0);

/** A light that rises from Makkah into space. */
export class Makkah {
  readonly group = new THREE.Group();
  private readonly beam: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private readonly spark: THREE.Sprite;
  private readonly glow: THREE.Sprite;

  constructor(dot: THREE.Texture) {
    this.beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.22, 1, 12, 1, true).translate(
        0,
        0.5,
        0,
      ),
      new THREE.ShaderMaterial({
        uniforms: { light: { value: 0 } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: /* glsl */ `
varying float vRise;
void main() {
  vRise = uv.y;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`,
        fragmentShader: /* glsl */ `
uniform float light;
varying float vRise;
void main() {
  gl_FragColor = vec4(vec3(1.0, 0.86, 0.6) * pow(1.0 - vRise, 1.3) * 1.6 * light, 1.0);
}`,
      }),
    );
    this.spark = halo(dot, "#fff1cf", 5);
    this.glow = halo(dot, "#ffb35a", 13);
    this.group.add(this.beam, this.spark, this.glow);
  }

  /** `light` grows from 0 to 1 as the visitor arrives. */
  update(
    globe: THREE.Object3D,
    center: THREE.Vector3,
    light: number,
    time: number,
  ) {
    this.group.visible = light > 0;
    if (!light) return;
    globe.updateWorldMatrix(true, false);
    this.group.position.copy(globe.localToWorld(PLACE.clone()));
    const out = this.group.position.clone().sub(center).normalize();
    this.group.position.addScaledVector(out, EARTH_RADIUS * 0.012);
    // Leaned upwards: straight out of the ground it would point at the visitor.
    out.x += 0.12;
    out.y += 1.1;
    this.beam.quaternion.setFromUnitVectors(UP, out.normalize());
    this.beam.scale.y = EARTH_RADIUS * 0.5 * light;
    this.beam.material.uniforms.light.value = light;
    const pulse = 0.9 + Math.sin(time * 1.4) * 0.1;
    this.spark.material.opacity = light;
    this.glow.material.opacity = light * 0.75 * pulse;
  }
}
