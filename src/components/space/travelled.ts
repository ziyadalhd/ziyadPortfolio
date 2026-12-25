type Page = {
  /** Where each stop after the first screen begins, in pixels. */
  stops: number[];
  /** Where the last stop ends. */
  end: number;
};

/** Turn a scroll position into a place on the journey: 1.5 is between stops. */
export function travelled(scroll: number, { stops, end }: Page) {
  const last = stops[stops.length - 1];
  const next = stops.findIndex((top) => scroll < top);
  const from = next > 0 ? stops[next - 1] : 0;
  const progress =
    next < 0 ? stops.length : next + (scroll - from) / (stops[next] - from);
  const walk = Math.min(1, Math.max(0, (scroll - last) / (end - last)));
  return { progress: Math.max(0, progress), walk };
}
