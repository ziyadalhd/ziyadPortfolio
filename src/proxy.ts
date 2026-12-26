import { NextResponse, type NextRequest } from "next/server";

import { DEFAULT_LOCALE, isLocale, localePath } from "@/i18n/config";

/**
 * Serves `/` in English and `/?lang=ar` in Arabic from the pages under
 * `[locale]`, and sends the older `/ar` and `/en` addresses there.
 */
export function proxy(req: NextRequest) {
  const { pathname, searchParams } = req.nextUrl;

  const [, first, ...rest] = pathname.split("/");
  if (isLocale(first)) {
    const target = localePath(first, `/${rest.join("/")}`);
    return NextResponse.redirect(new URL(target, req.nextUrl), 308);
  }

  const lang = searchParams.get("lang") ?? "";
  const locale = isLocale(lang) ? lang : DEFAULT_LOCALE;
  const page = pathname === "/" ? "" : pathname;
  return NextResponse.rewrite(new URL(`/${locale}${page}`, req.nextUrl));
}

export const config = {
  // Skip the API, Next internals, and anything with a file extension
  // (/robots.txt, /sitemap.xml, /icon.svg, the resume PDF).
  matcher: ["/((?!api|_next|.*\\..*).*)"],
};
