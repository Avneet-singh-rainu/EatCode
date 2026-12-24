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
  "stroke-dasharray", "stroke-dashoffset", "visibility", "display", "color",
  "transform", "animation", "animation-name", "animation-duration",
  "animation-delay", "animation-iteration-count", "animation-timing-function",
  "animation-direction", "animation-fill-mode", "animation-play-state",
]);

const CSS_TIME = /^-?(?:\d+(?:\.\d+)?|\.\d+)(?:ms|s)$/i;
const CSS_NUMBER = /^-?(?:\d+(?:\.\d+)?|\.\d+)$/;
const CSS_KEYFRAME_NAME = /^[a-z_][\w-]*$/i;

function splitCssList(source) {
  const values = [];
  let start = 0;
  let depth = 0;
  for (let index = 0; index < source.length; index += 1) {
    if (source[index] === "(") depth += 1;
    else if (source[index] === ")") depth -= 1;
    else if (source[index] === "," && depth === 0) {
      values.push(source.slice(start, index).trim());
      start = index + 1;
    }
    if (depth < 0) return [];
  }
  if (depth !== 0) return [];
  values.push(source.slice(start).trim());
  return values;
}

function readCssRules(source) {
  const rules = [];
  let cursor = 0;
  while (cursor < source.length) {
    while (/\s/.test(source[cursor] || "")) cursor += 1;
    if (cursor >= source.length) break;
    const open = source.indexOf("{", cursor);
    if (open < 0) return null;
    const selector = source.slice(cursor, open).trim();
    if (!selector) return null;
    let depth = 1;
    let close = open + 1;
    for (; close < source.length && depth; close += 1) {
      if (source[close] === "{") depth += 1;
      else if (source[close] === "}") depth -= 1;
    }
    if (depth !== 0) return null;
    rules.push({ selector, body: source.slice(open + 1, close - 1).trim() });
    cursor = close;
  }
  return rules;
}

function safeTimingFunction(value) {
  return /^(?:linear|ease|ease-in|ease-out|ease-in-out|step-start|step-end)$/i.test(value) ||
    /^steps\(\s*\d+\s*(?:,\s*(?:start|end|jump-start|jump-end|jump-none|jump-both)\s*)?\)$/i.test(value) ||
    /^cubic-bezier\(\s*-?(?:\d+(?:\.\d+)?|\.\d+)\s*,\s*-?(?:\d+(?:\.\d+)?|\.\d+)\s*,\s*-?(?:\d+(?:\.\d+)?|\.\d+)\s*,\s*-?(?:\d+(?:\.\d+)?|\.\d+)\s*\)$/i.test(value);
}

function safeTransform(value) {
  const source = value.trim();
  if (!source) return false;
  const fn = /\s*(translate(?:X|Y)?|scale(?:X|Y)?|rotate|skewX|skewY)\(([^()]*)\)/y;
  let cursor = 0;
  while (cursor < source.length) {
    fn.lastIndex = cursor;
    const match = fn.exec(source);
    if (!match) return false;
    const kind = match[1].toLowerCase();
    const args = match[2].split(",").map((part) => part.trim());
    const scale = kind.startsWith("scale");
    const angle = kind === "rotate" || kind.startsWith("skew");
    const single = kind.endsWith("x") || kind.endsWith("y") || angle;
    if (args.length < 1 || args.length > (single ? 1 : 2)) return false;
    const validArg = (arg) => scale
      ? CSS_NUMBER.test(arg)
      : angle
        ? /^-?(?:\d+(?:\.\d+)?|\.\d+)(?:deg|rad|turn)$/i.test(arg)
        : /^-?(?:\d+(?:\.\d+)?|\.\d+)(?:px|%|em|rem)?$/i.test(arg);
    if (!args.every(validArg)) return false;
    cursor = fn.lastIndex;
  }
  return true;
}

function safeAnimation(value, keyframes) {
  const animations = splitCssList(value);
  if (!animations.length || animations.some((item) => !item)) return false;
  return animations.every((animation) => {
    const tokens = animation.match(/(?:[a-z-]+\([^)]*\)|[^\s]+)/gi) || [];
    let name = "";
    let durationSeen = false;
    let delaySeen = false;
    let timingSeen = false;
    let iterationSeen = false;
    let directionSeen = false;
    let fillSeen = false;
    let playSeen = false;
    for (const token of tokens) {
      if (CSS_TIME.test(token)) {
        if (!durationSeen && !token.startsWith("-")) durationSeen = true;
        else if (!delaySeen) delaySeen = true;
        else return false;
      } else if (safeTimingFunction(token) && !timingSeen) timingSeen = true;
      else if (/^(?:infinite|\d+(?:\.\d+)?|\.\d+)$/i.test(token) && !iterationSeen) iterationSeen = true;
      else if (/^(?:normal|reverse|alternate|alternate-reverse)$/i.test(token) && !directionSeen) directionSeen = true;
      else if (/^(?:none|forwards|backwards|both)$/i.test(token) && !fillSeen) fillSeen = true;
      else if (/^(?:running|paused)$/i.test(token) && !playSeen) playSeen = true;
      else if (CSS_KEYFRAME_NAME.test(token) && keyframes.has(token) && !name) name = token;
      else return false;
    }
    return Boolean(name && durationSeen);
  });
}

