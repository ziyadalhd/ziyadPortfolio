import * as THREE from "three";

import { isTall } from "../layout";
import type { Flight } from "./astronaut";
import {
  blend,
  boardingAt,
  corridorAt,
  facing,
  insideView,
  type Pose,
  turnOf,
} from "./boarding";
import { spot } from "./journey";

const { degToRad, lerp, smootherstep, smoothstep } = THREE.MathUtils;

/** The round window at the end of the corridor, and the way beyond it. */
const WINDOW = 8.4;
const BEYOND = 48;

/**
 * How wide each orbit is, where on it the planet rests, and its radius. The
 * planet travels slowly between two angles around that rest: any further, and
 * it would leave the view, or cover a name or another planet.
 */
type Orbit = {
  away: number;
  angle: number;
  size: number;
  arc: [from: number, to: number];
};
const WIDE: Record<string, Orbit> = {
  wasl: { away: 3.5, angle: 139, size: 0.74, arc: [-24, 14] },
  "h2o-calm": { away: 5.3, angle: 60, size: 0.84, arc: [-14, 24] },
  "wedding-greetings": { away: 7.2, angle: 205, size: 0.9, arc: [-12, 6] },
  bayn: { away: 8.9, angle: 331, size: 0.95, arc: [-20, 2] },
};
const TALL: Record<string, Orbit> = {
  wasl: { away: 2.6, angle: 128, size: 0.62, arc: [-28, 28] },
  "h2o-calm": { away: 4.3, angle: 55, size: 0.78, arc: [-1, 28] },
  "wedding-greetings": { away: 4.6, angle: 241, size: 0.72, arc: [-10, 6] },
  bayn: { away: 6.1, angle: 293, size: 0.8, arc: [-12, 5] },
};
export const ORBIT_RADIUS = 11.5;
/** Bayn needs room for its ring. */
const ROOM: Record<string, number> = { bayn: 1.28 };

export const orbitOf = (slug: string, aspect: number) =>
  (isTall(aspect) ? TALL : WIDE)[slug];

/** Where a planet is on its orbit; `turned` goes round once per there and back. */
export function planetAt(slug: string, turned: number, aspect: number) {
  const { away, angle, arc } = orbitOf(slug, aspect);
  const middle = (arc[0] + arc[1]) / 2;
  const reach = (arc[1] - arc[0]) / 2;
  const rest = Math.asin(-middle / reach);
  const now = degToRad(angle + middle + reach * Math.sin(turned + rest));
  return new THREE.Vector3(Math.cos(now) * away, 0, Math.sin(now) * away);
}

/** The whole system in view. */
export const overview = (aspect: number): Pose =>
  isTall(aspect)
    ? facing(new THREE.Vector3(0, 19, 17.5), new THREE.Vector3(0, 0, -1))
    : facing(new THREE.Vector3(0, 5.3, 15.4), new THREE.Vector3(0, -0.35, 0));

/** Beside a planet, with room for its story. */
export function openView(slug: string, turned: number, aspect: number): Pose {
  const { turn } = overview(aspect);
  const size = orbitOf(slug, aspect).size * (ROOM[slug] ?? 1);
  const beside = isTall(aspect)
    ? spot(0.5, 0.215, size / (0.32 * aspect * 0.63), aspect)
    : spot(0.235, 0.53, size * 5.58 * Math.max(1, 1.5 / aspect), aspect);
  const eye = planetAt(slug, turned, aspect).sub(beside.applyQuaternion(turn));
  return { eye, turn };
}

const frameOf = ({ eye, turn }: Pose) =>
  new THREE.Matrix4().compose(eye, turn, new THREE.Vector3(1, 1, 1));

/** The system's own space: straight ahead of the station's window. */
export function orbitAt(aspect: number) {
  const corridor = corridorAt(aspect);
  const turn = turnOf(corridor);
  const eye = new THREE.Vector3(0, 0, -WINDOW)
    .applyMatrix4(corridor)
    .add(new THREE.Vector3(0, 0, -BEYOND).applyQuaternion(turn));
  return frameOf({ eye, turn }).multiply(frameOf(overview(aspect)).invert());
}

/** From the corridor (3) out of the round window, to the system (4). */
export function leavingAt(progress: number, stand: Pose, aspect: number) {
  const t = Math.min(progress - 3, 1);
  const corridor = corridorAt(aspect);
  const turn = turnOf(corridor);
  const along = Math.min(t / 0.4, 1) ** 1.6;
  const center = 1 - smoothstep(t, 0, 0.3);
  const eye = new THREE.Vector3(
    stand.eye.x * center,
    stand.eye.y * center,
    lerp(stand.eye.z, -WINDOW, along),
  ).applyMatrix4(corridor);
  const out = Math.max(0, (t - 0.4) / 0.6);
  const far = BEYOND * (out * 0.06 + 0.94 * smootherstep(out, 0, 1));
  eye.add(new THREE.Vector3(0, 0, -far).applyQuaternion(turn));
  return {
    eye,
    turn: turn.multiply(
      stand.turn.clone().slerp(new THREE.Quaternion(), smoothstep(t, 0, 0.28)),
    ),
    view: lerp(insideView(aspect), 35, smoothstep(t, 0.3, 0.9)),
    inside: along < 1,
  };
}

/** Standing among the planets, or beside the chosen one. */
export function amongPlanets(
  chosen: string,
  close: number,
  turned: number,
  aspect: number,
) {
  const pose = blend(
    overview(aspect),
    openView(chosen, turned, aspect),
    smootherstep(close, 0, 1),
  );
  const frame = orbitAt(aspect);
  return {
    eye: pose.eye.applyMatrix4(frame),
    turn: turnOf(frame).multiply(pose.turn),
  };
}

/** The astronaut leaves by the window first, and floats among the planets. */
export function exploringAt(progress: number, aspect: number): Flight {
  const t = Math.min(progress - 3, 1);
  const from = boardingAt(3, aspect);
  const frame = orbitAt(aspect);
  const corridor = corridorAt(aspect);
  const gate = new THREE.Vector3(0, 0, -WINDOW - 0.6).applyMatrix4(corridor);
  const there = (
    isTall(aspect)
      ? new THREE.Vector3(-1.9, 1.6, 6.1)
      : new THREE.Vector3(-2.9, 0.1, 7.6)
  ).applyMatrix4(frame);
  const start = smoothstep(t, 0, 0.26);
  const out = Math.max(0, (t - 0.24) / 0.7);
  const far = Math.min(1, out * 0.05 + 0.95 * smootherstep(out, 0, 1));
  const place = from.place.lerp(gate, start).lerp(there, far);
  const lean = [1.35, Math.PI, 0];
  const rest = [0.3, 2.75, 0.2];
  return {
    place,
    turn: from.turn.map((angle, i) =>
      lerp(
        lerp(angle, lean[i], smoothstep(t, 0, 0.16)),
        rest[i],
        smoothstep(out, 0.4, 1),
      ),
    ),
    thrust: lerp(from.thrust, 1, start) * lerp(1, 0.7, far),
    size: Math.exp(
      lerp(Math.log(from.size), Math.log(0.62), smoothstep(out, 0, 0.8)),
    ),
    frame: from.frame.slerp(turnOf(frame), smoothstep(out, 0.3, 1)),
  };
}
