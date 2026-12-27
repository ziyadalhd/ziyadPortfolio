import * as THREE from "three";

import { Spring } from "../spring";
import { blend, closeTo, CORRIDOR_SIZE, enterTo, viewAt } from "./boarding";
import { amongPlanets, leavingAt } from "./orbits";
import { signalView } from "./signal";

const { clamp, damp, lerp, smoothstep } = THREE.MathUtils;
/** Seconds from the first screen into the far galaxy. */
const LEAP = 2.8;
/** Seconds for the planets to travel along their arcs and back. */
const YEAR = 64;

/** The door and the window are narrow: no swaying on the way through. */
const steady = (progress: number) =>
  1 -
  smoothstep(progress, 2.15, 2.35) * (1 - smoothstep(progress, 2.6, 2.85)) -
  smoothstep(progress, 3.02, 3.12) * (1 - smoothstep(progress, 3.5, 3.9));

/** Where the visitor is on the journey, and what they see from there. */
export class Traveller {
  /** 0 first screen, 1 Earth, 2 station, 3 inside it, 4 project orbit, 5 the end. */
  goal = 0;
  private readonly way: Spring;
  /** The furthest stop that has loaded. */
  furthest = 2;
  /** The astronaut's own progress, a little behind the visitor's. */
  private readonly wake: Spring;
  /** Along the corridor, from 0 to 1. */
  walkGoal = 0;
  /** The screen or planet the visitor chose, and how close it has come. */
  chosen = 0;
  closeGoal = 0;
  private readonly approach = new Spring(7);
  readonly pointer = new THREE.Vector2();
  private readonly walk: Spring;
  private readonly sway = new THREE.Vector2();
  /** Diving into the galaxy, from 0 to 1; null outside a leap. */
  leap: number | null = null;
  /** From 1 to 0 while the astronaut catches up after a leap. */
  arrival = 0;
  /** How far the planets have gone around, in radians. */
  turned = 0;
  /** The planets wait while the visitor points at one. */
  pointing = false;
  private pace = 1;

  /** `limit`: stops a second, at most, between two neighbours. */
  constructor(limit: number) {
    this.way = new Spring(8, limit);
    this.wake = new Spring(6, limit);
    // A turn to the next screen takes as calm a time.
    this.walk = new Spring(8, limit * 0.6);
  }

  get progress() {
    return this.way.value;
  }
  /** Standing still at a stop, or anywhere else. */
  get resting() {
    return this.progress === Math.min(this.goal, this.furthest);
  }
  get flight() {
    return this.wake.value;
  }
  get close() {
    return this.approach.value;
  }

  /** How much of the orbit the far galaxy has become; null between the two. */
  get dive() {
    return this.leap ?? (this.progress > 4 ? 5 - this.progress : null);
  }

  /** Move towards the goals: smoothly, or at once when nothing may move. */
  follow(delta: number) {
    const { pointer, sway } = this;
    const goal = Math.min(this.goal, this.furthest);
    // Easing alone never quite arrives.
    const ease = (now: number, to: number, speed: number) =>
      delta && Math.abs(to - now) > 0.0005 ? damp(now, to, speed, delta) : to;
    this.way.follow(goal, delta);
    this.wake.follow(goal, delta);
    this.walk.follow(this.walkGoal, delta);
    this.approach.follow(this.closeGoal, delta);
    this.arrival = ease(this.arrival, 0, 2.2);
    const rest = this.pointing || this.closeGoal > 0;
    this.pace = ease(this.pace, Number(!rest), 3);
    this.turned += (delta * this.pace * Math.PI * 2) / YEAR;
    if (this.leap !== null) {
      // The dive waits half way if the planets are still loading.
      const end = this.furthest >= 4 ? 1 : Math.max(this.leap, 0.4);
      this.leap = Math.min(end, this.leap + delta / LEAP);
    }
    if (!delta) return;
    sway.x = damp(sway.x, pointer.x * 0.2, 2, delta);
    sway.y = damp(sway.y, pointer.y * 0.12, 2, delta);
  }

  startLeap() {
    this.leap = 0;
  }

  /** Stand at the goal at once: the view there is the one the leap ended on. */
  land() {
    const here = Math.min(this.goal, this.furthest);
    this.way.set(here);
    this.wake.set(here);
    this.leap = null;
    this.arrival = 1;
  }

  private view(planet: string, aspect: number) {
    const { progress } = this;
    if (progress > 4)
      return { ...signalView(progress, aspect), view: 35, inside: false };
    if (progress === 4) {
      const pose = amongPlanets(planet, this.close, this.turned, aspect);
      return { ...pose, view: 35, inside: false };
    }
    const stand = blend(
      enterTo(progress, this.walk.value, aspect),
      closeTo(this.chosen, aspect),
      smoothstep(this.close, 0, 1),
    );
    return progress > 3
      ? leavingAt(progress, stand, aspect)
      : viewAt(progress, stand, aspect);
  }

  /** Put the camera in place; true while it is inside the station. */
  look(camera: THREE.PerspectiveCamera, planet: string) {
    const { progress, sway, close } = this;
    const { eye, turn, view, inside } = this.view(planet, camera.aspect);
    camera.position.copy(eye);
    camera.quaternion.copy(turn);
    // The corridor is tiny, and so are steps inside it.
    const small =
      progress > 3
        ? 1 - smoothstep(progress, 3.4, 4)
        : clamp(progress - 2, 0, 1) ** 0.3;
    const step =
      lerp(1, CORRIDOR_SIZE, small) * (1 - close * 0.7) * steady(progress);
    camera.translateX(sway.x * step);
    camera.translateY(sway.y * step);
    camera.near = progress > 2 && progress < 3.6 ? 0.01 : 0.1;
    camera.fov = view;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    return inside;
  }
}
