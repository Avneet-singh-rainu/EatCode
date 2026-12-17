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
  return { ...DEFAULT_BRAND, ...remote, logoUrl: remote.logoData || DEFAULT_BRAND.logoUrl, faviconUrl: remote.faviconData || DEFAULT_BRAND.faviconUrl };
}
function applyBrandSettings(brand) {
  if (typeof document === "undefined") return;
  document.title = brand.pageTitle?.trim() || brand.name || DEFAULT_BRAND.name;
  let favicon = document.querySelector('link[rel="icon"]');
  if (!favicon) { favicon = document.createElement("link"); favicon.rel = "icon"; document.head.appendChild(favicon); }
  const href = brand.faviconUrl || DEFAULT_BRAND.faviconUrl;
  favicon.type = href.startsWith("data:image/svg+xml") || href.endsWith(".svg") ? "image/svg+xml" : href.startsWith("data:image/") ? href.slice(5, href.indexOf(";")) : "image/png";
  favicon.href = href;
  const description = document.querySelector('meta[name="description"]');
  if (description) description.content = brand.description || DEFAULT_BRAND.description;
  const siteName = document.querySelector('meta[property="og:site_name"]');
  if (siteName) siteName.content = brand.name || DEFAULT_BRAND.name;
}
export function useBrandSettings() {
  const [brand, setBrand] = useState(DEFAULT_BRAND);
  const refreshBrand = useCallback(async () => {
    try { const response = await api.get(`${API_BASE}/api/brand`); setBrand(normalizeBrand(response.data?.brand)); }
    catch { /* Keep bundled defaults if the API is temporarily unavailable. */ }
  }, []);
  useEffect(() => { applyBrandSettings(brand); }, [brand]);
  useEffect(() => {
    refreshBrand();
    const onFocus = () => refreshBrand();
    window.addEventListener("focus", onFocus);
    const interval = window.setInterval(refreshBrand, 60000);
    return () => { window.removeEventListener("focus", onFocus); window.clearInterval(interval); };
  }, [refreshBrand]);
  const updateBrand = (field, value) => setBrand((current) => {
    const next = { ...current, [field]: value };
    if (field === "logoData") next.logoUrl = value || DEFAULT_BRAND.logoUrl;
    if (field === "faviconData") next.faviconUrl = value || DEFAULT_BRAND.faviconUrl;
    return next;
  });
  const saveBrand = async () => {
    const response = await api.put(`${API_BASE}/api/brand`, { name: brand.name, logoData: brand.logoData, faviconData: brand.faviconData, pageTitle: brand.pageTitle, description: brand.description });
    const next = normalizeBrand(response.data?.brand);
    setBrand(next);
    return next;
  };
  const resetBrand = () => setBrand({ ...DEFAULT_BRAND });
  return { brand, updateBrand, saveBrand, resetBrand };
}
export { DEFAULT_BRAND };
