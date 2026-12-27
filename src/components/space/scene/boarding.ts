import * as THREE from "three";

import { isShort, isTall } from "../layout";
import { earthAt, spot } from "./journey";

const { degToRad, lerp, radToDeg, smoothstep } = THREE.MathUtils;

/** The corridor model sits in the station model with its door on the hatch. */
export const HATCH = new THREE.Vector3(0, -0.55, 2.6);
export const DOOR = 1.3;
export const CORRIDOR_SIZE = 0.2;
const STATION_SIZE = 0.7;

/** A point in the corridor: to the right, along it, and up. */
const inside = (x: number, along: number, up: number) =>
  new THREE.Vector3(x, up, -along);

/** Width and height of a screen in the corridor model. */
export const SCREEN = { width: 0.84, height: 0.535 };

/** Each screen as a frame in the corridor: right, up and outwards. */
export const SCREENS = [
  { side: 1, x: 0.83, along: 1.75, turn: 50 },
  { side: -1, x: 0.83, along: 1.75, turn: 50 },
  { side: 1, x: 0.565, along: 4.2, turn: 46 },
  { side: -1, x: 0.565, along: 4.2, turn: 46 },
].map(({ side, x, along, turn }) =>
  new THREE.Matrix4()
    .makeRotationY(-side * degToRad(turn))
    .setPosition(inside(side * x, along, 0.06)),
);

/** Where the station waits, seen from outside. It arrives from 1 to 2. */
export function stationAt(progress: number, aspect: number) {
  const tall = isTall(aspect);
  const t = smoothstep(progress, 1, 2);
  const place = tall
    ? spot(0.5, 0.47, 27, aspect)
    : spot(0.37, 0.45, 13.2, aspect);
  const far = spot(tall ? 1.9 : 1.5, -0.1, 34, aspect);
  const turn = new THREE.Euler(0.42 + (1 - t) * 0.25, -0.72 - (1 - t), 0.08);
  return new THREE.Matrix4().compose(
    far.lerp(place, t),
    new THREE.Quaternion().setFromEuler(turn),
    new THREE.Vector3().setScalar(STATION_SIZE),
  );
}

/** The corridor's own space, as a frame in the world. */
export function corridorAt(aspect: number) {
  const { x, y, z } = HATCH;
  return stationAt(2, aspect).multiply(
    new THREE.Matrix4()
      .makeScale(CORRIDOR_SIZE, CORRIDOR_SIZE, CORRIDOR_SIZE)
      .setPosition(x, y, z - DOOR * CORRIDOR_SIZE),
  );
}

export type Pose = { eye: THREE.Vector3; turn: THREE.Quaternion };

export function facing(eye: THREE.Vector3, target: THREE.Vector3): Pose {
  const look = new THREE.Matrix4().lookAt(eye, target, new THREE.Vector3(0, 1));
  return { eye, turn: new THREE.Quaternion().setFromRotationMatrix(look) };
}

export const blend = (a: Pose, b: Pose, t: number): Pose => ({
  eye: a.eye.clone().lerp(b.eye, t),
  turn: a.turn.clone().slerp(b.turn, t),
});

/** The view opens up inside: the corridor is seen whole on any wide screen. */
export const insideView = (aspect: number) =>
  isTall(aspect) ? 62 : Math.min(62, 2 * radToDeg(Math.atan(0.75 / aspect)));

/** How far to stand so that a length fills a share of the view. */
const distance = (length: number, share: number, view: number) =>
  length / share / (2 * Math.tan(degToRad(view / 2)));

/** Standing before a screen, `aside` degrees away from facing it squarely. */
function before(index: number, away: number, aside = 0): Pose {
  const frame = SCREENS[index];
  const center = new THREE.Vector3().setFromMatrixPosition(frame);
  const out = new THREE.Vector3(0, 0, 1)
    .applyAxisAngle(new THREE.Vector3(0, 1), degToRad(aside))
    .transformDirection(frame);
  return facing(center.clone().addScaledVector(out, away), center);
}

/** Close enough to read a screen. The dialog's size follows these shares. */
export function closeTo(index: number, aspect: number) {
  const view = insideView(aspect);
  const { width, height } = SCREEN;
  return before(
    index,
    isTall(aspect)
      ? distance(height, isShort(aspect) ? 0.76 : 0.62, view)
      : Math.max(
          distance(width, 0.62 * aspect, view),
          distance(height, 0.7, view),
        ),
  );
}

/** Just inside the door, where the whole corridor lies ahead. */
const atDoor = () => facing(inside(0, -0.72, 0.1), inside(0, 5, 0.03));

/** On a phone the screens are too small from the door: walk to each in turn. */
export function walkTo(walk: number, aspect: number): Pose {
  if (!isTall(aspect)) return atDoor();
  const away = distance(SCREEN.width, 0.86 * aspect, insideView(aspect));
  const stops = SCREENS.map((_, i) => before(i, away, i % 2 ? -14 : 14));
  const step = Math.min(walk, 0.9999) * (stops.length - 1);
  const from = Math.floor(step);
  return blend(
    stops[from],
    stops[from + 1],
    smoothstep(step - from, 0.15, 0.85),
  );
}

