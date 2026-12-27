/** Where the project galaxy hangs, as shares of the screen. */
export const GALAXY = {
  wide: { x: 0.81, y: 0.2, size: 1.3 },
  tall: { x: 0.67, y: 0.175, size: 0.88 },
};

/** Where everything rests at the end of the journey, small and far away. */
export const FAR = {
  wide: {
    galaxy: { x: 0.845, y: 0.3, size: 0.85 },
    station: { x: 0.25, y: 0.25 },
    earth: { x: 0.15, y: 0.7 },
    astronaut: { x: 0.79, y: 0.775 },
  },
  tall: {
    galaxy: { x: 0.72, y: 0.215, size: 0.55 },
    station: { x: 0.24, y: 0.195 },
    earth: { x: 0.27, y: 0.8 },
    astronaut: { x: 0.77, y: 0.79 },
  },
};

/** Phones held upright. The style sheet uses the same limit. */
export const isTall = (aspect: number) => aspect < 0.8;

/** A short phone: the style sheet draws the same line. */
export const isShort = (aspect: number) => aspect >= 11 / 20;
