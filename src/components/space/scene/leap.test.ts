import { describe, expect, it } from "vitest";

import { GALAXY } from "../layout";
import { GALAXY_IN_ORBIT, leapAt } from "./leap";

describe.each([
  ["wide", 16 / 9],
  ["tall", 390 / 844],
] as const)("the leap (%s)", (shape, aspect) => {
  it("starts from the galaxy at the size it has on the first screen", () => {
    const { size } = leapAt(0, 0, aspect);
    expect(size * GALAXY_IN_ORBIT).toBeCloseTo(GALAXY[shape].size);
  });

  it("ends on the orbit itself, and only ever grows", () => {
    expect(leapAt(1, 0, aspect).size).toBeCloseTo(1);
    for (let leap = 0.05; leap <= 1; leap += 0.05)
      expect(leapAt(leap, 0, aspect).size).toBeGreaterThan(
        leapAt(leap - 0.05, 0, aspect).size,
      );
  });
});
