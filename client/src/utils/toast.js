// Tiny action feedback channel. Anything can raise a toast with an optional
// one-shot undo; the <Toaster /> mounted in App renders them.
const EVENT = "eatcode:toast";

let counter = 0;

export function toast(
  message,
  { actionLabel, onAction, duration = 5000, tone = "info" } = {}
) {
  if (typeof window === "undefined" || !message) return;
  counter += 1;
  window.dispatchEvent(
    new CustomEvent(EVENT, {
      detail: {
        id: `toast-${Date.now()}-${counter}`,
        message,
        actionLabel,
        onAction,
        duration,
        tone,
      },
    })
  );
}

export const TOAST_EVENT = EVENT;
