import type { Dictionary } from "@/i18n/types";

type Props = {
  /** The stop the visitor is at, or -1 on the way. */
  stop: number;
  words: Dictionary["space"];
};

/** On phones: the way to the next stop, always under the thumb. */
export function Onward({ stop, words }: Props) {
  const ways = [
    { from: 1, to: "station", place: words.station },
    { from: 2, to: "station-inside" },
    { from: 3, to: "project-orbit", place: words.orbit },
    { from: 4, to: "signal", place: words.signal },
  ];
  return (
    <nav className="hold onward" aria-label={words.next}>
      {ways.map(({ from, to, place }) => (
        <a key={to} href={`#${to}`} data-on={stop === from}>
          {place ? <span>{words.next}</span> : words.board}
          {place}
        </a>
      ))}
    </nav>
  );
}
