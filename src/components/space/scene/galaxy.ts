import * as THREE from "three";

import { halo } from "./dot";
import { randomizer } from "./random";

export const GALAXY_RADIUS = 3.3;
export const GALAXY_TILT = new THREE.Euler(0.62, 0.3, -0.36);
const { damp, lerp, smoothstep } = THREE.MathUtils;

/** The projects seen from very far away: a small spiral that wakes up when chosen. */
export class Galaxy {
  readonly group = new THREE.Group();
  /** True while the visitor points at it. */
  lit = false;
  private readonly spiral: THREE.Points<
    THREE.BufferGeometry,
    THREE.PointsMaterial
  >;
  private readonly heart: THREE.Sprite;
  private glow = 0;

  constructor(count: number, dot: THREE.Texture) {
    this.spiral = new THREE.Points(
      spiral(count, GALAXY_RADIUS),
      new THREE.PointsMaterial({
        map: dot,
        size: 0.13,
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
    );
    this.heart = halo(dot, "#ffd9a8", 1);
    this.group.add(this.spiral, this.heart);
  }

  /** `leap` (0 to 1) hands over to the project orbit. */
  update(
    delta: number,
    at: { position: THREE.Vector3; turn: THREE.Quaternion; size: number },
    leap: number,
  ) {
    this.glow = delta
      ? damp(this.glow, Number(this.lit), 3, delta)
      : Number(this.lit);
    const { group, glow } = this;
    const stay = 1 - leap;
    group.position.copy(at.position);
    group.quaternion.copy(at.turn);
    group.scale.setScalar(at.size * lerp(1, 1.14, glow * stay));
    this.spiral.rotation.y += delta * lerp(0.02, 0.12, glow * stay);
    const seen = 1 - smoothstep(leap, 0.4, 0.95);
    this.spiral.material.opacity = lerp(0.82, 1, glow) * seen;
    this.heart.material.opacity = lerp(0.8, 1, glow) * seen;
    this.heart.scale.setScalar(lerp(2.2, 3.4, glow));
  }
}

/** Two arms of coloured stars, flat on the ground. */
export function spiral(count: number, radius: number) {
  const random = randomizer(77);
  const spots = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const [core, middle, edge] = ["#ffd9a0", "#c79bff", "#4f8dff"].map(
    (color) => new THREE.Color(color),
  );
  const tint = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const out = random() ** 1.25;
    // Two arms, with loose stars filling the space between them.
    const loose = random() < 0.42;
    const spread = loose ? 1.5 : (1 - out) * 0.3 + 0.2;
    const angle =
      Math.floor(random() * 2) * Math.PI +
      out * 4.6 +
      (random() + random() + random() - 1.5) * spread * 2.3;
    const height = (random() + random() - 1) * 0.045 * (1.4 - out);
    spots.set(
      [Math.cos(angle) * out, height, Math.sin(angle) * out].map(
        (v) => v * radius,
      ),
      i * 3,
    );
    if (out < 0.3) tint.lerpColors(core, middle, out / 0.3);
    else tint.lerpColors(middle, edge, (out - 0.3) / 0.7);
    tint.multiplyScalar(
      (0.35 + random() * 0.65) * (1.2 - out * 0.75) * (loose ? 0.55 : 1),
    );
    tint.toArray(colors, i * 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(spots, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return geometry;
}
