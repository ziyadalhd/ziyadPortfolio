"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent,
  type MouseEvent,
} from "react";

import { IconHandFinger } from "@tabler/icons-react";

import { education, stationScreens } from "@/data/portfolio";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/types";
import { GALAXY, isTall } from "./layout";
import type { SpaceScene } from "./scene/SpaceScene";
import { Onward } from "./Onward";
import { OrbitLanguage, turnMoon } from "./OrbitLanguage";
import { ProjectOrbit } from "./ProjectOrbit";
import { SendSignal } from "./SendSignal";
import { scrollerOf } from "./scroller";
import { type Hand, watchHand } from "./hand";
import { settle } from "./settle";
import { doneOf, wayFrom, wayOn } from "./ways";
import { Trail } from "./Trail";
import { restsOf, stopsOf, stopAt, travelled } from "./travelled";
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

/** Milliseconds for the stars to write the galaxy's name after a touch. */
const NAMING = 1350;

/** The keyboard may reach words before the journey does. */
const bring = ({ currentTarget, target }: FocusEvent<HTMLElement>) => {
  if (target.matches(":focus-visible"))
    currentTarget.querySelector(".stretch")!.scrollIntoView();
};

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
  const [touched, setTouched] = useState(false);
  const [pointed, setPointed] = useState(false);
  /** Without WebGL the page is plain text on black. */
  const [flat, setFlat] = useState(false);
  /** Diving into the far galaxy. */
  const [leaping, setLeaping] = useState(false);
  /** The stop the page is at, and the one the picture has reached. */
  const [aim, setAim] = useState(0);
  const [reached, setReached] = useState(0);
  /** The last stop on the way so far. */
  const [passed, setPassed] = useState(0);
  /** On a phone: the screen of the station the visitor stands at. */
  const [screen, setScreen] = useState(0);
  /** On a phone: whether the finger moves, and whether help may be welcome. */
  const [hand, setHand] = useState<Hand>("still");
  /** Which way between two stops they are on, and whether they go back. */
  const [way, setWay] = useState(0);
  const [onward, setOnward] = useState(true);
  // After a quick scroll the picture is still flying: words over it would hide
  // what passes behind them.
  const stop = aim === reached ? aim : -1;
  const journey = useRef<HTMLDivElement>(null);
  const sky = useRef<HTMLDivElement>(null);
  const launch = useRef<HTMLDivElement>(null);
  const outside = useRef<HTMLDivElement>(null);
  const inside = useRef<HTMLDivElement>(null);
  const orbit = useRef<HTMLDivElement>(null);
  const signal = useRef<HTMLDivElement>(null);
  const screens = useRef<HTMLButtonElement[]>([]);
  const planets = useRef<HTMLButtonElement[]>([]);
  const language = useRef<HTMLAnchorElement>(null);
  const trail = useRef<HTMLDivElement>(null);
  const travel = useRef<() => void>(undefined);
  const lit = touched || pointed;
  const other = locale === "ar" ? "en" : "ar";
  const { space } = dict;

  useEffect(() => {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const scroller = scrollerOf(journey.current!);
    const swiping = scroller === journey.current;
    let cancelled = false;
    const places = () => {
      const { offsetTop, offsetHeight } = inside.current!;
      return {
        launch: launch.current!.offsetTop,
        station: outside.current!.offsetTop,
        corridor: offsetTop,
        window: offsetTop + offsetHeight - sky.current!.clientHeight,
        orbit: orbit.current!.offsetTop,
        signal: signal.current!.offsetTop,
      };
    };
    let before = scroller.scrollTop;
    let leg = 0;
    const scroll = () => {
      const { scrollTop } = scroller;
      if (scrollTop !== before) setOnward(scrollTop > before);
      before = scrollTop;
      const { progress, walk } = travelled(scrollTop, places());
      scene.current?.travel(progress, walk);
      // The corridor counts as a stop of its own.
      turnMoon(language.current!, (progress + walk) / 6);
      const stops = stopsOf(places());
      setWay((leg = wayOn(stops, leg, scrollTop)));
      const done = doneOf(stops, leg, scrollTop);
      trail.current!.style.setProperty("--done", done.toFixed(4));
      const at = stopAt(progress);
      setAim(at);
      setPassed(at < 0 ? Math.floor(progress) : at);
      const last = stationScreens.length - 1;
      const tall = isTall(innerWidth / innerHeight);
      setScreen(tall ? Math.round(walk * last) : last);
    };
    travel.current = scroll;
    const resize = () => {
      scene.current?.resize();
      scroll();
    };
    // The view leans towards a mouse. A finger only passes, and would leave it
    // leaning, with half of what it looks at out of sight.
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      scene.current?.setPointer(
        (event.clientX / innerWidth) * 2 - 1,
        1 - (event.clientY / innerHeight) * 2,
      );
    };
    addEventListener("resize", resize);
    addEventListener("scroll", scroll, { passive: true, capture: true });
    addEventListener("pointermove", move, { passive: true });

    // Safari lifts even a still page above its keyboard, and leaves it there.
    const level = () => {
      if (swiping) setTimeout(() => window.scrollTo(0, 0));
    };
    addEventListener("focusout", level);

    const leaving = new AbortController();
    let was: Hand = "still";
    const feel = (now: Hand) => {
      if (now === "moving" && was !== now) {
        leg = wayFrom(stopsOf(places()), scroller.scrollTop);
        setOnward(true);
        scroll();
      }
      setHand((was = now));
    };
    if (swiping) watchHand(feel, leaving.signal);

    // Asking for less motion: only a finger still needs help to arrive.
    const unsettle =
      still && !swiping
        ? undefined
        : settle(
            scroller,
            () => restsOf(places())(isTall(innerWidth / innerHeight)),
            swiping,
          );

    void import("./scene/SpaceScene").then(async ({ SpaceScene }) => {
      if (cancelled) return;
      try {
        scene.current = new SpaceScene({
          canvas: canvas.current!,
          still,
          sky: sky.current!,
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
        unsettle?.();
        setLeaping(false);
      }
    });

    return () => {
      cancelled = true;
      leaving.abort();
      unsettle?.();
      removeEventListener("resize", resize);
      removeEventListener("scroll", scroll, { capture: true });
      removeEventListener("pointermove", move);
      removeEventListener("focusout", level);
      scene.current?.dispose();
      scene.current = undefined;
    };
  }, []);

  useEffect(() => scene.current?.light(lit), [lit]);

  // The stars leave the place of the words being read.
  useEffect(() => {
    const words = journey.current!.querySelector(
      '[data-here="true"] :is(.space-name, .words)',
    );
    if (!words) return scene.current?.hush(null);
    const place = words.getBoundingClientRect();
    // The first words may still be gliding in with the galaxy.
    if (stop === 0) place.y -= sky.current!.getBoundingClientRect().top;
    scene.current?.hush(place);
  }, [stop, ready]);

  /** Straight into the galaxy, instead of the long way past the Earth. */
  const leap = async (event: MouseEvent) => {
    if (!ready || matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    event.preventDefault();
    if (leaping || touched) return;
    const scroller = scrollerOf(journey.current!);
    if (matchMedia("(hover: none)").matches) {
      // Fingers cannot hover: the touch writes the name, then dives.
      const from = scroller.scrollTop;
      setTouched(true);
      await new Promise((written) => setTimeout(written, NAMING));
      setTouched(false);
      // The visitor chose another way meanwhile.
      if (Math.abs(scroller.scrollTop - from) > 40 || !scene.current) return;
    }
    setLeaping(true);
    scene.current!.leap(() => {
      setLeaping(false);
      history.pushState(null, "", "#project-orbit");
      scroller.scrollTo({
        top: orbit.current!.offsetTop,
        behavior: "instant",
      });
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
        <OrbitLanguage
          ref={language}
          other={other}
          label={dict.localeSwitch.label}
        />
      </header>
      <div ref={journey} className="journey">
        <section className="space-start" data-here={stop === 0} onFocus={bring}>
          <div className="stretch" />
          <div className="hold">
            <div ref={sky} className="space-sky">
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
                <a
                  className="swipe"
                  href="#launch-site"
                  aria-label={`${space.swipe}: ${space.launch}`}
                >
                  <IconHandFinger stroke={1.5} aria-hidden="true" />
                  {space.swipe}
                </a>
              </div>
            </div>
          </div>
        </section>
        <section className="launch" data-here={stop === 1} onFocus={bring}>
          <div ref={launch} id="launch-site" className="stretch" />
          <div className="hold">
            <div className="words launch-words">
              <h2>{space.launch}</h2>
              <p className="launch-university">
                {education.university[locale]}
              </p>
              <p>{education.degree[locale]}</p>
              <p>
                <bdi dir="ltr">{education.period}</bdi>
              </p>
              <p>{education.gpa[locale]}</p>
              <Way to="#station">{space.station}</Way>
            </div>
          </div>
        </section>
        <section className="outside" data-here={stop === 2} onFocus={bring}>
          <div ref={outside} id="station" className="stretch" />
          <div className="hold">
            <div className="words outside-words">
              <h2>{space.station}</h2>
              <p>{space.stationLine}</p>
              <a className="pill" href="#station-inside">
                {space.board}
              </a>
            </div>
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
        <SendSignal
          ref={signal}
          dict={dict}
          here={stop === 5}
          onFocus={bring}
        />
        <Trail
          ref={trail}
          on={hand === "moving"}
          way={way}
          named={aim < 0 || aim === 3}
          onward={onward}
          locale={locale}
          dict={dict}
        />
        <Onward
          waiting={hand === "waiting" && (aim < 0 || stop >= 0)}
          passed={passed}
          screen={screen}
          hidden={stop === 0}
          locale={locale}
          words={space}
        />
      </div>
    </main>
  );
}
