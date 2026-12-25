import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { SpacePage } from "@/components/space/SpacePage";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";

/** Trial of the space page; the homepage stays as it is until it is approved. */
export const metadata: Metadata = { robots: { index: false } };

export default async function SpacePreview({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <SpacePage locale={locale} dict={getDictionary(locale)} />;
}
