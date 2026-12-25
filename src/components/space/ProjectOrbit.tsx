import Image from "next/image";
import { useRef, useState, type PointerEvent, type RefObject } from "react";

import { galleryProjects } from "@/data/portfolio";
import { getProjectPreviews } from "@/data/project-previews";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/types";
import { Title } from "./Title";

type Props = {
  ref: RefObject<HTMLDivElement | null>;
  /** The scene lays these over its planets. */
  planets: RefObject<HTMLButtonElement[]>;
  locale: Locale;
  words: Dictionary["space"];
  here: boolean;
  onPoint: (index: number | null) => void;
  onChoose: (index: number | null) => void;
  onTurn: (amount: number) => void;
};

/** The project orbit: every planet is a project, and opens beside its story. */
export function ProjectOrbit(props: Props) {
  const { ref, planets, locale, words, here } = props;
  const { onPoint, onChoose, onTurn } = props;
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);

  const choose = (i: number) => {
    setIndex(i);
    setOpen(true);
    onPoint(null);
    onChoose(i);
    dialog.current!.showModal();
    dialog.current!.scrollTop = 0;
  };
  const leave = () => {
    setOpen(false);
    onChoose(null);
  };
  const turn = ({ buttons, movementX }: PointerEvent) => {
    if (buttons) onTurn(movementX * 0.03);
  };

  return (
    <section className="orbit" data-here={here} data-chosen={open}>
      <div ref={ref} id="project-orbit" className="stretch" />
      <div className="hold">
        <div className="words orbit-words">
          <Title as="h2">{words.orbit}</Title>
          <p>{words.orbitLine}</p>
        </div>
        <ul className="planets">
          {galleryProjects.map(({ slug, name, planet }, i) => (
            <li key={slug}>
              <button
                ref={(button) => {
                  if (button) planets.current[i] = button;
                }}
                type="button"
                className="planet"
                data-ring={planet?.ring}
                aria-haspopup="dialog"
                onClick={() => choose(i)}
                onPointerEnter={() => onPoint(i)}
                onPointerLeave={() => onPoint(null)}
                onBlur={() => onPoint(null)}
                onFocus={({ target }) => {
                  if (!target.matches(":focus-visible")) return;
                  onPoint(i);
                  // The keyboard may reach a planet before the journey does.
                  ref.current!.scrollIntoView();
                }}
              >
                <span className="planet-label">
                  <b>{name[locale]}</b>
                  <span className="planet-explore">{words.explore}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
        <p className="choose">{words.choosePlanet}</p>
      </div>
      <dialog
        ref={dialog}
        className="story"
        aria-labelledby="story-title"
        onClose={leave}
      >
        <div className="story-planet" aria-hidden="true" onPointerMove={turn} />
        <Story index={index} locale={locale} words={words}>
          <button
            type="button"
            className="pill"
            onClick={() => dialog.current!.close()}
          >
            {words.toOrbit}
          </button>
        </Story>
      </dialog>
    </section>
  );
}

type StoryProps = {
  index: number;
  locale: Locale;
  words: Dictionary["space"];
  children: React.ReactNode;
};

/** What the visitor reads beside the planet. */
function Story({ index, locale, words, children }: StoryProps) {
  const { slug, name, tagline, caseStudy, stack } = galleryProjects[index];
  const { problem, outcome, role } = caseStudy;
  const parts = [
    [words.problem, problem[locale]],
    [words.solution, outcome[locale]],
    [words.role, role[locale]],
  ];
  return (
    <div className="story-words">
      <Title as="h3" id="story-title">
        {name[locale]}
      </Title>
      <p className="story-tagline">{tagline[locale]}</p>
      <dl>
        {parts.map(([label, text]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{text}</dd>
          </div>
        ))}
        <div>
          <dt>{words.stack}</dt>
          <dd>
            <bdi dir="ltr">{stack.join(", ")}</bdi>
          </dd>
        </div>
      </dl>
      <ul className="story-screens">
        {getProjectPreviews(slug, locale)
          .slice(0, 4)
          .map(({ src, width, height, label }) => (
            <li key={src}>
              <Image
                src={src}
                width={width}
                height={height}
                sizes={width > height ? "520px" : "220px"}
                alt={label[locale]}
              />
            </li>
          ))}
      </ul>
      {children}
    </div>
  );
}
