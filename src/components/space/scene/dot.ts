import * as THREE from "three";

/** A soft round light. */
export function softDot() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const c = canvas.getContext("2d")!;
  const fade = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (const [at, light] of [
    [0, 1],
    [0.12, 0.62],
    [0.3, 0.24],
    [0.6, 0.06],
    [1, 0],
  ])
    fade.addColorStop(at, `rgba(255,255,255,${light})`);
  c.fillStyle = fade;
  c.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

/** The same light as a glow that always faces the visitor. */
export function halo(dot: THREE.Texture, color: string, size: number) {
  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: dot,
      color,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    }),
  );
  glow.scale.setScalar(size);
  return glow;
}
