import { Spring } from "./spring";
import { followFinger } from "./swipe";

const clamp = (value: number, least: number, most: number) =>
  Math.min(most, Math.max(least, value));

/** Parts of a screen: how near a stop is when it draws the visitor in. */
const AHEAD = 0.75;
/** Passing a stop by a little is not meant either. */
const PASSED = 0.4;
/** Milliseconds without scrolling that mean the visitor has stopped. */
const REST = 160;

/**
 * The stop that draws in a visitor who came to rest beside it, if any. The one
 * they set out from lets them go, and open space is theirs to stay in.
 */
export function drawnTo(
  from: number,
  now: number,
  stops: number[],
  screen: number,
) {
  if (Math.abs(now - from) <= 2) return undefined;
  const way = Math.sign(now - from);
  const near = stops.filter((stop) => {
    const ahead = (stop - now) * way;
    return (
      Math.abs(stop - from) > 2 &&
      ahead <= AHEAD * screen &&
      ahead >= -PASSED * screen
    );
  });
  near.sort((a, b) => Math.abs(a - now) - Math.abs(b - now));
  return near.at(0);
}

const QUICK = 6.5;
/** On phones: a calm arrival, led by the finger. */
const CALM = 3;

/**
 * Glide to a stop when the visitor rests near it; on phones as one movement
 * with the swipe. Returns the way to end it.
 */
export function settle(
  scroller: HTMLElement,
  stops: () => number[],
  swiping: boolean,
) {
  const quick = swiping ? CALM : QUICK;
  const spring = new Spring(quick);
  let from = scroller.scrollTop;
  let held = false;
  let resting: ReturnType<typeof setTimeout>;
  let frame = 0;

  const glide = (to: number, speed = 0) => {
    cancelAnimationFrame(frame);
    clearTimeout(resting);
    let last = performance.now();
    // Any faster would carry it past the stop, and back.
    const most = quick * Math.abs(to - scroller.scrollTop);
    spring.set(scroller.scrollTop, clamp(speed, -most, most));
    const step = (now: number) => {
      // Something else moved the page: it is no longer ours to move.
      if (Math.abs(scroller.scrollTop - spring.value) > 3) return release();
      spring.follow(to, clamp((now - last) / 1000, 0.001, 0.05));
      last = now;
      const there = Math.abs(spring.value - to) < 0.5;
      if (there) spring.set(to);
      scroller.scrollTo({ top: spring.value, behavior: "instant" });
      frame = there ? 0 : requestAnimationFrame(step);
      if (there) from = to;
    };
    frame = requestAnimationFrame(step);
  };
  const rest = () => {
    const { scrollTop, clientHeight } = scroller;
    const to = drawnTo(from, scrollTop, stops(), clientHeight);
    if (to === undefined) from = scrollTop;
    else if (Math.abs(to - scrollTop) < 1) from = to;
    else glide(to);
  };
  const wait = () => {
    clearTimeout(resting);
    if (!held && !frame) resting = setTimeout(rest, REST);
  };
  /** The visitor's hand always wins. */
  const release = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    wait();
  };
  const hold = () => {
    held = true;
    release();
  };
  const letGo = ({ touches }: TouchEvent) => {
    held = touches.length > 0;
    wait();
  };

  const ending = new AbortController();
  const listen = { passive: true, signal: ending.signal };
  addEventListener("scroll", wait, { ...listen, capture: true });
  addEventListener("touchstart", hold, listen);
  addEventListener("touchend", letGo, listen);
  addEventListener("touchcancel", letGo, listen);
  addEventListener("wheel", release, listen);
  addEventListener("click", release, listen);
  addEventListener("keydown", release, listen);
  if (swiping) followFinger(scroller, stops, glide, ending.signal);
  return () => {
    ending.abort();
    clearTimeout(resting);
    cancelAnimationFrame(frame);
  };
}
