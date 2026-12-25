import * as THREE from "three";

import { airShell, vertexShader } from "./air";

const groundShader = /* glsl */ `
uniform sampler2D surfaceMap;
uniform sampler2D glowMap;
uniform float glow;
uniform float shine;
uniform vec3 sun;
uniform vec3 air;
uniform float dim;
varying vec2 vUv;
varying vec3 vNormalWorld;
varying vec3 vSpot;

float tone(vec2 at) { return dot(texture2D(surfaceMap, at).rgb, vec3(0.33)); }

void main() {
  vec3 normal = normalize(vNormalWorld);
  vec3 view = normalize(cameraPosition - vSpot);
  vec3 color = texture2D(surfaceMap, vUv).rgb;
  // Push the painted colours, so they stay rich on pure black.
  color = max(mix(vec3(dot(color, vec3(0.3, 0.59, 0.11))), color, 1.3), 0.0) * 1.15;
  float relief = (tone(vUv) - tone(vUv + vec2(0.0016, 0.0008))) * 2.2;
  float facing = dot(normal, sun);
  float day = smoothstep(-0.1, 0.55, facing + relief * smoothstep(-0.1, 0.3, facing));
  vec3 light = color * (0.05 + day * vec3(1.5, 1.44, 1.36));
  float gloss = pow(max(dot(reflect(-sun, normal), view), 0.0), 38.0);
  light += shine * gloss * day * vec3(1.0, 0.95, 0.85);
  light += texture2D(glowMap, vUv).rgb * glow * (1.0 - smoothstep(-0.12, 0.22, facing));
  float rim = pow(1.0 - max(dot(normal, view), 0.0), 3.2);
  light += air * rim * (0.06 + smoothstep(-0.25, 0.6, facing)) * 1.35;
  gl_FragColor = vec4(light * dim, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const dark = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
dark.needsUpdate = true;

export type PlanetLook = {
  color: string;
  surface: THREE.Texture;
  /** City lights of the night side, and how strong they are. */
  night?: THREE.Texture;
  lights?: number;
  shine?: number;
};

/** A project's world, one unit in radius. */
export class Planet {
  readonly group = new THREE.Group();
  private readonly globe: THREE.Mesh;
  private readonly dim = { value: 1 };
  private spin = 0;
  private push = 0;

  /** `sun` is shared, and points towards the light. */
  constructor(
    look: PlanetLook,
    ball: THREE.SphereGeometry,
    sun: THREE.Vector3,
  ) {
    const light = {
      sun: { value: sun },
      air: { value: new THREE.Color(look.color) },
      dim: this.dim,
    };
    this.globe = new THREE.Mesh(
      ball,
      new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader: groundShader,
        uniforms: {
          ...light,
          surfaceMap: { value: look.surface },
          glowMap: { value: look.night ?? dark },
          glow: { value: look.lights ?? 0 },
          shine: { value: look.shine ?? 0 },
        },
      }),
    );
    this.group.rotation.z = 0.25;
    this.group.add(this.globe, airShell(ball, 1, 1.07, light));
  }

  /** The visitor's hand turns it; it keeps rolling, then settles. */
  turn(amount: number) {
    this.push += amount;
  }

  update(delta: number, light: number) {
    this.push *= Math.exp(-delta * 1.8);
    this.spin += delta * (0.14 + this.push);
    this.globe.rotation.y = this.spin;
    this.dim.value = light;
  }
}
