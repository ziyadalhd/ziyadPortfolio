import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

import { stops, type StopKind } from "../stops";
import { Astronaut } from "./astronaut";
import { Planet, type PlanetLook } from "./planet";
import {
  bookRing,
  constellation,
  drops,
  lanterns,
  type Moving,
  route,
  station,
  sunGlow,
} from "./scenery";
import { Sky } from "./sky";

const PATH = "/space/";
const HOME_RADIUS = 13;
const smooth = THREE.MathUtils.smoothstep;
/** Give scrolling a turn between two heavy steps. */
const rest = () => new Promise((done) => setTimeout(done, 50));

export type VoyageOptions = {
  canvas: HTMLCanvasElement;
  rtl: boolean;
  still: boolean;
  onReady: () => void;
};

/** Progress between stops with a pause at each: pinned text, then travel. */
export type Track = { position: number; dwell: number };

/** The live scene behind the page. Scrolling moves the camera along the stops. */
export class VoyageWorld {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(35, 1, 0.1, 2000);
  private readonly rig = new THREE.Group();
  private readonly suns = new Map<number, (amount: number) => void>();
  private readonly clock = new THREE.Timer();
  private readonly pictures = new THREE.ImageBitmapLoader();
  private readonly side: number;
  private readonly planets = new Map<StopKind, Planet>();
  private readonly moving: { index: number; item: Moving }[] = [];
  private readonly subjects = stops.map(() => new THREE.Group());
  private readonly keyLight = new THREE.DirectionalLight("#ffe3c4", 3.4);
  private readonly fillLight = new THREE.DirectionalLight("#3f9bff", 5);
  private readonly pointer = new THREE.Vector2();
  private readonly pointerGoal = new THREE.Vector2();
  private pointing = false;
  private readonly lastSpot = new THREE.Vector3();
  private readonly travel = new THREE.Vector3();
  private sky?: Sky;
  private astronaut?: Astronaut;
  private readonly goal: Track = { position: 0, dwell: 0 };
  private readonly now: Track = { position: 0, dwell: 0 };
  private centre = 1;
  private frame = 0;
  private slow = 0;
  private ratio = 1;
  private width = 1;
  private height = 1;
  private stopped = false;

  constructor(private readonly options: VoyageOptions) {
    this.side = options.rtl ? -1 : 1;
    this.renderer = new THREE.WebGLRenderer({
      canvas: options.canvas,
      antialias: true,
      powerPreference: "high-performance",
    });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.scene.background = new THREE.Color("#000000");
    this.scene.add(this.rig, this.keyLight, this.fillLight);
    this.scene.add(this.keyLight.target, this.fillLight.target);
    this.rig.add(this.camera);
    stops.forEach((stop, i) => {
      this.subjects[i].position.set(...stop.position);
      this.subjects[i].position.x *= this.side;
      this.scene.add(this.subjects[i]);
    });
    this.resize();
  }

  /** Load the opening view first, start drawing, then fetch the rest. */
  async load() {
    const models = new GLTFLoader().setPath(PATH);
    const small = Math.min(this.width, this.height) < 600;
    this.pictures.setOptions({
      imageOrientation: "flipY",
      ...(small && { resizeWidth: 2048, resizeQuality: "high" }),
    });
    const [surface, glow, astronaut] = await Promise.all([
      this.texture("home-surface"),
      this.texture("home-glow"),
      models.loadAsync("astronaut.glb"),
    ]);
    if (this.stopped) return;
    this.scene.environment = this.reflections();
    this.scene.environmentIntensity = 0.85;
    this.sky = new Sky(small ? 2600 : 5200);
    this.sky.setDensity(this.ratio);
    this.scene.add(this.sky.group);
    this.addHome(1, 0, surface, glow);
    this.addHome(stops.length - 1, -7.5, surface, glow);
    this.astronaut = new Astronaut(astronaut, this.side);
    this.camera.add(this.astronaut.group);
    await this.renderer.compileAsync(this.scene, this.camera);
    if (this.stopped) return;
    this.clock.connect(document);
    this.tick();
    this.options.onReady();
    await this.addDestinations(models, small);
  }

