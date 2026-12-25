import * as THREE from "three";

import { isTall } from "../layout";

/** Half the height the camera sees, one unit away. */
const VIEW = Math.tan(THREE.MathUtils.degToRad(35 / 2));
export const EARTH_RADIUS = 30;
const { lerp, smootherstep } = THREE.MathUtils;

/** The world point behind a spot on the screen (0 to 1), at a given depth. */
export function spot(x: number, y: number, depth: number, aspect: number) {
  const half = VIEW * depth;
  return new THREE.Vector3(
    (x * 2 - 1) * half * aspect,
    (1 - y * 2) * half,
    -depth,
  );
}

/** First screen: the sun behind the horizon. Launch site: evening over Arabia. */
const SUNS = [
  new THREE.Vector3(-0.42, 0.3, -0.86).normalize(),
  new THREE.Vector3(-0.93, 0.34, -0.24).normalize(),
];
const HORIZON = new THREE.Vector3(0, -37.2, -40);

/** Where the Earth is, and which place it shows, from 0 (space) to 1 (landed). */
export function earthAt(progress: number, aspect: number) {
  const t = smootherstep(progress, 0, 1);
  const landed = isTall(aspect)
    ? // As wide as the phone, with room for the words below.
      spot(0.5, 0.37, EARTH_RADIUS / (0.43 * 2 * VIEW * aspect), aspect)
    : spot(0.36, 0.53, 118, aspect);
  return {
    position: HORIZON.clone().lerp(landed, t),
    latitude: lerp(-49, 17, t),
    longitude: lerp(48, 45, t),
    sway: lerp(18, 2.5, t),
    sun: SUNS[0].clone().lerp(SUNS[1], t).normalize(),
  };
}

type Moment = {
  at: number;
  place: number[];
  /** Lean, turn and roll of the body. */
  turn: number[];
  thrust: number;
};

/** The astronaut comes from behind the visitor and flies ahead to the Earth. */
function flight(aspect: number): Moment[] {
  const tall = isTall(aspect);
  const end = tall
    ? spot(0.17, 0.55, 12.5, aspect)
    : spot(0.135, 0.6, 8.2, aspect);
  const side = tall ? 0.35 : 1;
  return [
    { at: 0.04, place: [-1.1 * side, -1.3, 1.4], turn: [1, 3, 0], thrust: 1 },
    {
      at: 0.34,
      place: [-0.75 * side, -0.35, -3.6],
      turn: [0.95, 2.95, -0.12],
      thrust: 1,
    },
    {
      at: 0.68,
      place: [lerp(0, end.x, 0.55), end.y + 0.5, lerp(-3.6, end.z, 0.65)],
      turn: [0.75, 2.8, 0.1],
      thrust: 0.8,
    },
    { at: 1, place: end.toArray(), turn: [0.5, 2.5, 0.25], thrust: 0.45 },
  ];
}

/** Place, turn and thrust of the astronaut; null before the journey begins. */
export function astronautAt(progress: number, aspect: number) {
  const moments = flight(aspect);
  if (progress <= moments[0].at) return null;
  const next = Math.max(
    1,
    moments.findIndex(({ at }) => at >= progress),
  );
  const [a, b] = [moments[next - 1], moments[next]];
  const t = (Math.min(progress, 1) - a.at) / (b.at - a.at);
  const path = new THREE.CatmullRomCurve3(
    moments.map(({ place }) => new THREE.Vector3().fromArray(place)),
  );
  return {
    place: path.getPoint((next - 1 + t) / (moments.length - 1)),
    turn: a.turn.map((angle, i) => lerp(angle, b.turn[i], t)),
    thrust: lerp(a.thrust, b.thrust, t),
  };
}
