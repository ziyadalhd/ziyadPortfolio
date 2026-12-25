"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties } from "react";

import { education, galleryProjects } from "@/data/portfolio";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/types";
import { GALAXY } from "./layout";
import type { SpaceScene } from "./scene/SpaceScene";
import { StarWord } from "./StarWord";

import "./space.css";

type Props = { locale: Locale; dict: Dictionary };

const percent = (share: number) => `${share * 100}%`;
const galaxySpot = {
  "--wide-x": percent(GALAXY.wide.x),
  "--wide-y": percent(GALAXY.wide.y),
  "--tall-x": percent(GALAXY.tall.x),
  "--tall-y": percent(GALAXY.tall.y),
} as CSSProperties;

/** The journey: space with the name and a distant galaxy, then the Earth. */
export function SpacePage({ locale, dict }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<SpaceScene>(undefined);
  const [ready, setReady] = useState(false);
  const [called, setCalled] = useState(false);
  const [pointed, setPointed] = useState(false);
  const [landed, setLanded] = useState(false);
  const launch = useRef<HTMLElement>(null);
  const lit = called || pointed;
  const other = locale === "ar" ? "en" : "ar";
  const { space } = dict;

  useEffect(() => {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let cancelled = false;
    const scroll = () => {
      const progress = Math.min(1, scrollY / launch.current!.offsetTop);
      scene.current?.travel(scrollY / canvas.current!.clientHeight, progress);
      setLanded(progress > 0.8);
    };
    const resize = () => {
      scene.current?.resize();
      scroll();
    };
    const move = (event: PointerEvent) =>
      scene.current?.setPointer(
        (event.clientX / innerWidth) * 2 - 1,
        1 - (event.clientY / innerHeight) * 2,
      );
    addEventListener("resize", resize);
    addEventListener("scroll", scroll, { passive: true });
    addEventListener("pointermove", move, { passive: true });

    void import("./scene/SpaceScene").then(async ({ SpaceScene }) => {
      if (cancelled) return;
      try {
        scene.current = new SpaceScene({
          canvas: canvas.current!,
          still,
          onReady: () => setReady(true),
        });
        scroll();
        await scene.current.load();
      } catch (error) {
        // Without WebGL the words stay on plain black.
        console.warn("The 3D scene could not start.", error);
      }
    });

    return () => {
      cancelled = true;
      removeEventListener("resize", resize);
      removeEventListener("scroll", scroll);
      removeEventListener("pointermove", move);
      scene.current?.dispose();
      scene.current = undefined;
    };
  }, []);

  // Fingers cannot hover, so on phones the galaxy says its name by itself.
  useEffect(() => {
    if (!ready || matchMedia("(hover: hover)").matches) return;
    const timer = setTimeout(() => setCalled(true), 1800);
    return () => clearTimeout(timer);
  }, [ready]);

  useEffect(() => scene.current?.light(lit), [lit]);

  return (
    <main id="main-content" className="space">
      <canvas
        ref={canvas}
        className="space-stage"
        data-ready={ready}
        aria-hidden="true"
      />
      <header className="space-bar">
        <a href={`/${locale}/preview/space`} aria-label={space.home}>
          <Image src="/space/helmet.webp" width={56} height={56} alt="" />
        </a>
        <a
          className="space-language"
          href={`/${other}/preview/space`}
          hrefLang={other}
          lang={other}
        >
          {dict.localeSwitch.label}
        </a>
      </header>
      <section className="space-start">
        <div className="space-name">
          <h1>{dict.spec.hero.name}</h1>
          <p>{space.line}</p>
        </div>
        <a
          className="galaxy"
          style={galaxySpot}
          data-lit={lit}
          href={`/${locale}#work-${galleryProjects[0].slug}`}
          onPointerEnter={() => setPointed(true)}
          onPointerLeave={() => setPointed(false)}
          onFocus={() => setPointed(true)}
          onBlur={() => setPointed(false)}
        >
          <StarWord text={space.orbit} lit={lit} />
        </a>
        <a className="to-earth" href="#launch-site">
          <span>{space.launch}</span>
          <svg viewBox="0 0 24 12" aria-hidden="true">
            <path d="M2 2l10 8 10-8" />
          </svg>
        </a>
      </section>
      <section
        ref={launch}
        id="launch-site"
        className="launch"
        data-landed={landed}
      >
        <div className="launch-words">
          <h2>{space.launch}</h2>
          <p className="launch-university">{education.university[locale]}</p>
          <p>{education.degree[locale]}</p>
          <p>
            <bdi dir="ltr">{education.period}</bdi>
          </p>
          <p>{education.gpa[locale]}</p>
        </div>
      </section>
    </main>
  );
}
