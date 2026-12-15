import TurndownService from "turndown";
import { gfm } from "turndown-plugin-gfm";
import { sanitizeSvgMarkup, svgMarkupToDataUrl, isSvgDataUrl } from "./svgSanitize";

// Rich paste support for the visual editors.
//
// The clipboard carries an HTML flavour alongside plain text. Left alone, a
// textarea sees only the plain text, which is why a copied ChatGPT answer
// arrives as an unformatted wall of text. These helpers:
//
//   1. sanitise the pasted HTML down to the tags/attributes our editors
//      understand (and away from scripts, event handlers and javascript: URLs),
//   2. normalise the quirks ChatGPT/Docs/Notion introduce (wrappers around
//      <pre>, style-only bold/italic, language classes), and
//   3. convert the result to Markdown for note storage so the existing note
//      renderer, search and sync keep working unchanged.

const DROP_TAGS = [
  "script",
  "style",
  "noscript",
  "iframe",
  "object",
  "embed",
  "form",
  "input",
  "button",
  "select",
  "textarea",
  "link",
  "meta",
  "base",
  // NOTE: <svg> is handled specially (sanitized -> <img>) before dropping.
];

// App colour syntax round-trip: ==yellow:text== / ++red:text++.
const MARK_HEX = {
  yellow: "#fde68a",
  green: "#bbf7d0",
  blue: "#bfdbfe",
  pink: "#fbcfe8",
  orange: "#fed7aa",
  red: "#fecaca",
  emerald: "#a7f3d0",
  purple: "#ddd6fe",
  teal: "#99f6e4",
  indigo: "#c7d2fe",
  lime: "#d9f99d",
  rose: "#fecdd3",
};

const INK_HEX = {
  red: "#b91c1c",
  blue: "#1d4ed8",
  green: "#15803d",
  orange: "#c2410c",
  emerald: "#047857",
  purple: "#6d28d9",
  teal: "#0f766e",
  indigo: "#4338ca",
  pink: "#be185d",
  rose: "#be123c",
  yellow: "#a16207",
  lime: "#4d7c0f",
};

