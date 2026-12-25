import * as THREE from "three";

import type { ProjectOrbit } from "./projectOrbit";

/** Big enough for a finger, even when the planet is far away. */
const TOUCH = 23;

/** Lay the page's own buttons over the planets, name and all. */
export function placePlanets(
  buttons: HTMLElement[],
  orbit: ProjectOrbit,
  camera: THREE.PerspectiveCamera,
  { clientWidth, clientHeight }: HTMLCanvasElement,
) {
  const toPage = (point: THREE.Vector3) => {
    const { x, y } = point.project(camera);
    return [((x + 1) / 2) * clientWidth, ((1 - y) / 2) * clientHeight];
  };
  buttons.forEach((button, i) => {
    const { middle, edge } = orbit.bounds(i, camera);
    const [x, y] = toPage(middle);
    const radius = Math.max(TOUCH, toPage(edge)[0] - x);
    button.style.setProperty("--size", `${(radius * 2).toFixed(1)}px`);
    button.style.transform = `translate(${(x - radius).toFixed(1)}px, ${(y - radius).toFixed(1)}px)`;
  });
}
