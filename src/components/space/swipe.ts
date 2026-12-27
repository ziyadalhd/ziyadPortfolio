/** Seconds a flick carries on after the finger lifts, as phones do. */
const COAST = 0.5;
/** Pixels a second that make a flick, whatever way it covered. */
const FLICK = 100;
/** Parts of a screen: how near a stop is when it draws the visitor in. */
const NEAR = 0.6;
/** Passing a stop by a little is not meant either. */
const PASSED = 0.4;
/** A finger that slips by this much did not mean to leave. */
const SLIP = 0.05;
/** Milliseconds of movement that tell the speed of a finger. */
const RECENT = 80;

/**
 * Where a finger that lifts leaves the visitor: as far as its own speed goes,
 * so a slow one stays in control. A stop near there draws them in, and none is
 * flown past. Stops within a screen of each other, as in the station, have no
 * open space between them to stay in.
 */
export function swipedTo(
  from: number,
  now: number,
  speed: number,
  stops: number[],
  screen: number,
) {
  const coasted = now + speed * COAST;
  const slipped = Math.abs(now - from) < SLIP * screen;
  const moved = slipped ? 0 : Math.sign(now - from);
  const way = Math.abs(speed) > FLICK ? Math.sign(speed) : moved;
  const onward = !moved || way === moved;
  const near = stops.filter((stop) => {
    if (!way) return Math.abs(stop - now) <= PASSED * screen;
    // The stop they are leaving lets them go.
    if (onward && (stop - from) * way <= 2) return false;
    const behind = onward ? PASSED * screen : 0;
    return (
      (stop - now) * way >= -behind && (stop - coasted) * way <= NEAR * screen
    );
  });
  const [first] = near.sort((a, b) => (a - b) * way);
  if (first !== undefined) return first;
  const before = stops.findLast((stop) => stop <= now);
  const after = stops.find((stop) => stop > now);
  if (before !== undefined && after !== undefined && after - before < screen)
    return way < 0 ? before : after;
  return Math.min(Math.max(coasted, stops[0]), stops.at(-1)!);
}

/**
 * Move the journey under the finger, and hand its speed to one glide when it
 * lifts. The phone's own scrolling would coast to a halt first: the page then
 * stopped and set off again after every swipe.
 */
export function followFinger(
  scroller: HTMLElement,
  stops: () => number[],
  glide: (to: number, speed: number) => void,
  signal: AbortSignal,
) {
  let start: { finger: number; page: number } | undefined;
  let trail: { at: number; page: number }[] = [];
  const listen = { passive: true, signal };

  scroller.style.touchAction = "pinch-zoom";
  signal.addEventListener("abort", () => (scroller.style.touchAction = ""));

  const catchPage = ({ touches, target }: TouchEvent) => {
    // An open screen or planet scrolls by itself.
    const busy = touches.length > 1 || (target as Element).closest("dialog");
    start = busy
      ? undefined
      : { finger: touches[0].clientY, page: scroller.scrollTop };
    trail = [];
  };
  const move = ({ touches, timeStamp }: TouchEvent) => {
    if (!start) return;
    const top = start.page + start.finger - touches[0].clientY;
    scroller.scrollTo({ top, behavior: "instant" });
    trail.push({ at: timeStamp, page: top });
  };
  const lift = ({ timeStamp }: TouchEvent) => {
    if (!start) return;
    const recent = trail.filter(({ at }) => timeStamp - at < RECENT);
    const [first, last] = [recent.at(0), recent.at(-1)];
    const speed =
      first && last && last.at > first.at
        ? ((last.page - first.page) / (last.at - first.at)) * 1000
        : 0;
    const { scrollTop, clientHeight } = scroller;
    const to = swipedTo(start.page, scrollTop, speed, stops(), clientHeight);
    start = undefined;
    glide(to, speed);
  };
  scroller.addEventListener("touchstart", catchPage, listen);
  scroller.addEventListener("touchmove", move, listen);
  scroller.addEventListener("touchend", lift, listen);
  scroller.addEventListener("touchcancel", lift, listen);
}
