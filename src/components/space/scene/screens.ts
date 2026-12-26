import * as THREE from "three";

import { SCREEN, SCREENS } from "./boarding";

/**
 * Lay the page's own elements over the screens of the corridor, so the words
 * stay real text: sharp, selectable by keyboard, and shaped by the browser.
 */
export function placeScreens(
  cards: HTMLElement[],
  corridor: THREE.Matrix4,
  camera: THREE.PerspectiveCamera,
  { clientWidth, clientHeight }: HTMLCanvasElement,
) {
  const toPage = new THREE.Matrix4()
    .makeScale(clientWidth / 2, -clientHeight / 2, 1)
    .setPosition(clientWidth / 2, clientHeight / 2, 0)
    .multiply(camera.projectionMatrix)
    .multiply(camera.matrixWorldInverse)
    .multiply(corridor);
  // Read every size before writing: mixed, the browser measures again each time.
  const sizes = cards.map(({ offsetWidth, offsetHeight }) => ({
    width: offsetWidth,
    height: offsetHeight,
  }));
  cards.forEach((card, i) => {
    const { width, height } = sizes[i];
    const onScreen = new THREE.Matrix4()
      .makeScale(SCREEN.width / width, -SCREEN.height / height, 1)
      .setPosition(-SCREEN.width / 2, SCREEN.height / 2, 0.006);
    const e = toPage.clone().multiply(SCREENS[i]).multiply(onScreen).elements;
    // Flat on the page: depth would only let the browser clip it.
    e[2] = e[6] = e[14] = 0;
    e[10] = 1;
    card.style.transform = `matrix3d(${e.map((n) => n.toFixed(6)).join()})`;
    const depth = e[15] + (e[3] * width + e[7] * height) / 2;
    const behind = String(depth <= 0);
    if (card.dataset.behind !== behind) card.dataset.behind = behind;
  });
}
