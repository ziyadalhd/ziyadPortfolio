"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties } from "react";

import { personalInfo } from "@/data/portfolio";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/types";

export type Destination = {
  id: string;
  name: string;
  color: string;
  /** Planet picture, for the projects. */
  world?: string;
};

type Props = {
  locale: Locale;
  dict: Dictionary;
  worlds: Destination[];
  current: string;
};

/** The astronaut's helmet; pressing it opens the whole bar out of it. */
export function HelmetMenu({ locale, dict, worlds, current }: Props) {
  const root = useRef<HTMLElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const other = locale === "ar" ? "en" : "ar";
  const close = () => setOpen(false);

  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (!root.current!.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      button.current!.focus();
    };
    addEventListener("pointerdown", outside);
    addEventListener("keydown", escape);
    return () => {
      removeEventListener("pointerdown", outside);
      removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <nav
      className="helmet-menu"
      data-open={open}
      aria-label={dict.spec.navigation}
      ref={root}
    >
      <button
        ref={button}
        type="button"
        className="helmet-button"
        aria-expanded={open}
        aria-controls="helmet-bar"
        aria-label={open ? dict.voyage.closeMenu : dict.voyage.openMenu}
        onClick={() => setOpen(!open)}
      >
        <Image
          src="/space/helmet.webp"
          width={52}
          height={52}
          alt=""
          priority
        />
      </button>
      <div id="helmet-bar" className="helmet-bar" inert={!open}>
        <ul className="helmet-worlds" aria-label={dict.spec.s4.heading}>
          {worlds.map((world, i) => (
            <li key={world.id} style={{ "--i": i } as CSSProperties}>
              <a
                href={`#${world.id}`}
                aria-current={world.id === current ? "location" : undefined}
                style={{ "--stop": world.color } as CSSProperties}
                onClick={close}
              >
                <i style={{ backgroundImage: `url(${world.world})` }} />
                {world.name}
              </a>
            </li>
          ))}
        </ul>
        <div className="helmet-links">
          <a
            href="#about"
            aria-current={current === "about" ? "location" : undefined}
            onClick={close}
          >
            {dict.spec.s1.heading}
          </a>
          <a href={`/${other}/preview/space`} hrefLang={other} lang={other}>
            {dict.localeSwitch.label}
          </a>
          <a
            className="helmet-contact"
            href={personalInfo.whatsapp}
            target="_blank"
            rel="noopener noreferrer"
          >
            {dict.spec.s7.contact}
          </a>
        </div>
      </div>
    </nav>
  );
}
