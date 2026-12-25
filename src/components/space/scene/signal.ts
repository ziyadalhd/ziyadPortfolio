import * as THREE from "three";

import { FAR, isTall } from "../layout";
import type { Flight } from "./astronaut";
import type { Pose } from "./boarding";
import { spot, VIEW } from "./journey";
import { exploringAt, orbitAt, overview } from "./orbits";

const { lerp, smootherstep, smoothstep } = THREE.MathUtils;

/** How far the visitor draws back from the orbit until all is small. */
const RETREAT = 34;
const ONE = new THREE.Vector3(1, 1, 1);

type Far = {
  /** Where it comes into view, then where it rests: across, down, depth. */
  from: [number, number, number];
  depth: number;
};
type FarView = { station: Far; earth: Far; size: number };

const WIDE: FarView = {
  station: { from: [-0.35, -0.5, 9], depth: 24 },
  earth: { from: [-0.7, 1.5, 150], depth: 377 },
  size: 0.15,
};
const TALL: FarView = {
  station: { from: [-0.9, -0.3, 9], depth: 30 },
  earth: { from: [-1.2, 1.4, 190], depth: 900 },
  size: 0.1,
};

/** From 0 among the planets to 1 at the end. */
const drawnBack = (progress: number) => smootherstep(progress - 4, 0, 1);

const frameOf = ({ eye, turn }: Pose) =>
  new THREE.Matrix4().compose(eye, turn, ONE);

/** The visitor, from the orbit (4) straight back to where all is seen (5). */
export function signalView(progress: number, aspect: number): Pose {
  const frame = orbitAt(aspect).multiply(frameOf(overview(aspect)));
  const eye = new THREE.Vector3(0, 0, RETREAT * drawnBack(progress));
  const turn = new THREE.Quaternion().setFromRotationMatrix(frame);
  return { eye: eye.applyMatrix4(frame), turn };
}

/** The visitor's own frame: everything far away is placed by the view. */
export const viewFrame = (progress: number, aspect: number) =>
  frameOf(signalView(progress, aspect));

function placed(name: "station" | "earth", progress: number, aspect: number) {
  const tall = isTall(aspect);
  const { from, depth } = (tall ? TALL : WIDE)[name];
  const { x, y } = FAR[tall ? "tall" : "wide"][name];
  const [left, top, near] = from;
  // Distance grows evenly to the eye when it grows by a share, not a step.
  const t = drawnBack(progress);
  const away = Math.exp(lerp(Math.log(near), Math.log(depth), t));
  return spot(lerp(left, x, t), lerp(top, y, t), away, aspect);
}

/** The station, tiny and whole. */
export function farStation(progress: number, aspect: number) {
  const { size } = isTall(aspect) ? TALL : WIDE;
  return viewFrame(progress, aspect).multiply(
    new THREE.Matrix4().compose(
      placed("station", progress, aspect),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(0.5, -0.5, 0.15)),
      new THREE.Vector3().setScalar(size),
    ),
  );
}

/** The whole Earth by day, with Arabia in sight. */
export function farEarth(progress: number, aspect: number) {
  const { eye, turn } = signalView(progress, aspect);
  return {
    position: placed("earth", progress, aspect).applyQuaternion(turn).add(eye),
    latitude: 14,
    longitude: 46,
    sway: 3,
    sun: new THREE.Vector3(0.72, 0.5, 0.45).normalize().applyQuaternion(turn),
    frame: turn,
  };
}

/** From the astronaut's waist to the middle of the visor, and its width. */
const TO_VISOR = new THREE.Vector3(0, 0.793, 0.2);
const VISOR_WIDTH = 0.338;
/** The astronaut's size up close, and small in the distance before that. */
const CLOSE = 3;
const SMALL = 0.5;

/** Where the astronaut floats so that the visor fills its place on the page. */
function closeUp(aspect: number) {
  const tall = isTall(aspect);
  const { x, y, size } = FAR[tall ? "tall" : "wide"].visor;
  // A phone is measured across. Lying down it is low, and needs more of it.
  const across = tall
    ? size * aspect
    : size * lerp(1, 1.5, smoothstep(aspect, 1.85, 2.1));
  const depth = (VISOR_WIDTH * CLOSE) / (2 * VIEW * across);
  // The shortest phones need the room above the helmet for the words.
  const lower = tall ? 0.07 * smoothstep(aspect, 0.56, 0.66) : 0;
  return spot(x, y + lower, depth, aspect).addScaledVector(TO_VISOR, -CLOSE);
}

/**
 * The astronaut leaves the planets with the visitor, turns around in the
 * distance, and flies up until the two are face to face.
 */
export function signallingAt(progress: number, aspect: number): Flight {
  const t = drawnBack(progress);
  const from = exploringAt(4, aspect);
  const start = viewFrame(4, aspect).invert();
  const { eye, turn } = signalView(progress, aspect);
  const way = new THREE.CatmullRomCurve3([
    from.place.applyMatrix4(start),
    spot(isTall(aspect) ? 0.8 : 0.76, 0.66, 11, aspect),
    closeUp(aspect),
  ]);
  const facing = smoothstep(t, 0.3, 0.95);
  const near = smoothstep(t, 0.4, 1);
  return {
    place: way.getPoint(t).applyQuaternion(turn).add(eye),
    turn: from.turn.map((angle) => lerp(angle, 0, facing)),
    thrust: lerp(from.thrust, 0.5, t) + Math.sin(Math.PI * t) * 0.6,
    size: Math.exp(
      lerp(
        lerp(Math.log(from.size!), Math.log(SMALL), Math.min(1, t / 0.4)),
        Math.log(CLOSE),
        near,
      ),
    ),
    frame: from.frame!.slerp(turn, t),
    facing,
  };
}
