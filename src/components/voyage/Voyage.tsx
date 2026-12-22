"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

import { Icon } from "@/components/portfolio/Icon";
import { TwinTrigger } from "@/components/portfolio/TwinTrigger";
import {
  journey,
  personalInfo,
  projects,
  skillCategories,
} from "@/data/portfolio";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/types";
import { HelmetMenu } from "./HelmetMenu";
import { StarryName } from "./StarryName";
import { stops, type Stop } from "./stops";
import type { VoyageWorld } from "./world/VoyageWorld";

import "./voyage.css";

type Props = { locale: Locale; dict: Dictionary };

const projectOf = (stop: Stop) => projects.find((p) => p.slug === stop.slug);

/** Pinned sections hold the camera still; the gap between two is the flight. */
function readTrack(sections: HTMLElement[]) {
  const spans = sections.map((section) => {
    const start = section.offsetTop;
    return { start, end: start + section.offsetHeight - innerHeight };
  });
  const y = scrollY;
  let index = spans.findLastIndex((span) => y >= span.start);
  if (index < 0) index = 0;
  const { start, end } = spans[index];
  const next = spans[index + 1];
  if (y <= end || !next)
    return {
      position: index,
      dwell: Math.min(1, (y - start) / Math.max(1, end - start)) - 0.5,
    };
  const part = (y - end) / (next.start - end);
  const eased = part * part * (3 - 2 * part);
  return { position: index + eased, dwell: 0.5 - eased };
}

export function Voyage({ locale, dict }: Props) {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [current, setCurrent] = useState(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const page = root.current!;
    const sections = [
      ...page.querySelectorAll<HTMLElement>("[data-stop]"),
    ] as HTMLElement[];
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let world: VoyageWorld | undefined;
    let cancelled = false;

    const sync = () => {
      const track = readTrack(sections);
      world?.setTrack(track);
      setCurrent(Math.round(track.position));
    };
    const resize = () => {
      world?.resize();
      sync();
    };
    let forget = 0;
    const move = (event: PointerEvent) => {
      clearTimeout(forget);
      world?.setPointer(
        (event.clientX / innerWidth) * 2 - 1,
        1 - (event.clientY / innerHeight) * 2,
      );
    };
    // A lifted finger also "leaves" the page; keep looking at it for a moment.
    const leave = (event: PointerEvent) => {
      const wait = event.pointerType === "mouse" ? 0 : 1600;
      clearTimeout(forget);
      forget = window.setTimeout(() => world?.clearPointer(), wait);
    };
    addEventListener("scroll", sync, { passive: true });
    addEventListener("resize", resize);
    addEventListener("pointerdown", move, { passive: true });
    addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    const release = turnByHand(page, (amount) => world?.spin(amount));

    void import("./world/VoyageWorld").then(async ({ VoyageWorld }) => {
      if (cancelled) return;
      try {
        world = new VoyageWorld({
          canvas: canvas.current!,
          rtl: locale === "ar",
          still,
          onReady: () => setReady(true),
        });
        sync();
        await world.load();
        sync();
      } catch (error) {
        // Without WebGL the page keeps its still picture and all its text.
        console.warn("The 3D scene could not start.", error);
      }
    });

    return () => {
      cancelled = true;
      removeEventListener("scroll", sync);
      removeEventListener("resize", resize);
      removeEventListener("pointerdown", move);
      removeEventListener("pointermove", move);
      clearTimeout(forget);
      document.documentElement.removeEventListener("pointerleave", leave);
      release();
      world?.dispose();
    };
  }, [locale]);

  return (
    <main id="main-content" className="voyage" ref={root}>
      <div className="voyage-stage" data-ready={ready} aria-hidden="true">
        <canvas ref={canvas} />
      </div>
      <HelmetMenu
        locale={locale}
        dict={dict}
        current={stops[current].id}
        worlds={stops.flatMap((stop) => {
          const project = projectOf(stop);
          return project
            ? {
                id: stop.id,
                name: project.name[locale],
                color: stop.color,
                world: `/space/${stop.kind}-mini.webp`,
              }
            : [];
        })}
      />
      {stops.map((stop) => (
        <section
          key={stop.id}
          id={stop.id}
          data-stop={stop.kind}
          data-centred={stop.centred}
          style={{ "--stop": stop.color } as React.CSSProperties}
        >
          <div className="voyage-panel">
            <StopText stop={stop} locale={locale} dict={dict} />
          </div>
        </section>
      ))}
    </main>
  );
}

