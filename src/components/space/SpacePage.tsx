"use client";

import Image from "next/image";
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
} from "react";

import { education } from "@/data/portfolio";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/types";
import { GALAXY } from "./layout";
import type { SpaceScene } from "./scene/SpaceScene";
import { ProjectOrbit } from "./ProjectOrbit";
import { stopAt, travelled } from "./travelled";
import { StarWord } from "./StarWord";
import { StationInside } from "./StationInside";

import "./space.css";

type Props = { locale: Locale; dict: Dictionary };

const percent = (share: number) => `${share * 100}%`;
const galaxySpot = {
  "--wide-x": percent(GALAXY.wide.x),
  "--wide-y": percent(GALAXY.wide.y),
  "--tall-x": percent(GALAXY.tall.x),
  "--tall-y": percent(GALAXY.tall.y),
} as CSSProperties;

const Way = ({ to, children }: { to: string; children: string }) => (
  <a className="way" href={to}>
    <span>{children}</span>
    <svg viewBox="0 0 24 12" aria-hidden="true">
      <path d="M2 2l10 8 10-8" />
    </svg>
  </a>
);

/** The journey: space, the Earth, then the station and its corridor. */
export function SpacePage({ locale, dict }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<SpaceScene>(undefined);
  const [ready, setReady] = useState(false);
  const [called, setCalled] = useState(false);
  const [pointed, setPointed] = useState(false);
  /** Without WebGL the page is plain text on black. */
  const [flat, setFlat] = useState(false);
  /** Diving into the far galaxy. */
  const [leaping, setLeaping] = useState(false);
  /** The stop the page is at, and the one the picture has reached. */
  const [aim, setAim] = useState(0);
  const [reached, setReached] = useState(0);
  // After a quick scroll the picture is still flying: words over it would hide
  // what passes behind them.
  const stop = aim === reached ? aim : -1;
  const launch = useRef<HTMLElement>(null);
  const outside = useRef<HTMLElement>(null);
  const inside = useRef<HTMLElement>(null);
  const orbit = useRef<HTMLElement>(null);
  const screens = useRef<HTMLButtonElement[]>([]);
  const planets = useRef<HTMLButtonElement[]>([]);
  const travel = useRef<() => void>(undefined);
  const lit = called || pointed;
  const other = locale === "ar" ? "en" : "ar";
  const { space } = dict;

  useEffect(() => {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let cancelled = false;
    const scroll = () => {
      const { offsetTop, offsetHeight } = inside.current!;
      const { progress, walk } = travelled(scrollY, {
        launch: launch.current!.offsetTop,
        station: outside.current!.offsetTop,
        corridor: offsetTop,
        window: offsetTop + offsetHeight - innerHeight,
        orbit: orbit.current!.offsetTop,
      });
      const height = canvas.current!.clientHeight;
      scene.current?.travel(scrollY / height, progress, walk);
      setAim(stopAt(progress));
    };
    travel.current = scroll;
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
          screens: screens.current,
          planets: planets.current,
          onReady: () => setReady(true),
          onStop: setReached,
        });
        scroll();
        await scene.current.load();
      } catch (error) {
        // Without WebGL the words stay on plain black.
        console.warn("The 3D scene could not start.", error);
        setFlat(true);
        setLeaping(false);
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

  /** Straight into the galaxy, instead of the long way past the Earth. */
  const leap = (event: MouseEvent) => {
    if (!ready || matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    event.preventDefault();
    if (leaping) return;
    setLeaping(true);
    scene.current!.leap(() => {
      setLeaping(false);
      history.pushState(null, "", "#project-orbit");
      scrollTo({ top: orbit.current!.offsetTop, behavior: "instant" });
      travel.current!();
    });
  };

  return (
    <main
      id="main-content"
      className="space"
      data-flat={flat}
      data-leaping={leaping}
    >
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
      <section className="space-start" data-here={stop === 0}>
        <div className="space-name">
          <h1>{dict.spec.hero.name}</h1>
          <p>{space.line}</p>
        </div>
        <a
          className="galaxy"
          style={galaxySpot}
          data-lit={lit}
          href="#project-orbit"
          onClick={leap}
          onPointerEnter={() => setPointed(true)}
          onPointerLeave={() => setPointed(false)}
          onFocus={() => setPointed(true)}
          onBlur={() => setPointed(false)}
        >
          <StarWord text={space.orbit} lit={lit} />
        </a>
        <div className="to-earth">
          <Way to="#launch-site">{space.launch}</Way>
        </div>
      </section>
      <section
        ref={launch}
        id="launch-site"
        className="launch"
        data-here={stop === 1}
      >
        <div className="words launch-words">
          <h2>{space.launch}</h2>
          <p className="launch-university">{education.university[locale]}</p>
          <p>{education.degree[locale]}</p>
          <p>
            <bdi dir="ltr">{education.period}</bdi>
          </p>
          <p>{education.gpa[locale]}</p>
          <Way to="#station">{space.station}</Way>
        </div>
      </section>
      <section
        ref={outside}
        id="station"
        className="outside"
        data-here={stop === 2}
      >
        <div className="words outside-words">
          <h2>{space.station}</h2>
          <p>{space.stationLine}</p>
          <a className="pill" href="#station-inside">
            {space.board}
          </a>
        </div>
      </section>
      <StationInside
        ref={inside}
        screens={screens}
        locale={locale}
        words={space}
        here={stop === 3}
        onChoose={(index) => scene.current?.choose(index)}
      >
        <Way to="#project-orbit">{space.orbit}</Way>
      </StationInside>
      <ProjectOrbit
        ref={orbit}
        planets={planets}
        locale={locale}
        words={space}
        here={stop === 4}
        onPoint={(index) => scene.current?.point(index)}
        onChoose={(index) => scene.current?.choose(index)}
        onTurn={(amount) => scene.current?.turn(amount)}
      />
    </main>
  );
}
