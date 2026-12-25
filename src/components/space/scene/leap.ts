import * as THREE from "three";

import { GALAXY, isTall } from "../layout";
import { GALAXY_RADIUS, GALAXY_TILT } from "./galaxy";
import { spot } from "./journey";
import { ORBIT_RADIUS, overview } from "./orbits";

const { lerp, smoothstep } = THREE.MathUtils;

/** The galaxy fills the orbit's frame, so that one can grow into the other. */
export const GALAXY_IN_ORBIT = ORBIT_RADIUS / GALAXY_RADIUS;

/**
 * The far galaxy is the project orbit, seen from the first screen. This is the
 * orbit's frame while the galaxy grows from its corner (0) into the view (1).
 */
export function leapAt(leap: number, screens: number, aspect: number) {
  const t = smoothstep(leap, 0, 1);
  const { x, y, size } = GALAXY[isTall(aspect) ? "tall" : "wide"];
  const { eye, turn } = overview(aspect);
  const back = turn.clone().invert();
  const start = size / GALAXY_IN_ORBIT;
  return {
    position: spot(x, y - screens, 30, aspect).lerp(
      eye.clone().negate().applyQuaternion(back),
      t,
    ),
    turn: new THREE.Quaternion().setFromEuler(GALAXY_TILT).slerp(back, t),
    size: Math.exp(lerp(Math.log(start), 0, t)),
  };
}
