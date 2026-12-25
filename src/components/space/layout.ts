/** Where the project galaxy hangs, as shares of the screen. */
export const GALAXY = {
  wide: { x: 0.81, y: 0.2, size: 1.3 },
  tall: { x: 0.67, y: 0.175, size: 0.88 },
};

/**
 * Where everything rests at the end of the journey: small and far away, but
 * for the astronaut, whose visor comes to this spot and share of the screen.
 */
export const FAR = {
  wide: {
    galaxy: { x: 0.845, y: 0.3, size: 0.85 },
    station: { x: 0.25, y: 0.25 },
    earth: { x: 0.15, y: 0.7 },
    visor: { x: 0.5, y: 0.6, size: 0.34 },
  },
  tall: {
    galaxy: { x: 0.82, y: 0.205, size: 0.36 },
    station: { x: 0.5, y: 0.145 },
    earth: { x: 0.19, y: 0.2 },
    visor: { x: 0.5, y: 0.64, size: 0.58 },
  },
};

/** Phones held upright. The style sheet uses the same limit. */
export const isTall = (aspect: number) => aspect < 0.8;
