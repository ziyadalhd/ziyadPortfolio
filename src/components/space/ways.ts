/** Pixels of a stop that still count as standing at it. */
const AT = 2;

/** Which way between two stops a visitor who sets off here is on. */
export function wayFrom(stops: number[], now: number) {
  const next = stops.findIndex((stop) => stop > now + AT);
  return (next < 0 ? stops.length : next) - 1 - Number(next < 0);
}

/** Stay on the way until the visitor is clearly past one of its ends. */
export function wayOn(stops: number[], way: number, now: number) {
  const past = now > stops[way + 1] + AT || now < stops[way] - AT;
  return past ? wayFrom(stops, now) : way;
}

/** How much of the way is done, from 0 to 1. */
export function doneOf(stops: number[], way: number, now: number) {
  const [from, to] = [stops[way], stops[way + 1]];
  return Math.min(1, Math.max(0, (now - from) / (to - from)));
}
