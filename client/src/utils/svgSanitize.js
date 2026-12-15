import DOMPurify from "dompurify";

// SVG is active content (scripts, handlers, external refs). We only allow a
// static subset and render it as an <img> src, never as inline DOM.
const FORBID_TAGS = [
  "script",
  "style",
  "foreignObject",
  "iframe",
  "object",
  "embed",
  "link",
  "meta",
  "base",
  "form",
  "input",
  "textarea",
  "button",
  "audio",
  "video",
];

// URL-bearing attributes are checked explicitly below so safe fragment refs
// (e.g. <use href="#shape">) and embedded raster previews can survive.
const FORBID_ATTR = [
  "onload",
  "onerror",
  "onclick",
  "onmouseover",
  "onfocus",
  "onblur",
];

const URL_ATTRS = new Set([
  "href",
  "xlink:href",
  "src",
  "action",
  "formaction",
  "poster",
  "data",
]);

function isSafeUrl(value) {
  const raw = String(value || "").trim();
  if (!raw) return false;
  // Allow local fragment refs (#id) used by clipPath/mask/url(#...).
  if (raw.startsWith("#")) return true;
  // Allow data images for embedded raster previews inside SVG.
  if (/^data:image\/(?:png|jpe?g|gif|webp|avif);/i.test(raw)) return true;
  // Block javascript:, remote refs, file:, etc.
  return false;
}

function findUnsafeSvgReason(input) {
  const source = String(input || "");
  if (!source.trim()) return "SVG content is empty";
  if (!/<svg[\s>]/i.test(source)) return "Not an SVG";
  if (source.length > 1024 * 1024) return "SVG is too large";
  if (/<script[\s>]/i.test(source)) return "SVG contains script";
  if (/<foreignObject[\s>]/i.test(source)) return "SVG contains foreignObject";
  if (/\son[a-z]+\s*=/i.test(source)) return "SVG contains event handlers";
  if (/\bjavascript\s*:/i.test(source)) return "SVG contains javascript: URL";

  const urlAttrRe =
    /\b(?:xlink:href|href|src|action|formaction|poster|data)\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/gi;
  let m;
  while ((m = urlAttrRe.exec(source))) {
    const value = String(m[2] || m[3] || m[4] || "").trim();
    if (!isSafeUrl(value)) return "SVG contains external/unsafe URL reference";
  }

  const styleRe = /\sstyle\s*=\s*("([^"]*)"|'([^']*)')/gi;
  while ((m = styleRe.exec(source))) {
    const value = String(m[2] || m[3] || "");
    if (/javascript\s*:|expression\s*\(|@import/i.test(value)) {
      return "SVG contains unsafe CSS";
    }
    const urlRe = /url\s*\(\s*["']?([^"')\s]+)/gi;
    let u;
    while ((u = urlRe.exec(value))) {
      if (!isSafeUrl(String(u[1] || "").trim())) {
        return "SVG contains external/unsafe CSS URL";
      }
    }
  }
  return "";
}

export function sanitizeSvgMarkup(input, { rejectUnsafe = false } = {}) {
  if (!input || typeof input !== "string") return "";
  const source = input.trim();
  if (!source || !/<svg[\s>]/i.test(source)) return "";
  if (source.length > 1024 * 1024) {
    if (rejectUnsafe) throw new Error("SVG is too large");
    return "";
  }

  if (rejectUnsafe) {
    const reason = findUnsafeSvgReason(source);
    if (reason) throw new Error(reason);
  }

  const clean = DOMPurify.sanitize(source, {
    USE_PROFILES: { svg: true, svgFilters: true },
    FORBID_TAGS,
    FORBID_ATTR,
    KEEP_CONTENT: false,
    RETURN_DOM: false,
  });

  if (typeof window === "undefined" || typeof DOMParser === "undefined") {
    return typeof clean === "string" ? clean.trim() : "";
  }

  try {
    const doc = new DOMParser().parseFromString(String(clean), "image/svg+xml");
    const svg = doc.documentElement;
    if (!svg || svg.nodeName.toLowerCase() !== "svg") return "";
    if (svg.querySelector("parsererror")) return "";

    svg.querySelectorAll("*").forEach((el) => {
      Array.from(el.attributes || []).forEach((attr) => {
        const name = attr.name.toLowerCase();
        const value = attr.value || "";
        if (name.startsWith("on")) {
          el.removeAttribute(attr.name);
          return;
        }
        if (name === "style") {
          // Drop remote url() refs / executable CSS.
          if (/url\s*\(\s*["']?(?!#|data:image\/(?:png|jpe?g|gif|webp|avif);)/i.test(value)) {
            // remove style when it references remote urls
            if (/url\s*\(/i.test(value)) el.removeAttribute("style");
          }
          if (/expression\s*\(|javascript\s*:|@import/i.test(value)) {
            el.removeAttribute("style");
          }
          return;
        }
        if (URL_ATTRS.has(name)) {
          if (!isSafeUrl(value)) el.removeAttribute(attr.name);
          return;
        }
        if (/javascript\s*:/i.test(value)) el.removeAttribute(attr.name);
      });
    });

    // Ensure xmlns for standalone rendering.
    if (!svg.getAttribute("xmlns")) svg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    // Defensively remove forbidden containers again.
    svg.querySelectorAll(FORBID_TAGS.join(",")).forEach((n) => n.remove());

    const serialized = new XMLSerializer().serializeToString(svg);
    return serialized.trim();
  } catch {
    return "";
  }
}

export function svgMarkupToDataUrl(markup, options) {
  const clean = sanitizeSvgMarkup(markup, options);
  if (!clean) return "";
  // UTF-8 safe base64 data URL.
  const encoded = btoa(unescape(encodeURIComponent(clean)));
  return `data:image/svg+xml;base64,${encoded}`;
}

export function isSvgDataUrl(value) {
  return /^data:image\/svg\+xml[;,]/i.test(String(value || "").trim());
}

export function isSvgFile(file) {
  if (!file) return false;
  const type = String(file.type || "").toLowerCase();
  const name = String(file.name || "").toLowerCase();
  return type === "image/svg+xml" || name.endsWith(".svg");
}

export async function readSvgFileAsDataUrl(file) {
  const text = await file.text();
  const dataUrl = svgMarkupToDataUrl(text, { rejectUnsafe: true });
  if (!dataUrl) throw new Error("SVG could not be sanitized");
  return dataUrl;
}
