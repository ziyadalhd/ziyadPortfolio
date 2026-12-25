import type { CSSProperties, FocusEvent, RefObject } from "react";

import { TwinTrigger } from "@/components/portfolio/TwinTrigger";
import { personalInfo } from "@/data/portfolio";
import type { Dictionary } from "@/i18n/types";
import { FAR } from "./layout";
import { Title } from "./Title";

type Props = {
  ref: RefObject<HTMLDivElement | null>;
  dict: Dictionary;
  here: boolean;
  onFocus: (event: FocusEvent<HTMLElement>) => void;
};

const PLACES = [
  { id: "launch-site", name: "launch", thing: "earth" },
  { id: "station", name: "station", thing: "station" },
  { id: "project-orbit", name: "orbit", thing: "galaxy" },
] as const;

const spotOf = (thing: (typeof PLACES)[number]["thing"]) =>
  ({
    "--wide-x": `${FAR.wide[thing].x * 100}%`,
    "--wide-y": `${FAR.wide[thing].y * 100}lvh`,
    "--tall-x": `${FAR.tall[thing].x * 100}%`,
    "--tall-y": `${FAR.tall[thing].y * 100}lvh`,
  }) as CSSProperties;

/** The end: the whole journey from afar, and the ways to answer it. */
export function SendSignal({ ref, dict, here, onFocus }: Props) {
  const { space, spec } = dict;
  const contacts = [
    { name: spec.s7.emailLabel, href: `mailto:${personalInfo.email}` },
    { name: "LinkedIn", href: personalInfo.linkedin },
    { name: "GitHub", href: personalInfo.github },
    { name: space.resume, href: personalInfo.resume },
  ];
  return (
    <section className="signal" data-here={here} onFocus={onFocus}>
      <div ref={ref} id="signal" className="stretch" />
      <div className="hold">
        <div className="words signal-words">
          <Title as="h2">{space.signal}</Title>
          <p>{space.signalLine}</p>
          <ul>
            {contacts.map(({ name, href }) => (
              <li key={href}>
                <a
                  className="pill"
                  href={href}
                  target={href.startsWith("mailto:") ? undefined : "_blank"}
                  rel="noopener noreferrer"
                >
                  {name}
                </a>
              </li>
            ))}
          </ul>
          <TwinTrigger label={space.twin} />
        </div>
        {/* Everything the visitor passed is a way back to it. */}
        <nav className="places" aria-label={space.places}>
          {PLACES.map(({ id, name, thing }) => (
            <a
              key={id}
              href={`#${id}`}
              data-thing={thing}
              style={spotOf(thing)}
            >
              <span>{space[name]}</span>
            </a>
          ))}
        </nav>
      </div>
    </section>
  );
}
