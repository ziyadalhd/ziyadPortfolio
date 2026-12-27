/** Seconds a flick carries on after the finger lifts, as phones do. */
const COAST = 0.5;
/** Pixels a second that make a flick, whatever way it covered. */
const FLICK = 300;
/** Parts of a screen: even the lightest flick arrives at a stop this near. */
const FLICKED = 1;
/** Parts of a screen: how near a stop is when it draws a slow visitor in. */
const NEAR = 0.35;
/** Passing a stop by a little is not meant either. */
const PASSED = 0.4;
/** A finger that slips by this much did not mean to leave. */
const SLIP = 0.05;
/** Milliseconds of movement that tell the speed of a finger. */
const RECENT = 80;

type Trail = { at: number; page: number }[];

/**
 * Pixels a second at the end of a swipe. Safari drops the moves of a finger
 * while the scene loads, so the last two may lie far apart in time.
 */
export function speedOf(trail: Trail, lifted: number) {
  const last = trail.at(-1)!;
  if (lifted - last.at > RECENT) return 0;
  const first = trail.findLast(({ at }) => at <= last.at - RECENT) ?? trail[0];
  if (first.at === last.at) return 0;
  return ((last.page - first.page) / (last.at - first.at)) * 1000;
}

/**
 * Where a finger that lifts leaves the visitor. A flick arrives at the next
 * stop, however light, and never flies past it. A slow finger stays in control:
 * only a stop close by draws it in. Stops within a screen of each other, as in the station, have no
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
  const flicked = Math.abs(speed) > FLICK;
  const way = flicked ? Math.sign(speed) : moved;
  const reach = (flicked ? FLICKED : NEAR) * screen;
  const onward = !moved || way === moved;
  const near = stops.filter((stop) => {
    if (!way) return Math.abs(stop - now) <= PASSED * screen;
    // The stop they are leaving lets them go.
    if (onward && (stop - from) * way <= 2) return false;
    const behind = onward ? PASSED * screen : 0;
    return (stop - now) * way >= -behind && (stop - coasted) * way <= reach;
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
  let trail: Trail = [];
  const listen = { passive: true, signal };

  scroller.style.touchAction = "pinch-zoom";
  signal.addEventListener("abort", () => (scroller.style.touchAction = ""));

  const catchPage = ({ touches, target, timeStamp }: TouchEvent) => {
    // An open screen or planet scrolls by itself.
    const busy = touches.length > 1 || (target as Element).closest("dialog");
    start = busy
      ? undefined
      : { finger: touches[0].clientY, page: scroller.scrollTop };
    trail = [{ at: timeStamp, page: scroller.scrollTop }];
  };
  const move = ({ touches, timeStamp }: TouchEvent) => {
    if (!start) return;
    const top = start.page + start.finger - touches[0].clientY;
    scroller.scrollTo({ top, behavior: "instant" });
    trail.push({ at: timeStamp, page: top });
  };
  const lift = ({ timeStamp }: TouchEvent) => {
    if (!start) return;
    const speed = speedOf(trail, timeStamp);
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