  /** Decode away from the main thread and upload now, not on arrival. */
  private async texture(name: string) {
    const picture = await this.pictures.loadAsync(`${PATH}${name}.webp`);
    const map = new THREE.Texture(picture);
    map.flipY = false;
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = THREE.RepeatWrapping;
    map.anisotropy = 4;
    map.needsUpdate = true;
    if (!this.stopped) this.renderer.initTexture(map);
    await rest();
    return map;
  }

  /** Sunrise over the home world; `drop` lowers it towards the frame edge. */
  private addHome(
    index: number,
    drop: number,
    surface: THREE.Texture,
    glowMap: THREE.Texture,
  ) {
    const planet = new Planet({
      radius: HOME_RADIUS,
      surface,
      glowMap,
      glow: 2.4,
      shine: 0.5,
      ambient: 0.03,
      air: "#3f95ff",
      sun: new THREE.Vector3(this.side * 0.62, 0.62, -0.18),
      tilt: 0.5,
      day: 420,
      thickness: 1.035,
    });
    planet.group.position.set(this.side * 3, -12.6 + drop, -14 + drop * 0.4);
    const glow = sunGlow();
    this.suns.set(index, glow.fade);
    glow.group.position.set(this.side * 44, 1 + drop * 7.6, -200);
    this.subjects[index].add(planet.group, glow.group);
    this.planets.set(stops[index].kind, planet);
  }

  private async addDestinations(models: GLTFLoader, small: boolean) {
    const from = (x: number, y: number, z: number) =>
      new THREE.Vector3(x * this.side, y, z);
    const at = (kind: StopKind) => stops.findIndex((s) => s.kind === kind);
    const add = (kind: StopKind, item: Moving) => {
      this.subjects[at(kind)].add(item.group);
      this.moving.push({ index: at(kind), item });
    };
    const world = (kind: StopKind, look: PlanetLook) => {
      const planet = new Planet(look);
      this.subjects[at(kind)].add(planet.group);
      this.planets.set(kind, planet);
    };

    add("station", station(await models.loadAsync("station.glb")));
    world("bayn", {
      radius: 2.75,
      surface: await this.texture("bayn-surface"),
      air: "#9a62ff",
      sun: from(0.75, 0.45, 0.55),
      tilt: -0.3,
    });
    add("bayn", bookRing(2.75, small ? 700 : 1600));
    world("tahani", {
      radius: 3,
      surface: await this.texture("tahani-surface"),
      glowMap: await this.texture("tahani-glow"),
      glow: 6,
      air: "#ff5f7a",
      sun: from(0.85, 0.35, 0.25),
    });
    add("tahani", lanterns(3, small ? 70 : 160));

    const surface = await this.texture("wasl-surface");
    const glowMap = await this.texture("wasl-glow");
    const sun = from(0.8, 0.5, 0.15);
    world("wasl", {
      radius: 2.7,
      surface,
      glowMap,
      glow: 1.05,
      air: "#ff8f3a",
      sun,
    });
    const partner = new Planet({
      radius: 0.95,
      surface,
      glowMap,
      glow: 1.05,
      air: "#4fb4ff",
      sun,
      day: 40,
    });
    // On phones the second world moves away from the helmet button.
    const spot = small ? from(1.7, 2.7, 2.4) : from(-2.9, 2.5, 2.2);
    partner.group.position.copy(spot);
    add("wasl", {
      group: partner.group,
      update: (_, delta) => partner.update(delta, 0),
    });
    add(
      "wasl",
      route(
        small ? from(0.9, 1.2, 2.3) : from(-1.35, 1.5, 1.8),
        spot.clone().add(from(small ? -0.2 : 0.4, -0.5, 0.75)),
        "#ffa94a",
      ),
    );
    world("irtiwa", {
      radius: 3,
      surface: await this.texture("irtiwa-surface"),
      shine: 0.9,
      air: "#35dcff",
      sun: from(0.6, 0.5, 0.65),
    });
    add("irtiwa", drops(3, small ? 34 : 70));
    const figures = constellation();
    figures.group.scale.setScalar(small ? 0.52 : 0.86);
    add("skills", figures);
    if (!this.stopped)
      await this.renderer.compileAsync(this.scene, this.camera);
  }

