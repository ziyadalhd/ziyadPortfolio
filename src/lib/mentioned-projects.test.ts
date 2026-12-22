import { describe, expect, it } from "vitest";

import { findMentionedProjects } from "./mentioned-projects";

const slugs = (text: string) =>
  findMentionedProjects(text).map((project) => project.slug);

describe("findMentionedProjects", () => {
  it("finds projects named in either language", () => {
    expect(slugs("بنيت وصل بـ Flutter، وارتواء بـ SwiftUI.").sort()).toEqual([
      "h2o-calm",
      "wasl",
    ]);
    expect(slugs("I built the Bayn Cultural Club platform.")).toEqual(["bayn"]);
  });

  it("ignores words that only contain a project name", () => {
    expect(slugs("استخدم زر التواصل في الصفحة.")).toEqual([]);
  });
});
