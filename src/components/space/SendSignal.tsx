import type { CSSProperties, FocusEvent, RefObject } from "react";

import { TwinTrigger } from "@/components/portfolio/TwinTrigger";
import { ContactIcon } from "./ContactIcon";
import { personalInfo } from "@/data/portfolio";
import type { Dictionary } from "@/i18n/types";
import { FAR } from "./layout";

type Props = {
  ref: RefObject<HTMLDivElement | null>;
  /** The scene lays these over the astronaut's visor. */
  contacts: RefObject<HTMLUListElement | null>;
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
export function SendSignal({ ref, contacts, dict, here, onFocus }: Props) {
  const { space } = dict;
  const ways = [
    {
      icon: "mail",
      name: space.mail,
      href: `mailto:${personalInfo.email}`,
    },
    { icon: "linkedin", name: "LinkedIn", href: personalInfo.linkedin },
    { icon: "github", name: "GitHub", href: personalInfo.github },
    { icon: "resume", name: space.resume, href: personalInfo.resume },
  ] as const;
  return (
    <section className="signal" data-here={here} onFocus={onFocus}>
      <div ref={ref} id="signal" className="stretch" />
      <div className="hold">
        <div className="words signal-words">
          <h2>{space.signal}</h2>
          <TwinTrigger label={space.twin} />
        </div>
        <ul ref={contacts} className="visor" data-on="false">
          {ways.map(({ icon, name, href }) => (
            <li key={icon}>
              <a
                href={href}
                target={icon === "mail" ? undefined : "_blank"}
                rel="noopener noreferrer"
              >
                <ContactIcon of={icon} />
                {name}
              </a>
            </li>
          ))}
        </ul>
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
