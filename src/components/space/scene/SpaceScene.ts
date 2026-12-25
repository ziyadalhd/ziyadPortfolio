import * as THREE from "three";

import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

import { GALAXY, isTall } from "../layout";
import { Astronaut } from "./astronaut";
import {
  blend,
  boardingAt,
  closeTo,
  corridorAt,
  CORRIDOR_SIZE,
  earthBoarding,
  viewAt,
  walkTo,
} from "./boarding";
import { softDot } from "./dot";
import { Earth } from "./earth";
import { Galaxy } from "./galaxy";
import { astronautAt, earthAt, EARTH_RADIUS, spot } from "./journey";
import { SunLight } from "./light";
import { Makkah } from "./makkah";
import { placeScreens } from "./screens";
import { Stars } from "./stars";
import { Station } from "./station";

const { clamp, damp, lerp, smoothstep } = THREE.MathUtils;

export type SceneOptions = {
  canvas: HTMLCanvasElement;
  /** Reduced motion: one still picture. */
  still: boolean;
  /** The words on the station's screens, laid over the picture. */
  screens: HTMLElement[];
  onReady: () => void;
};

/** The live space behind the page. */
export class SpaceScene {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(35, 1, 0.1, 500);
  private readonly timer = new THREE.Timer();
  private readonly pointer = new THREE.Vector2();
  private readonly stars: Stars;
  private readonly galaxy: Galaxy;
  private readonly dot = softDot();
  private readonly makkah = new Makkah(this.dot);
  private earth?: Earth;
  private astronaut?: Astronaut;
  private station?: Station;
  private readonly sun = new SunLight();
  private readonly sway = new THREE.Vector2();
  /** How far the page is scrolled, in screens. */
  private screens = 0;
  /** 0 is the first screen, 1 the launch site, 2 the station, 3 inside it. */
  private goal = 0;
  private progress = 0;
  private flight = 0;
  /** Along the corridor, from 0 to 1. */
  private walkGoal = 0;
  private walk = 0;
  /** The screen the visitor chose, and how close it has come. */
  private chosen = 0;
  private closeGoal = 0;
  private close = 0;
  private frame = 0;
  private slow = 0;
  private ratio = 1;
  private stopped = false;

