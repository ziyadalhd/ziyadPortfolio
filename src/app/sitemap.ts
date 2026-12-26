import type { MetadataRoute } from "next";

import { projects } from "@/data/portfolio";
import {
  DEFAULT_LOCALE,
  LOCALES,
  languageAlternates,
  localePath,
} from "@/i18n/config";
import { SITE_URL } from "@/lib/site";

/** One entry per language, each naming the page's other addresses. */
function entries(path: string) {
  const languages = Object.fromEntries(
    Object.entries(languageAlternates(path)).map(([language, address]) => [
      language,
      `${SITE_URL}${address}`,
    ]),
  );
  return LOCALES.map((locale) => ({
    url: `${SITE_URL}${localePath(locale, path)}`,
    alternates: { languages },
  }));
}

export default function sitemap(): MetadataRoute.Sitemap {
  const homePages = entries("/").map((entry, index) => ({
    ...entry,
    lastModified: new Date(),
    changeFrequency: "monthly" as const,
    priority: LOCALES[index] === DEFAULT_LOCALE ? 1 : 0.9,
  }));
  return [
    ...homePages,
    ...projects.flatMap(({ slug }) => entries(`/projects/${slug}`)),
  ];
}
