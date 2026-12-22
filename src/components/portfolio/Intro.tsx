import { galleryProjects, personalInfo } from "@/data/portfolio";
import { getProjectPreviews } from "@/data/project-previews";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/types";
import { HeroArt } from "./HeroArt";
import { Icon } from "./Icon";
import { IntroShowcase } from "./IntroShowcase";
import { TwinTrigger } from "./TwinTrigger";
import "./intro.css";

/**
 * The opening: a panel folds up from the page into the scene's corner with the
 * name and the projects; the tagline and actions sit in the strip below.
 */
export function Intro({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const hero = dict.spec.hero;
  return (
    <section className="intro-study" aria-labelledby="study-title">
      <div className="intro-study-scene">
        <HeroArt content={hero} />
        <IntroShowcase
          hero={hero}
          details={dict.spec.s4.details}
          projects={galleryProjects.map(({ slug, name, title }) => {
            const { src, width, height } = getProjectPreviews(
              slug,
              locale,
            ).find((screen) => screen.height > screen.width)!;
            return {
              slug,
              href: `/${locale}/projects/${slug}`,
              name: name[locale],
              // Titles read "name - what it is"; strangers need the second half.
              summary: title[locale].split(/ - |: /)[1],
              preview: { src, width, height },
            };
          })}
        />
      </div>
      <div className="intro-study-content">
        <p className="intro-study-tagline">{hero.intro}</p>
        <div className="intro-study-contact-line">
          <a
            className="contact-button intro-study-cta"
            href={personalInfo.whatsapp}
            target="_blank"
            rel="noopener noreferrer"
          >
            {dict.spec.s7.contact}
            <Icon name="arrow" />
          </a>
          <TwinTrigger label={dict.spec.s6.open} />
        </div>
      </div>
    </section>
  );
}
