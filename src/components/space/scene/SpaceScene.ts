import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

import { galleryProjects } from "@/data/portfolio";

import { FAR, GALAXY, isTall } from "../layout";
import { stopAt } from "../travelled";
import { Assets } from "./assets";
import { Astronaut } from "./astronaut";
import { boardingAt, corridorAt, earthBoarding } from "./boarding";
import { softDot } from "./dot";
import { Earth } from "./earth";
import { Galaxy } from "./galaxy";
import { astronautAt, earthAt, EARTH_RADIUS } from "./journey";
import { SunLight } from "./light";
import { Makkah } from "./makkah";
import { GALAXY_IN_ORBIT, leapAt } from "./leap";
import { exploringAt, orbitAt, overview } from "./orbits";
import { placePlanets } from "./planetButtons";
import { ProjectOrbit } from "./projectOrbit";
import { placeScreens } from "./screens";
import { farEarth, signallingAt, viewFrame } from "./signal";
import { Stars } from "./stars";
import { Station } from "./station";
import { Traveller } from "./traveller";

const { smoothstep } = THREE.MathUtils;
/** Screens to scroll from the first one to the Earth, as in the style sheet. */
const TO_EARTH = 2.5;

export type SceneOptions = {
  canvas: HTMLCanvasElement;
  /** Reduced motion: one still picture. */
  still: boolean;
  /** The first screen's words: they pass by together with the galaxy. */
  sky: HTMLElement;
  /** The words on the station's screens, laid over the picture. */
  screens: HTMLElement[];
  /** The projects' buttons, laid over their planets. */
  planets: HTMLElement[];
  onReady: () => void;
  /** The picture reached the place of a stop's words, or left it (-1). */
  onStop: (stop: number) => void;
};

/** Buttons over the picture work only while their place is in view. */
function show(buttons: HTMLElement[], on: boolean) {
  if (buttons[0].dataset.on === String(on)) return;
  for (const button of buttons) button.dataset.on = String(on);
}

/** The live space behind the page. */
export class SpaceScene {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(35, 1, 0.1, 700);
  private readonly timer = new THREE.Timer();
  private readonly stars: Stars;
  private readonly galaxy: Galaxy;
  private readonly dot = softDot();
  private readonly makkah = new Makkah(this.dot);
  private earth?: Earth;
  private astronaut?: Astronaut;
  private station?: Station;
  private orbit?: ProjectOrbit;
  private readonly assets: Assets;
  private readonly visitor: Traveller;
  private readonly small: boolean;
  private readonly sun = new SunLight();
  /** Where words are being read, as shares of the screen. */
  private words: THREE.Vector4 | null = null;
  private size = "";
  private onLeapt?: () => void;
  private stop = 0;
  /** Loaded, but never drawn: the first drawing of a thing is slow. */
  private fresh: THREE.Object3D[] = [];
  /** The furthest stop that is loaded; it opens once it has been drawn. */
  private loaded = 2;
  /** Heavy work that waits for the visitor to stand still. */
  private readonly waiting: (() => void)[] = [];
  private frame = 0;
  private slow = 0;
  private ratio = 1;
  private stopped = false;

