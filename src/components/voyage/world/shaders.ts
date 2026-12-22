/** GLSL for the planets, their air and the star field. */

export const planetVertex = /* glsl */ `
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

export const planetFragment = /* glsl */ `
uniform sampler2D surfaceMap;
uniform sampler2D glowMap;
uniform float glow;
uniform float shine;
uniform float ambient;
uniform vec3 sun;
uniform vec3 air;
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
  vec3 light = color * (ambient + day * vec3(1.5, 1.44, 1.36));
  float gloss = pow(max(dot(reflect(-sun, normal), view), 0.0), 38.0);
  light += shine * gloss * day * vec3(1.0, 0.95, 0.85);
  float night = 1.0 - smoothstep(-0.12, 0.22, facing);
  light += texture2D(glowMap, vUv).rgb * glow * night;
  float rim = pow(1.0 - max(dot(normal, view), 0.0), 3.2);
  light += air * rim * (0.06 + smoothstep(-0.25, 0.6, facing)) * 1.35;
  gl_FragColor = vec4(light, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export const airFragment = /* glsl */ `
uniform float edge;
uniform vec3 sun;
uniform vec3 air;
uniform float dawn;
varying vec3 vNormalWorld;
varying vec3 vSpot;
void main() {
  vec3 normal = normalize(vNormalWorld);
  vec3 view = normalize(cameraPosition - vSpot);
  float depth = clamp(abs(dot(normal, view)) / edge, 0.0, 1.0);
  float lit = 0.05 + smoothstep(-0.35, 0.6, dot(normal, sun));
  float toward = max(dot(-view, sun), 0.0);
  lit = mix(lit, 0.05 + 0.6 * pow(toward, 14.0) + 1.5 * pow(toward, 160.0), dawn);
  vec3 tint = mix(air, vec3(1.0, 0.62, 0.36), dawn * pow(toward, 90.0) * 0.85);
  gl_FragColor = vec4(tint * pow(depth, 2.4) * lit * 1.7, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/** Stars live in a box that wraps around the camera, so they never run out. */
const wrap = /* glsl */ `
uniform vec3 drift;
uniform vec3 eye;
const float SIZE = 110.0;
vec3 place(vec3 at) { return mod(at + drift - eye + SIZE * 0.5, SIZE) - SIZE * 0.5 + eye; }
`;

export const starVertex = /* glsl */ `
${wrap}
attribute float seed;
uniform float time;
uniform float density;
varying float vLight;
varying float vSeed;
void main() {
  vec4 spot = viewMatrix * vec4(place(position), 1.0);
  float away = -spot.z;
  float twinkle = 0.72 + 0.28 * sin(time * (0.6 + seed * 2.4) + seed * 90.0);
  vLight = twinkle * smoothstep(2.0, 9.0, away) * (1.0 - smoothstep(42.0, 55.0, away));
  vSeed = seed;
  gl_PointSize = clamp((1.0 + pow(seed, 9.0) * 5.0) * 46.0 / away, 2.0, 9.0) * density;
  gl_Position = projectionMatrix * spot;
}`;

export const starFragment = /* glsl */ `
varying float vLight;
varying float vSeed;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float shape = pow(max(1.0 - d, 0.0), 1.4) + smoothstep(0.42, 0.2, d);
  vec3 color = mix(vec3(0.72, 0.84, 1.0), vec3(1.0, 0.85, 0.7), fract(vSeed * 13.0));
  gl_FragColor = vec4(color * shape * vLight * (1.1 + pow(vSeed, 6.0) * 2.0), 1.0);
}`;

/** The same stars drawn as streaks whose length follows the travel speed. */
export const streakVertex = /* glsl */ `
${wrap}
attribute float tail;
uniform vec3 travel;
varying float vLight;
void main() {
  vec3 head = place(position);
  vec4 spot = viewMatrix * vec4(head - travel * tail, 1.0);
  float away = -(viewMatrix * vec4(head, 1.0)).z;
  vLight = (1.0 - tail) * smoothstep(3.0, 12.0, away) * (1.0 - smoothstep(38.0, 54.0, away)) * clamp(length(travel) * 0.35, 0.0, 0.75);
  gl_Position = projectionMatrix * spot;
}`;

export const streakFragment = /* glsl */ `
varying float vLight;
void main() { gl_FragColor = vec4(vec3(0.62, 0.8, 1.0) * vLight, 1.0); }`;