  constructor(private readonly options: SceneOptions) {
    const { canvas } = options;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: "high-performance",
      stencil: true,
    });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setClearColor("#000");
    const small = Math.min(canvas.clientWidth, canvas.clientHeight) < 600;
    this.stars = new Stars(small ? 5000 : 9000);
    this.galaxy = new Galaxy(small ? 16000 : 42000, this.dot);
    this.scene.add(
      this.stars.points,
      this.galaxy.group,
      this.makkah.group,
      this.sun.group,
    );
    this.resize();
  }

  async load() {
    const [day, night] = await Promise.all(
      ["earth-day", "earth-night"].map((name) => this.texture(name)),
    );
    if (this.stopped) return;
    this.earth = new Earth(EARTH_RADIUS, { day, night });
    // After the hatch, so the Earth also shows through the window behind it.
    this.earth.globe.renderOrder = 4;
    this.scene.add(this.earth.group);
    await this.renderer.compileAsync(this.scene, this.camera);
    if (this.stopped) return;
    this.timer.connect(document);
    this.tick();
    this.options.onReady();
    await this.bringAstronaut();
    await this.bringStation();
  }

  /** Loaded after the first screen, which does not need the astronaut. */
  private async bringAstronaut() {
    const model = await new GLTFLoader().loadAsync("/space/astronaut.glb");
    if (this.stopped) return;
    const maker = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = maker.fromScene(
      new RoomEnvironment(),
      0.04,
    ).texture;
    maker.dispose();
    const astronaut = new Astronaut(model, this.dot);
    await this.renderer.compileAsync(astronaut.group, this.camera, this.scene);
    if (this.stopped) return;
    this.astronaut = astronaut;
    this.scene.add(astronaut.group);
    this.refresh();
  }

  /** Built while the visitor is still between space and the Earth. */
  private async bringStation() {
    const loader = new GLTFLoader();
    const { clientWidth, clientHeight } = this.options.canvas;
    const small = Math.min(clientWidth, clientHeight) < 600;
    const [hull, corridor, light] = await Promise.all([
      loader.loadAsync("/space/station.glb"),
      loader.loadAsync("/space/corridor.glb"),
      this.texture(small ? "corridor-small" : "corridor", false),
    ]);
    if (this.stopped) return;
    const station = new Station(hull, corridor, light);
    for (const part of [station.hull, station.corridor])
      await this.renderer.compileAsync(part, this.camera, this.scene);
    if (this.stopped) return;
    this.station = station;
    this.scene.add(station.hull, station.corridor);
    this.refresh();
  }

  /** The visitor scrolls between the stops, then along the corridor. */
  travel(screens: number, progress: number, walk: number) {
    this.screens = screens;
    // With reduced motion there is no flight, only the views themselves.
    this.goal = this.options.still ? Math.round(progress) : progress;
    this.walkGoal = this.options.still ? Math.round(walk * 4) / 4 : walk;
    this.refresh();
  }

  /** Bring a screen of the corridor close, or step back from it. */
  choose(index: number | null) {
    if (index !== null) this.chosen = index;
    this.closeGoal = index === null ? 0 : 1;
    this.refresh();
  }

  /** Without motion, draw again only when something changed. */
  private refresh() {
    if (this.options.still && this.earth) this.draw(12, 0);
  }

  /** Decoded away from the main thread and uploaded before the first frame. */
  private async texture(name: string, flip = true) {
    const loader = new THREE.ImageBitmapLoader();
    if (flip) loader.setOptions({ imageOrientation: "flipY" });
    const map = new THREE.Texture(
      await loader.loadAsync(`/space/${name}.webp`),
    );
    map.flipY = false;
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    map.needsUpdate = true;
    if (!this.stopped) this.renderer.initTexture(map);
    return map;
  }

  /** The visitor points at the galaxy, or stops. */
  light(on: boolean) {
    this.galaxy.lit = on;
    this.refresh();
  }

  setPointer(x: number, y: number) {
    this.pointer.set(x, y);
  }

  resize() {
    const { clientWidth, clientHeight } = this.options.canvas;
    const { camera } = this;
    camera.aspect = clientWidth / clientHeight;
    camera.updateProjectionMatrix();
    this.setRatio(Math.min(devicePixelRatio, 1.5));
    this.refresh();
  }

  private setRatio(ratio: number) {
    const { clientWidth, clientHeight } = this.options.canvas;
    this.ratio = ratio;
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(clientWidth, clientHeight, false);
    this.stars.setDensity(ratio);
  }

  /** Move everything that follows the visitor, smoothly unless still. */
  private follow(delta: number) {
    const { pointer, sway } = this;
    // Until the station is here, wait outside.
    const goal = this.station ? this.goal : Math.min(this.goal, 2);
    const ease = (now: number, to: number, speed: number) =>
      delta ? damp(now, to, speed, delta) : to;
    // Past the Earth the way is long: a quick scroll must not become a jolt.
    const limit = (now: number, next: number) => {
      const most = 0.5 * delta * Math.max(1, Math.abs(goal - now));
      return delta && Math.max(now, goal) > 1
        ? now + clamp(next - now, -most, most)
        : next;
    };
    this.progress = limit(this.progress, ease(this.progress, goal, 5));
    this.flight = limit(
      this.flight,
      ease(this.flight, goal, goal > 1 ? 4 : 2.6),
    );
    this.walk = ease(this.walk, this.walkGoal, 5);
    this.close = ease(this.close, this.closeGoal, 4.5);
    if (!delta) return;
    sway.x = damp(sway.x, pointer.x * 0.2, 2, delta);
    sway.y = damp(sway.y, pointer.y * 0.12, 2, delta);
  }

  /** Put the visitor where the journey says; true once inside the station. */
  private look() {
    const { camera, progress, sway } = this;
    const { aspect } = camera;
    const stand = blend(
      walkTo(this.walk, aspect),
      closeTo(this.chosen, aspect),
      smoothstep(this.close, 0, 1),
    );
    const { eye, turn, view, inside } = viewAt(progress, stand, aspect);
    camera.position.copy(eye);
    camera.quaternion.copy(turn);
    // The corridor is tiny, and so are steps inside it.
    const step = lerp(1, CORRIDOR_SIZE, clamp(progress - 2, 0, 1) ** 0.3);
    camera.translateX(sway.x * step * (1 - this.close * 0.7));
    camera.translateY(sway.y * step * (1 - this.close * 0.7));
    camera.near = progress > 2 ? 0.01 : 0.1;
    camera.fov = view;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    return inside;
  }

  private draw(time: number, delta: number) {
    const { camera, screens, station } = this;
    const { aspect } = camera;
    this.follow(delta);
    const inside = this.look();
    const { progress, flight } = this;
    this.stars.update(time);

    const { x, y, size } = GALAXY[isTall(aspect) ? "tall" : "wide"];
    this.galaxy.group.visible = screens < 0.6;
    this.galaxy.place(spot(x, y - screens, 30, aspect), size);
    this.galaxy.update(delta);

    const earth = this.earth!;
    const view =
      progress > 2
        ? earthBoarding(progress, aspect)
        : { ...earthAt(progress, aspect), frame: undefined };
    earth.sun.copy(view.sun);
    earth.group.position.copy(view.position);
    // The Earth rises into place, then sways slowly under the visitor.
    const rise = this.options.still ? 1 : 1 - Math.exp(-time * 1.1);
    earth.group.position.y -= 2.4 * (1 - rise);
    earth.face(
      view.latitude,
      view.longitude + Math.sin(time * 0.026) * view.sway,
      view.frame,
    );
    const arrived =
      smoothstep(progress, 0.72, 0.98) * (1 - smoothstep(progress, 1, 1.35));
    this.makkah.update(earth.globe, earth.group.position, arrived, time);
    this.astronaut?.update(
      time,
      flight > 2 && station
        ? boardingAt(flight, aspect)
        : astronautAt(flight, aspect),
    );
    const corridor = corridorAt(aspect);
    this.sun.update(this.scene, progress, corridor);
    if (station) {
      station.update(progress, aspect, inside);
      const on = inside && progress > 2.86;
      const { screens: cards } = this.options;
      if (cards[0].dataset.on !== String(on))
        for (const card of cards) card.dataset.on = String(on);
      if (inside) placeScreens(cards, corridor, camera, this.options.canvas);
    }
    this.renderer.render(this.scene, camera);
  }

  private readonly tick = (stamp?: number) => {
    if (this.stopped) return;
    if (this.options.still) {
      this.draw(12, 0);
      return;
    }
    this.frame = requestAnimationFrame(this.tick);
    this.timer.update(stamp);
    const delta = this.timer.getDelta();
    this.draw(this.timer.getElapsed(), Math.min(delta, 0.05));
    this.easeLoad(delta);
  };

  /**
   * Lower the resolution once when frames keep arriving late. A steady 30 a
   * second is a phone or browser saving power, not a struggling one.
   */
  private easeLoad(delta: number) {
    this.slow = delta > 0.038 ? this.slow + 1 : Math.max(0, this.slow - 0.5);
    if (this.slow > 45 && this.ratio > 1) this.setRatio(1);
  }

  dispose() {
    this.stopped = true;
    cancelAnimationFrame(this.frame);
    this.timer.dispose();
    this.scene.traverse((item) => {
      if (!(item instanceof THREE.Mesh || item instanceof THREE.Points)) return;
      item.geometry.dispose();
      item.material.dispose();
    });
    this.renderer.dispose();
  }
}
