import { describe, expect, it } from "vitest";

import { createRepeatGuard, withoutRepeat } from "./repeat-guard";

const answer =
  "I am studying AI at KAUST Academy. I am in Stage 2, after passing the exam.";

function stream(text: string, size: number) {
  const guard = createRepeatGuard();
  let shown = "";
  for (let i = 0; i < text.length; i += size) {
    const { part, repeated } = guard.push(text.slice(i, i + size));
    shown += part;
    if (repeated) return shown;
  }
  return shown + guard.rest();
}

describe("repeat guard", () => {
  it.each([1, 3, 7, 40, 500])("shows a doubled answer once (%i)", (size) => {
    expect(stream(answer + answer, size)).toBe(answer);
  });

  it.each([1, 3, 7, 40, 500])("leaves a single answer whole (%i)", (size) => {
    expect(stream(answer, size)).toBe(answer);
    expect(stream("نعم.", size)).toBe("نعم.");
  });

  it("cuts a complete answer too", () => {
    expect(withoutRepeat(`${answer} ${answer}`)).toBe(answer);
    expect(withoutRepeat(answer)).toBe(answer);
  });
});
