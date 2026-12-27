import { stationScreens } from "@/data/portfolio";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/types";

type Props = {
  /** The last stop the visitor came to. */
  passed: number;
  /** The screen they stand at, inside the station. */
  screen: number;
  /** Nothing moved for a while: they may not know the way. */
  waiting: boolean;
  /** The first screen shows the gesture instead. */
  hidden: boolean;
  locale: Locale;
  words: Dictionary["space"];
};

/** On phones: the way to the next stop, for a visitor who waits. */
export function Onward(props: Props) {
  const { passed, screen, waiting, hidden, locale, words } = props;
  const [, ...others] = stationScreens;
  const ways = [
    { from: 0, to: "launch-site", place: words.launch },
    { from: 1, to: "station", place: words.station },
    { from: 2, to: "station-inside" },
    ...others.map(({ id, name }, i) => ({
      from: 3,
      at: i,
      to: id,
      place: name[locale],
    })),
    { from: 3, at: others.length, to: "project-orbit", place: words.orbit },
    { from: 4, to: "signal", place: words.signal },
  ];
  return (
    <nav
      className="hold onward"
      aria-label={words.next}
      data-waiting={waiting && !hidden}
    >
      {ways.map(({ from, at = screen, to, place }) => (
        <a
          key={to}
          href={`#${to}`}
          data-on={!hidden && passed === from && screen === at}
        >
          {place ? <span>{words.next}</span> : words.board}
          {place}
        </a>
      ))}
    </nav>
  );
}
