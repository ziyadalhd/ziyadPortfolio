import { describe, expect, it } from "vitest";

import { Spring } from "./spring";

const FRAME = 1 / 60;

/** Speeds in each frame of a way from one value to another. */
function speeds(spring: Spring, goal: number, seconds: number) {
  return Array.from({ length: seconds * 60 }, () => {
    const before = spring.value;
    spring.follow(goal, FRAME);
    return (spring.value - before) / FRAME;
  });
}

describe("Spring", () => {
  it("arrives and rests exactly at its goal", () => {
    const spring = new Spring(8);
    speeds(spring, 1, 3);
    expect(spring.value).toBe(1);
  });

  it("never turns back on the way", () => {
    expect(Math.min(...speeds(new Spring(8, 1), 4, 8))).toBeGreaterThanOrEqual(
      0,
    );
  });

  it("starts and stops gently, within its limit", () => {
    const way = speeds(new Spring(8, 1), 1, 4);
    const changes = way.map((speed, i) => Math.abs(speed - (way[i - 1] ?? 0)));
    expect(Math.max(...way)).toBeLessThan(1.05);
    expect(Math.max(...changes)).toBeLessThan(0.25);
  });

  it("does not keep the visitor waiting on a long way", () => {
    const spring = new Spring(8, 1.1);
    speeds(spring, 4, 3);
    expect(spring.value).toBeGreaterThan(3.95);
  });

  it("is there at once when nothing may move", () => {
    const spring = new Spring(8);
    spring.follow(3, 0);
    expect(spring.value).toBe(3);
  });
});
