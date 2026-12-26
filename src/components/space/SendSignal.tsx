import {
  IconBrandGithub,
  IconBrandLinkedin,
  IconFileCv,
  IconMail,
} from "@tabler/icons-react";
import type { CSSProperties, FocusEvent, RefObject } from "react";

import { TwinTrigger } from "@/components/portfolio/TwinTrigger";
import { personalInfo } from "@/data/portfolio";
import type { Dictionary } from "@/i18n/types";
import { FAR } from "./layout";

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
  const { space } = dict;
  const contacts = [
    { Icon: IconBrandLinkedin, name: "LinkedIn", href: personalInfo.linkedin },
    { Icon: IconBrandGithub, name: "GitHub", href: personalInfo.github },
    { Icon: IconMail, name: space.mail, href: `mailto:${personalInfo.email}` },
    { Icon: IconFileCv, name: space.resume, href: personalInfo.resume },
  ];
  return (
    <section className="signal" data-here={here} onFocus={onFocus}>
      <div ref={ref} id="signal" className="stretch" />
      <div className="hold">
        <div className="words signal-words">
          <h2>{space.signal}</h2>
          <p>{space.signalLine}</p>
          <ul>
            {contacts.map(({ Icon, name, href }) => (
              <li key={href}>
                <a
                  href={href}
                  target={href.startsWith("mailto:") ? undefined : "_blank"}
                  rel="noopener noreferrer"
                >
                  <Icon stroke={1.5} aria-hidden="true" />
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
