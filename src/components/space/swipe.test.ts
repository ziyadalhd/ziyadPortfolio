import { describe, expect, it } from "vitest";

import { speedOf, swipedTo } from "./swipe";

const stops = [0, 2500, 5000];
const swipe = (from: number, now: number, speed = 0) =>
  swipedTo(from, now, speed, stops, 1000);

describe("speedOf", () => {
  const trail = (...points: [number, number][]) =>
    points.map(([at, page]) => ({ at, page }));

  it("measures the end of the swipe", () => {
    const slowing = trail([0, 0], [100, 200], [150, 210], [200, 220]);
    expect(speedOf(slowing, 205)).toBe(200);
  });

  it("knows a flick whose moves Safari dropped", () => {
    expect(speedOf(trail([0, 0], [20, 19], [168, 84]), 168)).toBeCloseTo(
      439,
      0,
    );
    expect(speedOf(trail([0, 0], [240, 112]), 241)).toBeGreaterThan(250);
  });

  it("is still when the finger waits before it lifts, or never moved", () => {
    expect(speedOf(trail([0, 0], [100, 200]), 400)).toBe(0);
    expect(speedOf(trail([0, 0], [300, 5], [900, 10]), 900)).toBeLessThan(10);
    expect(speedOf(trail([50, 0]), 60)).toBe(0);
  });
});

describe("swipedTo", () => {
  it("leaves a slow visitor where they are", () => {
    expect(swipe(0, 300)).toBe(300);
    expect(swipe(2500, 2700)).toBe(2700);
    expect(swipe(1000, 1200, 80)).toBe(1240);
    expect(swipe(1500, 1950)).toBe(1950);
  });

  it("arrives with the lightest flick where stops are as near as on a phone", () => {
    const near = (from: number, now: number, speed: number) =>
      swipedTo(from, now, speed, [0, 1200, 2400], 1000);
    expect(near(0, 100, 350)).toBe(1200);
    expect(near(1200, 1100, -350)).toBe(0);
    expect(near(0, 300, 9000)).toBe(1200);
    expect(near(0, 300, 150)).toBe(375);
  });

  it("carries a flick through a longer way at its own speed", () => {
    expect(swipe(0, 300, 1500)).toBe(1050);
    expect(swipe(5000, 4700, -1500)).toBe(3950);
  });

  it("draws them to a stop they come near, both ways", () => {
    expect(swipe(1500, 2200)).toBe(2500);
    expect(swipe(1000, 1300, 1500)).toBe(2500);
    expect(swipe(3500, 2800)).toBe(2500);
  });

  it("never flies past a stop", () => {
    expect(swipe(0, 300, 9000)).toBe(2500);
    expect(swipe(5000, 4700, -9000)).toBe(2500);
    expect(swipe(2200, 2800)).toBe(2500);
  });

  it("lets them leave a stop, or change their mind", () => {
    expect(swipe(2700, 2800)).toBe(2800);
    expect(swipe(2500, 2900, -900)).toBe(2500);
  });

  it("keeps a touch without movement near its stop", () => {
    expect(swipe(2300, 2300)).toBe(2500);
    expect(swipe(1200, 1200)).toBe(1200);
  });

  it("goes from screen to screen where stops are close together", () => {
    const rooms = (from: number, now: number) =>
      swipedTo(from, now, 0, [0, 800, 1600], 1000);
    expect(rooms(0, 100)).toBe(800);
    expect(rooms(800, 650)).toBe(0);
    expect(rooms(800, 830)).toBe(800);
  });

  it("stays between the first stop and the last", () => {
    expect(swipe(5000, 5000, 900)).toBe(5000);
    expect(swipe(0, 0, -900)).toBe(0);
  });
});
