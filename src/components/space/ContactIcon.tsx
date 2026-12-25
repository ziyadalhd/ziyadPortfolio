const LINES = {
  mail: [
    "M5.5 5.5h13A2.5 2.5 0 0 1 21 8v8a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 16V8a2.5 2.5 0 0 1 2.5-2.5z",
    "m4 7.5 8 6 8-6",
  ],
  resume: ["M6.5 3H14l4.5 4.5V21h-12z", "M14 3v4.5h4.5M9.5 12.5h5.5M9.5 16H15"],
};
const SHAPES = {
  linkedin:
    "M5.7 3.4a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM4 9h3.4v11H4zM10 9h3.2v1.6c.6-1 1.8-1.9 3.6-1.9 3 0 4.2 1.9 4.2 5V20h-3.4v-5.6c0-1.6-.5-2.6-1.9-2.6-1.5 0-2.3 1-2.3 2.6V20H10z",
  github:
    "M12 1.5a10.5 10.5 0 0 0-3.32 20.46c.53.1.72-.23.72-.5v-1.96c-2.92.63-3.54-1.24-3.54-1.24-.48-1.21-1.17-1.53-1.17-1.53-.95-.65.07-.64.07-.64 1.06.07 1.61 1.08 1.61 1.08.94 1.6 2.46 1.14 3.06.87.1-.68.37-1.14.67-1.4-2.33-.27-4.78-1.17-4.78-5.19 0-1.15.41-2.08 1.08-2.82-.11-.26-.47-1.33.1-2.78 0 0 .88-.28 2.89 1.08a10 10 0 0 1 5.26 0c2-1.36 2.89-1.08 2.89-1.08.57 1.45.21 2.52.1 2.78.67.74 1.08 1.67 1.08 2.82 0 4.03-2.46 4.92-4.8 5.18.38.33.71.97.71 1.95v2.88c0 .28.19.61.72.5A10.5 10.5 0 0 0 12 1.5z",
};

export type Contact = keyof typeof LINES | keyof typeof SHAPES;

/** A small picture beside the name of a way to answer. */
export function ContactIcon({ of }: { of: Contact }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      {of in LINES ? (
        LINES[of as keyof typeof LINES].map((line) => (
          <path key={line} d={line} />
        ))
      ) : (
        <path data-solid d={SHAPES[of as keyof typeof SHAPES]} />
      )}
    </svg>
  );
}
