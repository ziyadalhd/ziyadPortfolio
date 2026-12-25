import * as THREE from "three";

import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

import { GALAXY, isTall } from "../layout";
import { Astronaut } from "./astronaut";
import { softDot } from "./dot";
import { Earth } from "./earth";
import { Galaxy } from "./galaxy";
import { astronautAt, earthAt, EARTH_RADIUS, spot } from "./journey";
import { Makkah } from "./makkah";
import { Stars } from "./stars";

const { damp, smoothstep } = THREE.MathUtils;

export type SceneOptions = {
  canvas: HTMLCanvasElement;
  /** Reduced motion: one still picture. */
  still: boolean;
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
  /** How far the page is scrolled, in screens. */
  private screens = 0;
  /** From 0, the first screen, to 1, the launch site. */
  private goal = 0;
  private progress = 0;
  private flight = 0;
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
    });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setClearColor("#000");
    const small = Math.min(canvas.clientWidth, canvas.clientHeight) < 600;
    this.stars = new Stars(small ? 5000 : 9000);
    this.galaxy = new Galaxy(small ? 16000 : 42000, this.dot);
    this.scene.add(this.stars.points, this.galaxy.group, this.makkah.group);
    const sun = new THREE.DirectionalLight("#ffe9d2", 5);
    const air = new THREE.DirectionalLight("#3f9bff", 0.8);
    sun.position.set(-6, 3, -1);
    air.position.set(-5, -1, -2);
    this.scene.add(sun, air);
    this.resize();
  }

  async load() {
    const [day, night] = await Promise.all(
      ["earth-day", "earth-night"].map((name) => this.texture(name)),
    );
    if (this.stopped) return;
    this.earth = new Earth(EARTH_RADIUS, { day, night });
    this.scene.add(this.earth.group);
    await this.renderer.compileAsync(this.scene, this.camera);
    if (this.stopped) return;
    this.timer.connect(document);
    this.tick();
    this.options.onReady();
    await this.bringAstronaut();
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
    this.scene.environmentIntensity = 0.07;
    maker.dispose();
    const astronaut = new Astronaut(model, this.dot);
    await this.renderer.compileAsync(astronaut.group, this.camera, this.scene);
    if (this.stopped) return;
    this.astronaut = astronaut;
    this.scene.add(astronaut.group);
    this.refresh();
  }

  /** The visitor scrolls: `progress` runs from the first screen to the Earth. */
  travel(screens: number, progress: number) {
    this.screens = screens;
    // With reduced motion there is no flight, only the two views.
    this.goal = this.options.still ? Math.round(progress) : progress;
    this.refresh();
  }

  /** Without motion, draw again only when something changed. */
  private refresh() {
    if (this.options.still && this.earth) this.draw(12, 0);
  }

  /** Decoded away from the main thread and uploaded before the first frame. */
  private async texture(name: string) {
    const loader = new THREE.ImageBitmapLoader();
    loader.setOptions({ imageOrientation: "flipY" });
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

  private draw(time: number, delta: number) {
    const { camera, pointer, screens } = this;
    const { aspect } = camera;
    this.progress = delta
      ? damp(this.progress, this.goal, 5, delta)
      : this.goal;
    this.flight = delta ? damp(this.flight, this.goal, 2.6, delta) : this.goal;
    this.stars.update(time);

    const { x, y, size } = GALAXY[isTall(aspect) ? "tall" : "wide"];
    this.galaxy.group.visible = screens < 0.6;
    this.galaxy.place(spot(x, y - screens, 30, aspect), size);
    this.galaxy.update(delta);

    const earth = this.earth!;
    const view = earthAt(this.progress, aspect);
    earth.sun.copy(view.sun);
    earth.group.position.copy(view.position);
    // The Earth rises into place, then sways slowly under the visitor.
    const rise = this.options.still ? 1 : 1 - Math.exp(-time * 1.1);
    earth.group.position.y -= 2.4 * (1 - rise);
    earth.face(
      view.latitude,
      view.longitude + Math.sin(time * 0.026) * view.sway,
    );
    const arrived = smoothstep(this.progress, 0.72, 0.98);
    this.makkah.update(earth.globe, earth.group.position, arrived, time);
    this.astronaut?.update(time, astronautAt(this.flight, aspect));
    if (delta) {
      camera.position.x = damp(camera.position.x, pointer.x * 0.2, 2, delta);
      camera.position.y = damp(camera.position.y, pointer.y * 0.12, 2, delta);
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