  constructor(private readonly options: SceneOptions) {
    const { canvas } = options;
    this.small = Math.min(canvas.clientWidth, canvas.clientHeight) < 600;
    // On a small screen the same flight looks faster.
    this.visitor = new Traveller(this.small ? 0.5 : 1.1);
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: "high-performance",
      stencil: true,
    });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setClearColor("#000");
    this.assets = new Assets(this.renderer, this.calm);
    const { small } = this;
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
      ["earth-day", "earth-night"].map((name) => this.assets.texture(name)),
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
    await this.bringOrbit();
  }

  /**
   * Handing a new thing to the graphics chip stops the picture for a moment:
   * one at a time, and never while the visitor is on the move.
   */
  private readonly calm = () =>
    new Promise<void>((resolve) => {
      if (this.frame) this.waiting.push(resolve);
      else resolve();
    });

  /** Loaded after the first screen, which does not need the astronaut. */
  private async bringAstronaut() {
    const model = await this.assets.model("astronaut");
    await this.calm();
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
    this.fresh.push(astronaut.group);
    this.refresh();
  }

  /** Built while the visitor is still between space and the Earth. */
  private async bringStation() {
    const [hull, corridor, light] = await Promise.all([
      this.assets.model("station"),
      this.assets.model("corridor"),
      this.assets.texture(this.small ? "corridor-small" : "corridor", false),
    ]);
    if (this.stopped) return;
    const station = new Station(hull, corridor, light);
    for (const part of [station.hull, station.corridor]) {
      await this.calm();
      await this.renderer.compileAsync(part, this.camera, this.scene);
    }
    if (this.stopped) return;
    this.station = station;
    this.scene.add(station.hull, station.corridor);
    this.fresh.push(station.hull, station.corridor);
    this.loaded = 3;
    this.refresh();
  }

  /** The planets come last: they wait at the end of the way. */
  private async bringOrbit() {
    const size = this.small ? "-small" : "";
    const looks = await Promise.all(
      galleryProjects.map(async ({ planet }) => ({
        ...planet!,
        surface: await this.assets.texture(`${planet!.art}-surface${size}`),
        night: planet!.lights
          ? await this.assets.texture(`${planet!.art}-glow${size}`)
          : undefined,
      })),
    );
    if (this.stopped) return;
    const orbit = new ProjectOrbit(
      galleryProjects,
      looks,
      this.dot,
      this.small ? 24000 : 70000,
    );
    await this.calm();
    await this.renderer.compileAsync(orbit.group, this.camera, this.scene);
    if (this.stopped) return;
    this.orbit = orbit;
    this.scene.add(orbit.group);
    this.fresh.push(orbit.group);
    this.loaded = 5;
    this.refresh();
  }

  /** The visitor scrolls between the stops, then along the corridor. */
  travel(progress: number, walk: number) {
    const { still } = this.options;
    // With reduced motion there is no flight, only the views themselves.
    this.visitor.goal = still ? Math.round(progress) : progress;
    this.visitor.walkGoal = still ? Math.round(walk * 4) / 4 : walk;
    this.refresh();
  }

  /** Bring a screen or a planet close, or step back from it. */
  choose(index: number | null) {
    if (index !== null) this.visitor.chosen = index;
    this.visitor.closeGoal = index === null ? 0 : 1;
    this.refresh();
  }

  /** The visitor points at a planet, or stops. */
  point(index: number | null) {
    if (this.orbit) this.orbit.pointed = index;
    this.visitor.pointing = index !== null;
    this.refresh();
  }

  /** The visitor's hand turns the chosen planet. */
  turn(amount: number) {
    this.orbit?.turn(this.visitor.chosen, amount);
  }

  /** Dive into the far galaxy; `onLeapt` then moves the page to the orbit. */
  leap(onLeapt: () => void) {
    this.onLeapt = onLeapt;
    this.visitor.startLeap();
  }

  /** Without motion, draw again only when something changed. */
  private refresh() {
    if (this.options.still && this.earth) this.draw(12, 0);
  }

  /** The visitor points at the galaxy, or stops. */
  light(on: boolean) {
    this.galaxy.lit = on;
    this.refresh();
  }

  setPointer(x: number, y: number) {
    this.visitor.pointer.set(x, y);
  }

  /** Keep the stars from behind the words being read. */
  hush(words: DOMRect | null) {
    const { clientWidth, clientHeight } = this.options.canvas;
    this.words =
      words &&
      new THREE.Vector4(
        (words.left + words.right) / clientWidth - 1,
        1 - (words.top + words.bottom) / clientHeight,
        (words.width + 32) / clientWidth,
        (words.height + 24) / clientHeight,
      );
    this.refresh();
  }

  resize() {
    const { clientWidth, clientHeight } = this.options.canvas;
    const stage = this.options.sky.clientHeight;
    // A phone's sliding toolbar resizes the page but not the picture, and
    // building the picture again would interrupt the motion.
    const size = [clientWidth, clientHeight, devicePixelRatio].join();
    if (size === this.size) return;
    this.size = size;
    const { camera } = this;
    // Everything has its place on the stage. On a phone the picture is taller,
    // and shows more of space beneath the browser's toolbar.
    camera.aspect = clientWidth / stage;
    camera.setViewOffset(clientWidth, stage, 0, 0, clientWidth, clientHeight);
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

  private draw(time: number, delta: number) {
    const { camera, visitor } = this;
    // First, because it opens the way to what is new.
    if (this.fresh.length && visitor.resting) this.warm();
    visitor.follow(delta);
    if (visitor.leap === 1) this.land();
    const planet = galleryProjects[visitor.chosen].slug;
    const inside = visitor.look(camera, planet);
    const stop = stopAt(visitor.progress);
    if (stop !== this.stop) this.options.onStop((this.stop = stop));
    this.stars.update(time, camera.position);
    this.stars.quiet(stop < 0 ? null : this.words, delta);
    const { aspect } = camera;
    const { progress, leap } = visitor;
    const corridor = corridorAt(aspect);
    const orbit = orbitAt(aspect);
    const view = viewFrame(Math.max(progress, 4), aspect);
    this.sun.update(this.scene, leap ? 4 : progress, corridor, orbit, view);
    this.drawGalaxy(delta, orbit);
    this.drawEarth(time);
    this.drawAstronaut(time);
    this.drawStation(inside, corridor);
    this.drawOrbit(time, delta, orbit);
    this.renderer.render(this.scene, camera);
  }

  /**
   * The far galaxy and the project orbit are one: `orbit` becomes its frame
   * while one turns into the other, in a leap or at the end of the journey.
   */
  private drawGalaxy(delta: number, orbit: THREE.Matrix4) {
    const { aspect } = this.camera;
    const { progress, leap, dive } = this.visitor;
    const screens = progress * TO_EARTH;
    const shape = isTall(aspect) ? "tall" : "wide";
    const { group } = this.galaxy;
    group.visible = screens < 0.6 || progress > 4;
    if (!group.visible) return;
    if (screens < 0.6)
      this.options.sky.style.transform = `translateY(${-screens * 100}lvh)`;
    const home = GALAXY[shape];
    const corner =
      progress > 4 ? FAR[shape].galaxy : { ...home, y: home.y - screens };
    const at = leapAt(dive ?? 0, corner, aspect);
    const view =
      progress > 4 ? viewFrame(progress, aspect) : new THREE.Matrix4();
    const frame = new THREE.Matrix4()
      .compose(at.position, at.turn, new THREE.Vector3().setScalar(at.size))
      .premultiply(view);
    if (leap !== null || progress > 4) orbit.copy(frame);
    const position = new THREE.Vector3();
    const turn = new THREE.Quaternion();
    frame.decompose(position, turn, new THREE.Vector3());
    const size = at.size * GALAXY_IN_ORBIT;
    this.galaxy.update(delta, { position, turn, size }, dive ?? 0);
  }

  /** The leap ends on the very view that waits at the orbit. */
  private land() {
    const { aspect } = this.camera;
    this.onLeapt?.();
    this.visitor.land();
    const { eye, turn } = overview(aspect);
    const there = new THREE.Matrix4().compose(
      eye,
      turn,
      new THREE.Vector3(1, 1, 1),
    );
    this.stars.carry(orbitAt(aspect).multiply(there));
  }

  /** Draw new things once in a single pixel, long before they are needed. */
  private warm() {
    const { renderer, fresh } = this;
    const before = fresh.map(({ visible }) => visible);
    const culled: THREE.Object3D[] = [];
    for (const thing of fresh) {
      thing.visible = true;
      thing.traverse((part) => {
        if (part.frustumCulled) culled.push(part);
        part.frustumCulled = false;
      });
    }
    renderer.setScissorTest(true);
    renderer.setScissor(0, 0, 1, 1);
    renderer.render(this.scene, this.camera);
    renderer.setScissorTest(false);
    for (const part of culled) part.frustumCulled = true;
    fresh.forEach((thing, i) => (thing.visible = before[i]));
    this.fresh = [];
    this.visitor.furthest = this.loaded;
  }

  private drawEarth(time: number) {
    const { aspect } = this.camera;
    const { progress } = this.visitor;
    const earth = this.earth!;
    earth.group.visible = progress !== 4;
    const view =
      progress > 4
        ? farEarth(progress, aspect)
        : progress > 2
          ? earthBoarding(progress, aspect)
          : { ...earthAt(progress, aspect), frame: undefined };
    earth.sun.copy(view.sun);
    earth.group.position.copy(view.position);
    // During a leap it sinks away as the visitor looks up to the galaxy.
    earth.group.position.y -= 18 * smoothstep(this.visitor.leap ?? 0, 0, 0.75);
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
  }

  private drawAstronaut(time: number) {
    const { aspect, position, quaternion } = this.camera;
    const { flight, arrival } = this.visitor;
    const where = [
      astronautAt,
      astronautAt,
      boardingAt,
      exploringAt,
      signallingAt,
    ][Math.max(0, Math.ceil(flight) - 1)];
    const now = where(flight, aspect);
    // After a leap the astronaut flies in past the visitor.
    if (now && arrival)
      now.place.lerp(
        new THREE.Vector3(-2.5, -2, 3)
          .applyQuaternion(quaternion)
          .add(position),
        arrival,
      );
    this.astronaut?.update(time, now);
  }

  private drawStation(inside: boolean, corridor: THREE.Matrix4) {
    const { station, camera } = this;
    if (!station) return;
    const { progress, flight } = this.visitor;
    const { screens, canvas } = this.options;
    station.update(progress, camera.aspect, inside);
    // Each pair of screens lights up as the astronaut passes: their words lie
    // on the page, and would cover anyone in front of them.
    const door = isTall(camera.aspect) ? 2.54 : 2.48;
    const lit = progress > door && progress < 3.3;
    show(screens.slice(0, 2), lit);
    show(screens.slice(2), lit && flight > 2.6);
    if (progress > 2.4 && progress < 3.5)
      placeScreens(screens, corridor, camera, canvas);
  }

  private drawOrbit(time: number, delta: number, frame: THREE.Matrix4) {
    const { orbit, camera } = this;
    if (!orbit) return;
    const { progress, chosen, close, turned, dive } = this.visitor;
    const { planets, canvas } = this.options;
    orbit.group.visible = progress > 3 || dive !== null;
    show(planets, progress > 3.97 && progress < 4.06);
    if (!orbit.group.visible) return;
    orbit.update(
      { time, delta, aspect: camera.aspect },
      frame,
      turned,
      {
        chosen,
        near: progress === 4 ? smoothstep(close, 0, 1) : 0,
        light:
          dive === null
            ? smoothstep(progress, 3.2, 3.75)
            : smoothstep(dive, 0.1, 0.6),
        born: smoothstep(dive ?? 1, 0.12, 0.8),
      },
      camera.quaternion,
    );
    if (progress > 3.9 && progress < 4.2)
      placePlanets(planets, orbit, camera, canvas);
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
    if (this.visitor.resting) this.waiting.shift()?.();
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
