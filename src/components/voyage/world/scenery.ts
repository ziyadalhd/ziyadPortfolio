import * as THREE from "three";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";

import { stops } from "../stops";
import { randomizer } from "./sky";

export type Moving = {
  group: THREE.Object3D;
  update: (time: number, delta: number) => void;
};

/** Hundreds of tumbling rocks, thickest beside the opening view. */
export class Rocks {
  readonly group = new THREE.Group();
  private readonly items: {
    mesh: THREE.InstancedMesh;
    index: number;
    home: THREE.Vector3;
    axis: THREE.Vector3;
    size: number;
    speed: number;
    phase: number;
  }[] = [];
  private readonly matrix = new THREE.Matrix4();
  private readonly turn = new THREE.Quaternion();
  private readonly spot = new THREE.Vector3();
  private readonly scale = new THREE.Vector3();

  constructor(
    model: GLTF,
    private readonly side: number,
    count: number,
  ) {
    const shapes: THREE.Mesh[] = [];
    model.scene.traverse((part) => {
      if (part instanceof THREE.Mesh) shapes.push(part);
    });
    const stone = new THREE.MeshStandardMaterial({
      color: "#7d7670",
      roughness: 0.95,
      vertexColors: true,
      flatShading: true,
    });
    const each = Math.ceil(count / shapes.length);
    const random = randomizer(77);
    shapes.forEach((shape, kind) => {
      const mesh = new THREE.InstancedMesh(shape.geometry, stone, each);
      mesh.frustumCulled = false;
      this.group.add(mesh);
      for (let index = 0; index < each; index++) {
        const opening = (index * shapes.length + kind) / count < 0.34;
        this.items.push({
          mesh,
          index,
          home: opening
            ? new THREE.Vector3(
                side * (1.8 + random() * 11),
                -1.6 + random() * 7.5,
                4 - random() * 22,
              )
            : this.along(random),
          axis: new THREE.Vector3(
            random() - 0.5,
            random() - 0.5,
            random() - 0.5,
          ).normalize(),
          size: opening
            ? 0.05 + random() ** 3 * 0.42
            : 0.12 + random() ** 4 * 1.7,
          speed: 0.12 + random() * 0.5,
          phase: random() * 100,
        });
      }
    });
  }

  /** A spot beside the route, never on it. */
  private along(random: () => number) {
    const leg = Math.floor(random() * (stops.length - 1));
    const from = new THREE.Vector3(...stops[leg].position);
    const to = new THREE.Vector3(...stops[leg + 1].position);
    // Keep to the outer side and to the top and bottom, clear of the words.
    const angle =
      this.side * (random() * 2.9 - 1.45) + (this.side < 0 ? Math.PI : 0);
    const away = 6 + random() * 24;
    return from
      .lerp(to, 0.12 + random() * 0.76)
      .add(
        new THREE.Vector3(
          Math.cos(angle) * away,
          Math.sin(angle) * away * 0.7,
          14,
        ),
      );
  }

  update(time: number) {
    for (const item of this.items) {
      const t = time * item.speed + item.phase;
      this.turn.setFromAxisAngle(item.axis, t);
      this.spot
        .copy(item.home)
        .add(
          this.scale.set(
            Math.sin(t * 0.31) * 0.7,
            Math.sin(t * 0.43) * 0.45,
            Math.cos(t * 0.27) * 0.7,
          ),
        );
      this.scale.setScalar(item.size);
      this.matrix.compose(this.spot, this.turn, this.scale);
      item.mesh.setMatrixAt(item.index, this.matrix);
    }
    for (const mesh of this.group.children)
      (mesh as THREE.InstancedMesh).instanceMatrix.needsUpdate = true;
  }
}

/** Bayn's ring is a library: every fragment is a drifting book. */
export function bookRing(radius: number, count: number): Moving {
  const random = randomizer(9);
  const group = new THREE.Group();
  const books = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.17, 0.035, 0.12),
    new THREE.MeshStandardMaterial({ roughness: 0.7 }),
    count,
  );
  const palette = ["#f3e2bd", "#b78be0", "#e0a86a", "#6b4a9c", "#fff4da"].map(
    (c) => new THREE.Color(c),
  );
  const pose = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    const angle = random() * Math.PI * 2;
    const gap = random();
    const away = radius * (gap < 0.62 ? 1.38 + gap * 0.52 : 1.62 + gap * 0.42);
    pose.position.set(
      Math.cos(angle) * away,
      (random() - 0.5) * 0.09,
      Math.sin(angle) * away,
    );
    pose.rotation.set(
      (random() - 0.5) * 0.9,
      random() * 6,
      (random() - 0.5) * 0.9,
    );
    pose.scale.setScalar(0.45 + random() * 0.75);
    pose.updateMatrix();
    books.setMatrixAt(i, pose.matrix);
    books.setColorAt(i, palette[Math.floor(random() * palette.length)]);
  }
  books.frustumCulled = false;
  group.add(books);
  group.rotation.set(0.42, 0, -0.3);
  return { group, update: (time) => void (books.rotation.y = time * 0.045) };
}

