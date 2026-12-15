import React, { useCallback, useEffect, useRef, useState } from "react";
import { TOAST_EVENT } from "../utils/toast";

const MAX_TOASTS = 3;

// Bottom-centre stack, above everything else. Toasts with an undo callback get
// an "Undo" button; the rest just acknowledge the action.
const Toaster = () => {
  const [items, setItems] = useState([]);
  const timersRef = useRef(new Map());

  const dismiss = useCallback((id) => {
    setItems((previous) => previous.filter((item) => item.id !== id));
    const timer = timersRef.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      timersRef.current.delete(id);
    }
  }, []);

  useEffect(() => {
    const onToast = (event) => {
      const detail = event.detail;
      if (!detail?.id) return;
      setItems((previous) => [...previous.slice(-(MAX_TOASTS - 1)), detail]);
      const timer = window.setTimeout(() => dismiss(detail.id), detail.duration);
      timersRef.current.set(detail.id, timer);
    };
    window.addEventListener(TOAST_EVENT, onToast);
    const timers = timersRef.current;
    return () => {
      window.removeEventListener(TOAST_EVENT, onToast);
      timers.forEach((timer) => window.clearTimeout(timer));
      timers.clear();
    };
  }, [dismiss]);

  if (items.length === 0) return null;

  const toneCls = (tone) => {
    if (tone === "error") {
      return "border-rose-200 bg-rose-50/95 text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/95 dark:text-rose-100";
    }
    if (tone === "success") {
      return "border-emerald-200 bg-emerald-50/95 text-emerald-800 dark:border-emerald-900/70 dark:bg-emerald-950/95 dark:text-emerald-100";
    }
    return "border-slate-200 bg-white/95 text-slate-700 dark:border-slate-700 dark:bg-slate-900/95 dark:text-slate-200";
  };

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="pointer-events-none fixed inset-x-0 bottom-4 z-[130] flex flex-col items-center gap-2 px-4 print:hidden"
    >
      {items.map((item) => (
        <div
          key={item.id}
          role={item.tone === "error" ? "alert" : "status"}
          className={`pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-xl border px-3.5 py-3 text-sm shadow-lg backdrop-blur ${toneCls(item.tone)}`}
        >
          <span className="mt-0.5 shrink-0 text-base leading-none" aria-hidden="true">
            {item.tone === "error" ? "⚠️" : item.tone === "success" ? "✓" : "ℹ️"}
          </span>
          <span className="min-w-0 flex-1 break-words leading-5">{item.message}</span>
          {item.actionLabel && (
            <button
              type="button"
              onClick={() => {
                item.onAction?.();
                dismiss(item.id);
              }}
              className="shrink-0 rounded-md px-2 py-1 text-xs font-semibold underline underline-offset-2 transition hover:opacity-80"
            >
              {item.actionLabel}
            </button>
          )}
          <button
            type="button"
            aria-label="Dismiss"
            onClick={() => dismiss(item.id)}
            className="shrink-0 rounded-md p-1 opacity-70 transition hover:bg-black/5 hover:opacity-100 dark:hover:bg-white/10"
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  );
};

export default Toaster;
