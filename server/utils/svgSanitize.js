const DOMPurify = require("isomorphic-dompurify");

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
    KEEP_CONTENT: false,
    RETURN_DOM: false,
  });

  let out = String(clean || "").trim();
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
