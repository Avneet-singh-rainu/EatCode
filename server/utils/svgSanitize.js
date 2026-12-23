const DOMPurify = require("isomorphic-dompurify");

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

function isSafeSmilValue(name, value) {
  const v = String(value || "").trim();
  if (!v || /(?:javascript|data|vbscript)\s*:|url\s*\(|expression\s*\(|[<>]/i.test(v)) return false;
  if (name === "attributeName") return SMIL_ATTRIBUTE_NAMES.has(v);
  if (name === "attributeType") return v.toLowerCase() === "xml";
  if (["begin", "end", "min", "max", "dur", "repeatDur"].includes(name)) return SMIL_CLOCK.test(v) || v === "indefinite";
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

function sanitizeSmilTags(markup) {
  return markup.replace(/<(animate|animateTransform|animateMotion|set)\b([^>]*?)(?:\/\s*>|>\s*<\/\1\s*>)/gi, (whole, rawTag, rawAttrs) => {
    const tag = rawTag.toLowerCase();
    const outputTag = tag === "animatemotion" ? "animateMotion" : tag === "animatetransform" ? "animateTransform" : tag;
    const allowed = SMIL_TAG_ATTRS[tag];
    const attrs = [];
    const attrRe = /([a-zA-Z][\w:-]*)\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/g;
    let match;
    let valid = Boolean(allowed);
    while ((match = attrRe.exec(rawAttrs))) {
      const name = match[1];
      const value = String(match[3] ?? match[4] ?? match[5] ?? "");
      if (!allowed?.has(name) || !isSafeSmilValue(name, value)) {
        valid = false;
        continue;
      }
      attrs.push(`${name}="${value.replace(/&/g, "&amp;").replace(/"/g, "&quot;")}"`);
    }
    if (rawAttrs.replace(attrRe, "").trim()) valid = false;
    const names = new Set(attrs.map((a) => a.slice(0, a.indexOf("="))));
    if (["animate", "animatetransform"].includes(tag) && !names.has("attributeName")) valid = false;
    if (tag === "animatetransform" && !names.has("type")) valid = false;
    if (tag === "animatemotion" && !names.has("path") && !names.has("values")) valid = false;
    if (tag === "set" && (!names.has("attributeName") || !names.has("to"))) valid = false;
    return valid ? `<${outputTag} ${attrs.join(" ")} />` : "";
  });
}


const SAFE_CSS_PROPERTIES = new Set([
  "font-family", "font-weight", "font-style", "font-size", "fill", "stroke",
  "stroke-width", "stroke-linecap", "stroke-linejoin", "text-anchor",
  "dominant-baseline", "opacity", "fill-opacity", "stroke-opacity",
]);

function sanitizeSvgCssDeclarations(source, { fontFace = false } = {}) {
  const declarations = [];
  for (const part of String(source || "").split(";")) {
    if (!part.trim()) continue;
    const colon = part.indexOf(":");
    if (colon < 1) return "";
    const name = part.slice(0, colon).trim().toLowerCase();
    const value = part.slice(colon + 1).trim();
    if (!value || /[{}<>\\]|expression\s*\(|javascript\s*:|@import|behavior\s*:/i.test(value)) return "";
    if (fontFace && name === "src") {
      if (!/^url\(data:font\/woff2;base64,[a-z0-9+/=]{1,524288}\)\s*format\(["']woff2["']\)$/i.test(value)) return "";
      declarations.push("src: " + value);
      continue;
    }
    if (!SAFE_CSS_PROPERTIES.has(name)) return "";
    let valid = false;
    if (name === "font-family") {
      valid = /^(?:"[a-z0-9 _-]+"|'[a-z0-9 _-]+'|[a-z][a-z0-9 -]*)(\s*,\s*(?:"[a-z0-9 _-]+"|'[a-z0-9 _-]+'|[a-z][a-z0-9 -]*))*$/i.test(value);
    } else if (name === "font-weight") {
      valid = /^(?:normal|bold|[1-9]00)$/.test(value);
    } else if (name === "font-style") {
      valid = /^(?:normal|italic|oblique)$/.test(value);
    } else if (name === "font-size") {
      valid = /^\d+(?:\.\d+)?(?:px|pt|em|rem|%)$/.test(value);
    } else if (name === "fill" || name === "stroke") {
      valid = /^(?:none|currentColor|#[0-9a-f]{3,8}|[a-z]{1,20}|url\(#[a-z_][\w.-]*\))$/i.test(value);
    } else if (name === "stroke-width") {
      valid = /^\d+(?:\.\d+)?(?:px|%)?$/.test(value);
    } else if (name === "stroke-linecap") {
      valid = /^(?:butt|round|square)$/.test(value);
    } else if (name === "stroke-linejoin") {
      valid = /^(?:miter|round|bevel)$/.test(value);
    } else if (name === "text-anchor") {
      valid = /^(?:start|middle|end)$/.test(value);
    } else if (name === "dominant-baseline") {
      valid = /^(?:auto|middle|central|hanging|text-before-edge|text-after-edge)$/.test(value);
    } else {
      valid = /^(?:0|1|0?\.\d+|1\.0+)$/.test(value);
    }
    if (!valid) return "";
    declarations.push(name + ": " + value);
  }
  return declarations.join("; ");
}

function sanitizeSvgStyleSheet(css) {
  const rawSource = String(css || "");
  // CSS escapes can disguise dangerous tokens; this deliberately small SVG CSS subset does not need them.
  if (rawSource.includes("\\")) return "";
  const source = rawSource.replace(/\/\*[\s\S]*?\*\//g, "").trim();
  if (!source || /@import|@namespace|@media|@supports|javascript\s*:|expression\s*\(|-moz-binding|behavior\s*:/i.test(source)) return "";
  const output = [];
  const ruleRe = /([^{}]+)\{([^{}]*)\}/g;
  let match;
  let consumed = "";
  while ((match = ruleRe.exec(source))) {
    if (source.slice(consumed.length, match.index).trim()) return "";
    consumed += match[0];
    const selector = match[1].trim();
    const body = match[2].trim();
    if (/^@font-face$/i.test(selector)) {
      const declarations = sanitizeSvgCssDeclarations(body, { fontFace: true });
      if (!declarations || !/\bfont-family\s*:/i.test(declarations) || !/\bfont-weight\s*:/i.test(declarations) || !/\bsrc\s*:/i.test(declarations)) return "";
      output.push("@font-face { " + declarations + " }");
      continue;
    }
    const safeSelector = /^(?:svg|text|tspan|g|path|rect|circle|ellipse|line|polyline|polygon)(?:#[a-z_][\w.-]*|\.[a-z_][\w-]*)?$|^#[a-z_][\w.-]*$|^\.[a-z_][\w-]*$/i;
    if (!selector.split(",").every((item) => safeSelector.test(item.trim()))) return "";
    const declarations = sanitizeSvgCssDeclarations(body);
    if (!declarations) return "";
    output.push(selector + " { " + declarations + " }");
  }
  if (consumed.length !== source.length) return "";
  return output.join("\n");
}

const FORBID_TAGS = [
  "script",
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
  if (raw.startsWith("#")) return true;
  if (/^data:image\/(?:png|jpe?g|gif|webp|avif);/i.test(raw)) return true;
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

function sanitizeSvgMarkup(input, { rejectUnsafe = false } = {}) {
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
    ADD_TAGS: [...SMIL_TAGS, "style"],
    ADD_ATTR: (attr, tagName) => SMIL_TAG_NAMES.has(String(tagName).toLowerCase()) && SMIL_ATTRS.has(attr),
    KEEP_CONTENT: false,
    RETURN_DOM: false,
  });

  let out = String(clean || "").trim().replace(/<style\b[^>]*>([\s\S]*?)<\/style\s*>/gi, (_whole, css) => {
    const safeCss = sanitizeSvgStyleSheet(css);
    return safeCss ? `<style>${safeCss}</style>` : "";
  });
  out = sanitizeSmilTags(out);
  if (!out || !/<svg[\s>]/i.test(out)) return "";
  if (
    /<script[\s>]/i.test(out) ||
    /<foreignObject[\s>]/i.test(out) ||
    /\son\w+\s*=/i.test(out) ||
    /javascript\s*:/i.test(out)
  ) {
    if (rejectUnsafe) throw new Error("Unsafe SVG content");
    return "";
  }

  // Defence in depth: only allow fragment refs and raster data URLs in URL attrs.
  out = out.replace(
    /\s(?:xlink:href|href|src|action|formaction|poster|data)\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/gi,
    (match, _quoted, d1, d2, d3) => {
      const value = String(d1 || d2 || d3 || "").trim();
      return isSafeUrl(value) ? match : "";
    }
  );
  out = out.replace(
    /\sstyle\s*=\s*("([^"]*)"|'([^']*)')/gi,
    (match, _quoted, d1, d2) => {
      const value = String(d1 || d2 || "");
      if (/javascript\s*:|expression\s*\(|@import/i.test(value)) return "";
      if (
        /url\s*\(\s*["']?(?!#|data:image\/(?:png|jpe?g|gif|webp|avif);)/i.test(
          value
        )
      ) {
        return "";
      }
      return match;
    }
  );

  if (!/xmlns\s*=/.test(out)) {
    out = out.replace(/<svg\b/i, '<svg xmlns="http://www.w3.org/2000/svg"');
  }
  return out.trim();
}

function svgMarkupToDataUrl(markup) {
  const clean = sanitizeSvgMarkup(markup);
  if (!clean) return "";
  return `data:image/svg+xml;base64,${Buffer.from(clean, "utf8").toString("base64")}`;
}

function decodeSvgDataUrl(value) {
  const match = /^data:image\/svg\+xml(?:(;base64)?)?,([\s\S]*)$/i.exec(
    String(value || "").trim()
  );
  if (!match) return "";
  try {
    if (match[1]) return Buffer.from(match[2], "base64").toString("utf8");
    return decodeURIComponent(match[2]);
  } catch {
    return "";
  }
}

function findUnsafeSvgDataUrlReason(raw) {
  const markup = decodeSvgDataUrl(raw);
  if (!markup) return "Invalid SVG data URL";
  return findUnsafeSvgReason(markup);
}

function findUnsafeSvgInString(input) {
  if (typeof input !== "string" || !input) return "";
  if (input.length > 2 * 1024 * 1024) return "Content is too large";

  const dataUrlRe = /data:image\/svg\+xml(?:;base64)?,[^\s"'<>)]*/gi;
  let m;
  while ((m = dataUrlRe.exec(input))) {
    const reason = findUnsafeSvgDataUrlReason(m[0]);
    if (reason) return reason;
  }

  // Raw SVG markup embedded in HTML/markdown content.
  const svgBlockRe = /<svg\b[\s\S]*?<\/svg>/gi;
  while ((m = svgBlockRe.exec(input))) {
    const reason = findUnsafeSvgReason(m[0]);
    if (reason) return reason;
  }

  // Escaped SVG markup (e.g. &lt;svg ...&gt;) stored as text/HTML entities.
  const lower = input.toLowerCase();
  if (lower.includes("&lt;svg") || lower.includes("\\u003csvg")) {
    const decoded = input
      .replace(/&lt;/gi, "<")
      .replace(/&gt;/gi, ">")
      .replace(/&quot;/gi, '"')
      .replace(/&#39;/gi, "'")
      .replace(/&amp;/gi, "&")
      .replace(/\\u003c/gi, "<")
      .replace(/\\u003e/gi, ">")
      .replace(/\\u0022/gi, '"');
    const decodedRe = /<svg\b[\s\S]*?<\/svg>/gi;
    while ((m = decodedRe.exec(decoded))) {
      const reason = findUnsafeSvgReason(m[0]);
      if (reason) return reason;
    }
  }

  return "";
}

function assertNoUnsafeSvgInValue(value, path = "payload") {
  if (typeof value === "string") {
    const reason = findUnsafeSvgInString(value);
    if (reason) {
      const err = new Error(`Unsafe SVG rejected: ${reason}`);
      err.statusCode = 400;
      throw err;
    }
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) =>
      assertNoUnsafeSvgInValue(item, `${path}[${index}]`)
    );
    return;
  }
  if (value && typeof value === "object") {
    Object.entries(value).forEach(([key, item]) =>
      assertNoUnsafeSvgInValue(item, `${path}.${key}`)
    );
  }
}

// Re-sanitize SVG data URLs already embedded in stored HTML/Markdown. This is
// defence in depth for content saved directly through the API, not just via
// the editor's client-side sanitizer.
function sanitizeSvgDataUrls(input) {
  if (typeof input !== "string" || !/data:image\/svg\+xml[;,]/i.test(input)) {
    return input;
  }
  return input.replace(
    /data:image\/svg\+xml(?:;base64)?,[^\s"'<>)]*/gi,
    (raw) => svgMarkupToDataUrl(decodeSvgDataUrl(raw)) || ""
  );
}

function sanitizeSvgDataUrlsInValue(value) {
  if (typeof value === "string") return sanitizeSvgDataUrls(value);
  if (Array.isArray(value)) return value.map(sanitizeSvgDataUrlsInValue);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [
        key,
        sanitizeSvgDataUrlsInValue(item),
      ])
    );
  }
  return value;
}

module.exports = {
  sanitizeSvgMarkup,
  svgMarkupToDataUrl,
  sanitizeSvgDataUrls,
  sanitizeSvgDataUrlsInValue,
  assertNoUnsafeSvgInValue,
  findUnsafeSvgInString,
  isSafeUrl,
  URL_ATTRS,
};
