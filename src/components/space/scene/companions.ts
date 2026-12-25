import * as THREE from "three";

import { randomizer } from "./random";

/** What drifts around a project's planet of one unit in radius. */
export type Companion = {
  group: THREE.Object3D;
  update: (time: number) => void;
};

/** Bayn's ring is a library: every fragment is a drifting book. */
export function bookRing(count: number): Companion {
  const random = randomizer(9);
  const books = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.062, 0.0127, 0.0436),
    new THREE.MeshStandardMaterial({ roughness: 0.7 }),
    count,
  );
  const palette = ["#f3e2bd", "#b78be0", "#e0a86a", "#6b4a9c", "#fff4da"].map(
    (color) => new THREE.Color(color),
  );
  const pose = new THREE.Object3D();
  const lean = () => (random() - 0.5) * 0.9;
  for (let i = 0; i < count; i++) {
    const angle = random() * Math.PI * 2;
    const gap = random();
    const away = 0.858 * (gap < 0.62 ? 1.38 + gap * 0.52 : 1.62 + gap * 0.42);
    pose.position.set(
      Math.cos(angle) * away,
      (random() - 0.5) * 0.09,
      Math.sin(angle) * away,
    );
    pose.rotation.set(lean(), random() * 6, lean());
    pose.scale.setScalar(0.45 + random() * 0.75);
    pose.updateMatrix();
    books.setMatrixAt(i, pose.matrix);
    books.setColorAt(i, palette[Math.floor(random() * palette.length)]);
  }
  const group = new THREE.Group().add(books);
  group.rotation.set(0.42, 0, -0.3);
  return { group, update: (time) => void (books.rotation.y = time * 0.045) };
}

/** Irtiwa's drops of water. */
export function drops(count: number): Companion {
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
    away: 1.22 + random() * 0.34,
    lift: (random() - 0.5) * 0.42,
    size: (0.03 + random() ** 3 * 0.17) / 2.15,
    speed: 0.08 + random() * 0.09,
  }));
  const pose = new THREE.Object3D();
  const group = new THREE.Group().add(mesh);
  group.rotation.set(0.35, 0, 0.42);
  return {
    group,
    update(time) {
      seeds.forEach((drop, i) => {
        const angle = drop.angle + time * drop.speed;
        pose.position.set(
          Math.cos(angle) * drop.away,
          drop.lift + Math.sin(time * 0.7 + drop.angle * 5) * 0.056,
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

/** Lanterns rising around the wedding's planet, one for each greeting. */
export function lanterns(count: number, dot: THREE.Texture): Companion {
  const random = randomizer(23);
  const spots = new Float32Array(count * 3);
  const seeds = Array.from({ length: count }, () => ({
    angle: random() * Math.PI * 2,
    away: 1.12 + random() * 0.5,
    start: random(),
    speed: 0.012 + random() * 0.03,
  }));
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(spots, 3));
  const points = new THREE.Points(
    geometry,
    new THREE.PointsMaterial({
      map: dot,
      color: new THREE.Color(1.5, 0.62, 0.16),
      size: 0.14,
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
        spots[i * 3 + 1] = (rise * 2 - 1) * 1.4;
        spots[i * 3 + 2] = Math.sin(angle) * width;
      });
      geometry.attributes.position.needsUpdate = true;
    },
  };
}
