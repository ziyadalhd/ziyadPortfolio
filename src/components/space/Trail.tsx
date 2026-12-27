import type { RefObject } from "react";

import { stationScreens } from "@/data/portfolio";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/types";

type Props = {
  ref: RefObject<HTMLDivElement | null>;
  /** Shown while the visitor's finger, or the glide after it, moves. */
  on: boolean;
  /** Which way between two stops they are on. */
  way: number;
  /** Its name waits while the words of a stop are there to read. */
  named: boolean;
  /** Going back, the name of the stop behind them matters. */
  onward: boolean;
  locale: Locale;
  dict: Dictionary;
};

/** On phones: a light that climbs with the finger until it reaches a stop. */
export function Trail(props: Props) {
  const { ref, on, way, named, onward, locale, dict } = props;
  const { launch, station, orbit, signal } = dict.space;
  const screens = stationScreens.map(({ name }) => name[locale]);
  const start = dict.spec.hero.name;
  const names = [start, launch, station, ...screens, orbit, signal];
  return (
    <div ref={ref} className="hold trail" data-on={on} aria-hidden="true">
      <div className="trail-line">
        <i className="trail-done" />
        <i className="trail-light" />
        <b data-on={named} data-end={onward ? "top" : "bottom"}>
          {names[way + Number(onward)]}
        </b>
      </div>
    </div>
  );
}
