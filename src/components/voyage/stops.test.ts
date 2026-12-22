import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { projects } from "@/data/portfolio";
import { stops } from "./stops";

describe("the journey", () => {
  it("visits every project once", () => {
    const visited = stops.flatMap((stop) => stop.slug ?? []);
    expect(visited.toSorted()).toEqual(projects.map((p) => p.slug).toSorted());
  });

  it("gives every stop its own anchor", () => {
    expect(new Set(stops.map((stop) => stop.id)).size).toBe(stops.length);
  });

  it.each([
    "astronaut.glb",
    "station.glb",
    "home-surface.webp",
    "helmet.webp",
    "bayn-mini.webp",
  ])("ships %s", (file) =>
    expect(existsSync(`public/space/${file}`)).toBe(true),
  );
});
