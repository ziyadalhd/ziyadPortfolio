import { describe, expect, it } from "vitest";

import { restsOf, stopAt, travelled } from "./travelled";

const page = {
  launch: 100,
  station: 300,
  corridor: 700,
  window: 900,
  orbit: 1300,
  signal: 1700,
};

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
    [900, 3, 1],
    [1100, 3.5, 1],
    [1300, 4, 1],
    [1500, 4.5, 1],
    [1700, 5, 1],
    [1800, 5, 1],
  ])("puts %f at stop %f, %f along the corridor", (scroll, progress, walk) => {
    expect(travelled(scroll, page)).toEqual({ progress, walk });
  });
});

describe("stopAt", () => {
  it.each([
    [0, 0],
    [0.1, 0],
    [0.6, -1],
    [0.9, 1],
    [1.5, -1],
    [2.1, 2],
    [2.65, 3],
    [3.4, -1],
    [4, 4],
    [4.5, -1],
    [4.9, 5],
  ])("shows at %f the words of stop %i", (progress, stop) => {
    expect(stopAt(progress)).toBe(stop);
  });
});

describe("restsOf", () => {
  it("stops at every screen of the station only where one fills the view", () => {
    const inside = (stops: number[]) =>
      stops.filter((stop) => stop >= page.corridor && stop <= page.window);
    expect(inside(restsOf(page)(false))).toEqual([700, 900]);
    expect(inside(restsOf(page)(true))).toHaveLength(4);
  });
});
