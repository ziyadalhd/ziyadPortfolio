"use client";

import Image from "next/image";
import {
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
} from "react";
import type { Dictionary } from "@/i18n/types";
import { Icon } from "./Icon";

export type ShowcaseProject = {
  slug: string;
  href: string;
  name: string;
  summary: string;
  preview: { src: string; width: number; height: number };
};

const SWIPE = 40;

/**
 * The opening panel. Left alone, it introduces the owner and then each
 * project; the first tap or swipe hands control to the visitor for good.
 *
 * The filling step is the clock: its CSS animation ending turns the page, so
 * pausing the animation in CSS (hover, focus, open dialog) pauses the show.
 */
export function IntroShowcase({
  hero,
  details,
  projects,
}: {
  hero: Dictionary["spec"]["hero"];
  details: string;
  projects: ShowcaseProject[];
}) {
  const card = useRef<HTMLDivElement>(null);
  const start = useRef(0);
  const swiped = useRef(false);
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(false);
  const [stopped, setStopped] = useState(false);
  const count = projects.length + 1;

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) =>
      setVisible(entry.isIntersecting),
    );
    observer.observe(card.current!);
    return () => observer.disconnect();
  }, []);

  const go = (next: number) => {
    setStopped(true);
    setIndex((next + count) % count);
  };
  const down = (event: PointerEvent) => {
    start.current = event.clientX;
    swiped.current = false;
  };
  const up = (event: PointerEvent) => {
    const moved = event.clientX - start.current;
    if (Math.abs(moved) < SWIPE) return;
    swiped.current = true;
    const forward = document.documentElement.dir === "rtl" ? 1 : -1;
    go(index + Math.sign(moved) * forward);
  };
  const click = (event: MouseEvent) => {
    if (swiped.current) event.preventDefault();
    swiped.current = false;
  };

  return (
    <div
      ref={card}
      className="intro-study-identity"
      data-playing={visible && !stopped}
      onPointerDown={down}
      onPointerUp={up}
      onClickCapture={click}
    >
      <div className="intro-slides">
        <div className="intro-slide intro-slide-name" data-active={index === 0}>
          <h1 id="study-title" className="intro-study-signature">
            {hero.name}
          </h1>
          <p className="intro-study-role">{hero.role}</p>
        </div>
        {projects.map((project, position) => {
          const active = index === position + 1;
          return (
            <a
              key={project.slug}
              className="intro-slide intro-slide-project"
              href={project.href}
              data-active={active}
              inert={!active}
              draggable={false}
            >
              <span className="intro-slide-copy">
                <strong>{project.name}</strong>
                <span>{project.summary}</span>
                <span className="intro-slide-open">
                  {details}
                  <Icon name="arrow" />
                </span>
              </span>
              <Image
                {...project.preview}
                className="intro-slide-preview"
                alt=""
                sizes="160px"
                draggable={false}
              />
            </a>
          );
        })}
      </div>
      <div className="intro-steps" role="group" aria-label={hero.showcase}>
        {[hero.name, ...projects.map((project) => project.name)].map(
          (label, position) => (
            <button
              key={label}
              type="button"
              className="intro-step"
              aria-label={label}
              aria-current={index === position}
              onClick={() => go(position)}
            >
              <i onAnimationEnd={() => setIndex((index + 1) % count)} />
            </button>
          ),
        )}
        <button
          type="button"
          className="intro-toggle"
          aria-label={stopped ? hero.showcasePlay : hero.showcasePause}
          onClick={() => setStopped(!stopped)}
        >
          <Icon name={stopped ? "play" : "pause"} />
        </button>
      </div>
    </div>
  );
}
