import { randomizer } from "./scene/random";

type Point = [number, number];

export type Star = {
  from: Point;
  bend: Point;
  to: Point;
  /** When it sets off, as a share of the whole flight. */
  wait: number;
  color: string;
};

const COUNT = 900;
/** The tilt of the galaxy's disc on the screen. */
const TILT = 0.45;
const COLORS = ["#ffe2b8", "#d9bcff", "#a9c6ff", "#ffffff"];

/** Plan the flight of every star from the galaxy to a spot in the word. */
export function gatherStars(
  word: HTMLElement,
  sky: HTMLCanvasElement,
  ratio: number,
): Star[] {
  const random = randomizer(19);
  const spots = letterSpots(word, sky, ratio);
  const galaxy = word.closest("a")!.getBoundingClientRect();
  const around = sky.getBoundingClientRect();
  const heart: Point = [
    (galaxy.left + galaxy.width / 2 - around.left) * ratio,
    (galaxy.top + galaxy.height / 2 - around.top) * ratio,
  ];
  const reach = galaxy.width * 0.62 * ratio;

  return Array.from({ length: Math.min(COUNT, spots.length) }, () => {
    const to = spots[Math.floor(random() * spots.length)];
    const angle = random() * Math.PI * 2;
    const out = random() ** 0.8 * reach;
    const [along, across] = [
      Math.cos(angle) * out,
      Math.sin(angle) * out * 0.22,
    ];
    const from: Point = [
      heart[0] + along * Math.cos(TILT) - across * Math.sin(TILT),
      heart[1] + along * Math.sin(TILT) + across * Math.cos(TILT),
    ];
    const side = (random() - 0.5) * reach * 0.9;
    return {
      from,
      bend: [(from[0] + to[0]) / 2 + side, from[1] * 0.4 + to[1] * 0.6],
      to,
      wait: random() * 0.3,
      color: COLORS[Math.floor(random() * COLORS.length)],
    };
  });
}

/** Draw the whole word unseen, joined as it should be, and list its pixels. */
function letterSpots(
  word: HTMLElement,
  sky: HTMLCanvasElement,
  ratio: number,
): Point[] {
  const page = document.createElement("canvas");
  page.width = sky.width;
  page.height = sky.height;
  const c = page.getContext("2d", { willReadFrequently: true })!;
  const style = getComputedStyle(word);
  const box = word.getBoundingClientRect();
  const around = sky.getBoundingClientRect();
  c.scale(ratio, ratio);
  c.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  c.direction = style.direction as CanvasDirection;
  c.textAlign = "center";
  c.fillStyle = "#fff";
  const text = word.textContent!;
  const size = c.measureText(text);
  const [up, down] = [size.fontBoundingBoxAscent, size.fontBoundingBoxDescent];
  c.fillText(
    text,
    box.left + box.width / 2 - around.left,
    box.top - around.top + (box.height + up - down) / 2,
  );
  const { data } = c.getImageData(0, 0, page.width, page.height);
  const spots: Point[] = [];
  for (let i = 3; i < data.length; i += 4)
    if (data[i] > 120) {
      const at = (i - 3) / 4;
      spots.push([at % page.width, Math.floor(at / page.width)]);
    }
  return spots;
}
