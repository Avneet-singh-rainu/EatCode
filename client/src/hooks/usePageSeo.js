import { useEffect } from "react";

const SITE_NAME = "EatCode";
const DEFAULT_DESCRIPTION =
  "Learn data structures, algorithms and programming through structured guides, explanations and coding practice.";
const SITE_URL =
  (import.meta.env.VITE_SITE_URL ||
    (typeof __SITE_URL__ !== "undefined" ? __SITE_URL__ : "") ||
    (typeof window !== "undefined" ? window.location.origin : "")
  ).replace(/\/$/, "");

function upsertMeta(attribute, key, content) {
  if (!content) return;
  let element = document.head.querySelector(`meta[${attribute}="${key}"]`);
  if (!element) {
    element = document.createElement("meta");
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.setAttribute("content", content);
}

function absoluteUrl(value, fallback) {
  if (!value) return fallback;
  try {
    return new URL(value, SITE_URL || window.location.origin).href;
  } catch {
    return fallback;
  }
}

export default function usePageSeo(options) {
  const title = options?.title;
  const description = options?.description || DEFAULT_DESCRIPTION;
  const image = options?.image || "/eatcode-logo.png";
  const type = options?.type || "website";
  const indexable = options?.indexable !== false;
  const schemaJson = options?.structuredData
    ? JSON.stringify(options.structuredData)
    : "";

  useEffect(() => {
    if (!title || typeof document === "undefined") return;

    const pageTitle = title.includes(SITE_NAME)
      ? title
      : `${title} | ${SITE_NAME}`;
    const canonicalUrl = `${SITE_URL || window.location.origin}${window.location.pathname}`;
    const imageUrl = absoluteUrl(image, `${SITE_URL || window.location.origin}/eatcode-logo.png`);

    document.title = pageTitle;
    upsertMeta("name", "description", description.slice(0, 160));
    upsertMeta("name", "robots", indexable ? "index,follow" : "noindex,nofollow");
    upsertMeta("property", "og:type", type);
    upsertMeta("property", "og:site_name", SITE_NAME);
    upsertMeta("property", "og:title", pageTitle);
    upsertMeta("property", "og:description", description.slice(0, 200));
    upsertMeta("property", "og:url", canonicalUrl);
    upsertMeta("property", "og:image", imageUrl);
    upsertMeta("name", "twitter:card", "summary_large_image");
    upsertMeta("name", "twitter:title", pageTitle);
    upsertMeta("name", "twitter:description", description.slice(0, 200));
    upsertMeta("name", "twitter:image", imageUrl);

    let canonical = document.head.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl;

    const existingSchema = document.getElementById("eatcode-jsonld");
    if (schemaJson) {
      let schema = JSON.parse(schemaJson);
      const schemas = Array.isArray(schema) ? schema : [schema];
      schema = schemas.map((item) => ({
        ...item,
        url: item.url || canonicalUrl,
        ...(item["@type"] === "Article" || item["@type"] === "LearningResource"
          ? { mainEntityOfPage: item.mainEntityOfPage || canonicalUrl }
          : {}),
      }));
      let script = existingSchema;
      if (!script) {
        script = document.createElement("script");
        script.id = "eatcode-jsonld";
        script.type = "application/ld+json";
        document.head.appendChild(script);
      }
      script.textContent = JSON.stringify(schema.length === 1 ? schema[0] : schema);
    } else if (existingSchema) {
      existingSchema.remove();
    }
  }, [title, description, image, type, indexable, schemaJson]);
}
