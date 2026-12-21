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

// Declarative animation tags/attributes are safe inside an <img> (no scripts
// run), but DOMPurify does not allow all of them by default.
const SMIL_TAGS = ["animate", "animateTransform", "animateMotion", "set", "mpath"];
const SMIL_ATTRS = [
  "attributeName",
  "attributeType",
  "begin",
  "dur",
  "end",
  "from",
  "to",
  "by",
  "values",
  "keyTimes",
  "keySplines",
  "calcMode",
  "repeatCount",
  "repeatDur",
  "restart",
  "additive",
  "accumulate",
  "type",
  "path",
  "origin",
  "rotate",
];
const SMIL_VALUE_ATTRS = new Set(["attributename", "from", "to", "by", "values", "path"]);
// Animating these attributes could swap in an external URL, script or handler.
const UNSAFE_SMIL_TARGETS =
  /^(?:href|xlink:href|src|data|style|srcdoc|action|formaction|poster|filter|clip-path|mask|cursor|on[a-z]+)$/i;

function isSafeCssUrl(value) {
  const raw = String(value || "").trim();
  if (raw.startsWith("#")) return true;
  if (/^data:image\/(?:png|jpe?g|gif|webp|avif);/i.test(raw)) return true;
  // Embedded fonts used by the hand-drawn diagram SVGs.
  if (/^data:font\/(?:woff2|woff|ttf|otf|truetype|opentype);base64,[a-z0-9+/=\s]+$/i.test(raw)) {
    return true;
  }
  return false;
}

function findUnsafeCssReason(css) {
  const source = String(css || "");
  if (/@import\b|expression\s*\(|javascript\s*:|-moz-binding\b|behavior\s*:|@namespace\b/i.test(source)) {
    return "SVG contains unsafe CSS";
  }
  const urlRe = /url\s*\(\s*["']?([^"')]+)["']?\s*\)/gi;
  let match;
  while ((match = urlRe.exec(source))) {
    if (!isSafeCssUrl(match[1])) return "SVG contains external/unsafe CSS URL";
  }
  return "";
}

function findUnsafeSmilReason(source) {
  const valueRe =
    /\b(attributeName|from|to|by|values|path)\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/gi;
  let match;
  while ((match = valueRe.exec(source))) {
    const name = match[1].toLowerCase();
    const value = String(match[3] || match[4] || match[5] || "").trim();
    if (name === "attributename" && UNSAFE_SMIL_TARGETS.test(value)) {
      return "SVG animates an unsafe attribute";
    }
    if (isUnsafeSmilValue(value)) return "SVG contains unsafe animation value";
  }
  return "";
}

// DOMPurify forbids <style> by design. Pull style blocks out before sanitizing,
// validate the CSS, then put them back so @keyframes and embedded fonts work.
function extractStyleBlocks(source) {
  const styles = [];
  const markup = String(source).replace(
    /<style\b[^>]*>([\s\S]*?)<\/style\s*>/gi,
    (_match, css) => {
      if (!findUnsafeCssReason(css)) styles.push(String(css).trim());
      return "";
    }
  );
  return { markup, styles };
}

function escapeCssForXml(css) {
  return String(css).replace(/&/g, "&amp;").replace(/</g, "&lt;");
}

function insertStyleBlocks(markup, styles) {
  if (!styles || !styles.length) return markup;
  const block = `<style type="text/css">${escapeCssForXml(styles.join("\n"))}</style>`;
  return String(markup).replace(/(<svg\b[^>]*>)/i, `$1${block}`);
}

function isUnsafeSmilValue(value) {
  const raw = String(value || "").trim();
  // Absolute/external URLs must never be animated into an attribute.
  if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(raw)) return true;
  return Boolean(findUnsafeCssReason(raw)) || /\bjavascript\s*:/i.test(raw);
}

function isUnsafeSmilAttr(name, value) {
  const lower = String(name).toLowerCase();
  const raw = String(value || "").trim();
  if (lower === "attributename" && UNSAFE_SMIL_TARGETS.test(raw)) return true;
  if (SMIL_VALUE_ATTRS.has(lower) && isUnsafeSmilValue(raw)) return true;
  return false;
}

function stripUnsafeSmilElements(markup) {
  return String(markup)
    .replace(/<(animate|animateTransform|animateMotion|set)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, (element) => {
      const unsafe = /<[^>]+>/g;
      let attr;
      while ((attr = unsafe.exec(element))) {
        const attrs = [...attr[0].matchAll(/\b([a-zA-Z:]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s/>]+))/g)];
        for (const a of attrs) {
          if (isUnsafeSmilAttr(a[1], a[2] ?? a[3] ?? a[4] ?? "")) return "";
        }
      }
      return element;
    })
    .replace(/<(animate|animateTransform|animateMotion|set)\b[^>]*\/>/gi, (element) => {
      const attrs = [...element.matchAll(/\b([a-zA-Z:]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s/>]+))/g)];
      for (const a of attrs) {
        if (isUnsafeSmilAttr(a[1], a[2] ?? a[3] ?? a[4] ?? "")) return "";
      }
      return element;
    });
}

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

  let m;
  const styleBlockRe = /<style\b[^>]*>([\s\S]*?)<\/style\s*>/gi;
  while ((m = styleBlockRe.exec(source))) {
    const reason = findUnsafeCssReason(m[1]);
    if (reason) return reason;
  }
  const smilReason = findUnsafeSmilReason(source);
  if (smilReason) return smilReason;

  const urlAttrRe =
    /\b(?:xlink:href|href|src|action|formaction|poster|data)\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/gi;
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

  const { markup: withoutStyles, styles } = extractStyleBlocks(source);
  const clean = DOMPurify.sanitize(withoutStyles, {
    USE_PROFILES: { svg: true, svgFilters: true },
    FORBID_TAGS,
    FORBID_ATTR,
    ADD_TAGS: SMIL_TAGS,
    ADD_ATTR: SMIL_ATTRS,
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

  // Defence in depth: SMIL must not animate URL-bearing or executable attributes.
  out = stripUnsafeSmilElements(out);

  if (!/xmlns\s*=/.test(out)) {
    out = out.replace(/<svg\b/i, '<svg xmlns="http://www.w3.org/2000/svg"');
  }
  return insertStyleBlocks(out, styles).trim();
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
