import { IconLanguage } from "@tabler/icons-react";
import type { RefObject } from "react";

import { localePath, type Locale } from "@/i18n/config";

type Props = {
  ref: RefObject<HTMLAnchorElement | null>;
  other: Locale;
  label: string;
};

/** Turn the moon to how much of the journey is done, from 0 to 1. */
export function turnMoon(link: HTMLAnchorElement, done: number) {
  const [path, moon] = link.querySelectorAll<SVGElement>("[data-turns]");
  path.style.strokeDashoffset = String(1 - done);
  moon.style.transform = `rotate(${done}turn)`;
}

/** The other language, with a moon around it that follows the journey. */
export function OrbitLanguage({ ref, other, label }: Props) {
  return (
    <a
      ref={ref}
      className="space-language"
      href={localePath(other)}
      hrefLang={other}
      lang={other}
      aria-label={label}
    >
      <svg className="space-ring" viewBox="0 0 46 46" aria-hidden="true">
        <circle cx="23" cy="23" r="21" />
        <circle cx="23" cy="23" r="21" pathLength="1" data-turns="path" />
        <g data-turns="moon">
          <circle cx="23" cy="2" r="7" />
          <circle cx="23" cy="2" r="3.6" />
        </g>
      </svg>
      <IconLanguage size={24} stroke={1.5} aria-hidden="true" />
    </a>
  );
}
