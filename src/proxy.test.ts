import {
  getRedirectUrl,
  getRewrittenUrl,
} from "next/experimental/testing/server";
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";

import { proxy } from "./proxy";

const visit = (path: string, language = "ar") =>
  proxy(
    new NextRequest(`https://site.test${path}`, {
      headers: { "accept-language": language },
    }),
  );

describe("proxy", () => {
  it.each([
    ["/", "/en"],
    ["/?lang=ar", "/ar"],
    ["/?lang=fr", "/en"],
    ["/projects/wasl", "/en/projects/wasl"],
    ["/projects/wasl?lang=ar", "/ar/projects/wasl"],
  ])("serves %s from %s", (path, page) => {
    expect(getRewrittenUrl(visit(path))).toBe(`https://site.test${page}`);
  });

  it.each([
    ["/en", "/"],
    ["/ar", "/?lang=ar"],
    ["/en/projects/wasl", "/projects/wasl"],
    ["/ar/projects/wasl", "/projects/wasl?lang=ar"],
  ])("moves the old address %s to %s", (path, address) => {
    expect(getRedirectUrl(visit(path))).toBe(`https://site.test${address}`);
  });
});
