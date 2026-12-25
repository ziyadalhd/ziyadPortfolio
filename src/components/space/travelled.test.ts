import { describe, expect, it } from "vitest";

import { travelled } from "./travelled";

const page = { stops: [100, 300, 700], end: 900 };

describe("travelled", () => {
  it.each([
    [-20, 0, 0],
    [0, 0, 0],
    [50, 0.5, 0],
    [100, 1, 0],
    [200, 1.5, 0],
    [500, 2.5, 0],
    [700, 3, 0],
    [800, 3, 0.5],
    [950, 3, 1],
  ])("puts %f at stop %f, %f along the corridor", (scroll, progress, walk) => {
    expect(travelled(scroll, page)).toEqual({ progress, walk });
  });
});
