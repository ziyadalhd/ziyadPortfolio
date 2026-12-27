import { stationScreens } from "@/data/portfolio";

type Page = {
  /** Where each stop after the first screen begins, in pixels. */
  launch: number;
  station: number;
  corridor: number;
  /** Where the walk along the corridor ends. */
  window: number;
  orbit: number;
  signal: number;
};

/** Turn a scroll position into a place on the journey: 1.5 is between stops. */
export function travelled(scroll: number, page: Page) {
  const { launch, station, corridor, window, orbit, signal } = page;
  const way = [
    [0, 0],
    [launch, 1],
    [station, 2],
    [corridor, 3],
    [window, 3],
    [orbit, 4],
    [signal, 5],
  ];
  const next = way.findIndex(([top]) => scroll < top);
  const share = (from: number, to: number) =>
    Math.min(1, Math.max(0, (scroll - from) / (to - from)));
  const walk = share(corridor, window);
  if (next < 0) return { progress: 5, walk };
  const [from, a] = way[Math.max(0, next - 1)];
  const [to, b] = way[next];
  return { progress: a + (b - a) * share(from, to), walk };
}

/** The places worth resting at, in pixels. */
export function restsOf(page: Page) {
  const { launch, station, corridor, window, orbit, signal } = page;
  return (tall: boolean) => {
    // On a phone the corridor is a walk from screen to screen.
    const last = stationScreens.length - 1;
    const walk = tall ? stationScreens.map((_, i) => i / last) : [0, 1];
    const inside = walk.map((part) => corridor + part * (window - corridor));
    // Past the last screen a phone shows half of it: go on to the round window.
    const view = tall ? [window + 0.24 * (orbit - window)] : [];
    return [0, launch, station, ...inside, ...view, orbit, signal];
  };
}

/** The stop whose words belong to a place on the journey, or -1 in between. */
export function stopAt(progress: number) {
  // The corridor is reached well before its stop.
  if (progress > 2.6 && progress < 3.2) return 3;
  const nearest = Math.round(progress);
  return Math.abs(progress - nearest) < 0.15 ? nearest : -1;
}
