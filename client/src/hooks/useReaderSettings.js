import { useCallback, useEffect, useMemo, useState } from "react";

// Reader appearance preferences, stored per device like the theme and the
// application text size. Each value is applied as an attribute on <html> so the
// CSS in index.css can react to it, and a tiny early script in index.html does
// the same before first paint to avoid a flash of default styling.

export const READING_FONTS = [
  {
    key: "merriweather",
    label: "Merriweather",
    hint: "Readable editorial serif",
    font: '"Merriweather", Georgia, Cambria, "Times New Roman", serif',
  },
  {
    key: "sans",
    label: "Sans",
    hint: "System UI, the familiar choice",
    font: '-apple-system, "Segoe UI", system-ui, Roboto, Arial, sans-serif',
  },
  {
    key: "legible",
    label: "Legible",
    hint: "Atkinson Hyperlegible",
    font: '"Atkinson Hyperlegible", system-ui, sans-serif',
  },
  {
    key: "inter",
    label: "Inter",
    hint: "Clean and crisp",
    font: '"Inter", system-ui, sans-serif',
  },
  {
    key: "lexend",
    label: "Lexend",
    hint: "Wide, calm spacing",
    font: '"Lexend", system-ui, sans-serif',
  },
  {
    key: "source-sans",
    label: "Source Sans",
    hint: "Friendly humanist",
    font: '"Source Sans 3", system-ui, sans-serif',
  },
  {
    key: "plex",
    label: "IBM Plex",
    hint: "Technical clarity",
    font: '"IBM Plex Sans", system-ui, sans-serif',
  },
];

export const READING_WIDTHS = [
  { key: "full", label: "Full", hint: "Use the whole column" },
  { key: "comfortable", label: "Comfortable", hint: "~44rem measure" },
  { key: "narrow", label: "Narrow", hint: "Short lines" },
];

export const LINE_SPACINGS = [
  { key: "tight", label: "Tight", hint: "More text on screen" },
  { key: "normal", label: "Normal", hint: "Balanced" },
  { key: "relaxed", label: "Relaxed", hint: "Airier paragraphs" },
];

export const TEXT_ALIGNS = [
  { key: "left", label: "Left", hint: "Ragged right edge" },
  { key: "justify", label: "Justified", hint: "Even both edges" },
];

export const LINE_SPACING_VALUES = {
  tight: 1.55,
  normal: 1.75,
  relaxed: 2,
};

// storage key -> { field, attr, fallback, boolean }
const FIELDS = {
  readingFont: {
    key: "eatcode-reading-font",
    attr: "data-reading-font",
    fallback: "merriweather",
  },
  readingWidth: {
    key: "eatcode-reading-width",
    attr: "data-reading-width",
    fallback: "full",
  },
  lineSpacing: {
    key: "eatcode-line-spacing",
    attr: "data-line-spacing",
    fallback: "normal",
  },
  textAlign: {
    key: "eatcode-text-align",
    attr: "data-text-align",
    fallback: "left",
  },
  hyphenate: {
    key: "eatcode-hyphenate",
    attr: "data-hyphenate",
    fallback: "off",
    boolean: true,
  },
  readingRuler: {
    key: "eatcode-reading-ruler",
    attr: "data-reading-ruler",
    fallback: "off",
    boolean: true,
  },
  codeBlockDefault: {
    key: "eatcode-code-block-default",
    attr: "data-code-block-default",
    fallback: "expanded",
  },
  codeWrap: {
    key: "eatcode-code-wrap",
    attr: "data-code-wrap",
    fallback: "off",
    boolean: true,
  },
  reduceMotion: {
    key: "eatcode-reduce-motion",
    attr: "data-reduce-motion",
    fallback: "off",
    boolean: true,
  },
  autoComplete: {
    key: "eatcode-auto-complete",
    attr: null,
    fallback: "off",
    boolean: true,
  },
};

const EVENT = "eatcode:reader-settings";

export const SIDEBAR_STATE_KEY = "eatcode-docs-sidebar";
export const SIDEBAR_WIDTH_KEY = "eatcode-docs-sidebar-width";
export const DEFAULT_SIDEBAR_WIDTH = 272;

const toStored = (field, value) => {
  const meta = FIELDS[field];
  return meta.boolean ? (value ? "on" : "off") : String(value);
};

const fromStored = (field, stored) => {
  const meta = FIELDS[field];
  if (meta.boolean) return stored === "on";
  const valid = {
    readingFont: READING_FONTS,
    readingWidth: READING_WIDTHS,
    lineSpacing: LINE_SPACINGS,
    textAlign: TEXT_ALIGNS,
    codeBlockDefault: [{ key: "expanded" }, { key: "collapsed" }],
  }[field] || [];
  return valid.some((option) => option.key === stored)
    ? stored
    : meta.fallback;
};

export function readReaderSettings() {
  const settings = {};
  Object.keys(FIELDS).forEach((field) => {
    const meta = FIELDS[field];
    let stored = null;
    try {
      stored = localStorage.getItem(meta.key);
    } catch {
      // localStorage can be unavailable in private mode
    }
    settings[field] = fromStored(field, stored);
  });
  return settings;
}

export function applyReaderSettings(settings) {
  if (typeof document === "undefined") return;
  Object.keys(FIELDS).forEach((field) => {
    const meta = FIELDS[field];
    if (!meta.attr) return;
    document.documentElement.setAttribute(
      meta.attr,
      toStored(field, settings[field])
    );
  });
}

const sameSettings = (a, b) =>
  Object.keys(FIELDS).every((field) => a[field] === b[field]);

export function useReaderSettings() {
  const [settings, setSettings] = useState(readReaderSettings);

  // Apply + persist whenever a value changes.
  useEffect(() => {
    applyReaderSettings(settings);
    Object.keys(FIELDS).forEach((field) => {
      try {
        localStorage.setItem(
          FIELDS[field].key,
          toStored(field, settings[field])
        );
      } catch {
        // ignore
      }
    });
    window.dispatchEvent(new CustomEvent(EVENT, { detail: settings }));
  }, [settings]);

  // Keep other tabs and other hook instances in sync. The equality check stops
  // the custom event this hook fires from feeding a fresh object back in.
  useEffect(() => {
    const sync = (event) => {
      if (event.type === "storage" && !event.key) return;
      const next = readReaderSettings();
      setSettings((previous) =>
        sameSettings(previous, next) ? previous : next
      );
    };
    window.addEventListener("storage", sync);
    window.addEventListener(EVENT, sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener(EVENT, sync);
    };
  }, []);

  const setSetting = useCallback((field, value) => {
    setSettings((previous) =>
      previous[field] === value ? previous : { ...previous, [field]: value }
    );
  }, []);

  const options = useMemo(
    () => ({
      readingFont: READING_FONTS,
      readingWidth: READING_WIDTHS,
      lineSpacing: LINE_SPACINGS,
      textAlign: TEXT_ALIGNS,
    }),
    []
  );

  return { settings, setSetting, options };
}
