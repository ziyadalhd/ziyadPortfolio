import { useRef, useState, type ReactNode, type RefObject } from "react";

import { stationScreens, type Experience } from "@/data/portfolio";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/types";
import { scrollerOf } from "./scroller";

type Props = {
  ref: RefObject<HTMLDivElement | null>;
  /** The scene lays these over the screens of the corridor. */
  screens: RefObject<HTMLButtonElement[]>;
  locale: Locale;
  words: Dictionary["space"];
  here: boolean;
  onChoose: (index: number | null) => void;
  /** The way onwards. */
  children: ReactNode;
};

/** Where and when, on one line. Each part is isolated, so that a Latin name
    does not pull the number of an Arabic part to its side. */
const about = ({ place, period, hours }: Experience, locale: Locale) =>
  [place, period, hours]
    .flatMap((part) => (part ? [`\u2068${part[locale]}\u2069`] : []))
    .join(locale === "ar" ? "، " : ", ");

/** The corridor: one screen for each subject, and each can come closer. */
export function StationInside(props: Props) {
  const { ref, screens, locale, words, here, onChoose, children } = props;
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const chosen = stationScreens[index];

  /** The keyboard may reach a screen before the journey does. */
  const reach = (i: number) => {
    const { offsetTop, offsetHeight } = ref.current!;
    const scroller = scrollerOf(ref.current!.closest(".journey")!);
    const way = offsetHeight - scroller.clientHeight;
    const walk = (i + 1) / stationScreens.length;
    scroller.scrollTo({ top: offsetTop + walk * way });
  };
  const choose = (i: number) => {
    setIndex(i);
    setOpen(true);
    onChoose(i);
    dialog.current!.showModal();
  };
  const leave = () => {
    setOpen(false);
    onChoose(null);
  };

  return (
    <section
      className="inside"
      aria-label={words.stationLine}
      data-here={here}
      data-chosen={open}
    >
      <div ref={ref} id="station-inside" className="stretch" />
      <div className="hold">
        <ul className="screens">
          {stationScreens.map(({ id, name, items }, i) => (
            <li key={id}>
              <button
                ref={(button) => {
                  if (button) screens.current[i] = button;
                }}
                type="button"
                className="screen"
                data-far={i > 1}
                aria-haspopup="dialog"
                onClick={() => choose(i)}
                onFocus={({ target }) => {
                  if (target.matches(":focus-visible")) reach(i);
                }}
              >
                <b>{name[locale]}</b>
                {items.slice(0, 3).map((item) => (
                  <span key={item.id}>{(item.place ?? item.role)[locale]}</span>
                ))}
              </button>
            </li>
          ))}
        </ul>
        <div className="choose">
          <p>{words.choose}</p>
          {children}
        </div>
      </div>
      <dialog
        ref={dialog}
        className="closeup"
        aria-labelledby="closeup-title"
        onClose={leave}
        onClick={(event) => {
          if (event.target === dialog.current) dialog.current.close();
        }}
      >
        <h3 id="closeup-title">{chosen.name[locale]}</h3>
        <ul data-subject={chosen.id}>
          {chosen.items.map((item) => (
            <li key={item.id}>
              <h4>{item.role[locale]}</h4>
              {item.place && (
                <p className="closeup-about">{about(item, locale)}</p>
              )}
              <p>{item.detail[locale]}</p>
            </li>
          ))}
        </ul>
        <button
          type="button"
          className="pill"
          onClick={() => dialog.current!.close()}
        >
          {words.leave}
        </button>
      </dialog>
    </section>
  );
}
