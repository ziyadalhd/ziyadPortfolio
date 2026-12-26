/** Parts of a screen: a finger that moved less than this only slipped. */
const SLIP = 0.08;
/** Pixels a second that make a flick, whatever way it covered. */
const FLICK = 250;
/** Parts of a screen: passing a stop by a little still means that stop. */
const PASSED = 0.4;
/** Milliseconds of movement that tell the speed of a finger. */
const RECENT = 80;

/**
 * Where one swipe leads: always to a stop. A thumb covers less than a screen,
 * so resting in open space would leave a phone's visitor lost between stops.
 */
export function swipedTo(
  from: number,
  now: number,
  speed: number,
  stops: number[],
  screen: number,
) {
  const near = [...stops].sort((a, b) => Math.abs(a - now) - Math.abs(b - now));
  const flicked = Math.abs(speed) > FLICK;
  if (!flicked && Math.abs(now - from) < SLIP * screen) return near[0];
  const way = Math.sign(flicked ? speed : now - from);
  const onward = way === Math.sign(now - from);
  const ahead = near.filter((stop) => {
    if (onward && Math.abs(stop - from) <= 2) return false;
    return (stop - now) * way >= (onward ? -PASSED * screen : 0);
  });
  return ahead.sort((a, b) => (a - b) * way).at(0) ?? near[0];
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