function StopText({ stop, locale, dict }: Props & { stop: Stop }) {
  const project = projectOf(stop);
  if (project)
    return (
      <Card>
        <p className="voyage-status">
          {dict.spec.s4.statusLabels[project.status]}
        </p>
        <h2>{project.name[locale]}</h2>
        <p className="voyage-lead">{project.tagline[locale]}</p>
        <p>{project.summary[locale]}</p>
        <ul className="voyage-tags">
          {project.stack.slice(0, 4).map((tool) => (
            <li key={tool}>
              <bdi>{tool}</bdi>
            </li>
          ))}
        </ul>
        <div className="voyage-actions">
          <a
            className="voyage-primary"
            href={`/${locale}/projects/${project.slug}`}
          >
            {dict.spec.s4.details}
          </a>
        </div>
      </Card>
    );
  if (stop.kind === "earth")
    return (
      <Card>
        <h2>{dict.spec.s1.intro}</h2>
        <p>{dict.spec.s1.body}</p>
      </Card>
    );
  if (stop.kind === "station")
    return (
      <Card>
        <h2>{dict.spec.s2.heading}</h2>
        <ol className="voyage-log">
          {journey.map((entry) => (
            <li key={entry.title.en}>
              <span>{entry.period[locale]}</span>
              <h3>{entry.title[locale]}</h3>
            </li>
          ))}
        </ol>
      </Card>
    );
  if (stop.kind === "skills")
    return (
      <Card>
        <h2>{dict.voyage.skillsTitle}</h2>
        <div className="voyage-skills">
          {(["web", "mobile"] as const).map((key) => (
            <div key={key}>
              <h3>{dict.voyage[key]}</h3>
              <ul>
                {skillCategories
                  .find((group) => group.key === key)!
                  .techs.map((tech) => (
                    <li key={tech}>
                      <bdi>{tech}</bdi>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </div>
      </Card>
    );
  if (stop.kind === "home")
    return (
      <Card>
        <h2>{dict.voyage.arrivalTitle}</h2>
        <p className="voyage-lead">{dict.voyage.arrivalBody}</p>
        <div className="voyage-actions">
          <TwinTrigger label={dict.spec.s6.open} />
        </div>
        <p className="voyage-contact">
          {[
            [dict.spec.s7.contact, personalInfo.whatsapp],
            [dict.spec.s7.emailLabel, `mailto:${personalInfo.email}`],
            ["LinkedIn", personalInfo.linkedin],
            ["GitHub", personalInfo.github],
          ].map(([label, href]) => (
            <a
              key={label}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
            >
              {label}
            </a>
          ))}
        </p>
      </Card>
    );
  return (
    <Card>
      <StarryName name={dict.spec.hero.name} />
      <p className="voyage-lead">{dict.spec.hero.role}</p>
      <div className="voyage-actions">
        <a className="voyage-primary" href="#about">
          {dict.voyage.begin}
          <Icon name="down" />
        </a>
        <TwinTrigger label={dict.spec.s6.open} />
      </div>
    </Card>
  );
}

function Card({ children }: { children: ReactNode }) {
  return <div className="voyage-text">{children}</div>;
}

/** Horizontal drags on empty space turn the planet; text and links still work. */
function turnByHand(page: HTMLElement, spin: (amount: number) => void) {
  let last: number | undefined;
  const down = (event: PointerEvent) => {
    const target = event.target as Element;
    if (event.button === 0 && !target.closest(".voyage-text, a, button"))
      last = event.clientX;
  };
  const move = (event: PointerEvent) => {
    if (last === undefined) return;
    spin((event.clientX - last) * 0.022);
    last = event.clientX;
  };
  const up = () => (last = undefined);
  page.addEventListener("pointerdown", down);
  addEventListener("pointermove", move, { passive: true });
  addEventListener("pointerup", up);
  addEventListener("pointercancel", up);
  return () => {
    page.removeEventListener("pointerdown", down);
    removeEventListener("pointermove", move);
    removeEventListener("pointerup", up);
    removeEventListener("pointercancel", up);
  };
}
