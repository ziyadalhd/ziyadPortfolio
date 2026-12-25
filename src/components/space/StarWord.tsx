"use client";

import { useEffect, useRef } from "react";

import { gatherStars, type Star } from "./gather-stars";

const GATHER = 2.4;
/** A finger is about to dive: the name comes sooner. */
const GATHER_TOUCHED = 1;
const SCATTER = 1.1;

/** A word written by stars that leave the galaxy and gather into its letters. */
export function StarWord({ text, lit }: { text: string; lit: boolean }) {
  const word = useRef<HTMLSpanElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const progress = useRef(0);

  useEffect(() => {
    const goal = Number(lit);
    const sky = canvas.current!;
    const c = sky.getContext("2d");
    const show = (opacity: number) => {
      word.current!.style.opacity = String(opacity);
    };
    if (!c || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      progress.current = goal;
      show(goal);
      return;
    }
    if (progress.current === goal) return;

    const ratio = Math.min(devicePixelRatio, 2);
    sky.width = sky.clientWidth * ratio;
    sky.height = sky.clientHeight * ratio;
    const stars = gatherStars(word.current!, sky, ratio);
    const gather = matchMedia("(hover: none)").matches
      ? GATHER_TOUCHED
      : GATHER;
    let frame = 0;
    let last: number | undefined;
    const step = (now: number) => {
      const delta = Math.min((now - (last ?? now)) / 1000, 0.05);
      last = now;
      const change = lit ? delta / gather : -delta / SCATTER;
      const p = Math.min(1, Math.max(0, progress.current + change));
      progress.current = p;
      c.clearRect(0, 0, sky.width, sky.height);
      for (const star of stars) drawStar(c, star, p, ratio);
      show(smooth(0.78, 1, p));
      if (p !== goal) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [lit]);

  return (
    <>
      <canvas ref={canvas} className="star-word-sky" aria-hidden="true" />
      <span ref={word} className="star-word">
        {text}
      </span>
    </>
  );
}

const smooth = (from: number, to: number, value: number) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/** Each star curves out of the galaxy, then hands over to the real letters. */
function drawStar(
  c: CanvasRenderingContext2D,
  { from, bend, to, wait, color }: Star,
  progress: number,
  ratio: number,
) {
  const t = smooth(wait, wait + 0.58, progress);
  const light = smooth(0, 0.12, t) * (1 - smooth(0.88, 1, progress));
  if (!light) return;
  const rest = 1 - t;
  const [x, y] = [0, 1].map(
    (i) => rest * rest * from[i] + 2 * rest * t * bend[i] + t * t * to[i],
  );
  c.globalAlpha = light;
  c.fillStyle = color;
  c.fillRect(x, y, ratio, ratio);
}