function cssColorToHex(value) {
  const raw = String(value || "").trim().toLowerCase();
  if (!raw) return null;
  if (/^#[0-9a-f]{6}$/.test(raw)) return raw;
  if (/^#[0-9a-f]{3}$/.test(raw)) {
    return `#${raw[1]}${raw[1]}${raw[2]}${raw[2]}${raw[3]}${raw[3]}`;
  }
  const rgb = /^rgba?\(\s*(\d+)\s*[,\s]\s*(\d+)\s*[,\s]\s*(\d+)/.exec(raw);
  if (rgb) {
    return `#${rgb
      .slice(1, 4)
      .map((part) => Number(part).toString(16).padStart(2, "0"))
      .join("")}`;
  }
  return null;
}

function colorName(map, value) {
  const hex = cssColorToHex(value);
  if (!hex) return null;
  return (
    Object.keys(map).find((name) => map[name].toLowerCase() === hex) || null
  );
}

function safeUrl(value, { image = false, allowDataImages = false } = {}) {
  const raw = String(value || "").trim();
  if (!raw) return null;
  if (image) {
    if (/^(https?:|\/|\.\/|\.\.\/)/i.test(raw)) return raw;
    // Raster data images are allowed for notes/admin paste.
    if (
      allowDataImages &&
      /^data:image\/(?:png|jpe?g|gif|webp|avif);/i.test(raw)
    ) {
      return raw;
    }
    // Sanitized SVG data URLs are allowed (rendered as <img>, not inline SVG).
    if (allowDataImages && isSvgDataUrl(raw)) {
      const sanitized = svgMarkupToDataUrl(decodeSvgDataUrl(raw));
      return sanitized || null;
    }
    return null;
  }
  if (/^(https?:|mailto:|tel:|#|\/|\.\/|\.\.\/)/i.test(raw)) return raw;
  return null;
}

function decodeSvgDataUrl(value) {
  const raw = String(value || "").trim();
  const m = /^data:image\/svg\+xml(?:(;base64)?)?,([\s\S]*)$/i.exec(raw);
  if (!m) return "";
  try {
    const payload = m[2] || "";
    if (m[1]) return decodeURIComponent(escape(atob(payload)));
    return decodeURIComponent(payload);
  } catch {
    try {
      if (m[1]) return atob(m[2] || "");
    } catch {}
    return "";
  }
}

// The language class is the only class TipTap needs from a paste.
function languageFrom(node) {
  const raw = [
    node?.className,
    node?.getAttribute?.("data-language"),
    node?.getAttribute?.("data-lang"),
  ]
    .filter(Boolean)
    .join(" ");
  return /(?:language-|lang-)([^\s"']+)/i.exec(raw)?.[1]?.toLowerCase() || "";
}

function textWithBreaks(node) {
  if (!node) return "";
  const clone = node.cloneNode(true);
  clone.querySelectorAll("br").forEach((br) => {
    br.replaceWith(clone.ownerDocument.createTextNode("\n"));
  });
  return (clone.textContent || "").replace(/\u00a0/g, " ");
}

function normalisePre(doc) {
  doc.querySelectorAll("pre").forEach((pre) => {
    const codes = Array.from(pre.querySelectorAll("code"));
    const language = languageFrom(codes[0]) || languageFrom(pre);
    // Some sites emit one <code> per rendered line; join those with newlines.
    const text = (
      codes.length > 1
        ? codes.map((code) => textWithBreaks(code)).join("\n")
        : textWithBreaks(codes[0] || pre)
    ).replace(/\n+$/, "");
    const nextPre = doc.createElement("pre");
    const nextCode = doc.createElement("code");
    if (language) nextCode.className = `language-${language}`;
    nextCode.textContent = text;
    nextPre.appendChild(nextCode);
    pre.replaceWith(nextPre);
  });
}

function normaliseStyledSpans(doc) {
  // ChatGPT sometimes emits <span style="font-weight: 700"> instead of
  // <strong>. Convert the simple cases so the formatting survives paste.
  // Colours end up on the innermost node, which lets Turndown produce
  // **++red:text++** rather than ++red:**text**++ (the latter would leave
  // literal asterisks inside the colour token).
  doc.querySelectorAll("span[style]").forEach((span) => {
    const weight = span.style.fontWeight;
    const italic = span.style.fontStyle === "italic";
    const bold = weight === "bold" || Number(weight) >= 600;
    if (!bold && !italic) return;

    const color = span.style.color;
    const background = span.style.backgroundColor;
    let inner;
    if (background) {
      inner = doc.createElement("mark");
      inner.style.backgroundColor = background;
      if (color) inner.style.color = color;
    } else if (color) {
      inner = doc.createElement("span");
      inner.style.color = color;
    } else {
      inner = doc.createDocumentFragment();
    }
    while (span.firstChild) inner.appendChild(span.firstChild);

    let node = inner;
    if (bold) {
      const strong = doc.createElement("strong");
      strong.appendChild(node);
      node = strong;
    }
    if (italic) {
      const em = doc.createElement("em");
      em.appendChild(node);
      node = em;
    }
    span.replaceWith(node);
  });
}

function normaliseFormattingColors(doc) {
  // TipTap (and some pasted pages) put the colour on an outer span:
  // <span color><strong>text</strong></span>. Moving the colour inside the
  // formatting tag lets Markdown become **++red:text++** instead of
  // ++red:**text**++ (which would leave literal asterisks).
  const wrappers = new Set(["STRONG", "EM"]);
  doc
    .querySelectorAll('span[style*="color"], mark[style*="background-color"]')
    .forEach((node) => {
      if (node.closest("pre")) return;
      const meaningful = Array.from(node.childNodes).filter(
        (child) =>
          child.nodeType === 1 ||
          (child.nodeType === 3 && (child.nodeValue || "").trim())
      );
      if (meaningful.length !== 1) return;
      const top = meaningful[0];
      if (top.nodeType !== 1 || !wrappers.has(top.tagName)) return;

      // Descend to the innermost <strong>/<em> so the colour token sits
      // inside all emphasis markers (***++red:text++***, not **++red:*text*++**).
      let deepest = top;
      for (;;) {
        const kids = Array.from(deepest.childNodes).filter(
          (child) =>
            child.nodeType === 1 ||
            (child.nodeType === 3 && (child.nodeValue || "").trim())
        );
        if (
          kids.length === 1 &&
          kids[0].nodeType === 1 &&
          wrappers.has(kids[0].tagName)
        ) {
          deepest = kids[0];
        } else {
          break;
        }
      }

      const inner = doc.createElement(node.tagName === "MARK" ? "mark" : "span");
      if (node.tagName === "MARK") {
        const background = node.style.backgroundColor;
        if (background) {
          inner.style.backgroundColor = background;
          inner.setAttribute("data-color", background);
        }
      } else if (node.style.color) {
        inner.style.color = node.style.color;
      }
      while (deepest.firstChild) inner.appendChild(deepest.firstChild);
      deepest.appendChild(inner);
      node.replaceWith(top);
    });
}

function normaliseTables(doc) {
  doc.querySelectorAll("table").forEach((table) => {
    // TipTap adds a colgroup with min-width columns; GFM's table detector
    // treats it as a preceding section and refuses to mark the first row as
    // the header. Drop it before conversion.
    table.querySelectorAll("colgroup").forEach((group) => group.remove());
    if (table.querySelector("thead")) return;
    const firstRow = table.querySelector("tr");
    if (!firstRow) return;
    const cells = Array.from(firstRow.children);
    if (!cells.length) return;
    const thead = doc.createElement("thead");
    if (cells.every((cell) => cell.tagName === "TH")) {
      thead.appendChild(firstRow);
    } else {
      // GFM tables need a header row. Keep every data row and add a blank one
      // rather than falling back to raw HTML that the note renderer escapes.
      const header = doc.createElement("tr");
      cells.forEach(() => header.appendChild(doc.createElement("th")));
      thead.appendChild(header);
    }
    table.insertBefore(thead, table.firstChild);
  });
}

function normaliseListItems(doc) {
  // TipTap wraps list items and table cells in a paragraph. Removing that
  // single wrapper gives tight Markdown lists and compact table rows.
  doc
    .querySelectorAll("li > p:first-child, th > p:only-child, td > p:only-child")
    .forEach((paragraph) => {
      const parent = paragraph.parentNode;
      if (!parent) return;
      while (paragraph.firstChild) {
        parent.insertBefore(paragraph.firstChild, paragraph);
      }
      paragraph.remove();
    });
}

function normaliseHighlights(doc) {
  // Web pages (and Docs) often express a highlight as a background style.
  // TipTap's highlight mark only parses <mark>, so translate it here.
  doc
    .querySelectorAll('span[style*="background-color"], strong[style*="background-color"], em[style*="background-color"]')
    .forEach((node) => {
      if (node.closest("pre")) return;
      const mark = doc.createElement("mark");
      const background = node.style.backgroundColor;
      const color = node.style.color;
      if (background) mark.style.backgroundColor = background;
      if (color) mark.style.color = color;
      while (node.firstChild) mark.appendChild(node.firstChild);
      // Keep an existing <strong>/<em> wrapper; replace a plain span.
      if (node.tagName === "SPAN") node.replaceWith(mark);
      else node.appendChild(mark);
    });
}

function cleanAttributes(el, { allowDataImages = false } = {}) {
  Array.from(el.attributes).forEach((attr) => {
    const name = attr.name.toLowerCase();
    const value = attr.value;
    if (name.startsWith("on") || name === "srcdoc" || name === "formaction") {
      el.removeAttribute(attr.name);
      return;
    }
    if (name === "style") {
      const color = el.style.color;
      const background = el.style.backgroundColor;
      const imageWidth = el.tagName === "IMG" ? el.style.width : "";
      el.removeAttribute("style");
      // Inline colour is how TipTap stores text colour / highlight.
      if (color) el.style.color = color;
      if (background) el.style.backgroundColor = background;
      if (imageWidth && /^\d{1,5}px$/.test(imageWidth.trim())) {
        el.style.width = imageWidth.trim();
      }
      if (!el.getAttribute("style")) el.removeAttribute("style");
      return;
    }
    if (name === "class") {
      const keep =
        el.tagName === "CODE"
          ? value
              .split(/\s+/)
              .filter((token) => /^language-[^\s"']+$/i.test(token))
              .join(" ")
          : "";
      if (keep) el.setAttribute("class", keep);
      else el.removeAttribute("class");
      return;
    }
    if (name === "href") {
      const safe = safeUrl(value);
      if (safe) el.setAttribute("href", safe);
      else el.removeAttribute("href");
      return;
    }
    if (name === "src") {
      const safe = safeUrl(value, { image: true, allowDataImages });
      if (safe) el.setAttribute("src", safe);
      else el.removeAttribute("src");
      return;
    }
    // The resize handle stores a plain pixel width on the image. Keep that
    // through a paste/round-trip; every other width/height (layout tables,
    // styled spans) is dropped like before.
    if (name === "width" || name === "height") {
      if (name === "width" && el.tagName === "IMG" && /^\d{1,5}$/.test(value.trim())) {
        el.setAttribute(attr.name, value.trim());
      } else {
        el.removeAttribute(attr.name);
      }
      return;
    }
    if (
      ![
        "alt",
        "title",
        "colspan",
        "rowspan",
        "start",
        "data-color",
      ].includes(name)
    ) {
      el.removeAttribute(attr.name);
    }
  });
}

// Sanitise clipboard HTML before it reaches TipTap or the Markdown converter.
export function normalizePastedHtml(html, { allowDataImages = false } = {}) {
  if (!html || typeof html !== "string") return "";
  if (typeof DOMParser === "undefined") return html;
  try {
    const doc = new DOMParser().parseFromString(html, "text/html");

    // Convert inline <svg> into a safe <img> (sanitized, data URL). This keeps
    // the visual while preventing script/handler execution.
    doc.querySelectorAll("svg").forEach((svg) => {
      const markup = sanitizeSvgMarkup(svg.outerHTML);
      const src = markup ? svgMarkupToDataUrl(markup) : "";
      if (!src) {
        svg.remove();
        return;
      }
      const img = doc.createElement("img");
      img.setAttribute("src", src);
      img.setAttribute("alt", svg.getAttribute("aria-label") || "SVG image");
      const width = svg.getAttribute("width");
      if (width && /^\d{1,5}(\.\d+)?$/.test(width.trim())) {
        img.setAttribute("width", String(Math.round(Number(width))));
      }
      svg.replaceWith(img);
    });

    DROP_TAGS.forEach((tag) => {
      doc.querySelectorAll(tag).forEach((node) => node.remove());
    });
    doc.querySelectorAll("img").forEach((img) => {
      const safe = safeUrl(img.getAttribute("src"), { image: true, allowDataImages });
      if (safe) img.setAttribute("src", safe);
      else img.remove();
    });
    normalisePre(doc);
    normaliseStyledSpans(doc);
    normaliseHighlights(doc);
    normaliseFormattingColors(doc);
    normaliseTables(doc);
    normaliseListItems(doc);
    doc.body.querySelectorAll("*").forEach((el) => {
      cleanAttributes(el, { allowDataImages });
    });
    return doc.body.innerHTML;
  } catch {
    return html;
  }
}

function createTurndown() {
  const service = new TurndownService({
    headingStyle: "atx",
    hr: "---",
    bulletListMarker: "-",
    codeBlockStyle: "fenced",
    emDelimiter: "*",
    strongDelimiter: "**",
    fence: "```",
  });
  service.use(gfm);
  service.remove(DROP_TAGS);
  // <figure>/<figcaption> are left in place: Turndown keeps their text, which
  // is usually an image caption worth retaining.

  // Preserve the language hint on fenced code blocks.
  service.addRule("fencedCodeWithLanguage", {
    filter: (node) => node.nodeName === "PRE",
    replacement: (_content, node) => {
      const code = node.querySelector("code");
      const language = languageFrom(code) || languageFrom(node);
      const body = textWithBreaks(code || node).replace(/\n+$/, "");
      if (!body) return "";
      const ticks = Math.max(
        3,
        ...(body.match(/`+/g) || []).map((run) => run.length + 1)
      );
      const fence = "`".repeat(ticks);
      return `\n\n${fence}${language}\n${body}\n${fence}\n\n`;
    },
  });

  // Keep a resized image's pixel width in plain Markdown by folding it into
  // the link title (`![alt](src "w=320")`). The note editor reads that title
  // back as the image width, so resizing survives a save/reopen.
  service.addRule("imageWithWidth", {
    filter: "img",
    replacement: (_content, node) => {
      const src = node.getAttribute("src") || "";
      if (!src) return "";
      const alt = (node.getAttribute("alt") || "").replace(/[\r\n]+/g, " ").trim();
      const attrWidth = (node.getAttribute("width") || "").trim();
      const styleWidth = (node.style?.width || "").trim();
      const width = /^\d{1,5}$/.test(attrWidth)
        ? Number(attrWidth)
        : /^\d{1,5}px$/i.test(styleWidth)
          ? Math.round(parseFloat(styleWidth))
          : 0;
      const existing = node.getAttribute("title") || "";
      // A live width wins over an older title, so resizing an already-saved
      // note image is not lost on the next save.
      const title = width > 0 ? `w=${width}` : existing;
      const target = /\s/.test(src) ? `<${src}>` : src;
      return `![${alt}](${target}${title ? ` "${title}"` : ""})`;
    },
  });

  // ==yellow:text== highlights and ++red:text++ ink survive an edit round-trip.
  service.addRule("appInk", {
    filter: (node) =>
      node.nodeName === "SPAN" &&
      Boolean(node.style?.color) &&
      !node.closest?.("pre"),
    replacement: (content, node) => {
      const name = colorName(INK_HEX, node.style.color);
      return name ? `++${name}:${content}++` : content;
    },
  });
  service.addRule("appHighlight", {
    filter: (node) =>
      node.nodeName === "MARK" || Boolean(node.style?.backgroundColor),
    replacement: (content, node) => {
      if (node.closest?.("pre")) return content;
      const name = colorName(
        MARK_HEX,
        node.style?.backgroundColor || node.getAttribute("data-color")
      );
      return name ? `==${name}:${content}==` : content;
    },
  });

  return service;
}

let turndown = null;

export function htmlToMarkdown(html, options = {}) {
  if (!html || typeof html !== "string") return "";
  try {
    if (!turndown) turndown = createTurndown();
    return turndown
      .turndown(normalizePastedHtml(html, options))
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  } catch {
    // Never wipe a note because a converter failed: keep its readable text.
    try {
      const doc = new DOMParser().parseFromString(html, "text/html");
      return (doc.body.textContent || "").trim();
    } catch {
      return "";
    }
  }
}
