"use client";

import { useEffect, useRef } from "react";

/**
 * The sources are in the server markup, so playback starts without waiting for
 * hydration. This component only pauses the video when nobody can see it.
 */
export function HeroVideo({ art }: { art: string }) {
  const player = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = player.current!;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let visible = true;
    const sync = () => {
      if (motion.matches || !visible || document.hidden) video.pause();
      // Browsers may refuse autoplay; the still stays in place.
      else void video.play().catch(() => {});
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(video.parentElement!);
    motion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  return (
    <video
      ref={player}
      className="hero-video"
      autoPlay
      loop
      muted
      playsInline
      aria-hidden="true"
    >
      <source
        media="(prefers-reduced-motion: no-preference) and (max-width: 640px)"
        src={`${art}-v4-mobile.mp4`}
        type="video/mp4"
      />
      <source
        media="(prefers-reduced-motion: no-preference)"
        src={`${art}-v4.mp4`}
        type="video/mp4"
      />
    </video>
  );
}
