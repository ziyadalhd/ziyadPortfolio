/** Where the project galaxy hangs, as shares of the screen. */
export const GALAXY = {
  wide: { x: 0.81, y: 0.2, size: 1.3 },
  tall: { x: 0.67, y: 0.175, size: 0.88 },
};

/** Phones held upright. The style sheet uses the same limit. */
export const isTall = (aspect: number) => aspect < 0.8;
