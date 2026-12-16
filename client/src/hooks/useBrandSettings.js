import { useEffect, useState } from "react";
import { SITE } from "../config/site";

const STORAGE_KEY = "eatcode-brand-settings";
const EVENT_NAME = "eatcode:brand-settings";

const DEFAULT_BRAND = {
  name: SITE.name || "EatCode",
  logoUrl: "/eatcode-icon.svg",
  faviconUrl: "/eatcode-icon.svg",
  pageTitle: "EatCode | Learn Data Structures, Algorithms & Coding",
  description:
    "Learn data structures, algorithms and programming through structured guides, explanations and coding practice.",
};

function readBrandSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return { ...DEFAULT_BRAND, ...saved };
  } catch {
    return { ...DEFAULT_BRAND };
  }
}

function applyBrandSettings(brand) {
  if (typeof document === "undefined") return;

  document.title = brand.pageTitle?.trim() || brand.name || DEFAULT_BRAND.name;

  let favicon = document.querySelector('link[rel="icon"]');
  if (!favicon) {
    favicon = document.createElement("link");
    favicon.rel = "icon";
    document.head.appendChild(favicon);
  }
  favicon.type = brand.faviconUrl?.endsWith(".svg")
    ? "image/svg+xml"
    : "image/png";
  favicon.href = brand.faviconUrl || DEFAULT_BRAND.faviconUrl;

  const description = document.querySelector('meta[name="description"]');
  if (description) {
    description.content = brand.description || DEFAULT_BRAND.description;
  }
  const siteName = document.querySelector('meta[property="og:site_name"]');
  if (siteName) siteName.content = brand.name || DEFAULT_BRAND.name;
}

export function useBrandSettings() {
  const [brand, setBrand] = useState(readBrandSettings);

  useEffect(() => {
    applyBrandSettings(brand);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(brand));
    } catch {
      // Keep the active tab working if browser storage is unavailable.
    }
    window.dispatchEvent(new CustomEvent(EVENT_NAME));
  }, [brand]);

  useEffect(() => {
    const sync = (event) => {
      if (event.type === "storage" && event.key !== STORAGE_KEY) return;
      const next = readBrandSettings();
      setBrand((current) =>
        Object.keys(DEFAULT_BRAND).every((key) => current[key] === next[key])
          ? current
          : next
      );
    };
    window.addEventListener("storage", sync);
    window.addEventListener(EVENT_NAME, sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener(EVENT_NAME, sync);
    };
  }, []);

  const updateBrand = (field, value) => {
    setBrand((current) => ({ ...current, [field]: value }));
  };

  const resetBrand = () => setBrand({ ...DEFAULT_BRAND });

  return { brand, updateBrand, resetBrand };
}

export { DEFAULT_BRAND };
