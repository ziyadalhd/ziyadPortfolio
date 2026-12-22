import * as THREE from "three";

import { stops } from "../stops";

const WIDTH = 768;
const HEIGHT = 512;

/** Route points on the panel, one per stop. */
const route = stops.map((_, i) => {
  const along = i / (stops.length - 1);
  return {
    x: 84 + along * (WIDTH - 168),
    y: HEIGHT * 0.56 + Math.sin(i * 1.9 + 0.5) * 104,
  };
});

/** The floating map above the astronaut's palm; it follows the journey. */
export class Hologram {
  readonly group = new THREE.Group();
  private readonly context: CanvasRenderingContext2D;
  private readonly texture: THREE.CanvasTexture;
  private readonly panel: THREE.Mesh<
    THREE.PlaneGeometry,
    THREE.MeshBasicMaterial
  >;
  private drawnAt = -1;

  constructor(
    private readonly names: string[],
    private readonly rtl: boolean,
  ) {
    const canvas = document.createElement("canvas");
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    this.context = canvas.getContext("2d")!;
    this.texture = new THREE.CanvasTexture(canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 4;
    const glow = {
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    };
    this.panel = new THREE.Mesh(
      new THREE.PlaneGeometry(0.54, 0.36),
      new THREE.MeshBasicMaterial({ ...glow, map: this.texture }),
    );
    this.panel.position.set(0.2, 0.25, 0.04);
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.022, 0.13, 40, 1, true),
      new THREE.MeshBasicMaterial({ ...glow, color: "#1a6f9c", opacity: 0.2 }),
    );
    beam.scale.z = 0.35;
    beam.position.set(0.04, 0.07, 0.02);
    beam.rotation.z = -0.5;
    this.group.add(this.panel, beam);
  }

  update(time: number, progress: number, facing: number) {
    this.panel.position.y = 0.25 + Math.sin(time * 1.4) * 0.008;
    this.panel.rotation.y = facing;
    this.panel.material.opacity =
      0.9 + 0.1 * Math.sin(time * 23) * Math.sin(time * 5);
    if (time - this.drawnAt < 0.07) return;
    this.drawnAt = time;
    this.draw(time, progress);
    this.texture.needsUpdate = true;
  }

  private draw(time: number, progress: number) {
    const c = this.context;
    const current = Math.round(progress);
    c.clearRect(0, 0, WIDTH, HEIGHT);
    c.save();
    c.beginPath();
    c.roundRect(6, 6, WIDTH - 12, HEIGHT - 12, 30);
    c.fillStyle = "rgba(14, 62, 92, 0.5)";
    c.fill();
    c.strokeStyle = "rgba(110, 215, 255, 0.95)";
    c.lineWidth = 4;
    c.stroke();
    c.clip();

    c.strokeStyle = "rgba(90, 190, 235, 0.13)";
    c.lineWidth = 2;
    c.beginPath();
    for (let x = 48; x < WIDTH; x += 48) c.rect(x, 0, 0.01, HEIGHT);
    for (let y = 48; y < HEIGHT; y += 48) c.rect(0, y, WIDTH, 0.01);
    c.stroke();
    const sweep = ((time * 0.22) % 1.3) * HEIGHT;
    const scan = c.createLinearGradient(0, sweep - 90, 0, sweep);
    scan.addColorStop(0, "rgba(120, 220, 255, 0)");
    scan.addColorStop(1, "rgba(120, 220, 255, 0.2)");
    c.fillStyle = scan;
    c.fillRect(0, sweep - 90, WIDTH, 90);

    this.trace(progress);
    route.forEach((spot, i) => {
      const here = i === current;
      c.beginPath();
      c.arc(spot.x, spot.y, here ? 24 : 12, 0, Math.PI * 2);
      c.fillStyle = i <= progress + 0.5 ? stops[i].color : "#2c6d8c";
      c.fill();
      if (!here) return;
      const pulse = (time * 0.8) % 1;
      c.beginPath();
      c.arc(spot.x, spot.y, 26 + pulse * 34, 0, Math.PI * 2);
      c.strokeStyle = `rgba(255, 255, 255, ${0.8 * (1 - pulse)})`;
      c.lineWidth = 5;
      c.stroke();
    });

    c.direction = this.rtl ? "rtl" : "ltr";
    c.textAlign = this.rtl ? "right" : "left";
    c.fillStyle = "#e9faff";
    const family = getComputedStyle(document.body).fontFamily;
    c.font = `600 56px ${family}`;
    c.fillText(this.names[current], this.rtl ? WIDTH - 48 : 48, 88);
    c.restore();
  }

  /** Dim line for the whole route, bright line for the part already travelled. */
  private trace(progress: number) {
    const c = this.context;
    for (const [end, style, width] of [
      [stops.length - 1, "rgba(110, 200, 240, 0.4)", 4],
      [progress, "#ffffff", 7],
    ] as const) {
      c.beginPath();
      c.moveTo(route[0].x, route[0].y);
      for (let i = 1; i <= Math.ceil(end); i++) {
        const part = Math.min(1, end - (i - 1));
        const from = route[i - 1];
        const to = route[i];
        c.lineTo(
          from.x + (to.x - from.x) * part,
          from.y + (to.y - from.y) * part,
        );
      }
      c.strokeStyle = style;
      c.lineWidth = width;
      c.stroke();
    }
  }
}
