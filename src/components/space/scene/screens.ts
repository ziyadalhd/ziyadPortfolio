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
    // Words must not run off the page with a screen that is passing by.
    const cut = String(
      [0, width].some((x) =>
        [0, height].some((y) => {
          const depth = e[3] * x + e[7] * y + e[15];
          const across = (e[0] * x + e[4] * y + e[12]) / depth;
          return depth <= 0 || across < 0 || across > clientWidth;
        }),
      ),
    );
    if (card.dataset.cut !== cut) card.dataset.cut = cut;
  });
}
