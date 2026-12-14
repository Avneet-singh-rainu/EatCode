import { useCallback, useEffect, useState } from "react";

// Application-wide text size. Predefined presets only (no free numeric input).
// The value is applied to <html>, so every rem-based Tailwind size scales
// together — the app behaves like a gentle zoom that favours readability.
export const APP_FONT_SIZES = [
  {
    key: "compact",
    label: "Compact",
    px: 14,
    hint: "More content on screen",
  },
  {
    key: "default",
    label: "Default",
    px: 16,
    hint: "Balanced for most screens",
  },
  {
    key: "large",
    label: "Large",
    px: 18,
    hint: "Easier on the eyes",
  },
  {
    key: "xlarge",
    label: "Extra large",
    px: 20,
    hint: "Maximum comfort",
  },
];

const KEY = "eatcode-font-size";
const MIGRATION_KEY = "eatcode-font-size-compact-default-v1";
const EVENT = "eatcode:font-size";

export const DEFAULT_FONT_SIZE = "compact";

const lookup = (key) =>
  APP_FONT_SIZES.find((size) => size.key === key) || APP_FONT_SIZES[0];

const readSize = () => {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === "default" && localStorage.getItem(MIGRATION_KEY) !== "done") {
      localStorage.setItem(KEY, "compact");
      localStorage.setItem(MIGRATION_KEY, "done");
      return "compact";
    }
    if (APP_FONT_SIZES.some((size) => size.key === saved)) return saved;
  } catch {
    // localStorage can be unavailable in private mode
  }
  return DEFAULT_FONT_SIZE;
};

export function applyAppFontSize(key) {
  if (typeof document === "undefined") return;
  const size = lookup(key);
  document.documentElement.style.fontSize = `${size.px}px`;
  document.documentElement.dataset.fontSize = size.key;
}

export function useAppFontSize() {
  const [size, setSize] = useState(readSize);

  useEffect(() => {
    applyAppFontSize(size);
    try {
      localStorage.setItem(KEY, size);
    } catch {
      // ignore
    }
    window.dispatchEvent(new CustomEvent(EVENT, { detail: size }));
  }, [size]);

  // Keep every open tab (and every component using the hook) in sync.
  useEffect(() => {
    const sync = (event) => {
      if (event.type === "storage" && event.key !== KEY) return;
      setSize(readSize());
    };
    window.addEventListener("storage", sync);
    window.addEventListener(EVENT, sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener(EVENT, sync);
    };
  }, []);

  const choose = useCallback((key) => {
    const next = lookup(key).key;
    setSize(next);
    applyAppFontSize(next);
    try {
      localStorage.setItem(KEY, next);
      localStorage.setItem(MIGRATION_KEY, "done");
    } catch {
      // ignore
    }
  }, []);

  return { size, setSize: choose, sizes: APP_FONT_SIZES };
}
