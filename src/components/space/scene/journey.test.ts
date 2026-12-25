import { describe, expect, it } from "vitest";

import { astronautAt, earthAt, EARTH_RADIUS } from "./journey";

const WIDE = 16 / 9;
const PHONE = 390 / 844;

describe("journey", () => {
  it("keeps the astronaut away until the visitor sets off", () => {
    expect(astronautAt(0, WIDE)).toBeNull();
    expect(astronautAt(0.05, WIDE)!.place.z).toBeGreaterThan(0);
  });

  it.each([WIDE, PHONE])("flies ahead, always farther away (%f)", (aspect) => {
    const depths = Array.from(
      { length: 20 },
      (_, i) => -astronautAt(0.05 + i * 0.05, aspect)!.place.z,
    );
    expect(depths).toEqual([...depths].sort((a, b) => a - b));
  });

  it.each([WIDE, PHONE])("ends with the whole Earth in view (%f)", (aspect) => {
    const { position } = earthAt(1, aspect);
    const half = Math.tan((35 / 2) * (Math.PI / 180)) * -position.z;
    expect(Math.abs(position.y) + EARTH_RADIUS).toBeLessThan(half);
    expect(Math.abs(position.x) + EARTH_RADIUS).toBeLessThan(half * aspect);
  });
});
