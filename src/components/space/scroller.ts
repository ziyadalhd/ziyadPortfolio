/**
 * What scrolls: the page itself, or on phones the journey inside a still page.
 * Safari cuts anything that follows the scroll at the edge of its toolbar, and
 * only a still picture may lie beneath it. The style sheet makes the choice.
 */
export const scrollerOf = (journey: HTMLElement) =>
  getComputedStyle(journey).overflowY === "auto"
    ? journey
    : document.documentElement;
