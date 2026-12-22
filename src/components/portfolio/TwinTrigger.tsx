"use client";

import { Icon } from "./Icon";

/** Tells the chat it became visible; `detail` optionally carries a question. */
export const TWIN_OPEN_EVENT = "twin:open";

/** Open the shared dialog, optionally asking a question straight away. */
export function TwinTrigger({
  label,
  question,
}: {
  label: string;
  question?: string;
}) {
  return (
    <button
      className="twin-launcher"
      type="button"
      aria-haspopup="dialog"
      aria-controls="twin-dialog"
      onClick={(event) => {
        event.currentTarget.focus({ preventScroll: true });
        (
          document.getElementById("twin-dialog") as HTMLDialogElement
        ).showModal();
        window.dispatchEvent(
          new CustomEvent(TWIN_OPEN_EVENT, { detail: question }),
        );
      }}
    >
      {label}
      <Icon name="chat" />
    </button>
  );
}