function sanitizeSvgCssDeclarations(source, { fontFace = false, keyframes = new Set(), keyframeFrame = false } = {}) {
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
    if (keyframeFrame && name.startsWith("animation")) return "";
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
    } else if (name === "stroke-dasharray" || name === "stroke-dashoffset") {
      valid = /^(?:none|[\d.eE+\-,%\s]+)$/.test(value);
    } else if (name === "visibility") {
      valid = /^(?:visible|hidden|collapse)$/i.test(value);
    } else if (name === "display") {
      valid = /^(?:inline|block|none|inline-block)$/i.test(value);
    } else if (name === "color") {
      valid = /^(?:currentColor|#[0-9a-f]{3,8}|[a-z]{1,20})$/i.test(value);
    } else if (name === "transform") {
      valid = safeTransform(value);
    } else if (name === "animation") {
      valid = !keyframeFrame && safeAnimation(value, keyframes);
    } else if (name === "animation-name") {
      valid = !keyframeFrame && splitCssList(value).every((name) => name === "none" || keyframes.has(name));
    } else if (name === "animation-duration" || name === "animation-delay") {
      valid = !keyframeFrame && splitCssList(value).every((time) => CSS_TIME.test(time) && (name !== "animation-duration" || !time.startsWith("-")));
    } else if (name === "animation-iteration-count") {
      valid = !keyframeFrame && splitCssList(value).every((count) => /^(?:infinite|\d+(?:\.\d+)?|\.\d+)$/i.test(count));
    } else if (name === "animation-timing-function") {
      valid = !keyframeFrame && splitCssList(value).every(safeTimingFunction);
    } else if (name === "animation-direction") {
      valid = !keyframeFrame && splitCssList(value).every((direction) => /^(?:normal|reverse|alternate|alternate-reverse)$/i.test(direction));
    } else if (name === "animation-fill-mode") {
      valid = !keyframeFrame && splitCssList(value).every((mode) => /^(?:none|forwards|backwards|both)$/i.test(mode));
    } else if (name === "animation-play-state") {
      valid = !keyframeFrame && splitCssList(value).every((state) => /^(?:running|paused)$/i.test(state));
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
  const rules = readCssRules(source);
  if (!rules) return "";
  const keyframes = new Set();
  for (const { selector } of rules) {
    const keyframe = /^@(?:-webkit-)?keyframes\s+([a-z_][\w-]*)$/i.exec(selector);
    if (keyframe) keyframes.add(keyframe[1]);
  }
  const output = [];
  for (const { selector, body } of rules) {
    if (/^@font-face$/i.test(selector)) {
      const declarations = sanitizeSvgCssDeclarations(body, { fontFace: true });
      if (!declarations || !/\bfont-family\s*:/i.test(declarations) || !/\bfont-weight\s*:/i.test(declarations) || !/\bsrc\s*:/i.test(declarations)) return "";
      output.push("@font-face { " + declarations + " }");
      continue;
    }
    const keyframe = /^@(-webkit-)?keyframes\s+([a-z_][\w-]*)$/i.exec(selector);
    if (keyframe) {
      const frames = readCssRules(body);
      if (!frames || !frames.length) return "";
      const renderedFrames = [];
      for (const frame of frames) {
        if (!frame.selector.split(",").every((step) => /^(?:from|to|(?:\d+(?:\.\d+)?|\.\d+)%)$/i.test(step.trim()))) return "";
        const declarations = sanitizeSvgCssDeclarations(frame.body, { keyframes, keyframeFrame: true });
        if (!declarations) return "";
        renderedFrames.push(frame.selector + " { " + declarations + " }");
      }
      output.push((keyframe[1] ? "@-webkit-keyframes " : "@keyframes ") + keyframe[2] + " { " + renderedFrames.join(" ") + " }");
      continue;
    }
    if (selector.startsWith("@")) return "";
    const safeSelector = /^(?:svg|text|tspan|g|path|rect|circle|ellipse|line|polyline|polygon)(?:#[a-z_][\w.-]*|\.[a-z_][\w-]*)?$|^#[a-z_][\w.-]*$|^\.[a-z_][\w-]*$/i;
    if (!selector.split(",").every((item) => safeSelector.test(item.trim()))) return "";
    const declarations = sanitizeSvgCssDeclarations(body, { keyframes });
    if (!declarations) return "";
    output.push(selector + " { " + declarations + " }");
  }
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
