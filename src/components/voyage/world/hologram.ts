import * as THREE from "three";

const { smoothstep } = THREE.MathUtils;
const RADIUS = 0.155;
const SHUT = 2.2;
const OPEN = 7.5;
const CYCLE = SHUT + OPEN;

/** A little world of light that rises out of the palm, turns, and sinks back. */
export class Hologram {
  readonly group = new THREE.Group();
  private readonly world = new THREE.Group();
  private readonly orbit = new THREE.Group();
  private readonly beam: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private readonly parts: { opacity: number; color: THREE.Color }[] = [];
  private readonly strengths: number[] = [];
  private readonly tint = new THREE.Color();
  private readonly goal = new THREE.Color();
  private clock = 0;

  constructor(dot: THREE.Texture) {
    const glow = {
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    };
    const spots: number[] = [];
    for (let i = 0; i < 420; i++) {
      const y = 1 - (2 * (i + 0.5)) / 420;
      const width = Math.sqrt(1 - y * y);
      const angle = i * 2.399963;
      spots.push(Math.cos(angle) * width, y, Math.sin(angle) * width);
    }
    const dots = new THREE.Points(
      new THREE.BufferGeometry().setAttribute(
        "position",
        new THREE.Float32BufferAttribute(spots, 3),
      ),
      new THREE.PointsMaterial({ ...glow, map: dot, size: 0.05 }),
    );
    dots.scale.setScalar(RADIUS);
    this.world.add(dots);
    this.keep(dots.material, 1);

    for (const [height, strength] of [
      [-0.55, 0.45],
      [0, 0.8],
      [0.55, 0.45],
    ]) {
      const line = circle(Math.sqrt(1 - height ** 2) * RADIUS, glow);
      line.position.y = height * RADIUS;
      this.world.add(line);
      this.keep(line.material, strength);
    }
    const path = circle(RADIUS * 1.55, glow);
    this.keep(path.material, 0.9);
    const moon = new THREE.Sprite(
      new THREE.SpriteMaterial({ ...glow, map: dot }),
    );
    moon.scale.setScalar(0.09);
    moon.position.x = RADIUS * 1.55;
    this.keep(moon.material, 1);
    this.orbit.add(path, moon);

    this.beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.018, 1, 40, 1, true).translate(
        0,
        0.5,
        0,
      ),
      new THREE.ShaderMaterial({
        ...glow,
        side: THREE.DoubleSide,
        uniforms: { color: { value: this.tint }, power: { value: 0 } },
        vertexShader: `varying float rise; void main() { rise = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `uniform vec3 color; uniform float power; varying float rise; void main() { gl_FragColor = vec4(color * power * pow(1.0 - rise, 1.6), 1.0);\n#include <colorspace_fragment>\n}`,
      }),
    );
    const tilt = new THREE.Group();
    tilt.rotation.set(0.42, 0, 0.3);
    tilt.add(this.orbit);
    this.world.add(tilt);
    this.group.add(this.beam, this.world);
  }

  private keep(
    material: { opacity: number; color: THREE.Color },
    strength: number,
  ) {
    this.parts.push(material);
    this.strengths.push(strength);
  }

  /** `calm` is 1 at a stop; travelling shuts it, and arriving opens it again. */
  update(time: number, delta: number, calm: number, color: string) {
    this.clock = calm < 0.7 ? SHUT - 0.35 : (this.clock + delta) % CYCLE;
    const since = this.clock - SHUT;
    const shut = smoothstep(since, OPEN - 0.9, OPEN);
    const light = smoothstep(since, 0, 0.45) * (1 - shut) * calm;
    const rise = smoothstep(since, 0.25, 1.35) * (1 - shut) * calm;
    this.group.visible = light > 0.001;
    if (!this.group.visible) return;

    this.tint.lerp(this.goal.set(color), 1 - Math.exp(-delta * 5));
    this.beam.scale.set(0.4 + rise * 0.6, 0.06 + rise * 0.24, 0.4 + rise * 0.6);
    this.beam.material.uniforms.power.value = light * 0.5;
    // A small overshoot makes it pop out rather than fade in.
    this.world.scale.setScalar(
      Math.max(0.001, rise + Math.sin(rise * Math.PI) * 0.16),
    );
    this.world.position.y = 0.04 + rise * 0.3 + Math.sin(time * 1.3) * 0.006;
    this.world.rotation.y = time * 0.5 + (1 - rise) * 5;
    this.orbit.rotation.y = time * 1.1;
    this.parts.forEach((part, i) => {
      part.opacity = this.strengths[i] * rise;
      part.color.copy(this.tint);
    });
  }
}

function circle(radius: number, look: object) {
  const spots = Array.from({ length: 73 }, (_, i) => {
    const angle = (i / 72) * Math.PI * 2;
    return new THREE.Vector3(
      Math.cos(angle) * radius,
      0,
      Math.sin(angle) * radius,
    );
  });
  return new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(spots),
    new THREE.LineBasicMaterial(look),
  );
}
