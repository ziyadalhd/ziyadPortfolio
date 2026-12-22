import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Voyage } from "@/components/voyage/Voyage";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";

/** Trial of the 3D journey; the homepage stays as it is until it is approved. */
export const metadata: Metadata = { robots: { index: false } };

export default async function SpacePreview({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <Voyage locale={locale} dict={getDictionary(locale)} />;
}
