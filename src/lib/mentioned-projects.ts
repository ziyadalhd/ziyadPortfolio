import { galleryProjects } from "@/data/portfolio";

const mentions = galleryProjects.map((project) => ({
  project,
  // Whole words only: "وصل" must not match inside "التواصل".
  pattern: new RegExp(
    `(?<!\\p{L})[ولبف]?(?:${project.name.ar}|${project.name.en.split(" ")[0]})(?!\\p{L})`,
    "iu",
  ),
}));

/** Projects named in an answer, so the chat can link to them. */
export function findMentionedProjects(text: string) {
  return mentions
    .filter(({ pattern }) => pattern.test(text))
    .map(({ project }) => project);
}
