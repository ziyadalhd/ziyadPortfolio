import Image from "next/image";
import type { ReactNode } from "react";

import { type Project, journey, skillCategories } from "@/data/portfolio";
import { getProjectPreviews } from "@/data/project-previews";
import { technologyLogos } from "@/data/technology-logos";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/types";
import type { Stop } from "./stops";

type Props = { locale: Locale; dict: Dictionary };

/** The planet's own ground: a plain, flat page with no 3D behind its words. */
export function Page({
  stop,
  project,
  locale,
  dict,
}: Props & { stop: Stop; project?: Project }) {
  if (project)
    return <ProjectPage project={project} locale={locale} dict={dict} />;
  if (stop.kind === "earth") return <AboutPage dict={dict} />;
  if (stop.kind === "station") return <ExperiencePage locale={locale} />;
  return null;
}

function Ground({ kind, children }: { kind: string; children: ReactNode }) {
  return (
    <div className="ground" data-ground={kind}>
      <div className="ground-inner">{children}</div>
    </div>
  );
}

function ProjectPage({ project, locale, dict }: Props & { project: Project }) {
  const words = dict.spec.s4;
  const screens = getProjectPreviews(project.slug, locale).slice(0, 3);
  return (
    <Ground kind="project">
      <p className="ground-lead">{project.summary[locale]}</p>
      <div className="ground-screens" data-count={screens.length}>
        {screens.map((screen) => (
          <Image
            key={screen.src}
            src={screen.src}
            width={screen.width}
            height={screen.height}
            data-wide={screen.width > screen.height || undefined}
            sizes={
              screen.width > screen.height
                ? "(max-width: 760px) 90vw, 620px"
                : "(max-width: 760px) 42vw, 240px"
            }
            alt={`${words.screens}: ${project.name[locale]}`}
          />
        ))}
      </div>
      <div className="ground-tile" data-tile="role">
        <h3>{words.role}</h3>
        <p>{project.caseStudy.role[locale]}</p>
      </div>
      <div className="ground-tile" data-tile="challenge">
        <h3>{words.challenge}</h3>
        <p>{project.caseStudy.challenge[locale]}</p>
      </div>
      <div className="ground-tile" data-tile="tools">
        <h3>{words.dependencies}</h3>
        <Tools names={project.stack.slice(0, 6)} />
      </div>
      <a
        className="voyage-primary"
        href={`/${locale}/projects/${project.slug}`}
      >
        {words.details}
      </a>
    </Ground>
  );
}

function AboutPage({ dict }: { dict: Dictionary }) {
  return (
    <Ground kind="about">
      <p className="ground-lead">{dict.spec.s1.body}</p>
      {(["web", "mobile"] as const).map((key) => (
        <div className="ground-tile" key={key}>
          <h3>{dict.voyage[key]}</h3>
          <Tools
            names={skillCategories.find((group) => group.key === key)!.techs}
          />
        </div>
      ))}
    </Ground>
  );
}

function ExperiencePage({ locale }: { locale: Locale }) {
  return (
    <Ground kind="experience">
      <ol className="ground-log">
        {journey.map((entry) => (
          <li key={entry.title.en}>
            <time>{entry.period[locale]}</time>
            <div>
              <h3>{entry.title[locale]}</h3>
              <p>{entry.detail[locale]}</p>
            </div>
          </li>
        ))}
      </ol>
    </Ground>
  );
}

function Tools({ names }: { names: string[] }) {
  const logos: Record<string, string | undefined> = technologyLogos;
  return (
    <ul className="ground-tools">
      {names.map((name) => (
        <li key={name}>
          {logos[name] && (
            <i>
              <Image
                src={`/tech/${logos[name]}`}
                width={20}
                height={20}
                alt=""
                unoptimized
              />
            </i>
          )}
          <bdi>{name}</bdi>
        </li>
      ))}
    </ul>
  );
}
