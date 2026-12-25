import * as THREE from "three";

export const vertexShader = /* glsl */ `
varying vec2 vUv;
varying vec3 vNormalWorld;
varying vec3 vSpot;
void main() {
  vUv = uv;
  vNormalWorld = normalize(mat3(modelMatrix) * normal);
  vec4 spot = modelMatrix * vec4(position, 1.0);
  vSpot = spot.xyz;
  gl_Position = projectionMatrix * viewMatrix * spot;
}`;

const fragmentShader = /* glsl */ `
uniform float edge;
uniform vec3 sun;
uniform vec3 air;
uniform float dim;
varying vec3 vNormalWorld;
varying vec3 vSpot;
void main() {
  vec3 normal = normalize(vNormalWorld);
  vec3 view = normalize(cameraPosition - vSpot);
  float depth = clamp(abs(dot(normal, view)) / edge, 0.0, 1.0);
  float lit = 0.05 + smoothstep(-0.35, 0.6, dot(normal, sun));
  gl_FragColor = vec4(air * pow(depth, 2.4) * lit * 1.7 * dim, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

type Light = {
  sun: { value: THREE.Vector3 };
  air: { value: THREE.Color };
  /** 1 is full light, 0 is black. */
  dim: { value: number };
};

/** The glowing air around a world, `thickness` times its radius. */
export function airShell(
  ball: THREE.SphereGeometry,
  radius: number,
  thickness: number,
  light: Light,
) {
  const shell = new THREE.Mesh(
    ball,
    new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        ...light,
        edge: { value: Math.sqrt(1 - 1 / thickness ** 2) },
      },
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  shell.scale.setScalar(radius * thickness);
  return shell;
}
