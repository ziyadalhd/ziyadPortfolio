export const LOCALES = ["ar", "en"] as const;

export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en";

export const LOCALE_DIR: Record<Locale, "rtl" | "ltr"> = {
  ar: "rtl",
  en: "ltr",
};

/** OpenGraph locale codes, used in metadata. */
export const LOCALE_OG: Record<Locale, string> = {
  ar: "ar_SA",
  en: "en_US",
};

export function isLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value);
}

/** The public address of a page: plain in English, `?lang=ar` in Arabic. */
export function localePath(locale: Locale, path = "/", hash = "") {
  const query = locale === DEFAULT_LOCALE ? "" : `?lang=${locale}`;
  return `${path}${query}${hash}`;
}

/** The addresses of one page in every language, for search engines. */
export const languageAlternates = (path = "/") => ({
  ar: localePath("ar", path),
  en: localePath("en", path),
  "x-default": path,
});