function softDot() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const c = canvas.getContext("2d")!;
  const fade = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  fade.addColorStop(0, "rgba(255,255,255,1)");
  fade.addColorStop(0.12, "rgba(255,255,255,0.62)");
  fade.addColorStop(0.3, "rgba(255,255,255,0.24)");
  fade.addColorStop(0.6, "rgba(255,255,255,0.06)");
  fade.addColorStop(1, "rgba(255,255,255,0)");
  c.fillStyle = fade;
  c.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

/** Lanterns rising around Tahani, one for each greeting. */
export function lanterns(radius: number, count: number): Moving {
  const random = randomizer(23);
  const spots = new Float32Array(count * 3);
  const seeds = Array.from({ length: count }, () => ({
    angle: random() * Math.PI * 2,
    away: radius * (1.12 + random() * 0.95),
    start: random(),
    speed: 0.012 + random() * 0.03,
  }));
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(spots, 3));
  const points = new THREE.Points(
    geometry,
    new THREE.PointsMaterial({
      map: softDot(),
      color: new THREE.Color(2.6, 1.25, 0.5),
      size: 0.34,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  points.frustumCulled = false;
  return {
    group: points,
    update(time) {
      seeds.forEach((lamp, i) => {
        const rise = (lamp.start + time * lamp.speed) % 1;
        const angle = lamp.angle + time * 0.05;
        const width = lamp.away * (0.7 + 0.3 * Math.sin(rise * Math.PI));
        spots[i * 3] = Math.cos(angle) * width;
        spots[i * 3 + 1] = (rise * 2 - 1) * radius * 1.7;
        spots[i * 3 + 2] = Math.sin(angle) * width;
      });
      geometry.attributes.position.needsUpdate = true;
    },
  };
}

/** Wasl's link: a lit route to a second world, with traffic on it. */
export function route(
  from: THREE.Vector3,
  to: THREE.Vector3,
  color: string,
): Moving {
  const group = new THREE.Group();
  const middle = from
    .clone()
    .lerp(to, 0.5)
    .add(new THREE.Vector3(0, 1.5, 1.6));
  const curve = new THREE.QuadraticBezierCurve3(from, middle, to);
  const tint = new THREE.Color(color);
  group.add(
    new THREE.Mesh(
      new THREE.TubeGeometry(curve, 80, 0.022, 8),
      new THREE.MeshBasicMaterial({ color: tint.clone().multiplyScalar(1.7) }),
    ),
  );
  const dot = softDot();
  const cars = Array.from({ length: 5 }, () => {
    const car = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: dot,
        color: new THREE.Color(1.5, 1.15, 0.7),
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    car.scale.setScalar(0.34);
    group.add(car);
    return car;
  });
  return {
    group,
    update(time) {
      cars.forEach((car, i) =>
        curve.getPoint((time * 0.11 + i / cars.length) % 1, car.position),
      );
    },
  };
}

/** Irtiwa's orbiting drops of water. */
export function drops(radius: number, count: number): Moving {
  const random = randomizer(5);
  const mesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(1, 18, 12),
    new THREE.MeshStandardMaterial({
      color: "#8fe9f2",
      roughness: 0.04,
      metalness: 0.55,
      envMapIntensity: 1.1,
    }),
    count,
  );
  mesh.frustumCulled = false;
  const seeds = Array.from({ length: count }, () => ({
    angle: random() * Math.PI * 2,
    away: radius * (1.28 + random() * 0.7),
    lift: (random() - 0.5) * 0.9,
    size: 0.03 + random() ** 3 * 0.17,
    speed: 0.08 + random() * 0.09,
  }));
  const pose = new THREE.Object3D();
  const group = new THREE.Group();
  group.rotation.set(0.35, 0, 0.42);
  group.add(mesh);
  return {
    group,
    update(time) {
      seeds.forEach((drop, i) => {
        const angle = drop.angle + time * drop.speed;
        pose.position.set(
          Math.cos(angle) * drop.away,
          drop.lift + Math.sin(time * 0.7 + drop.angle * 5) * 0.12,
          Math.sin(angle) * drop.away,
        );
        const wobble = Math.sin(time * 2.2 + drop.angle * 9) * 0.1;
        pose.scale.set(1 - wobble, 1 + wobble, 1).multiplyScalar(drop.size);
        pose.updateMatrix();
        mesh.setMatrixAt(i, pose.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

/** Outlines of a browser window and a phone, drawn as constellations. */
const figures: [number, number][][] = [
  [
    [-4.3, 1.9],
    [0.5, 1.9],
    [0.5, -1.4],
    [-4.3, -1.4],
    [-4.3, 1.9],
  ],
  [
    [-4.3, 1.15],
    [0.5, 1.15],
  ],
  [
    [-3.3, 0.35],
    [-3.9, -0.1],
    [-3.3, -0.6],
  ],
  [
    [-2.2, 0.35],
    [-1.6, -0.1],
    [-2.2, -0.6],
  ],
  [
    [1.7, 2.1],
    [3.5, 2.1],
    [3.5, -1.6],
    [1.7, -1.6],
    [1.7, 2.1],
  ],
  [
    [2.3, -1.15],
    [2.9, -1.15],
  ],
  [
    [2.1, 1.3],
    [3.1, 1.3],
    [3.1, 0.3],
    [2.1, 0.3],
    [2.1, 1.3],
  ],
];

export function constellation(): Moving {
  const group = new THREE.Group();
  const random = randomizer(3);
  const ends: number[] = [];
  const stars: number[] = [];
  for (const figure of figures) {
    const bent = figure.map(([x, y]) => [x, y, Math.sin(x * 1.7 + y) * 0.55]);
    bent.forEach((spot, i) => {
      stars.push(...spot);
      if (i) ends.push(...bent[i - 1], ...spot);
    });
  }
  const main = stars.length / 3;
  for (let i = 0; i < 170; i++)
    stars.push(
      (random() - 0.5) * 13,
      (random() - 0.5) * 7,
      (random() - 0.5) * 5,
    );
  const lines = new THREE.LineSegments(
    new THREE.BufferGeometry().setAttribute(
      "position",
      new THREE.Float32BufferAttribute(ends, 3),
    ),
    new THREE.LineBasicMaterial({
      color: "#7fb7ff",
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
    }),
  );
  const dot = softDot();
  const shine = (from: number, to: number, size: number, power: number) =>
    new THREE.Points(
      new THREE.BufferGeometry().setAttribute(
        "position",
        new THREE.Float32BufferAttribute(stars.slice(from * 3, to * 3), 3),
      ),
      new THREE.PointsMaterial({
        map: dot,
        size,
        color: new THREE.Color("#dbe9ff").multiplyScalar(power),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
  group.add(
    lines,
    shine(0, main, 0.52, 2),
    shine(main, stars.length / 3, 0.12, 1),
  );
  return {
    group,
    update(time) {
      group.rotation.y = Math.sin(time * 0.22) * 0.2;
      group.rotation.x = Math.sin(time * 0.17) * 0.06;
      (lines.material as THREE.LineBasicMaterial).opacity =
        0.45 + Math.sin(time * 1.3) * 0.14;
    },
  };
}

export function station(model: GLTF): Moving {
  const group = new THREE.Group();
  group.add(model.scene);
  group.rotation.set(0.95, 0.2, 0.42);
  group.scale.setScalar(1.12);
  const ring = model.scene.getObjectByName("StationRing")!;
  return { group, update: (time) => void (ring.rotation.y = time * 0.16) };
}

/** The sun as a bright disc with a wide soft halo. */
export function sunGlow() {
  const group = new THREE.Group();
  const halos: THREE.Sprite[] = [];
  const map = softDot();
  for (const [size, color, depthTest] of [
    [5, new THREE.Color(9, 6.4, 4), true],
    [30, new THREE.Color(0.8, 0.42, 0.2), true],
    [85, new THREE.Color(0.2, 0.12, 0.08), false],
  ] as const) {
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map,
        color,
        depthTest,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    halo.scale.setScalar(size);
    halo.renderOrder = -1;
    halos.push(halo);
    group.add(halo);
  }
  /** Fade out as the visitor leaves the sunrise. */
  const fade = (amount: number) => {
    for (const halo of halos) halo.material.opacity = amount;
  };
  return { group, fade };
}
