import type { Locale } from "@/i18n/config";

import { waslScreens } from "./wasl-artwork";
import { weddingScreens } from "./wedding-artwork";

const irtiwaScreens = [
  { screen: "01-today", label: { ar: "ماء اليوم", en: "Today" } },
  {
    screen: "02-bottle",
    label: { ar: "متابعة العلبة", en: "Bottle tracking" },
  },
  { screen: "03-history", label: { ar: "السجل", en: "History" } },
  { screen: "04-reminders", label: { ar: "التذكيرات", en: "Reminders" } },
];

/** Original images available for each project's looping homepage preview. */
export function getProjectPreviews(slug: string, locale: Locale) {
  switch (slug) {
    case "h2o-calm":
      return irtiwaScreens.map(({ screen, label }) => ({
        src: `/projects/irtiwa/${screen}-${locale}.png`,
        width: 1320,
        height: 2868,
        label,
      }));
    case "bayn":
      return [
        {
          src: "/projects/bayn-desktop.png",
          width: 1440,
          height: 1000,
          label: { ar: "الموقع على الحاسوب", en: "The site on a computer" },
        },
        {
          src: "/projects/bayn-mobile.png",
          width: 390,
          height: 844,
          label: { ar: "الموقع على الجوال", en: "The site on a phone" },
        },
      ];
    case "wasl":
      return waslScreens;
    case "wedding-greetings":
      return [
        weddingScreens[0],
        weddingScreens[1],
        weddingScreens[2],
        weddingScreens[4],
      ];
    default:
      return [];
  }
}
