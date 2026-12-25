import * as THREE from "three";
import { Line2 } from "three/examples/jsm/lines/Line2.js";
import { LineGeometry } from "three/examples/jsm/lines/LineGeometry.js";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";

import type { Project } from "@/data/portfolio";

import { type Companion, bookRing, drops, lanterns } from "./companions";
import { halo } from "./dot";
import { spiral } from "./galaxy";
import { isTall } from "../layout";
import { ORBIT_RADIUS, orbitOf, planetAt, shapeOf } from "./orbits";
import { Planet, type PlanetLook } from "./planet";

const { damp, lerp } = THREE.MathUtils;

type World = {
  slug: string;
  planet: Planet;
  companion?: Companion;
  /** Bayn's ring is part of how it looks from afar. */
  always: boolean;
  ring: Line2;
  lit: number;
};

const RING = new THREE.Color("#a9c4e8");
const circle = new LineGeometry().setFromPoints(
  Array.from({ length: 257 }, (_, i) => {
    const angle = (i / 128) * Math.PI;
    return new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle));
  }),
);

const companions: Record<string, (dot: THREE.Texture) => Companion> = {
  bayn: () => bookRing(520),
  "h2o-calm": () => drops(40),
  "wedding-greetings": (dot) => lanterns(70, dot),
};

/** The galaxy from within: every project is a planet on its own orbit. */
export class ProjectOrbit {
  readonly group = new THREE.Group();
  /** The planet the visitor points at. */
  pointed: number | null = null;
  private readonly sun = new THREE.Vector3();
  private readonly dust: THREE.Points<
    THREE.BufferGeometry,
    THREE.PointsMaterial
  >;
  private readonly hearts: THREE.Sprite[];
  private readonly worlds: World[];

  constructor(
    projects: Project[],
    looks: PlanetLook[],
    dot: THREE.Texture,
    stars: number,
  ) {
    this.dust = new THREE.Points(
      spiral(stars, ORBIT_RADIUS),
      new THREE.PointsMaterial({
        map: dot,
        size: 0.1,
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
    );
    this.hearts = [halo(dot, "#ffd9a0", 3.6), halo(dot, "#ffffff", 1.1)];
    this.group.add(this.dust, ...this.hearts);
    const ball = new THREE.SphereGeometry(1, 96, 48);
    this.worlds = projects.map(({ slug }, i) => {
      const planet = new Planet(looks[i], ball, this.sun);
      const companion = companions[slug]?.(dot);
      if (companion) planet.group.add(companion.group);
      const ring = new Line2(circle, new LineMaterial());
      this.group.add(planet.group, ring);
      return { slug, planet, companion, always: slug === "bayn", ring, lit: 0 };
    });
  }

  turn(index: number, amount: number) {
    this.worlds[index].planet.turn(amount);
  }

  /**
   * `near` is how close the chosen planet has come, `light` how much shows, and
   * `born` how far the planets have come out of the galaxy's heart.
   */
  update(
    { time, delta, aspect }: { time: number; delta: number; aspect: number },
    frame: THREE.Matrix4,
    turned: number,
    {
      chosen,
      near,
      light,
      born,
    }: { chosen: number; near: number; light: number; born: number },
    eye: THREE.Quaternion,
  ) {
    frame.decompose(
      this.group.position,
      this.group.quaternion,
      this.group.scale,
    );
    // From above and in front; beside a planet, over the visitor's shoulder.
    this.sun
      .set(0, 0.55, 0.8)
      .applyQuaternion(this.group.quaternion)
      .lerp(new THREE.Vector3(0.45, 0.55, 0.72).applyQuaternion(eye), near)
      .normalize();
    const others = light * (1 - near);
    this.dust.rotation.y = time * 0.006;
    this.dust.material.opacity = 0.42 * light * (1 - near * 0.85);
    this.hearts[0].material.opacity = 0.8 * others;
    this.hearts[1].material.opacity = others;
    this.worlds.forEach((world, i) => {
      const { slug, planet, companion, ring } = world;
      const { away, size } = orbitOf(slug, aspect);
      const lit = Number(this.pointed === i);
      world.lit = delta ? damp(world.lit, lit, 8, delta) : lit;
      const own = i === chosen;
      planet.group.position
        .copy(planetAt(slug, turned, aspect))
        .multiplyScalar(born);
      planet.group.scale.setScalar(
        born * size * lerp(1, 1.07, world.lit * (1 - near)),
      );
      planet.group.visible = born > 0 && (own || near < 0.98);
      planet.update(delta, own ? light : others);
      ring.scale.copy(shapeOf(aspect)).multiplyScalar(away);
      // Hair-thin on a desk; a phone's fine pixels need a stronger line.
      const tall = isTall(aspect);
      ring.material.linewidth = tall ? 1.4 : 1 / devicePixelRatio;
      const strength = others * lerp(tall ? 0.72 : 0.6, 1, world.lit);
      ring.material.color.copy(RING).multiplyScalar(strength);
      ring.visible = strength > 0.01;
      if (!companion) return;
      companion.group.visible = own
        ? world.always || near > 0.3
        : world.always && near < 0.3;
      if (companion.group.visible) companion.update(time);
    });
  }

  /** The planet's middle and edge in the world, for placing its button. */
  bounds(index: number, camera: THREE.Camera) {
    const { group } = this.worlds[index].planet;
    const middle = group.getWorldPosition(new THREE.Vector3());
    const side = new THREE.Vector3(group.scale.x).applyQuaternion(
      camera.quaternion,
    );
    return { middle, edge: middle.clone().add(side) };
  }
}
