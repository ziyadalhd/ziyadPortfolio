import * as THREE from "three";

import { airFragment, planetFragment, planetVertex } from "./shaders";

export type PlanetLook = {
  radius: number;
  surface: THREE.Texture;
  glowMap?: THREE.Texture;
  glow?: number;
  shine?: number;
  ambient?: number;
  air: string;
  sun: THREE.Vector3;
  tilt?: number;
  /** Seconds per turn. */
  day?: number;
  /** Lit from behind, as at sunrise. */
  dawn?: boolean;
  thickness?: number;
};

/** One shape for every world, so arriving at the next has nothing to upload. */
const ball = new THREE.SphereGeometry(1, 128, 64);

const dark = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
dark.needsUpdate = true;

/** A textured world with its own sunlight, night lights and glowing air. */
export class Planet {
  readonly group = new THREE.Group();
  private readonly globe: THREE.Mesh;
  private spin = 0;
  private push = 0;

  constructor(private readonly look: PlanetLook) {
    const sun = look.sun.clone().normalize();
    const air = new THREE.Color(look.air);
    const thickness = look.thickness ?? 1.045;
    this.globe = new THREE.Mesh(
      ball,
      new THREE.ShaderMaterial({
        vertexShader: planetVertex,
        fragmentShader: planetFragment,
        uniforms: {
          surfaceMap: { value: look.surface },
          glowMap: { value: look.glowMap ?? dark },
          glow: { value: look.glow ?? 0 },
          shine: { value: look.shine ?? 0 },
          ambient: { value: look.ambient ?? 0.025 },
          sun: { value: sun },
          air: { value: look.dawn ? air.clone().multiplyScalar(0.12) : air },
        },
      }),
    );
    const shell = new THREE.Mesh(
      ball,
      new THREE.ShaderMaterial({
        vertexShader: planetVertex,
        fragmentShader: airFragment,
        uniforms: {
          edge: { value: Math.sqrt(1 - 1 / thickness ** 2) },
          sun: { value: sun },
          air: { value: air },
          dawn: { value: look.dawn ? 1 : 0 },
        },
        side: THREE.BackSide,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.globe.scale.setScalar(look.radius);
    shell.scale.setScalar(look.radius * thickness);
    this.group.rotation.z = look.tilt ?? 0.3;
    this.group.add(this.globe, shell);
  }

  /** Spin added by the visitor's hand; it keeps rolling, then settles. */
  nudge(amount: number) {
    this.push += amount;
  }

  update(delta: number, dwell: number) {
    const turn = (Math.PI * 2) / (this.look.day ?? 90);
    this.push *= Math.exp(-delta * 1.8);
    this.spin += delta * (turn + this.push);
    this.globe.rotation.y = this.spin + dwell * 0.7;
  }
}
