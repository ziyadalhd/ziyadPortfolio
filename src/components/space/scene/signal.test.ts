import * as THREE from "three";
import { describe, expect, it } from "vitest";

import { FAR } from "../layout";
import type { Flight } from "./astronaut";
import { amongPlanets, exploringAt } from "./orbits";
import { farEarth, farStation, signallingAt, signalView } from "./signal";

/** The middle of the visor of an astronaut who looks at the visitor. */
const visorOf = ({ place, size, frame }: Flight) =>
  new THREE.Vector3(0, 0.793, 0.2)
    .multiplyScalar(size!)
    .applyQuaternion(frame!)
    .add(place);

describe.each([
  ["wide", 16 / 9],
  ["tall", 390 / 844],
] as const)("the end of the journey (%s)", (shape, aspect) => {
  /** A point on the page at the end, as shares of the screen. */
  const onPage = (point: THREE.Vector3) => {
    const camera = new THREE.PerspectiveCamera(35, aspect, 0.1, 700);
    const { eye, turn } = signalView(5, aspect);
    camera.position.copy(eye);
    camera.quaternion.copy(turn);
    camera.updateMatrixWorld();
    const { x, y } = point.project(camera);
    return { x: (x + 1) / 2, y: (1 - y) / 2 };
  };

  it("draws back from the very view among the planets", () => {
    const among = amongPlanets("wasl", 0, 0, aspect);
    const { eye, turn } = signalView(4, aspect);
    expect(eye.distanceTo(among.eye)).toBeLessThan(0.001);
    expect(turn.angleTo(among.turn)).toBeLessThan(0.001);
  });

  it("takes the astronaut along from where they float", () => {
    const before = exploringAt(4, aspect);
    const after = signallingAt(4, aspect);
    expect(after.place.distanceTo(before.place)).toBeLessThan(0.001);
    expect(after.size).toBeCloseTo(before.size!);
  });

  it("ends with everything where its name waits", () => {
    const things = {
      earth: farEarth(5, aspect).position,
      station: new THREE.Vector3().setFromMatrixPosition(farStation(5, aspect)),
      visor: visorOf(signallingAt(5, aspect)),
    };
    for (const [name, place] of Object.entries(things)) {
      const { x, y } = onPage(place);
      const goal = FAR[shape][name as keyof typeof things];
      expect(x).toBeCloseTo(goal.x, 3);
      expect(y).toBeCloseTo(goal.y, 3);
    }
  });
});
