import type { Dictionary } from "@/i18n/types";
import { HeroVideo } from "./HeroVideo";

const ART = "/intro-art/hijaz/mecca-motion";

/** Each still is the first frame of its video, so playback starts unseen. */
export function HeroArt({ content }: { content: Dictionary["spec"]["hero"] }) {
  return (
    <figure className="hero-art">
      <picture>
        <source
          media="(max-width: 640px)"
          srcSet={`${ART}-poster-v4-mobile.webp`}
          width={592}
          height={784}
        />
        <img
          src={`${ART}-poster-v4.webp`}
          alt={content.sceneDescription}
          width={1600}
          height={636}
          fetchPriority="high"
        />
      </picture>
      <HeroVideo art={ART} />
    </figure>
  );
}
