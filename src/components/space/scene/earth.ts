import * as THREE from "three";

const AIR = new THREE.Color("#4b9dff");
const THICKNESS = 1.03;

const vertexShader = /* glsl */ `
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

const groundShader = /* glsl */ `
uniform sampler2D dayMap;
uniform sampler2D nightMap;
uniform vec3 sun;
uniform vec3 air;
varying vec2 vUv;
varying vec3 vNormalWorld;
varying vec3 vSpot;

float tone(vec2 at) { return dot(texture2D(dayMap, at).rgb, vec3(0.33)); }

void main() {
  // The pictures cover 75°W to 165°E: the far side of the Earth is never shown.
  vec2 at = vec2((vUv.x * 360.0 - 105.0) / 240.0, vUv.y);
  vec3 normal = normalize(vNormalWorld);
  vec3 view = normalize(cameraPosition - vSpot);
  vec3 color = texture2D(dayMap, at).rgb;
  color = max(mix(vec3(dot(color, vec3(0.3, 0.59, 0.11))), color, 1.3), 0.0) * 1.15;
  float relief = (tone(at) - tone(at + vec2(0.0016, 0.0008))) * 0.7;
  float facing = dot(normal, sun);
  float day = smoothstep(-0.1, 0.55, facing + relief * smoothstep(-0.1, 0.3, facing));
  vec3 light = color * (0.1 + day * vec3(1.5, 1.44, 1.36));
  float gloss = pow(max(dot(reflect(-sun, normal), view), 0.0), 38.0);
  light += 0.35 * gloss * day * vec3(1.0, 0.95, 0.85);
  light += texture2D(nightMap, at).rgb * vec3(3.0, 2.3, 1.5) * (1.0 - smoothstep(-0.12, 0.22, facing));
  float rim = pow(1.0 - max(dot(normal, view), 0.0), 3.2);
  light += air * rim * (0.06 + smoothstep(-0.25, 0.6, facing)) * 1.35;
  gl_FragColor = vec4(light, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const airShader = /* glsl */ `
uniform float edge;
uniform vec3 sun;
uniform vec3 air;
varying vec3 vNormalWorld;
varying vec3 vSpot;
void main() {
  vec3 normal = normalize(vNormalWorld);
  vec3 view = normalize(cameraPosition - vSpot);
  float depth = clamp(abs(dot(normal, view)) / edge, 0.0, 1.0);
  float lit = 0.05 + smoothstep(-0.35, 0.6, dot(normal, sun));
  gl_FragColor = vec4(air * pow(depth, 2.4) * lit * 1.7, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export type EarthMaps = { day: THREE.Texture; night: THREE.Texture };

/** The real Earth, with city lights on its night side and glowing air. */
export class Earth {
  readonly group = new THREE.Group();
  readonly globe: THREE.Mesh;
  /** Direction of the sunlight. */
  readonly sun = new THREE.Vector3();

  constructor(radius: number, maps: EarthMaps) {
    const ball = new THREE.SphereGeometry(1, 192, 96);
    const light = { sun: { value: this.sun }, air: { value: AIR } };
    this.globe = new THREE.Mesh(
      ball,
      new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader: groundShader,
        uniforms: {
          ...light,
          dayMap: { value: maps.day },
          nightMap: { value: maps.night },
        },
      }),
    );
    const shell = new THREE.Mesh(
      ball,
      new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader: airShader,
        uniforms: {
          ...light,
          edge: { value: Math.sqrt(1 - 1 / THICKNESS ** 2) },
        },
        side: THREE.BackSide,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.globe.scale.setScalar(radius);
    shell.scale.setScalar(radius * THICKNESS);
    this.group.add(this.globe, shell);
  }

  /** Bring a place, in degrees, to face the visitor, who may be turned. */
  face(latitude: number, longitude: number, frame?: THREE.Quaternion) {
    const { degToRad } = THREE.MathUtils;
    this.group.rotation.set(degToRad(latitude), 0, 0);
    if (frame) this.group.quaternion.premultiply(frame);
    this.globe.rotation.y = -Math.PI / 2 - degToRad(longitude);
  }
}
