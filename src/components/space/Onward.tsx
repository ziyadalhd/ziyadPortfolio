import type { Dictionary } from "@/i18n/types";

type Props = {
  /** The last stop the visitor came to. */
  passed: number;
  /** The first screen shows the gesture instead. */
  hidden: boolean;
  words: Dictionary["space"];
};

/** On phones: the way to the next stop, always under the thumb, also in space. */
export function Onward({ passed, hidden, words }: Props) {
  const ways = [
    { from: 0, to: "launch-site", place: words.launch },
    { from: 1, to: "station", place: words.station },
    { from: 2, to: "station-inside" },
    { from: 3, to: "project-orbit", place: words.orbit },
    { from: 4, to: "signal", place: words.signal },
  ];
  return (
    <nav className="hold onward" aria-label={words.next}>
      {ways.map(({ from, to, place }) => (
        <a key={to} href={`#${to}`} data-on={!hidden && passed === from}>
          {place ? <span>{words.next}</span> : words.board}
          {place}
        </a>
      ))}
    </nav>
  );
}
