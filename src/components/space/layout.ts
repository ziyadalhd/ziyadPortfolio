/** Where the project galaxy hangs, as shares of the screen. */
export const GALAXY = {
  wide: { x: 0.845, y: 0.19, size: 1 },
  tall: { x: 0.7, y: 0.17, size: 0.72 },
};

/** Phones held upright. The style sheet uses the same limit. */
export const isTall = (aspect: number) => aspect < 0.8;
