import * as THREE from "three";
import { describe, expect, it } from "vitest";

import { galleryProjects } from "@/data/portfolio";

import { boardingAt, corridorAt, walkTo } from "./boarding";
import {
  amongPlanets,
  exploringAt,
  leavingAt,
  openView,
  orbitOf,
  overview,
  planetAt,
} from "./orbits";

const slugs = galleryProjects.map(({ slug }) => slug);

/** Where a planet stands on the page, from -1 to 1. */
function onPage(
  slug: string,
  pose: ReturnType<typeof openView>,
  aspect: number,
) {
  const camera = new THREE.PerspectiveCamera(35, aspect, 0.1, 500);
  camera.position.copy(pose.eye);
  camera.quaternion.copy(pose.turn);
  camera.updateMatrixWorld();
  return planetAt(slug, 0, aspect).project(camera);
}

describe.each([1.5, 16 / 9, 2.2, 390 / 844, 0.4, 0.6, 0.75])(
  "project orbit (%f)",
  (aspect) => {
    it("gives every project its own orbit", () => {
      const ways = slugs.map((slug) => orbitOf(slug, aspect).away);
      expect(new Set(ways).size).toBe(slugs.length);
    });

    it("keeps every planet on screen and apart, all the way round", () => {
      for (let turned = 0; turned < Math.PI * 2; turned += 0.05) {
        const camera = new THREE.PerspectiveCamera(35, aspect, 0.1, 500);
        const { eye, turn } = overview(aspect);
        camera.position.copy(eye);
        camera.quaternion.copy(turn);
        camera.updateMatrixWorld();
        const discs = slugs.map((slug) => {
          const at = planetAt(slug, turned, aspect);
          const away = at.clone().applyMatrix4(camera.matrixWorldInverse).z;
          const half = Math.tan(THREE.MathUtils.degToRad(17.5)) * -away;
          const { x, y } = at.project(camera);
          return { x: x * aspect, y, r: orbitOf(slug, aspect).size / half };
        });
        discs.forEach(({ x, y, r }, i) => {
          expect(Math.abs(x) + r).toBeLessThan(aspect);
          expect(Math.abs(y) + r).toBeLessThan(0.9);
          for (const other of discs.slice(i + 1))
            expect(Math.hypot(x - other.x, y - other.y)).toBeGreaterThan(
              r + other.r,
            );
        });
      }
    });

    it("leaves through the round window and arrives without a jump", () => {
      const stand = walkTo(1, aspect);
      const window = new THREE.Vector3();
      for (let t = 3.001; t < 4; t += 0.005) {
        const { eye, inside } = leavingAt(t, stand, aspect);
        window.copy(eye).applyMatrix4(corridorAt(aspect).invert());
        if (inside && window.z < -7)
          expect(Math.hypot(window.x, window.y)).toBeLessThan(0.3);
      }
      const last = leavingAt(4, stand, aspect);
      const first = amongPlanets(slugs[0], 0, 0, aspect);
      expect(last.eye.distanceTo(first.eye)).toBeLessThan(0.001);
      expect(last.turn.angleTo(first.turn)).toBeLessThan(0.001);
    });

    it("sends the astronaut on from where they waited", () => {
      const waiting = boardingAt(3, aspect).place;
      expect(exploringAt(3, aspect).place.distanceTo(waiting)).toBeLessThan(
        1e-6,
      );
    });

    it.each(slugs)("opens %s beside its story", (slug) => {
      const { x, y } = onPage(slug, openView(slug, 0, aspect), aspect);
      if (aspect > 1) expect(x).toBeCloseTo(-0.53, 2);
      else expect(y).toBeCloseTo(0.72, 2);
    });
  },
);
