import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";

import { stops, type StopKind } from "../stops";
import { Astronaut } from "./astronaut";
import { Planet } from "./planet";
import {
  bookRing,
  constellation,
  drops,
  lanterns,
  type Moving,
  Rocks,
  route,
  station,
  sunGlow,
} from "./scenery";
import { Sky } from "./sky";

const PATH = "/space/";
const HOME_RADIUS = 40;
const smooth = THREE.MathUtils.smoothstep;

export type VoyageOptions = {
  canvas: HTMLCanvasElement;
  names: string[];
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
  private readonly clock = new THREE.Timer();
  private readonly side: number;
  private readonly planets = new Map<StopKind, Planet>();
  private readonly moving: { index: number; item: Moving }[] = [];
  private readonly suns = new Map<number, (amount: number) => void>();
  private readonly subjects = stops.map(() => new THREE.Group());
  private readonly keyLight = new THREE.DirectionalLight("#ffd9b0", 4);
  private readonly fillLight = new THREE.DirectionalLight("#a9cdff", 1.7);
  private readonly pointer = new THREE.Vector2();
  private readonly pointerGoal = new THREE.Vector2();
  private readonly lastSpot = new THREE.Vector3();
  private readonly travel = new THREE.Vector3();
  private composer?: EffectComposer;
  private bloom?: UnrealBloomPass;
  private sky?: Sky;
  private rocks?: Rocks;
  private astronaut?: Astronaut;
  private readonly goal: Track = { position: 0, dwell: 0 };
  private readonly now: Track = { position: 0, dwell: 0 };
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
    this.renderer.toneMappingExposure = 1.05;
    this.scene.background = new THREE.Color("#010208");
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
    const [nebula, homeSurface, homeGlow, astronaut, rocks] = await Promise.all(
      [
        this.texture("nebula-surface"),
        this.texture("home-surface"),
        this.texture("home-glow"),
        models.loadAsync("astronaut.glb"),
        models.loadAsync("rocks.glb"),
      ],
    );
    if (this.stopped) return;
    const small = Math.min(this.width, this.height) < 600;
    this.scene.environment = this.reflections();
    this.scene.environmentIntensity = 0.75;
    this.sky = new Sky(small ? 5000 : 9000, nebula);
    this.sky.setDensity(this.ratio);
    this.scene.add(this.sky.group);
    this.addHome(0, homeSurface, homeGlow);
    this.addHome(stops.length - 1, homeSurface, homeGlow);
    this.rocks = new Rocks(rocks, this.side, small ? 90 : 170);
    this.scene.add(this.rocks.group);
    this.astronaut = new Astronaut(astronaut, this.options.names, this.side);
    this.camera.add(this.astronaut.group);
    if (!small) this.addBloom();
    this.clock.connect(document);
    this.tick();
    this.options.onReady();
    await this.addDestinations(models, small);
  }

  private async texture(name: string) {
    const map = await new THREE.TextureLoader().loadAsync(
      `${PATH}${name}.webp`,
    );
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = THREE.RepeatWrapping;
    map.anisotropy = 8;
    return map;
  }

  private addHome(
    index: number,
    surface: THREE.Texture,
    glowMap: THREE.Texture,
  ) {
    const sun = new THREE.Vector3(this.side * 0.2, -0.018, -1).normalize();
    const planet = new Planet({
      radius: HOME_RADIUS,
      surface,
      glowMap,
      glow: 2.1,
      ambient: 0.014,
      air: "#4f9dff",
      sun,
      tilt: 0.5,
      day: 900,
      dawn: true,
      thickness: 1.016,
    });
    planet.group.position.set(this.side * 9, -42, -40);
    const glow = sunGlow();
    this.suns.set(index, glow.fade);
    glow.group.position
      .set(0, 0, stops[index].distance)
      .addScaledVector(sun, 260);
    this.subjects[index].add(planet.group, glow.group);
    this.planets.set(stops[index].kind, planet);
  }

  private async addDestinations(models: GLTFLoader, small: boolean) {
    const from = (x: number, y: number, z: number) =>
      new THREE.Vector3(x * this.side, y, z);
    const add = (kind: StopKind, item: Moving) => {
      const index = stops.findIndex((stop) => stop.kind === kind);
      this.subjects[index].add(item.group);
      this.moving.push({ index, item });
    };
    const world = (kind: StopKind, planet: Planet) => {
      this.subjects[stops.findIndex((s) => s.kind === kind)].add(planet.group);
      this.planets.set(kind, planet);
    };

    add("station", station(await models.loadAsync("station.glb")));

    world(
      "bayn",
      new Planet({
        radius: 2.75,
        surface: await this.texture("bayn-surface"),
        air: "#a884ff",
        sun: from(0.75, 0.45, 0.55),
        tilt: -0.3,
      }),
    );
    add("bayn", bookRing(2.75, small ? 1100 : 2600));

    world(
      "tahani",
      new Planet({
        radius: 3,
        surface: await this.texture("tahani-surface"),
        glowMap: await this.texture("tahani-glow"),
        glow: 6,
        air: "#ff8a70",
        sun: from(0.85, 0.35, 0.25),
      }),
    );
    add("tahani", lanterns(3, small ? 110 : 240));

    const waslSurface = await this.texture("wasl-surface");
    const waslGlow = await this.texture("wasl-glow");
    const waslSun = from(0.8, 0.5, 0.15);
    world(
      "wasl",
      new Planet({
        radius: 2.7,
        surface: waslSurface,
        glowMap: waslGlow,
        glow: 0.85,
        air: "#ff9d5c",
        sun: waslSun,
      }),
    );
    const partner = new Planet({
      radius: 0.95,
      surface: waslSurface,
      glowMap: waslGlow,
      glow: 0.9,
      air: "#7fc6ff",
      sun: waslSun,
      day: 40,
    });
    const partnerSpot = from(-2.9, 2.5, 2.2);
    add("wasl", {
      group: partner.group,
      update: (_, delta) => partner.update(delta, 0),
    });
    partner.group.position.copy(partnerSpot);
    add(
      "wasl",
      route(
        from(-1.35, 1.5, 1.8),
        partnerSpot.clone().add(from(0.4, -0.5, 0.7)),
        "#ffb45e",
      ),
    );

    world(
      "irtiwa",
      new Planet({
        radius: 3,
        surface: await this.texture("irtiwa-surface"),
        shine: 0.8,
        air: "#5fe6ff",
        sun: from(0.6, 0.5, 0.65),
      }),
    );
    add("irtiwa", drops(3, small ? 60 : 130));
    const figures = constellation();
    figures.group.scale.setScalar(small ? 0.52 : 1);
    add("skills", figures);

    // Upload everything now, so arriving at a planet never stutters.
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
    const map = maker.fromScene(room, 0, 0.1, 30).texture;
    maker.dispose();
    return map;
  }

  private addBloom() {
    const size = new THREE.Vector2(this.width, this.height);
    const target = new THREE.WebGLRenderTarget(1, 1, {
      type: THREE.HalfFloatType,
      samples: 4,
    });
    this.composer = new EffectComposer(this.renderer, target);
    this.bloom = new UnrealBloomPass(size.multiplyScalar(0.5), 0.42, 0.7, 0.92);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
    this.resize();
  }

  resize() {
    const { clientWidth, clientHeight } = this.options.canvas.parentElement!;
    this.width = clientWidth;
    this.height = clientHeight;
    this.setRatio(Math.min(devicePixelRatio, this.width < 700 ? 1.6 : 1.75));
    const aspect = this.width / this.height;
    const tall = aspect < 0.8;
    this.camera.aspect = aspect;
    this.camera.fov = tall ? 46 : 35;
    // Move the subject off centre, leaving room for the words.
    this.camera.setViewOffset(
      this.width,
      this.height,
      tall ? 0 : -this.side * this.width * (aspect > 1.2 ? 0.2 : 0.16),
      tall ? this.height * 0.2 : 0,
      this.width,
      this.height,
    );
  }

  private setRatio(ratio: number) {
    this.ratio = ratio;
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(this.width, this.height, false);
    this.composer?.setPixelRatio(ratio);
    this.composer?.setSize(this.width, this.height);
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
    const fly = Math.sin(Math.PI * part);
    const spot = this.rig.position;
    spot.lerpVectors(a, b, part);
    spot.z += THREE.MathUtils.lerp(
      stops[index].distance,
      stops[index + 1].distance,
      part,
    );
    spot.y += fly * 3.2;
    spot.x += dwell * 1.6 * (1 - fly);

    // Never let the path cut through a planet.
    if (index > 0) {
      const away = spot.clone().sub(a);
      const clear = 6.2;
      if (away.length() < clear) spot.copy(a).add(away.setLength(clear));
    }
    const lean = Math.sign(b.x - a.x);
    this.rig.rotation.set(
      -fly * 0.05 + this.pointer.y * 0.012,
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
    this.camera.updateProjectionMatrix();

    // Key light: from behind at sunrise, from the side everywhere else.
    const dawn =
      Math.max(0, 1 - position) + Math.max(0, position - (stops.length - 2));
    this.keyLight.target.position.copy(spot).add({ x: 0, y: 0, z: -7 });
    this.keyLight.position.copy(this.keyLight.target.position).add({
      x: this.side * 6,
      y: 3.5,
      z: THREE.MathUtils.lerp(4, -2.5, Math.min(1, dawn)),
    });
    this.fillLight.target.position.copy(this.keyLight.target.position);
    this.fillLight.position
      .copy(this.keyLight.target.position)
      .add({ x: -this.side * 5, y: 2, z: 7 });
    return fly;
  }

  private draw(delta: number) {
    const time = this.options.still ? 12 : this.clock.getElapsed();
    const fly = smooth(this.place(delta), 0.12, 0.85);
    const near = this.now.position;
    this.subjects.forEach((subject, i) => {
      // Worlds grow out of the distance, so the next one never sits behind the words.
      const size = 1 - smooth(Math.abs(near - i), 0.72, 0.96);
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
    this.rocks!.update(time);
    this.astronaut!.update(time, near, fly, this.camera.aspect, this.pointer);
    if (this.composer) this.composer.render(delta);
    else this.renderer.render(this.scene, this.camera);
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

  /** Lower the resolution, then the bloom, when frames keep arriving late. */
  private easeLoad(delta: number) {
    this.slow = delta > 0.026 ? this.slow + 1 : Math.max(0, this.slow - 0.5);
    if (this.slow < 45) return;
    this.slow = 0;
    if (this.ratio > 1) this.setRatio(Math.max(1, this.ratio - 0.35));
    else if (this.composer) {
      this.composer.dispose();
      this.composer = undefined;
    }
  }

  dispose() {
    this.stopped = true;
    cancelAnimationFrame(this.frame);
    this.clock.dispose();
    this.composer?.dispose();
    this.bloom?.dispose();
    this.scene.traverse((item) => {
      if (!(item instanceof THREE.Mesh || item instanceof THREE.Points)) return;
      item.geometry.dispose();
      for (const material of [item.material].flat()) material.dispose();
    });
    this.scene.environment?.dispose();
    this.renderer.dispose();
  }
}
