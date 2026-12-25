import { describe, expect, it } from "vitest";

import { drawnTo } from "./settle";

const stops = [0, 2500, 5000];
const to = (from: number, now: number) => drawnTo(from, now, stops, 1000);

describe("drawnTo", () => {
  it("draws the visitor to a stop they nearly reached, both ways", () => {
    expect(to(0, 1900)).toBe(2500);
    expect(to(5000, 3100)).toBe(2500);
  });

  it("brings them back to a stop they passed by a little", () => {
    expect(to(0, 2800)).toBe(2500);
    expect(to(5000, 2300)).toBe(2500);
  });

  it("leaves them in open space", () => {
    expect(to(0, 1250)).toBeUndefined();
    expect(to(0, 3400)).toBeUndefined();
  });

  it("lets them rest where they arrived", () => {
    expect(to(2500, 2500)).toBeUndefined();
    expect(to(2500, 2501)).toBeUndefined();
  });

  it("lets them leave the stop they were at", () => {
    expect(to(2500, 2600)).toBeUndefined();
    expect(to(2500, 2300)).toBeUndefined();
  });

  it("brings each screen of a corridor in turn", () => {
    const screens = [0, 800, 1600];
    expect(drawnTo(0, 200, screens, 1000)).toBe(800);
    expect(drawnTo(800, 1000, screens, 1000)).toBe(1600);
    expect(drawnTo(1600, 1400, screens, 1000)).toBe(800);
  });
});
