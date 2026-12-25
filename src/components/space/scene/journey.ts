import * as THREE from "three";

import { isTall } from "../layout";

/** Half the height the camera sees, one unit away. */
export const VIEW = Math.tan(THREE.MathUtils.degToRad(35 / 2));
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

/** The first screen: a horizon from below, with the sun behind it. */
const horizon = () => ({
  position: new THREE.Vector3(0, -37.2, -40),
  latitude: -49,
  longitude: 48,
  sway: 18,
  sun: new THREE.Vector3(-0.42, 0.3, -0.86).normalize(),
});
type EarthView = ReturnType<typeof horizon>;

/** The launch site: evening over Arabia, and the whole Earth in view. */
const landed = (aspect: number): EarthView => ({
  position: isTall(aspect)
    ? // As wide as the phone, with room for the words below.
      spot(0.5, 0.37, EARTH_RADIUS / (0.43 * 2 * VIEW * aspect), aspect)
    : spot(0.36, 0.53, 118, aspect),
  latitude: 17,
  longitude: 45,
  sway: 2.5,
  sun: new THREE.Vector3(-0.93, 0.34, -0.24).normalize(),
});

/** Below the station, the night giving way to the day. */
const below = (aspect: number): EarthView => ({
  position: new THREE.Vector3(isTall(aspect) ? -2 : -6, -36, -38),
  latitude: -30,
  longitude: 58,
  sway: 2,
  sun: new THREE.Vector3(0.8, 0.12, -0.42).normalize(),
});

/** Where the Earth is, and which place it shows: 1 is landed, 2 the station. */
export function earthAt(progress: number, aspect: number): EarthView {
  const [a, b] =
    progress <= 1
      ? [horizon(), landed(aspect)]
      : [landed(aspect), below(aspect)];
  const t = smootherstep(progress <= 1 ? progress : progress - 1, 0, 1);
  return {
    position: a.position.lerp(b.position, t),
    latitude: lerp(a.latitude, b.latitude, t),
    longitude: lerp(a.longitude, b.longitude, t),
    sway: lerp(a.sway, b.sway, t),
    sun: a.sun.lerp(b.sun, t).normalize(),
  };
}

type Moment = {
  at: number;
  place: number[];
  /** Lean, turn and roll of the body. */
  turn: number[];
  thrust: number;
};

/** Comes from behind the visitor, flies to the Earth, then to the station. */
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
    {
      at: 1.5,
      place: spot(
        tall ? 0.4 : 0.42,
        tall ? 0.72 : 0.8,
        tall ? 9 : 6.6,
        aspect,
      ).toArray(),
      turn: [0.95, 2.9, -0.25],
      thrust: 1.1,
    },
    {
      at: 2,
      place: spot(
        tall ? 0.7 : 0.665,
        tall ? 0.68 : 0.69,
        tall ? 9.5 : 6.4,
        aspect,
      ).toArray(),
      turn: [0.75, 2.35, -0.2],
      thrust: 1.1,
    },
  ];
}

/** Place, turn and thrust up to the station; null before the journey begins. */
export function astronautAt(progress: number, aspect: number) {
  const moments = flight(aspect);
  if (progress <= moments[0].at) return null;
  const last = moments.length - 1;
  const ahead = moments.findIndex(({ at }) => at >= progress);
  const next = ahead < 0 ? last : Math.max(1, ahead);
  const [a, b] = [moments[next - 1], moments[next]];
  const t = (Math.min(progress, 2) - a.at) / (b.at - a.at);
  const path = new THREE.CatmullRomCurve3(
    moments.map(({ place }) => new THREE.Vector3().fromArray(place)),
  );
  return {
    place: path.getPoint((next - 1 + t) / last),
    turn: a.turn.map((angle, i) => lerp(angle, b.turn[i], t)),
    thrust: lerp(a.thrust, b.thrust, t),
  };
}