/** In through the door, and on to where the visitor stands in the corridor. */
export const enterTo = (progress: number, walk: number, aspect: number) =>
  blend(atDoor(), walkTo(walk, aspect), smoothstep(progress, 2.65, 3));

export const turnOf = (frame: THREE.Matrix4) =>
  new THREE.Quaternion().setFromRotationMatrix(
    new THREE.Matrix4().extractRotation(frame),
  );

/** While the visitor boards, the Earth slides behind the round window. */
export function earthBoarding(progress: number, aspect: number) {
  const view = earthAt(2, aspect);
  const corridor = corridorAt(aspect);
  const frame = turnOf(corridor);
  const t = smoothstep(progress, 2.1, 2.8);
  const { position, sun } = view;
  const eye = new THREE.Vector3().setFromMatrixPosition(corridor);
  // It sinks out of the way when the visitor leaves through the window.
  const sink = 26 * smoothstep(progress, 3.05, 3.5);
  const behind = new THREE.Vector3(5, -27 - sink, -40)
    .applyQuaternion(frame)
    .add(eye);
  const away = lerp(position.length(), behind.length(), t);
  position.lerp(behind, t).setLength(away);
  sun.lerp(
    new THREE.Vector3(-0.75, 0.3, -0.3).normalize().applyQuaternion(frame),
    t,
  );
  sun.normalize();
  return {
    ...view,
    latitude: lerp(view.latitude, -20, t),
    longitude: lerp(view.longitude, 44, t),
    frame: new THREE.Quaternion().slerp(frame, t),
  };
}

/** From 1 to 0: fast at first, then ever more gently towards the door. */
const approach = (t: number, strength: number) =>
  (Math.exp(-strength * t) - Math.exp(-strength)) / (1 - Math.exp(-strength));

/**
 * The visitor's view, from waiting outside (2) to standing inside (3).
 * `stand` is the final pose, in the corridor's space.
 */
export function viewAt(progress: number, stand: Pose, aspect: number) {
  const start = new THREE.Vector3();
  const level = new THREE.Quaternion();
  if (progress <= 2)
    return { eye: start, turn: level, view: 35, inside: false };
  const t = Math.min(progress - 2, 1);
  const corridor = corridorAt(aspect);
  const far = approach(t * t * (3 - 2 * t), 6);
  const away = start
    .clone()
    .applyMatrix4(corridor.clone().invert())
    .sub(stand.eye);
  // Straight through the door: sideways distance fades sooner than depth.
  const eye = new THREE.Vector3(
    away.x * far ** 2,
    away.y * far ** 2,
    away.z * far,
  ).add(stand.eye);
  // A little early: the camera cannot see what is closer than its near plane.
  const within = eye.z < DOOR + 0.1;
  const depth = eye.z;
  eye.applyMatrix4(corridor);

  const door = new THREE.Vector3(0, 0, DOOR).applyMatrix4(corridor);
  const turn = level.slerp(facing(eye, door).turn, smoothstep(t, 0, 0.32));
  const last = turnOf(corridor).multiply(stand.turn);
  turn.slerp(last, 1 - smoothstep(depth, 1.6, 6));
  return {
    eye,
    turn,
    view: lerp(35, insideView(aspect), smoothstep(t, 0.2, 1)),
    inside: within,
  };
}

/** The astronaut flies to the hatch, goes in first and waits at the window. */
export function boardingAt(progress: number, aspect: number) {
  const tall = isTall(aspect);
  const corridor = corridorAt(aspect);
  const size = new THREE.Vector3().setFromMatrixScale(corridor).x;
  const t = Math.min(progress - 2, 1);
  const outside = tall
    ? spot(0.7, 0.68, 9.5, aspect)
    : spot(0.665, 0.69, 6.4, aspect);
  const waiting = outside.clone().applyMatrix4(corridor.clone().invert());
  const door = new THREE.Vector3(0, 0, 2.2);
  const window = inside(0.1, 6, -0.1);

  const out = Math.min(t / 0.32, 1);
  const through = smoothstep(t, 0.27, 0.72);
  const far = approach(out * out * (3 - 2 * out), 4);
  const place = waiting.sub(door);
  place.set(place.x * far ** 1.4, place.y * far ** 1.4, place.z * far);
  place.add(door).lerp(window, through).applyMatrix4(corridor);
  return {
    place,
    turn: [
      lerp(lerp(0.75, 1.1, out), 0.24, through),
      lerp(lerp(2.35, Math.PI, out), 3.42, through),
      lerp(lerp(-0.2, 0, out), -0.16, through),
    ],
    thrust: lerp(1.1, 0.12, through),
    size: Math.exp(
      lerp(Math.log(0.62), Math.log(0.72 * size), smoothstep(out, 0, 0.9)),
    ),
    frame: new THREE.Quaternion().slerp(
      turnOf(corridor),
      smoothstep(out, 0, 0.8),
    ),
  };
}
