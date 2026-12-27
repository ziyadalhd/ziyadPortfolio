import { describe, expect, it } from "vitest";

import { doneOf, wayFrom, wayOn } from "./ways";

const stops = [0, 100, 300];

describe("the trail between two stops", () => {
  it("starts at the stop the visitor leaves", () => {
    expect(wayFrom(stops, 0)).toBe(0);
    expect(wayFrom(stops, 99)).toBe(1);
    expect(wayFrom(stops, 200)).toBe(1);
  });

  it("ends at the last stop", () => {
    expect(wayFrom(stops, 300)).toBe(1);
    expect(doneOf(stops, 1, 320)).toBe(1);
  });

  it("is complete on arrival, and the next begins when they move on", () => {
    expect(wayOn(stops, 0, 100)).toBe(0);
    expect(doneOf(stops, 0, 100)).toBe(1);
    expect(wayOn(stops, 0, 110)).toBe(1);
    expect(wayOn(stops, 1, 90)).toBe(0);
  });
});
