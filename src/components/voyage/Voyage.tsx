"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

import { Icon } from "@/components/portfolio/Icon";
import { TwinTrigger } from "@/components/portfolio/TwinTrigger";
import { personalInfo, projects } from "@/data/portfolio";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/types";
import { HelmetMenu } from "./HelmetMenu";
import { Page } from "./Pages";
import { StarryName } from "./StarryName";
import { stops, type Stop } from "./stops";
import type { VoyageWorld } from "./world/VoyageWorld";

import "./voyage.css";

type Props = { locale: Locale; dict: Dictionary };

const projectOf = (stop: Stop) => projects.find((p) => p.slug === stop.slug);

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/**
 * Each stop is a landing in space, then the page that rises from its world.
 * The flight to the next stop starts once that page is nearly gone.
 */
function readTrack(sections: HTMLElement[]) {
  const y = scrollY;
  const view = innerHeight;
  const spans = sections.map((section) => {
    const start = section.offsetTop;
    const end = start + section.offsetHeight;
    const page = section.querySelector<HTMLElement>(".ground");
    const ground = page ? start + page.offsetTop : undefined;
    return { start, end, ground, leave: page ? end - view * 0.7 : end - view };
  });
  const index = Math.max(
    0,
    spans.findLastIndex((span) => y >= span.start),
  );
  const { end, ground, leave } = spans[index];
  // Titles fade in on arrival and out again as the page comes up.
  sections.forEach((section, i) => {
    const span = spans[i];
    const arrive = i ? 1 - clamp((span.start - y) / (view * 0.35)) : 1;
    const page = span.ground ?? Infinity;
    const cover = clamp((y + view - page) / (view * 0.45));
    section.style.setProperty("--title", String(arrive * (1 - cover)));
  });
  const next = spans[index + 1];
  const part = next ? clamp((y - leave) / (next.start - leave)) : 0;
  // Same size as --edge in voyage.css: the rounded ends of a page.
  const curve = Math.min(190, Math.max(56, innerWidth * 0.11));
  // Close enough to the top edge for the menu to sit on the words.
  const onPage = ground !== undefined && y > ground - 60 && y < end - 60;
  return {
    position: index + part * part * (3 - 2 * part),
    onPage,
    covered:
      ground !== undefined && y > ground + curve && y + view < end - curve,
  };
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

    let lastY = scrollY;
    const sync = () => {
      const { onPage, ...track } = readTrack(sections);
      world?.setTrack(track);
      if (scrollY !== lastY)
        page.dataset.reading = String(onPage && scrollY > lastY);
      lastY = scrollY;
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
          style={
            {
              "--stop": stop.color,
              "--land": stop.land,
            } as React.CSSProperties
          }
        >
          <div className="voyage-panel">
            <Landing stop={stop} locale={locale} dict={dict} />
          </div>
          <Page
            stop={stop}
            project={projectOf(stop)}
            locale={locale}
            dict={dict}
          />
        </section>
      ))}
    </main>
  );
}

/** The few words shown over the live scene. */
function Landing({ stop, locale, dict }: Props & { stop: Stop }) {
  const project = projectOf(stop);
  if (project)
    return (
      <Card>
        <h2>{project.name[locale]}</h2>
        <p className="voyage-lead">{project.tagline[locale]}</p>
        <p className="voyage-status">
          {dict.spec.s4.statusLabels[project.status]}
        </p>
      </Card>
    );
  if (stop.kind === "earth")
    return (
      <Card>
        <h2>{dict.spec.s1.heading}</h2>
        <p className="voyage-lead">{dict.spec.s1.intro}</p>
      </Card>
    );
  if (stop.kind === "station")
    return (
      <Card>
        <h2>{dict.spec.s2.heading}</h2>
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
    if (
      event.button === 0 &&
      !target.closest(".voyage-text, .ground, a, button")
    )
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
