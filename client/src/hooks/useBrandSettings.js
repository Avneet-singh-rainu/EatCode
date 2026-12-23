import { useCallback, useEffect, useState } from "react";
import api from "../utils/authApi";
import { API_BASE } from "../utils/apiBase";
import { SITE } from "../config/site";

const DEFAULT_BRAND = {
  name: SITE.name || "EatCode",
  logoData: null,
  faviconData: null,
  logoUrl: SITE.logo || "/eatcode-logo.svg",
  faviconUrl: SITE.favicon || "/eatcode-icon.svg",
  pageTitle: "EatCode | Learn Data Structures, Algorithms & Coding",
  description: "Learn data structures, algorithms and programming through structured guides, explanations and coding practice.",
};

function normalizeBrand(remote = {}) {
  return {
    ...DEFAULT_BRAND,
    ...remote,
    logoUrl: remote.logoData || DEFAULT_BRAND.logoUrl,
    faviconUrl: remote.faviconData || DEFAULT_BRAND.faviconUrl,
  };
}

// Share one brand state and one in-flight request across Navbar, Settings,
// and any other component using this hook.
let currentBrand = DEFAULT_BRAND;
let brandRequest = null;
const brandListeners = new Set();

function publishBrand(nextBrand) {
  currentBrand = nextBrand;
  brandListeners.forEach((listener) => listener(currentBrand));
}

function refreshBrand() {
  if (brandRequest) return brandRequest;

  brandRequest = api
    .get(`${API_BASE}/api/brand`)
    .then((response) => {
      const next = normalizeBrand(response.data?.brand);
      publishBrand(next);
      return next;
    })
    .catch(() => currentBrand)
    .finally(() => {
      brandRequest = null;
    });

  return brandRequest;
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

  const href = brand.faviconUrl || DEFAULT_BRAND.faviconUrl;
  favicon.type =
    href.startsWith("data:image/svg+xml") || href.endsWith(".svg")
      ? "image/svg+xml"
      : href.startsWith("data:image/")
        ? href.slice(5, href.indexOf(";"))
        : "image/png";
  favicon.href = href;

  const description = document.querySelector('meta[name="description"]');
  if (description) description.content = brand.description || DEFAULT_BRAND.description;

  const siteName = document.querySelector('meta[property="og:site_name"]');
  if (siteName) siteName.content = brand.name || DEFAULT_BRAND.name;
}

export function useBrandSettings() {
  const [brand, setBrand] = useState(currentBrand);

  useEffect(() => {
    brandListeners.add(setBrand);
    // Concurrent hook instances reuse the same request. Once loaded, the
    // module-level state prevents extra requests on focus or route changes.
    refreshBrand();
    return () => brandListeners.delete(setBrand);
  }, []);

  useEffect(() => {
    applyBrandSettings(brand);
  }, [brand]);

  const updateBrand = useCallback((field, value) => {
    const next = { ...currentBrand, [field]: value };
    if (field === "logoData") next.logoUrl = value || DEFAULT_BRAND.logoUrl;
    if (field === "faviconData") next.faviconUrl = value || DEFAULT_BRAND.faviconUrl;
    publishBrand(next);
  }, []);

  const saveBrand = useCallback(async () => {
    const response = await api.put(`${API_BASE}/api/brand`, {
      name: currentBrand.name,
      logoData: currentBrand.logoData,
      faviconData: currentBrand.faviconData,
      pageTitle: currentBrand.pageTitle,
      description: currentBrand.description,
    });
    const next = normalizeBrand(response.data?.brand);
    publishBrand(next);
    return next;
  }, []);

  const resetBrand = useCallback(() => {
    publishBrand({ ...DEFAULT_BRAND });
  }, []);

  return { brand, updateBrand, saveBrand, resetBrand };
}

export { DEFAULT_BRAND };
