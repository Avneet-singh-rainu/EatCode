import DOMPurify from "dompurify";

const SMIL_TAGS = ["animate", "animateTransform", "animateMotion", "set"];
const SMIL_TAG_NAMES = new Set(SMIL_TAGS.map((tag) => tag.toLowerCase()));
const SMIL_ATTRS = new Set([
  "attributeName", "attributeType", "begin", "dur", "end", "min", "max",
  "restart", "repeatCount", "repeatDur", "fill", "calcMode", "values",
  "from", "to", "by", "keyTimes", "keySplines", "additive", "accumulate",
  "type", "path", "keyPoints", "rotate",
]);
const SMIL_ATTRIBUTE_NAMES = new Set([
  "opacity", "fill-opacity", "stroke-opacity", "stroke-width",
  "stroke-dasharray", "stroke-dashoffset", "fill", "stroke", "color",
  "visibility", "display", "transform", "cx", "cy", "r", "rx", "ry",
  "x", "y", "x1", "y1", "x2", "y2", "width", "height", "d", "points",
]);
const SMIL_TAG_ATTRS = {
  animate: new Set(["attributeName", "attributeType", "begin", "dur", "end", "min", "max", "restart", "repeatCount", "repeatDur", "fill", "calcMode", "values", "from", "to", "by", "keyTimes", "keySplines", "additive", "accumulate"]),
  animatetransform: new Set(["attributeName", "attributeType", "begin", "dur", "end", "min", "max", "restart", "repeatCount", "repeatDur", "fill", "calcMode", "values", "from", "to", "by", "keyTimes", "keySplines", "additive", "accumulate", "type"]),
  animatemotion: new Set(["begin", "dur", "end", "min", "max", "restart", "repeatCount", "repeatDur", "fill", "calcMode", "values", "from", "to", "by", "keyTimes", "keySplines", "additive", "accumulate", "path", "keyPoints", "rotate"]),
  set: new Set(["attributeName", "begin", "dur", "end", "min", "max", "restart", "to"]),
};
const SMIL_CLOCK = /^(?:\d+(?:\.\d+)?(?:ms|s))(?:\s*;\s*\d+(?:\.\d+)?(?:ms|s))*$/i;
const SMIL_NUMBER_LIST = /^[\d.eE+\-,;\s%]+$/;
const SMIL_VALUE_LIST = /^[\w#.,;+\-()%\s]+$/;

function isSafeSmilValue(name, value, tag) {
  const v = String(value || "").trim();
  if (!v || /(?:javascript|data|vbscript)\s*:|url\s*\(|expression\s*\(|[<>]/i.test(v)) return false;
  if (name === "attributeName") return SMIL_ATTRIBUTE_NAMES.has(v);
  if (name === "attributeType") return v.toLowerCase() === "xml";
  if (["begin", "end", "min", "max"].includes(name)) return SMIL_CLOCK.test(v) || v === "indefinite";
  if (["dur", "repeatDur"].includes(name)) return SMIL_CLOCK.test(v) || v === "indefinite";
  if (name === "repeatCount") return v === "indefinite" || /^\d+(?:\.\d+)?$/.test(v);
  if (name === "restart") return ["always", "whenNotActive", "never"].includes(v);
  if (name === "fill") return ["freeze", "remove"].includes(v);
  if (name === "calcMode") return ["discrete", "linear", "paced", "spline"].includes(v);
  if (name === "additive") return ["replace", "sum"].includes(v);
  if (name === "accumulate") return ["none", "sum"].includes(v);
  if (name === "type") return ["translate", "scale", "rotate", "skewX", "skewY"].includes(v);
  if (name === "rotate") return ["auto", "auto-reverse"].includes(v) || /^-?\d+(?:\.\d+)?$/.test(v);
  if (name === "path") return /^[MmZzLlHhVvCcSsQqTtAaEe0-9.,+\-\s]+$/.test(v);
  if (["keyTimes", "keyPoints", "keySplines"].includes(name)) return SMIL_NUMBER_LIST.test(v);
  if (["values", "from", "to", "by"].includes(name)) return SMIL_VALUE_LIST.test(v);
  return false;
}

function sanitizeSmilElements(svg) {
  svg.querySelectorAll(SMIL_TAGS.join(",")).forEach((element) => {
    const tag = element.localName.toLowerCase();
    const allowed = SMIL_TAG_ATTRS[tag];
    let valid = Boolean(allowed);
    Array.from(element.attributes || []).forEach((attr) => {
      if (!allowed?.has(attr.name) || !isSafeSmilValue(attr.name, attr.value, tag)) valid = false;
    });
    if (tag === "animate" || tag === "animateTransform") {
      if (!element.hasAttribute("attributeName")) valid = false;
    }
    if (tag === "animateTransform" && !element.hasAttribute("type")) valid = false;
    if (tag === "animateMotion" && !element.hasAttribute("path") && !element.hasAttribute("values")) valid = false;
    if (tag === "set" && (!element.hasAttribute("attributeName") || !element.hasAttribute("to"))) valid = false;
    if (!valid) element.remove();
  });
}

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
    ADD_TAGS: SMIL_TAGS,
    ADD_ATTR: (attr, tagName) => SMIL_TAG_NAMES.has(String(tagName).toLowerCase()) && SMIL_ATTRS.has(attr),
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

    // Keep only a constrained SMIL subset; animated URL/href changes are never allowed.
    sanitizeSmilElements(svg);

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