  /** A tiny painted room the visor and armour can reflect. */
  private reflections() {
    const room = new THREE.Scene();
    room.add(
      new THREE.Mesh(
        new THREE.SphereGeometry(10, 48, 24),
        new THREE.ShaderMaterial({
          side: THREE.BackSide,
          uniforms: { side: { value: this.side } },
          vertexShader: `varying vec3 vWay; void main() { vWay = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
          fragmentShader: `
            uniform float side; varying vec3 vWay;
            float spot(vec3 at, float power) { return pow(max(dot(normalize(vWay), normalize(at)), 0.0), power); }
            void main() {
              float y = vWay.y;
              vec3 c = vec3(0.012, 0.016, 0.03);
              c += vec3(0.05, 0.2, 0.5) * smoothstep(-0.02, -0.5, y);
              c += vec3(0.5, 0.95, 1.7) * exp(-pow((y + 0.12) * 22.0, 2.0));
              c += vec3(14.0, 10.0, 7.0) * spot(vec3(side * 0.8, 0.25, 0.5), 260.0);
              c += vec3(1.5, 1.8, 2.4) * spot(vec3(-side * 0.7, 0.7, 0.7), 22.0);
              c += vec3(3.0, 1.7, 0.8) * spot(vec3(side * 0.9, 0.0, -0.6), 14.0);
              gl_FragColor = vec4(c, 1.0);
            }`,
        }),
      ),
    );
    const maker = new THREE.PMREMGenerator(this.renderer);
    const map = maker.fromScene(room, 0, 0.1, 30, { size: 128 }).texture;
    maker.dispose();
    return map;
  }

  resize() {
    const { clientWidth, clientHeight } = this.options.canvas.parentElement!;
    this.width = clientWidth;
    this.height = clientHeight;
    this.setRatio(Math.min(devicePixelRatio, 1.5));
    const aspect = this.width / this.height;
    const tall = aspect < 0.8;
    this.camera.aspect = aspect;
    this.camera.fov = tall ? 46 : 35;
  }

  /** Shift the scene beside the words, or keep it in the middle. */
  private frameShot(centre: number) {
    const { aspect } = this.camera;
    const tall = aspect < 0.8;
    const aside = 1 - centre;
    const shift = this.width * (aspect > 1.2 ? 0.2 : 0.16);
    this.camera.setViewOffset(
      this.width,
      this.height,
      tall ? 0 : -this.side * shift * aside,
      tall ? this.height * 0.2 * aside : 0,
      this.width,
      this.height,
    );
  }

  private setRatio(ratio: number) {
    this.ratio = ratio;
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(this.width, this.height, false);
    this.sky?.setDensity(ratio);
  }

  setTrack(track: Track) {
    Object.assign(this.goal, track);
    if (this.options.still) {
      Object.assign(this.now, track);
      if (this.astronaut) this.draw(0);
    }
  }

  setPointer(x: number, y: number) {
    this.pointerGoal.set(x, y);
    this.pointing = true;
  }

  /** The finger lifted or the mouse left: look back at the visitor. */
  clearPointer() {
    this.pointing = false;
    this.pointerGoal.set(0, 0);
  }

  /** Turn the planet at the current stop. */
  spin(amount: number) {
    const kind = stops[Math.round(this.now.position)].kind;
    this.planets.get(kind)?.nudge(amount);
  }

  private place(delta: number) {
    const { position, dwell } = this.now;
    const index = Math.min(Math.floor(position), stops.length - 2);
    const part = position - index;
    const a = this.subjects[index].position;
    const b = this.subjects[index + 1].position;
    // The first move only cranes down to the home world; the rest are flights.
    const fly = index === 0 ? 0 : Math.sin(Math.PI * part);
    const words = THREE.MathUtils.lerp(
      Number(!stops[index].centred),
      Number(!stops[index + 1].centred),
      part,
    );
    this.centre = 1 - words * (1 - fly);
    const spot = this.rig.position;
    // Leave fast and land softly, so the next world is close by mid-flight.
    const ahead = index === 0 ? part : 1 - (1 - part) ** 1.8;
    spot.lerpVectors(a, b, ahead);
    spot.z += THREE.MathUtils.lerp(
      stops[index].distance,
      stops[index + 1].distance,
      ahead,
    );
    // Flying high makes every world rise from below.
    spot.y += fly * 6;
    spot.x += dwell * 1.6 * words * (1 - fly);

    // Never let the path cut through a planet.
    if (index > 1) {
      const away = spot.clone().sub(a);
      const clear = 6.2;
      if (away.length() < clear) spot.copy(a).add(away.setLength(clear));
    }
    const lean = Math.sign(b.x - a.x);
    this.rig.rotation.set(
      fly * 0.09 + this.pointer.y * 0.012,
      -lean * fly * 0.3 - this.pointer.x * 0.022 + dwell * 0.09 * (1 - fly),
      -lean * fly * 0.2,
    );

    if (delta > 0) {
      this.travel
        .copy(spot)
        .sub(this.lastSpot)
        .multiplyScalar(-0.055 / delta)
        .clampLength(0, 16);
    } else this.travel.set(0, 0, 0);
    this.lastSpot.copy(spot);
    this.camera.fov =
      (this.camera.aspect < 0.8 ? 46 : 35) +
      Math.min(this.travel.length(), 9) * 1.5;
    this.frameShot(this.centre);

    // Warm sunlight from one side, blue light from the worlds on the other.
    const focus = this.keyLight.target.position.copy(spot);
    focus.z -= 7;
    this.keyLight.position.copy(focus).add({ x: this.side * 6, y: 4, z: 3.5 });
    this.fillLight.target.position.copy(focus);
    this.fillLight.position
      .copy(focus)
      .add({ x: -this.side * 5, y: 0.5, z: -2 });
    return fly;
  }

  private draw(delta: number) {
    const time = this.options.still ? 12 : this.clock.getElapsed();
    const fly = smooth(this.place(delta), 0.12, 0.85);
    const near = this.now.position;
    this.subjects.forEach((subject, i) => {
      // The next world waits until the flight begins; Earth is there from the start.
      const size =
        i === 1 && near < 1 ? 1 : 1 - smooth(Math.abs(near - i), 0.84, 0.99);
      subject.visible = size > 0;
      subject.scale.setScalar(Math.max(size, 0.001));
      this.suns.get(i)?.(1 - smooth(Math.abs(near - i), 0.05, 0.5));
    });
    stops.forEach((stop, i) => {
      if (this.subjects[i].visible)
        this.planets.get(stop.kind)?.update(delta, this.now.dwell);
    });
    for (const { index, item } of this.moving)
      if (this.subjects[index].visible) item.update(time, delta);
    this.sky!.update(time, this.rig.position, this.travel);
    this.astronaut!.update(
      time,
      delta,
      near,
      this.now.dwell,
      fly,
      this.centre,
      this.camera,
      this.pointing ? this.pointerGoal : null,
    );
    this.renderer.render(this.scene, this.camera);
  }

  private readonly tick = (stamp?: number) => {
    if (this.stopped) return;
    this.clock.update(stamp);
    const delta = Math.min(this.clock.getDelta(), 0.05);
    if (this.options.still) {
      this.draw(0);
      return;
    }
    this.frame = requestAnimationFrame(this.tick);
    if (document.hidden) return;
    const pace = 1 - Math.exp(-delta * 4.6);
    this.now.position += (this.goal.position - this.now.position) * pace;
    this.now.dwell += (this.goal.dwell - this.now.dwell) * pace;
    this.pointer.lerp(this.pointerGoal, 1 - Math.exp(-delta * 3));
    this.draw(delta);
    this.easeLoad(this.clock.getDelta());
  };

  /** Lower the resolution once when frames keep arriving late. */
  private easeLoad(delta: number) {
    this.slow = delta > 0.026 ? this.slow + 1 : Math.max(0, this.slow - 0.5);
    if (this.slow < 45 || this.ratio === 1) return;
    this.setRatio(1);
  }

  dispose() {
    this.stopped = true;
    cancelAnimationFrame(this.frame);
    this.clock.dispose();
    this.scene.traverse((item) => {
      if (!(item instanceof THREE.Mesh || item instanceof THREE.Points)) return;
      item.geometry.dispose();
      for (const material of [item.material].flat()) material.dispose();
    });
    this.scene.environment?.dispose();
    this.renderer.dispose();
  }
}
