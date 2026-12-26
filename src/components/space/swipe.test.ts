import { describe, expect, it } from "vitest";

import { swipedTo } from "./swipe";

const stops = [0, 2500, 5000];
const swipe = (from: number, now: number, speed = 0) =>
  swipedTo(from, now, speed, stops, 1000);

describe("swipedTo", () => {
  it("reaches the next stop with one swipe, both ways", () => {
    expect(swipe(0, 350, 1500)).toBe(2500);
    expect(swipe(2500, 2850, 1500)).toBe(5000);
    expect(swipe(5000, 4650, -1500)).toBe(2500);
  });

  it("needs no speed, only a clear movement", () => {
    expect(swipe(0, 300)).toBe(2500);
    expect(swipe(2500, 2560)).toBe(2500);
  });

  it("counts a short, quick flick", () => {
    expect(swipe(0, 40, 900)).toBe(2500);
  });

  it("follows a finger that changes its mind", () => {
    expect(swipe(0, 400, -900)).toBe(0);
    expect(swipe(1600, 1300, -900)).toBe(0);
  });

  it("ends at the last stop", () => {
    expect(swipe(5000, 5000, 900)).toBe(5000);
  });

  it("walks a corridor one screen at a time", () => {
    const screens = [0, 800, 1600];
    const walk = (from: number, now: number, speed: number) =>
      swipedTo(from, now, speed, screens, 1000);
    expect(walk(0, 350, 1500)).toBe(800);
    expect(walk(0, 850, 1500)).toBe(800);
    expect(walk(800, 450, -1500)).toBe(0);
  });
});
