import * as THREE from "three";
import { describe, expect, it } from "vitest";

import {
  boardingAt,
  closeTo,
  corridorAt,
  CORRIDOR_SIZE,
  DOOR,
  enterTo,
  SCREENS,
  viewAt,
  walkTo,
} from "./boarding";
import { astronautAt } from "./journey";

const WIDE = 16 / 9;
const PHONE = 390 / 844;
const steps = Array.from({ length: 41 }, (_, i) => 2 + i / 40);

/** A place in the world, as seen from the corridor. */
const within = (place: THREE.Vector3, aspect: number) =>
  place.clone().applyMatrix4(corridorAt(aspect).invert());

describe.each([WIDE, PHONE])("boarding (%f)", (aspect) => {
  const viewOf = (progress: number) =>
    viewAt(progress, enterTo(progress, 0, aspect), aspect);

  it("starts where the flight to the station ends", () => {
    const { place } = boardingAt(2, aspect);
    expect(place.distanceTo(astronautAt(2, aspect)!.place)).toBeLessThan(1e-6);
    expect(viewOf(2.0001).eye.length()).toBeLessThan(0.01);
  });

  it("goes through the open door, not the wall", () => {
    for (const progress of steps) {
      const eye = within(viewOf(progress).eye, aspect);
      if (Math.abs(eye.z - DOOR) < 1)
        expect(Math.hypot(eye.x, eye.y)).toBeLessThan(0.7);
    }
  });

  it("is inside before the camera's near plane reaches the door", () => {
    for (let progress = 2; progress <= 3; progress += 0.001) {
      const { eye, inside } = viewOf(progress);
      const gap = (within(eye, aspect).z - DOOR) * CORRIDOR_SIZE * 0.7;
      if (!inside) expect(gap).toBeGreaterThan(0.012);
    }
  });

  it("keeps the astronaut ahead of the visitor", () => {
    for (const progress of steps) {
      const eye = within(viewOf(progress).eye, aspect);
      const guide = within(boardingAt(progress, aspect).place, aspect);
      expect(eye.z - guide.z).toBeGreaterThan(1);
    }
  });

  it("stays between the walls while walking and reading", () => {
    const poses = [
      ...Array.from({ length: 41 }, (_, i) => walkTo(i / 40, aspect)),
      ...SCREENS.map((_, i) => closeTo(i, aspect)),
      ...steps.map((progress) => enterTo(Math.min(progress, 3), 0, aspect)),
    ];
    for (const { eye } of poses) expect(Math.abs(eye.x)).toBeLessThan(0.9);
  });
});
