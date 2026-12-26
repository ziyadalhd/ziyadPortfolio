/** An answer that opens again with this many characters is repeating itself. */
const OPENING = 24;

/**
 * The free models sometimes write the whole answer twice. Take the answer
 * token by token, and stop where it begins again.
 */
export function createRepeatGuard() {
  let text = "";
  let sent = 0;

  const upTo = (end: number) => {
    const part = text.slice(sent, end);
    sent = end;
    return part;
  };

  return {
    /** What is safe to show now, and whether the answer began again. */
    push(token: string) {
      text += token;
      const opening = text.slice(0, OPENING);
      const again = text.length > OPENING ? text.indexOf(opening, OPENING) : -1;
      if (again !== -1) return { part: upTo(again), repeated: true };

      // Hold back an ending that may be the start of a repeat.
      let held = Math.max(0, Math.min(OPENING - 1, text.length - OPENING));
      while (held > 0 && !opening.startsWith(text.slice(-held))) held -= 1;
      return { part: upTo(text.length - held), repeated: false };
    },
    /** The ending held back, once nothing more comes. */
    rest: () => upTo(text.length),
  };
}

export function withoutRepeat(answer: string) {
  const guard = createRepeatGuard();
  const { part, repeated } = guard.push(answer);
  return repeated ? part.trimEnd() : part + guard.rest();
}
