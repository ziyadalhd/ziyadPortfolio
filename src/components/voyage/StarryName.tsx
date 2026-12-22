"use client";

import { useEffect, useRef } from "react";

const COUNT = 230;
const TILT = -0.13;

/** Repeatable scatter, so every visit draws the same belt. */
const stars = Array.from({ length: COUNT }, (_, i) => {
  const roll = (n: number) => (Math.sin(i * n + n) * 43758.5453) % 1;
  return {
    angle: (i / COUNT) * Math.PI * 2 + roll(12.9) * 0.05,
    away: 1 + roll(78.2) * 0.1,
    lift: roll(39.4) * 0.07,
    size: 0.6 + Math.abs(roll(91.7)) ** 6 * 2.4,
    warm: roll(54.1) > 0.35,
  };
});

/** The name with a belt of stars turning around it, behind it and in front of it. */
export function StarryName({ name }: { name: string }) {
  const back = useRef<HTMLCanvasElement>(null);
  const front = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const layers = [back.current!, front.current!];
    const pens = layers.map((canvas) => canvas.getContext("2d")!);
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ratio = Math.min(devicePixelRatio, 2);
    let width = 0;
    let height = 0;
    let frame = 0;
    let seen = true;

    const draw = (time: number) => {
      pens.forEach((pen) => {
        pen.setTransform(ratio, 0, 0, ratio, 0, 0);
        pen.clearRect(0, 0, width, height);
        pen.translate(width / 2, height / 2);
        pen.rotate(TILT);
      });
      for (const star of stars) {
        const angle = star.angle + time * 0.00032;
        const depth = Math.sin(angle);
        const x = Math.cos(angle) * star.away * width * 0.42;
        const y = (depth * star.away + star.lift) * height * 0.2;
        const pen = pens[depth > 0 ? 1 : 0];
        const near = 0.5 + depth * 0.5;
        const size =
          star.size * (0.55 + near * 0.75) * Math.min(1, width / 560);
        pen.fillStyle = star.warm ? "#ffd2a1" : "#cfe6ff";
        pen.globalAlpha = 0.4 + near * 0.6;
        pen.beginPath();
        pen.arc(x, y, size, 0, 7);
        pen.fill();
        if (star.size < 1.5) continue;
        pen.globalAlpha *= 0.22;
        pen.beginPath();
        pen.arc(x, y, size * 2.6, 0, 7);
        pen.fill();
      }
    };
    const loop = (time: number) => {
      if (seen) draw(time);
      frame = requestAnimationFrame(loop);
    };
    const size = new ResizeObserver(() => {
      width = layers[0].clientWidth;
      height = layers[0].clientHeight;
      for (const canvas of layers) {
        canvas.width = width * ratio;
        canvas.height = height * ratio;
      }
      draw(still ? 0 : performance.now());
    });
    size.observe(layers[0]);
    const sight = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
    });
    sight.observe(layers[0]);
    if (!still) frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame);
      size.disconnect();
      sight.disconnect();
    };
  }, []);

  return (
    <h1 className="starry-name">
      <canvas ref={back} aria-hidden="true" />
      <span>{name}</span>
      <canvas ref={front} aria-hidden="true" />
    </h1>
  );
}
