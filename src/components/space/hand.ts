/** Milliseconds after the last movement that end it. */
const STILL = 700;
/** Milliseconds without a touch that mean the visitor may not know the way. */
const WAITING = 4000;

export type Hand = "moving" | "still" | "waiting";

/** Tell what the visitor's hand is doing, from the first touch until long after. */
export function watchHand(tell: (hand: Hand) => void, signal: AbortSignal) {
  let held = false;
  let timers: ReturnType<typeof setTimeout>[] = [];
  const stop = () => timers.forEach(clearTimeout);
  const rest = () => {
    stop();
    if (held) return;
    timers = [
      setTimeout(tell, STILL, "still"),
      setTimeout(tell, WAITING, "waiting"),
    ];
  };
  const stir = () => {
    tell("moving");
    rest();
  };
  const touch = ({ touches, target }: TouchEvent) => {
    held = touches.length > 0;
    // A tap on a button must not take the button away.
    if (!(target as Element).closest("a, button")) tell("moving");
    rest();
  };
  const listen = { passive: true, capture: true, signal };
  addEventListener("touchstart", touch, listen);
  addEventListener("touchend", touch, listen);
  addEventListener("touchcancel", touch, listen);
  addEventListener("scroll", stir, listen);
  signal.addEventListener("abort", stop);
  rest();
}
