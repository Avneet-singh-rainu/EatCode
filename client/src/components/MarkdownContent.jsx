import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import { common, createLowlight } from "lowlight";
import "highlight.js/styles/github-dark-dimmed.css";
import useSyncedAnnotation from "../hooks/useSyncedAnnotation";
import { useReaderSettings } from "../hooks/useReaderSettings";
import NoteEditor from "./NoteEditor";
import remarkColorText, { splitColorTokens } from "../utils/remarkColorText";
import { annotationStatusLabel } from "../utils/annotations";
import { toast } from "../utils/toast";
import { getHtmlContent } from "../utils/contentFormat";
import { sanitizeSvgMarkup } from "../utils/svgSanitize";
import {
  createTextWalker,
  textLength,
  textOffsetAt,
  textOffsetOfPoint,
} from "../utils/textPosition";

export const HIGHLIGHT_COLORS = [
  { key: "yellow", label: "Yellow", swatch: "#fde047" },
  { key: "green", label: "Green", swatch: "#86efac" },
  { key: "blue", label: "Blue", swatch: "#93c5fd" },
  { key: "pink", label: "Pink", swatch: "#f9a8d4" },
  { key: "orange", label: "Orange", swatch: "#fdba74" },
  // Keep legacy colours available for existing saved annotations.
  { key: "purple", label: "Purple", swatch: "#ddd6fe" },
  { key: "teal", label: "Teal", swatch: "#99f6e4" },
  { key: "red", label: "Red", swatch: "#fecaca" },
];

const HIGHLIGHT_PALETTE = HIGHLIGHT_COLORS.slice(0, 5);
const PALETTE_WIDTH = 300;

const headingSlug = (text) =>
  (text || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 64) || "section";

// Shared highlighter for HTML articles (the Markdown path goes through
// rehype-highlight with the same language subset).
const highlighter = createLowlight(common);

const highlightName = (color) => `hl-${color}`;

const supportsHighlights = () =>
  typeof window !== "undefined" &&
  typeof window.Highlight !== "undefined" &&
  typeof CSS !== "undefined" &&
  !!CSS.highlights;

const clearHighlightLayers = () => {
  if (!supportsHighlights()) return;
  HIGHLIGHT_COLORS.forEach((color) =>
    CSS.highlights.delete(highlightName(color.key))
  );
};

const rangeFromOffsets = (root, start, end) => {
  if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || end <= start) {
    return null;
  }
  const walker = createTextWalker(root);
  let position = 0;
  let startNode = null;
  let startOffset = 0;
  let endNode = null;
  let endOffset = 0;

  while (walker.nextNode()) {
    const node = walker.currentNode;
    const length = node.nodeValue.length;
    if (!startNode && start <= position + length) {
      startNode = node;
      startOffset = start - position;
    }
    if (!endNode && end <= position + length) {
      endNode = node;
      endOffset = end - position;
    }
    if (startNode && endNode) break;
    position += length;
  }

  if (!startNode || !endNode) return null;
  const range = document.createRange();
  range.setStart(startNode, Math.max(0, Math.min(startOffset, startNode.nodeValue.length)));
  range.setEnd(endNode, Math.max(0, Math.min(endOffset, endNode.nodeValue.length)));
  return range.collapsed ? null : range;
};

// Find all DOM ranges in `root` whose concatenated text content matches
// `searchText` (case-insensitive). Used for word-based highlighting: instead of
// storing brittle character offsets, we store the highlighted words themselves
// and re-locate them on every render. This survives article text shifts,
// edits, and reflows as long as the same words still exist.
const findTextRanges = (root, searchText) => {
  if (!searchText || !root) return [];
  const walker = createTextWalker(root);
  const nodes = [];
  let pos = 0;
  while (walker.nextNode()) {
    const node = walker.currentNode;
    nodes.push({ node, start: pos, end: pos + (node.nodeValue || "").length });
    pos += (node.nodeValue || "").length;
  }
  const fullText = nodes.map((n) => n.node.nodeValue || "").join("");
  const ranges = [];
  const searchLower = searchText.toLowerCase();
  const fullLower = fullText.toLowerCase();
  let searchFrom = 0;
  let foundAt;
  while ((foundAt = fullLower.indexOf(searchLower, searchFrom)) !== -1) {
    const foundEnd = foundAt + searchText.length;
    let startNode = null;
    let startOffset = 0;
    let endNode = null;
    let endOffset = 0;
    for (const n of nodes) {
      if (!startNode && foundAt >= n.start && foundAt < n.end) {
        startNode = n.node;
        startOffset = foundAt - n.start;
      }
      if (!endNode && foundEnd > n.start && foundEnd <= n.end) {
        endNode = n.node;
        endOffset = foundEnd - n.start;
      }
      if (startNode && endNode) break;
    }
    if (startNode && endNode) {
      const range = document.createRange();
      range.setStart(startNode, startOffset);
      range.setEnd(endNode, endOffset);
      ranges.push(range);
    }
    searchFrom = foundAt + 1;
  }
  return ranges;
};

// Stored shape is { color: [{ text?, start?, end? }] }.
// `text` is the highlighted words (word-based, survives text shifts).
// `start`/`end` are character offsets kept for backward compatibility with
// older saves and as a fallback when the text no longer matches.
const normalizeStored = (stored) => {
  const entries = [];
  HIGHLIGHT_COLORS.forEach(({ key }) => {
    const list = Array.isArray(stored?.[key]) ? stored[key] : [];
    list.forEach((range) => {
      if (
        Number.isFinite(range?.start) &&
        Number.isFinite(range?.end) &&
        range.end > range.start
      ) {
        entries.push({ ...range, color: key });
      }
    });
  });
  return entries;
};

const replaceEntries = (entries) => {
  const next = {};
  HIGHLIGHT_COLORS.forEach(({ key }) => {
    next[key] = [];
  });
  entries.forEach(({ color, ...range }) => {
    next[color] = [...(next[color] || []), range];
  });
  return next;
};

const withoutOverlap = (stored, start, end) => {
  const next = {};
  HIGHLIGHT_COLORS.forEach((color) => {
    next[color.key] = (stored?.[color.key] || []).filter(
      (range) => !(start < range.end && end > range.start)
    );
  });
  return next;
};

const addRange = (stored, color, start, end, text) => {
  const next = withoutOverlap(stored, start, end);
  next[color] = [...(next[color] || []), { start, end, text }];
  return next;
};

const findEntryContaining = (stored, start, end, text) =>
  normalizeStored(stored).find(
    (entry) =>
      (entry.start != null &&
        entry.end != null &&
        entry.start <= start &&
        entry.end >= end) ||
      (entry.text &&
        text &&
        entry.text.toLowerCase() === text.toLowerCase())
  ) || null;

const findEntryAt = (stored, offset) =>
  normalizeStored(stored).find(
    (entry) => offset >= entry.start && offset <= entry.end
  ) || null;

const offsetsFromRange = (root, range) => {
  if (!root.contains(range.startContainer) || !root.contains(range.endContainer)) {
    return null;
  }
  const start = textOffsetOfPoint(
    root,
    range.startContainer,
    range.startOffset
  );
  const end = textOffsetOfPoint(root, range.endContainer, range.endOffset);
  if (start == null || end == null || end <= start) return null;
  return { start, end };
};

const paintHighlights = (root, stored) => {
  if (!supportsHighlights() || !root) return;
  const entries = normalizeStored(stored);

  HIGHLIGHT_COLORS.forEach(({ key }) => {
    const entriesForColor = entries.filter((entry) => entry.color === key);
    const ranges = [];
    for (const entry of entriesForColor) {
      // Word-based matching: re-locate the highlighted words in the article.
      // Survives text shifts, edits, and reflows as long as the words exist.
      if (entry.text) {
        ranges.push(...findTextRanges(root, entry.text));
      }
      // Fall back to character offsets for older saves or when text no longer
      // matches (e.g. the highlighted words were edited away).
      else if (entry.start != null && entry.end != null) {
        const range = rangeFromOffsets(root, entry.start, entry.end);
        if (range) ranges.push(range);
      }
    }
    if (ranges.length > 0) {
      CSS.highlights.set(highlightName(key), new Highlight(...ranges));
    } else {
      CSS.highlights.delete(highlightName(key));
    }
  });
};

// ---------------------------------------------------------------------------
// Persistent inline formatting (selected text only)
// ---------------------------------------------------------------------------
// Saved as character ranges, exactly like highlights. Wrapping text in an
// element never changes its character length, so the stored offsets stay valid
// across reloads, resizes and viewport changes.

const FORMAT_PROPS = new Set(["bold", "italic", "size"]);

const normalizeFormats = (stored) => {
  const list = Array.isArray(stored) ? stored : [];
  const out = [];
  list.forEach((entry) => {
    if (!entry || typeof entry !== "object") return;
    const start = Math.floor(Number(entry.start));
    const end = Math.floor(Number(entry.end));
    const prop = String(entry.prop || "");
    if (
      !FORMAT_PROPS.has(prop) ||
      !Number.isFinite(start) ||
      !Number.isFinite(end) ||
      end <= start
    ) {
      return;
    }
    if (prop === "size") {
      if (!FORMAT_SIZE_STYLES[entry.value]) return;
      out.push({ start, end, prop, value: entry.value });
    } else {
      out.push({ start, end, prop });
    }
  });
  return out;
};

const createFormatElement = (entry) => {
  const el =
    entry.prop === "bold"
      ? document.createElement("strong")
      : entry.prop === "italic"
        ? document.createElement("em")
        : document.createElement("span");
  if (entry.prop === "size") {
    el.style.fontSize = FORMAT_SIZE_STYLES[entry.value] || FORMAT_SIZE_STYLES.md;
  }
  el.setAttribute("data-format", entry.prop);
  return el;
};

// Later entries win. Without this an overlapping range would nest
// (e.g. 1.15em inside 1.15em), which reads as a random size jump.
const trimFormatOverlaps = (list) => {
  const out = [];
  list.forEach((entry) => {
    const kept = [];
    out.forEach((prev) => {
      const sameProp = prev.prop === entry.prop;
      const overlaps = prev.start < entry.end && prev.end > entry.start;
      if (!sameProp || !overlaps) {
        kept.push(prev);
        return;
      }
      if (prev.start < entry.start) kept.push({ ...prev, end: entry.start });
      if (prev.end > entry.end) kept.push({ ...prev, start: entry.end });
    });
    kept.push(entry);
    out.length = 0;
    out.push(...kept);
  });
  return out.filter((entry) => entry.end > entry.start);
};

// Wrap one slice of a single text node. Splitting the node in place keeps the
// document order intact, so formatting can never drag copy across paragraphs.
const wrapTextSlice = (node, from, to, entry) => {
  if (!node.parentNode) return;
  let target = node;
  if (from > 0) target = target.splitText(from);
  const length = target.nodeValue?.length || 0;
  const take = to - from;
  if (take <= 0) return;
  if (take < length) target.splitText(take);

  const el = createFormatElement(entry);
  target.parentNode.insertBefore(el, target);
  el.appendChild(target);
};

const applyFormatsToDom = (root, list) => {
  if (!root) return;
  // Unwrap the previous pass first so re-applying never compounds sizes or
  // stacks duplicate bold/italic wrappers. Only touch nodes still attached to
  // the document; React may already have removed some during reconciliation.
  root.querySelectorAll("[data-format]").forEach((el) => {
    const parent = el.parentNode;
    if (!parent || !document.contains(el)) return;
    while (el.firstChild) parent.insertBefore(el.firstChild, el);
    el.remove();
  });

  const total = textLength(root);
  if (!total) return;

  const entries = trimFormatOverlaps(list)
    .map((entry) => ({
      ...entry,
      start: Math.max(0, Math.min(entry.start, total)),
      end: Math.max(0, Math.min(entry.end, total)),
    }))
    .filter((entry) => entry.end > entry.start);

  entries.forEach((entry) => {
    const walker = createTextWalker(root);
    const segments = [];
    let position = 0;
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const length = node.nodeValue.length;
      const nodeStart = position;
      position += length;
      if (position <= entry.start) continue;
      if (nodeStart >= entry.end) break;
      const from = Math.max(0, entry.start - nodeStart);
      const to = Math.min(length, entry.end - nodeStart);
      if (to > from) segments.push({ node, from, to });
    }

    // Work backwards so splitting a node never invalidates a later segment.
    for (let i = segments.length - 1; i >= 0; i -= 1) {
      const { node, from, to } = segments[i];
      wrapTextSlice(node, from, to, entry);
    }
  });
};

const clampLeft = (centerX, width) =>
  Math.max(8, Math.min(window.innerWidth - width - 8, centerX - width / 2));

// ---------------------------------------------------------------------------
// Standalone reader notes
// ---------------------------------------------------------------------------

const NotesContext = createContext({
  notes: [],
  status: "local",
  statusLabel: "",
  saveNote: () => {},
  deleteNote: () => {},
});

const makeId = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `note-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

// Pastel card colours for the new notes UI. Each note picks one (stored on the
// note so the colour survives reloads and sync).
const NOTE_COLORS = [
  { key: "mint", bg: "#ecfdf5", border: "#86efac", dot: "#10b981" },
  { key: "pink", bg: "#fdf2f8", border: "#fbcfe8", dot: "#db2777" },
  { key: "amber", bg: "#fffbeb", border: "#fcd34d", dot: "#d97706" },
  { key: "blue", bg: "#eff6ff", border: "#bfdbfe", dot: "#2563eb" },
  { key: "purple", bg: "#faf5ff", border: "#ddd6fe", dot: "#7c3aed" },
];

const noteColorFor = (note) => {
  if (note.color) {
    // Keep older saved teal notes visible using the replacement blue color.
    const colorKey = note.color === "teal" ? "blue" : note.color;
    const found = NOTE_COLORS.find((c) => c.key === colorKey);
    if (found) return found;
  }
  // Stable colour from the note id so it doesn't jump around on reload.
  const idx =
    note.id
      ? [...note.id].reduce((a, c) => a + c.charCodeAt(0), 0) % NOTE_COLORS.length
      : 0;
  return NOTE_COLORS[idx];
};

// Predefined text sizes for notes (px values applied to the rendered body).
const NOTE_TEXT_SIZES = [14, 16, 18, 20];

// Predefined, relative sizes for selected text. Relative units keep "bigger"
// working no matter what the article's base font size is.
const FORMAT_SIZE_STYLES = {
  sm: "0.85em",
  md: "1em",
  lg: "1.15em",
  xl: "1.3em",
};

const ARTICLE_FONT_SCALES = [
  { key: "sm", label: "A−" },
  { key: "md", label: "A" },
  { key: "lg", label: "A+" },
  { key: "xl", label: "A++" },
];

// A note is anchored to the markdown block it was written on, by the block's
// source position (`line:column`). That keeps notes in place through reflows,
// font swaps, and sidebar resizes.
const normalizeNotes = (stored) => {
  const list = Array.isArray(stored)
    ? stored
    : Array.isArray(stored?.notes)
    ? stored.notes
    : [];
  return list
    .map((note, index) => {
      if (!note || typeof note !== "object") return null;
      const md =
        typeof note.md === "string"
          ? note.md
          : typeof note.text === "string"
          ? note.text
          : typeof note.content === "string"
          ? note.content
          : "";
      const anchor =
        typeof note.anchor === "string" && note.anchor
          ? note.anchor
          : Number.isFinite(note.line)
          ? `${note.line}:1`
          : null;
      // Notes from the old per-article panel have no anchor. Keep them (with a
      // null anchor) so the component can migrate them onto the first block
      // instead of silently discarding the reader's words.
      if (!anchor && !md.trim()) return null;
      return {
        id: note.id ? String(note.id) : `legacy-${anchor}-${index}`,
        anchor,
        md,
        color: note.color || null,
        fontSize: note.fontSize || null,
        openedAt: note.openedAt || null,
        createdAt: note.createdAt || null,
        updatedAt: note.updatedAt || null,
      };
    })
    .filter(Boolean);
};

const anchorFor = (node) => {
  const start = node?.position?.start;
  return start ? `${start.line}:${start.column}` : null;
};

// The first H1 repeats the page title, and the Agentic AI phase line under it
// repeats the article metadata already shown in the header. Hide both
// visually, but keep their text in the DOM so saved highlight offsets and
// note anchors do not move.
const PHASE_META_RE = /^Phase\s+\d+[a-z]?\s*·\s*Part\s+\d+/i;

const leadingText = (node) => {
  if (!node) return "";
  if (typeof node.value === "string") return node.value;
  return (node.children || []).map(leadingText).join("");
};

const isLeadingDuplicate = (node, tag) => {
  const start = node?.position?.start;
  if (!start || start.line > 8) return false;
  if (String(tag).toLowerCase() === "h1") return true;
  return PHASE_META_RE.test(leadingText(node).trim());
};

// Editor-style code block: always dark, never wraps mid-token, with a
// language label and copy button. Extra props (e.g. data-note-anchor from
// the HTML converter's cloneElement) land on the root element.
function CodeBlock({ children, ...rest }) {
  const [copied, setCopied] = useState(false);
  const { settings } = useReaderSettings();
  const [expanded, setExpanded] = useState(
    settings.codeBlockDefault !== "collapsed"
  );
  const preRef = useRef(null);

  useEffect(() => {
    setExpanded(settings.codeBlockDefault !== "collapsed");
  }, [settings.codeBlockDefault]);
  const child = React.Children.toArray(children)[0];
  const lang =
    /language-([\w-]+)/.exec(child?.props?.className || "")?.[1] || "";
  const copy = async () => {
    const text = preRef.current?.querySelector("code")?.textContent || "";
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard unavailable (permissions / insecure context).
    }
  };
  return (
    <div
      {...rest}
      className="group relative my-4 overflow-hidden rounded-xl border border-slate-800 bg-slate-950 shadow-sm"
    >
      <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.04] px-4 py-1.5">
        <span className="font-code text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          {lang || "code"}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setExpanded((value) => !value)}
            aria-expanded={expanded}
            title={expanded ? "Collapse code" : "Expand code"}
            className="rounded-md px-2 py-0.5 font-code text-[11px] font-semibold text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            {expanded ? "Collapse" : "Expand"}
          </button>
          <button
            type="button"
            onClick={copy}
            title="Copy code"
            aria-label="Copy code"
            className="rounded-md px-2 py-0.5 font-code text-[11px] font-semibold text-slate-300 transition hover:bg-white/10 hover:text-white active:scale-95"
          >
            {copied ? "Copied ✓" : "Copy"}
          </button>
        </div>
      </div>
      <pre
        ref={preRef}
        hidden={!expanded}
        className="overflow-x-auto whitespace-pre p-4 font-code text-[0.9375rem] leading-7 text-slate-100"
      >
        {children}
      </pre>
    </div>
  );
}

const NOTE_MARKDOWN_COMPONENTS = {
  p: ({ children }) => (
    <p className="my-1 break-words whitespace-normal">{children}</p>
  ),
  strong: ({ children }) => (
    <strong className="font-semibold">
      {children}
    </strong>
  ),
  em: ({ children }) => <em className="italic">{children}</em>,
  ul: ({ children }) => (
    <ul className="my-1 list-disc space-y-0.5 pl-5">{children}</ul>
  ),
  ol: ({ children }) => (
    <ol className="my-1 list-decimal space-y-0.5 pl-5">{children}</ol>
  ),
  li: ({ children }) => <li className="break-words">{children}</li>,
  table: ({ children }) => (
    <div className="my-2 overflow-x-auto">
      <table className="w-full border-collapse text-[0.95em]">{children}</table>
    </div>
  ),
  th: ({ children }) => (
    <th className="border border-slate-300 bg-slate-100/70 px-2 py-1 text-left font-semibold dark:border-slate-600 dark:bg-slate-700/50">
      {children}
    </th>
  ),
  td: ({ children }) => (
    <td className="border border-slate-300 px-2 py-1 align-top dark:border-slate-600">
      {children}
    </td>
  ),
  img: ({ src, alt, title }) => {
    if (String(src || "").startsWith(INLINE_SVG_PREFIX)) {
      return inlineSvgFromMarkup(
        decodeInlineSvgToken(src),
        undefined,
        alt || "SVG diagram"
      );
    }
    const size = /^w=(\d{2,5})$/i.exec((title || "").trim());
    return (
      <img
        src={src}
        alt={alt || ""}
        loading="lazy"
        style={size ? { width: `${Number(size[1])}px` } : undefined}
        className="my-2 max-h-80 max-w-full w-auto h-auto rounded-lg border border-slate-200 dark:border-slate-700"
      />
    );
  },
  a: ({ href, children }) => (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-[#007AFF] underline decoration-[#007AFF]/40 underline-offset-2 hover:decoration-[#007AFF] dark:text-[#0A84FF] dark:decoration-[#0A84FF]/50"
    >
      {children}
    </a>
  ),
  blockquote: ({ children }) => (
    <blockquote className="my-1.5 border-l-[3px] border-[#FFCC00] pl-3 italic text-slate-500 dark:border-[#FFD60A] dark:text-slate-400">
      {children}
    </blockquote>
  ),
  code: ({ className: codeClass, children }) => {
    const isBlock = /language-/.test(codeClass || "");
    return (
      <code
        className={
          isBlock
            ? "font-code text-[0.9375rem] leading-7 text-slate-100"
            : "rounded-md bg-black/[0.06] px-1.5 py-0.5 font-code text-[1em] text-slate-800 dark:bg-white/10 dark:text-slate-100"
        }
      >
        {children}
      </code>
    );
  },
  pre: ({ children }) => <CodeBlock>{children}</CodeBlock>,
  h1: ({ children }) => (
    <h3 className="my-1.5 text-[1.0625rem] font-bold tracking-tight text-slate-900 dark:text-slate-50">{children}</h3>
  ),
  h2: ({ children }) => (
    <h3 className="my-1.5 text-[1.0625rem] font-bold tracking-tight text-slate-900 dark:text-slate-50">{children}</h3>
  ),
  h3: ({ children }) => (
    <h4 className="my-1 text-[0.9375rem] font-bold tracking-tight text-slate-900 dark:text-slate-50">{children}</h4>
  ),
  h4: ({ children }) => (
    <h4 className="my-1 text-[0.9375rem] font-bold tracking-tight text-slate-900 dark:text-slate-50">{children}</h4>
  ),
  hr: () => <hr className="my-2.5 border-black/[0.08] dark:border-white/10" />,
};

// Note body rendered with an optional text size (predefined px values).
const NoteBody = ({ children, fontSize }) => {
  const size = NOTE_TEXT_SIZES.includes(fontSize) ? `${fontSize}px` : "16px";
  const renderedMarkdown = useMemo(() => markdownSvgToImages(children), [children]);
  return (
    <div
      className="text-[15px] leading-[1.55] text-slate-800 dark:text-slate-100"
      style={{ fontSize: size }}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkColorText]}
        rehypePlugins={[[rehypeHighlight, { detect: false, languages: common }]]}
        urlTransform={(url) => url}
        components={NOTE_MARKDOWN_COMPONENTS}
      >
        {renderedMarkdown}
      </ReactMarkdown>
    </div>
  );
};

// First meaningful line of a note becomes its card title.
const noteTitleFor = (md) => {
  if (!md) return "";
  const firstLine = md.split("\n")[0].trim().replace(/^[#*\s]+/, "").trim();
  return firstLine.length > 40 ? firstLine.slice(0, 40) + "…" : firstLine;
};

function NoteCard({ note }) {
  const { status, statusLabel, saveNote, deleteNote } = useContext(NotesContext);
  const [editing, setEditing] = useState(!note.md);
  const [expanded, setExpanded] = useState(!note.md);
  const [draft, setDraft] = useState(note.md || "");
  const [colorKey, setColorKey] = useState(note.color || null);
  const [fontSize, setFontSize] = useState(note.fontSize || null);
  const lastMd = useRef(note.md || "");
  const color = useMemo(() => noteColorFor({ ...note, color: colorKey }), [
    note,
    colorKey,
  ]);

  useEffect(() => {
    if (!note.md) setEditing(true);
  }, [note.md]);

  useEffect(() => {
    if (lastMd.current === (note.md || "")) return;
    lastMd.current = note.md || "";
    setDraft(note.md || "");
    setColorKey(note.color || null);
    setFontSize(note.fontSize || null);
  }, [note.md]);

  // Mark the note as opened so the "last opened" timestamp updates.
  const markOpened = useCallback(() => {
    if (!note.openedAt) {
      saveNote(note.id, note.md, { openedAt: new Date().toISOString() });
    }
  }, [note, saveNote]);

  const save = (nextMarkdown) => {
    const text = (
      typeof nextMarkdown === "string" ? nextMarkdown : draft
    ).trim();
    if (!text) return;
    setDraft(text);
    saveNote(
      note.id,
      text,
      { color: colorKey || undefined, fontSize: fontSize || undefined },
    );
    setEditing(false);
  };

  const cancel = () => {
    if (!note.md) {
      deleteNote(note.id);
      return;
    }
    setDraft(note.md);
    setColorKey(note.color || null);
    setFontSize(note.fontSize || null);
    setEditing(false);
  };

  const statusText =
    status === "saving"
      ? "Saving…"
      : status === "loading"
      ? "Loading…"
      : status === "synced"
      ? "Synced to your account"
      : status === "full"
      ? "Too large to sync"
      : "Saved on this device";

  const openedLabel = note.openedAt
    ? new Date(note.openedAt).toLocaleString(undefined, {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : null;

  return (
    <article
      data-note-ui="true"
      data-note-card="true"
      className="ec-note-card group relative my-2 w-full max-w-2xl rounded-sm border border-amber-200/90 bg-[#fff8cf] px-4 pb-4 pt-4 text-amber-950 shadow-[0_2px_7px_rgba(120,90,20,0.08)] dark:border-amber-800/70 dark:bg-amber-950/35 dark:text-amber-100"
    >
      <span aria-hidden="true" className="pointer-events-none absolute -top-1.5 left-1/2 h-3 w-14 -translate-x-1/2 rotate-[-2deg] bg-amber-200/70 shadow-sm dark:bg-amber-700/30" />
      <header className="mb-2 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-amber-800/75 dark:text-amber-300/75">
          <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <path d="M4 2.75h8l4 4v10.5H4z" strokeLinejoin="round" />
            <path d="M12 2.75v4h4M7 10h6M7 13h6" strokeLinecap="round" />
          </svg>
          My note
        </div>
        <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
          {!editing && (
            <>
              <button type="button" onClick={() => setEditing(true)} title="Edit note" aria-label="Edit note" className="rounded-md px-2 py-1 text-xs text-amber-900/70 hover:bg-amber-200/70 hover:text-amber-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600 dark:text-amber-200 dark:hover:bg-amber-900/60">Edit</button>
              <button type="button" onClick={() => deleteNote(note.id)} title="Delete note" aria-label="Delete note" className="rounded-md px-2 py-1 text-xs text-amber-900/60 hover:bg-rose-200/70 hover:text-rose-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 dark:text-amber-300 dark:hover:bg-rose-950/60">Delete</button>
            </>
          )}
        </div>
      </header>

      {editing ? (
        <>
          <NoteEditor
            initialMarkdown={draft || note.md || ""}
            onChange={setDraft}
            onSave={save}
            onCancel={cancel}
          />
          <div className="mt-3 flex items-center justify-end gap-2">
            <button type="button" onClick={cancel} className="rounded-md px-3 py-1.5 text-xs font-medium text-amber-900/70 hover:bg-amber-200/70 dark:text-amber-200/70 dark:hover:bg-amber-900/50">Cancel</button>
            <button type="button" onClick={() => save()} disabled={!draft.trim()} className="rounded-md bg-amber-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-900 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-amber-200 dark:text-amber-950 dark:hover:bg-amber-100">Save</button>
          </div>
          <div className="mt-2 text-[10px] text-amber-800/60 dark:text-amber-300/60">{statusText}</div>
        </>
      ) : (
        <div className="text-sm leading-6">
          <NoteBody fontSize={fontSize || note.fontSize}>{draft || note.md}</NoteBody>
          {openedLabel && <p className="mt-2 text-[10px] text-amber-800/50 dark:text-amber-300/50">Last opened {openedLabel}</p>}
        </div>
      )}
    </article>
  );
}

function NoteSlot({ anchor }) {
  const { notes } = useContext(NotesContext);
  const list = useMemo(
    () => notes.filter((note) => note.anchor === anchor),
    [notes, anchor]
  );
  if (list.length === 0) return null;
  return (
    <div data-note-ui="true" className="relative z-10 my-3 space-y-2.5">
      {list.map((note) => (
        <NoteCard key={note.id} note={note} />
      ))}
    </div>
  );
}

const blockWithNotes = (
  Tag,
  className,
  { noteInside = false, hideLeading = false } = {}
) => {
  const Block = ({ children, node }) => {
    const anchor = anchorFor(node);
    const slot = anchor ? <NoteSlot anchor={anchor} /> : null;
    const hidden = hideLeading && isLeadingDuplicate(node, Tag);
    const blockProps = {
      className,
      "data-note-anchor": anchor || undefined,
      ...(hidden ? { hidden: true, "aria-hidden": "true" } : {}),
    };
    if (noteInside) {
      return (
        <Tag {...blockProps}>
          {children}
          {slot}
        </Tag>
      );
    }
    return (
      <>
        <Tag {...blockProps}>{children}</Tag>
        {slot}
      </>
    );
  };
  Block.displayName = `Block(${Tag})`;
  return Block;
};

// Anchors are on real blocks only. Parent/child pairs that would share the
// exact same source position (ul/li, table/tr) are avoided so a note can never
// be rendered in two places.
const preWithNotes = ({ children, node }) => {
  const anchor = anchorFor(node);
  return (
    <>
      <CodeBlock data-note-anchor={anchor || undefined}>{children}</CodeBlock>
      {anchor ? <NoteSlot anchor={anchor} /> : null}
    </>
  );
};

const ARTICLE_BLOCKS = {
  h1: blockWithNotes(
    "h1",
    "mt-8 mb-3 text-3xl font-bold text-slate-900 dark:text-white",
    { hideLeading: true }
  ),
  h2: blockWithNotes(
    "h2",
    "mt-7 mb-3 text-2xl font-bold text-slate-900 dark:text-white"
  ),
  h3: blockWithNotes(
    "h3",
    "mt-6 mb-2 text-xl font-semibold text-slate-900 dark:text-white"
  ),
  h4: blockWithNotes(
    "h4",
    "mt-5 mb-2 text-lg font-semibold text-slate-900 dark:text-white"
  ),
  h5: blockWithNotes(
    "h5",
    "mt-4 mb-2 text-base font-semibold text-slate-900 dark:text-white"
  ),
  h6: blockWithNotes(
    "h6",
    "mt-3 mb-1.5 text-sm font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-300"
  ),
  p: blockWithNotes("p", "my-3 break-words whitespace-normal", {
    hideLeading: true,
  }),
  ul: blockWithNotes("ul", "my-3 list-disc space-y-1 pl-6"),
  ol: blockWithNotes("ol", "my-3 list-decimal space-y-1 pl-6"),
  li: ({ children }) => (
    <li className="break-words whitespace-normal pl-1">{children}</li>
  ),
  blockquote: blockWithNotes(
    "blockquote",
    "my-4 border-l-4 border-emerald-500 bg-emerald-50/60 px-4 py-2 italic text-slate-700 dark:bg-slate-800/60 dark:text-slate-300"
  ),
  pre: preWithNotes,
};

// ---------------------------------------------------------------------------
// HTML articles (authored in the TipTap visual editor)
// ---------------------------------------------------------------------------

const HTML_BLOCK_CLS = {
  p: "my-3 break-words whitespace-normal",
  h1: "mt-8 mb-3 text-3xl font-bold text-slate-900 dark:text-white",
  h2: "mt-7 mb-3 text-2xl font-bold text-slate-900 dark:text-white",
  h3: "mt-6 mb-2 text-xl font-semibold text-slate-900 dark:text-white",
  h4: "mt-5 mb-2 text-lg font-semibold text-slate-900 dark:text-white",
  h5: "mt-4 mb-2 text-base font-semibold text-slate-900 dark:text-white",
  h6: "mt-3 mb-1.5 text-sm font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-300",
  ul: "my-3 list-disc space-y-1 pl-6",
  ol: "my-3 list-decimal space-y-1 pl-6",
  blockquote:
    "my-4 border-l-4 border-emerald-500 bg-emerald-50/60 px-4 py-2 italic text-slate-700 dark:bg-slate-800/60 dark:text-slate-300",
  pre: "my-4 overflow-x-auto whitespace-pre-wrap break-words rounded-lg border border-slate-200 bg-slate-100 p-4 font-mono text-sm text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100",
};

const HTML_TOP_BLOCKS = new Set([
  "P", "H1", "H2", "H3", "H4", "H5", "H6", "UL", "OL", "BLOCKQUOTE", "PRE",
  "TABLE", "HR", "IMG", "SVG",
]);

const resolveHtmlImg = (src, images) => {
  const match = /^image:(\d+)$/.exec(src || "");
  return match && images[Number(match[1])] ? images[Number(match[1])] : src;
};

const SVG_BLOCK_RE = /<svg\b[\s\S]*?<\/svg>/gi;
const INLINE_SVG_PREFIX = "eatcode-svg-inline:";

function markdownSvgToImages(md) {
  const source = String(md || "");
  if (!source.includes("<svg")) return source;
  // ReactMarkdown does not render raw HTML by default. Replace SVG blocks with
  // an internal image token; the img renderer turns that token into sanitized
  // inline SVG DOM (not an <img src="data:image/svg+xml">).
  const parts = source.split(/(```[\s\S]*?```)/g);
  return parts
    .map((part, index) => {
      if (index % 2 === 1) return part;
      return part.replace(SVG_BLOCK_RE, (match) => {
        const encoded = btoa(unescape(encodeURIComponent(match)));
        return `\n\n![svg diagram](${INLINE_SVG_PREFIX}${encoded})\n\n`;
      });
    })
    .join("");
}

function decodeInlineSvgToken(src) {
  try {
    const encoded = String(src || "").slice(INLINE_SVG_PREFIX.length);
    const binary = atob(encoded);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  } catch {
    return "";
  }
}

// lowlight returns a hast tree of token spans; render it as React spans
// carrying the hljs-* classes the theme CSS colours.
function tokensToReact(node) {
  if (!node) return null;
  if (node.type === "text") return node.value;
  const children = (node.children || []).map((child, i) => {
    const converted = tokensToReact(child);
    return converted == null ? null : (
      <React.Fragment key={i}>{converted}</React.Fragment>
    );
  });
  if (node.type === "element") {
    const cls = node.properties?.className?.join(" ") || undefined;
    return <span className={cls}>{children}</span>;
  }
  return <>{children}</>;
}

function looksLikeSvgMarkup(text) {
  const t = String(text || "").trim();
  return /^<svg[\s>]/i.test(t) && /<\/svg>\s*$/i.test(t);
}

function inlineSvgFromMarkup(markup, key, alt = "SVG diagram") {
  const clean = sanitizeSvgMarkup(markup);
  if (!clean) return null;
  return (
    <div
      key={key}
      role="img"
      aria-label={alt}
      className="my-4 max-w-full overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800 [&>svg]:mx-auto [&>svg]:block [&>svg]:h-auto [&>svg]:max-w-full"
      dangerouslySetInnerHTML={{ __html: clean }}
    />
  );
}

// Some HTML articles still contain the Markdown colour markers (for example
// ++orange:870++). Convert those text nodes into the same <span class="ink-.">
// / <mark class="hl-."> output the Markdown renderer produces.
function renderColorText(value) {
  const parts = splitColorTokens(value);
  if (!parts) return value;
  return parts.map((part, index) => {
    if (part.kind === "mark") {
      return (
        <mark key={index} className={`hl-${part.color}`}>
          {part.value}
        </mark>
      );
    }
    if (part.kind === "ink") {
      return (
        <span key={index} className={`ink-${part.color}`}>
          {part.value}
        </span>
      );
    }
    return part.value;
  });
}

function convertHtmlNode(node, images, inPre, inCode = false) {
  if (node.nodeType === 3) {
    return inPre || inCode ? node.nodeValue : renderColorText(node.nodeValue);
  }
  if (node.nodeType !== 1) return null;
  // SVG elements parsed from HTML are in the SVG namespace and expose a
  // lowercase tagName ("svg"), unlike ordinary HTML elements ("DIV").
  // Normalize once so the SVG case below is actually reached.
  const tag = String(node.tagName || "").toUpperCase();
  const kids = (childInPre = inPre, childInCode = inCode) =>
    Array.from(node.childNodes).map((child, i) => {
      const converted = convertHtmlNode(
        child,
        images,
        childInPre,
        childInCode
      );
      return converted == null ? null : (
        <React.Fragment key={i}>{converted}</React.Fragment>
      );
    });

  switch (tag) {
    case "BR":
      return <br />;
    case "STRONG":
    case "B":
      return (
        <strong className="font-semibold text-slate-900 dark:text-white">
          {kids()}
        </strong>
      );
    case "EM":
    case "I":
      return <em className="italic">{kids()}</em>;
    case "U":
      return <u>{kids()}</u>;
    case "S":
      return <s>{kids()}</s>;
    case "CODE": {
      if (!inPre) {
        return (
          <code className="rounded bg-slate-100 px-1.5 py-0.5 font-code text-[1em] text-emerald-800 dark:bg-slate-800 dark:text-emerald-300">
            {kids(false, true)}
          </code>
        );
      }
      const lang = /language-([\w-]+)/.exec(
        node.getAttribute("class") || ""
      )?.[1];
      const text = node.textContent || "";
      try {
        const result =
          lang && highlighter.registered?.(lang)
            ? highlighter.highlight(lang, text)
            : highlighter.highlightAuto(text);
        return (
          <code className="font-code text-[0.9375rem] leading-7 text-slate-100">
            {tokensToReact(result)}
          </code>
        );
      } catch {
        return (
          <code className="font-code text-[0.9375rem] leading-7 text-slate-100">
            {kids()}
          </code>
        );
      }
    }
    case "A":
      return (
        <a
          href={node.getAttribute("href") || undefined}
          target="_blank"
          rel="noopener noreferrer"
          className="text-emerald-700 underline decoration-emerald-300 underline-offset-2 hover:text-emerald-600 dark:text-emerald-400 dark:decoration-emerald-700"
        >
          {kids()}
        </a>
      );
    case "SPAN":
    case "MARK": {
      const style = {};
      if (node.style?.color) style.color = node.style.color;
      if (node.style?.backgroundColor)
        style.backgroundColor = node.style.backgroundColor;
      const cls = node.getAttribute("class") || undefined;
      const Tag = tag === "MARK" ? "mark" : "span";
      return (
        <Tag
          className={cls}
          style={Object.keys(style).length > 0 ? style : undefined}
        >
          {kids()}
        </Tag>
      );
    }
    case "IMG": {
      const attrWidth = (node.getAttribute("width") || "").trim();
      const styleWidth = (node.style?.width || "").trim();
      const width = /^\d{1,5}$/.test(attrWidth)
        ? Number(attrWidth)
        : /^\d{1,5}px$/i.test(styleWidth)
          ? Math.round(parseFloat(styleWidth))
          : 0;
      return (
        <img
          src={resolveHtmlImg(node.getAttribute("src"), images)}
          alt={node.getAttribute("alt") || "diagram"}
          loading="lazy"
          style={width > 0 ? { width: `${width}px` } : undefined}
          className="my-4 max-w-full max-h-[60vh] w-auto h-auto rounded-lg border border-slate-200 dark:border-slate-800"
        />
      );
    }
    case "SVG":
      return inlineSvgFromMarkup(
        node.outerHTML || "",
        undefined,
        node.getAttribute("aria-label") || "SVG diagram"
      );
    case "HR":
      return <hr className="my-6 border-slate-200 dark:border-slate-800" />;
    case "H1":
    case "H2":
    case "H3":
    case "H4":
    case "H5":
    case "H6":
      return React.createElement(
        tag.toLowerCase(),
        { className: HTML_BLOCK_CLS[tag.toLowerCase()] || HTML_BLOCK_CLS.h4 },
        kids()
      );
    case "P": {
      const text = (node.textContent || "").trim();
      if (looksLikeSvgMarkup(text)) {
        const svgImg = inlineSvgFromMarkup(text);
        if (svgImg) return svgImg;
      }
      return <p className={HTML_BLOCK_CLS.p}>{kids()}</p>;
    }
    case "UL":
    case "OL":
      return React.createElement(
        tag.toLowerCase(),
        { className: HTML_BLOCK_CLS[tag.toLowerCase()] },
        kids()
      );
    case "LI":
      return (
        <li className="break-words whitespace-normal pl-1">{kids()}</li>
      );
    case "BLOCKQUOTE":
      return (
        <blockquote className={HTML_BLOCK_CLS.blockquote}>{kids()}</blockquote>
      );
    case "PRE":
      return <CodeBlock>{kids(true, true)}</CodeBlock>;
    case "TABLE":
      return (
        <div className="my-4 overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
          <table className="w-full text-left text-sm">{kids()}</table>
        </div>
      );
    case "THEAD":
    case "TBODY":
    case "TR":
      return React.createElement(tag.toLowerCase(), null, kids());
    case "TH":
      return (
        <th className="border-b border-slate-300 px-3 py-2 font-semibold text-slate-900 dark:border-slate-700 dark:text-white">
          {kids()}
        </th>
      );
    case "TD":
      return (
        <td className="border-b border-slate-200 px-3 py-2 align-top dark:border-slate-800">
          {kids()}
        </td>
      );
    default:
      return <>{kids()}</>;
  }
}

// Converts stored HTML into the same styled React tree (and note anchoring)
// the Markdown path produces. Anchors are block indices ("b0", "b1", …) in
// document order; notes saved against Markdown line:col anchors only appear
// as orphans, which the component renders at the top rather than hiding.
function buildHtmlTree(html, images) {
  const anchors = new Set();
  const out = [];
  let idx = 0;
  const doc = new DOMParser().parseFromString(html, "text/html");

  const pushBlock = (node, target = out, hidden = false) => {
    const anchor = `b${idx++}`;
    anchors.add(anchor);
    const converted = convertHtmlNode(node, images, false);
    target.push(
      React.isValidElement(converted)
        ? React.cloneElement(converted, {
            key: `blk-${anchor}`,
            "data-note-anchor": anchor,
            ...(hidden ? { hidden: true, "aria-hidden": "true" } : {}),
          })
        : converted
    );
    target.push(<NoteSlot key={`slot-${anchor}`} anchor={anchor} />);
  };

  let leadingBlocks = 0;

  const walkTop = (node, target = out) => {
    const children = Array.from(node.childNodes);
    for (let i = 0; i < children.length; i += 1) {
      const child = children[i];
      if (child.nodeType === 3) {
        if ((child.nodeValue || "").trim()) target.push(child.nodeValue);
        continue;
      }
      if (child.nodeType !== 1) continue;

      const childTag = String(child.tagName || "").toUpperCase();
      if (HTML_TOP_BLOCKS.has(childTag)) {
        const order = leadingBlocks++;
        const duplicateTitle = order === 0 && childTag === "H1";
        const duplicatePhase =
          order === 1 &&
          childTag === "P" &&
          PHASE_META_RE.test((child.textContent || "").trim());
        pushBlock(child, target, duplicateTitle || duplicatePhase);
      } else {
        walkTop(child, target);
      }
    }
  };

  walkTop(doc.body);
  return { tree: <>{out}</>, anchors };
}

const noteText = (element) => {
  if (!element) return "";
  const clone = element.cloneNode(true);
  clone.querySelectorAll("[data-note-ui]").forEach((node) => node.remove());
  return (clone.textContent || "").replace(/\s+/g, " ").trim().slice(0, 90);
};

// Shared markdown renderer. Selecting text pops up a colour palette; right
// clicking a block adds a standalone note that renders inline as markdown.
const MarkdownContent = ({
  content,
  images = [],
  className = "",
  storageKey,
  onHeadings,
  onEditArticle,
}) => {
  const contentRef = useRef(null);
  const wrapRef = useRef(null);
  const popoverRef = useRef(null);
  const menuRef = useRef(null);
  const selectionTimer = useRef(null);

  const [highlights, setHighlights] = useSyncedAnnotation(
    "highlight",
    storageKey || "",
    {}
  );
  const highlightsRef = useRef(highlights);
  highlightsRef.current = highlights;

  // Persistent selected-text formatting (bold / italic / size), stored as the
  // same kind of character ranges as highlights.
  const [formats, setFormats] = useSyncedAnnotation(
    "format",
    storageKey || "",
    []
  );
  const formatList = useMemo(() => normalizeFormats(formats), [formats]);
  const formatsRef = useRef(formatList);
  formatsRef.current = formatList;
  const appliedFormatsRef = useRef({ sig: "", content: null });

  const [notes, setNotes, notesStatus] = useSyncedAnnotation(
    "notes",
    storageKey || "",
    []
  );
  const noteList = useMemo(() => normalizeNotes(notes), [notes]);

  // One-time migration: anchor legacy (panel-era) notes to the first block of
  // the article so they stay visible inline now.
  const migratedRef = useRef("");
  useEffect(() => {
    if (!noteList.some((note) => !note.anchor)) return;
    const sig = `${storageKey || ""}|${noteList.map((n) => n.id).join(",")}`;
    if (migratedRef.current === sig) return;
    const first = contentRef.current?.querySelector?.("[data-note-anchor]");
    const anchor = first?.getAttribute("data-note-anchor");
    if (!anchor) return;
    migratedRef.current = sig;
    setNotes((previous) =>
      normalizeNotes(previous).map((note) =>
        note.anchor ? note : { ...note, anchor }
      )
    );
  }, [noteList, setNotes, storageKey]);

  // Build the TOC after the rendered DOM is ready, and keep it in sync
  // if markdown/HTML rendering inserts or changes headings asynchronously.
  useEffect(() => {
    if (!onHeadings) return undefined;
    const root = contentRef.current;
    if (!root) {
      onHeadings([]);
      return undefined;
    }
    let frame = 0;
    const report = () => {
      const used = new Set();
      const headings = [];
      root.querySelectorAll("h1, h2, h3, h4").forEach((node) => {
        if (node.closest("[data-note-ui]")) return;
        const text = (node.textContent || "").replace(/\\s+/g, " ").trim();
        if (!text) return;
        const base = headingSlug(text);
        let id = base;
        let suffix = 2;
        while (used.has(id)) id = `${base}-${suffix++}`;
        used.add(id);
        if (node.id !== id) node.id = id;
        headings.push({ id, text, level: Number(node.tagName.slice(1)) });
      });
      onHeadings(headings);
    };
    const scheduleReport = () => {
      if (frame) window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(report);
    };
    scheduleReport();
    const observer = new MutationObserver(scheduleReport);
    observer.observe(root, { childList: true, subtree: true, characterData: true });
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [content, onHeadings]);

  const [popover, setPopover] = useState(null);
  const [menu, setMenu] = useState(null);
  const menuOpenRef = useRef(false);
  const [activeColor, setActiveColor] = useState("yellow");
  const [articleFontScale, setArticleFontScale] = useState("md");
  const supported = supportsHighlights();

  // Apply + persist the format list, then keep the selection so Bold, Italic
  // and the size presets can be chained.
  const commitFormats = (next) => {
    const normalized = normalizeFormats(next);
    applyFormatsToDom(contentRef.current, normalized);
    appliedFormatsRef.current = {
      sig: JSON.stringify(normalized),
      content,
    };
    formatsRef.current = normalized;
    setFormats(normalized);
    return normalized;
  };

  const restoreFormatSelection = (start, end) => {
    const range = rangeFromOffsets(contentRef.current, start, end);
    const selection = window.getSelection();
    if (!range || !selection) return;
    selection.removeAllRanges();
    selection.addRange(range);
  };

  // Toggle bold/italic on the current article-body selection.
  const formatArticleSelection = (tag) => {
    const prop = tag === "em" ? "italic" : "bold";
    const root = contentRef.current;
    if (!root) return;
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0 || selection.isCollapsed)
      return;
    const range = selection.getRangeAt(0);
    if (!root.contains(range.commonAncestorContainer)) return;
    const offsets = offsetsFromRange(root, range);
    if (!offsets) return;
    const list = formatsRef.current;
    const covered = list.some(
      (entry) =>
        entry.prop === prop &&
        entry.start <= offsets.start &&
        entry.end >= offsets.end
    );
    const next = list.filter(
      (entry) =>
        entry.prop !== prop ||
        !(offsets.start < entry.end && offsets.end > entry.start)
    );
    if (!covered) next.push({ ...offsets, prop });
    commitFormats(next);
    restoreFormatSelection(offsets.start, offsets.end);
  };

  // Resize only the selected text, persisted with the format annotation.
  const applyArticleFontScale = (preset) => {
    const root = contentRef.current;
    if (!root) return;
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0 || selection.isCollapsed)
      return;
    const range = selection.getRangeAt(0);
    if (!root.contains(range.commonAncestorContainer)) return;
    const offsets = offsetsFromRange(root, range);
    if (!offsets) return;
    const list = formatsRef.current;
    const covered = list.some(
      (entry) =>
        entry.prop === "size" &&
        entry.value === preset.key &&
        entry.start <= offsets.start &&
        entry.end >= offsets.end
    );
    const next = list.filter(
      (entry) =>
        entry.prop !== "size" ||
        !(offsets.start < entry.end && offsets.end > entry.start)
    );
    if (!covered) next.push({ ...offsets, prop: "size", value: preset.key });
    commitFormats(next);
    setArticleFontScale(covered ? "md" : preset.key);
    restoreFormatSelection(offsets.start, offsets.end);
  };

  // Remove every saved format (bold / italic / size) touching the selection.
  // Useful when an annotation was saved against older article text and now sits
  // on the wrong words.
  const clearArticleFormatting = () => {
    const root = contentRef.current;
    if (!root) return;
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0 || selection.isCollapsed)
      return;
    const range = selection.getRangeAt(0);
    if (!root.contains(range.commonAncestorContainer)) return;
    const offsets = offsetsFromRange(root, range);
    if (!offsets) return;
    const list = formatsRef.current;
    const next = list.filter(
      (entry) => !(offsets.start < entry.end && offsets.end > entry.start)
    );
    if (next.length === list.length) return;
    commitFormats(next);
    setArticleFontScale("md");
    restoreFormatSelection(offsets.start, offsets.end);
    toast("Formatting cleared from the selection", {
      actionLabel: "Undo",
      onAction: () => commitFormats(list),
    });
  };

  const saveNote = useCallback(
    (id, md, opts = {}) => {
      const now = new Date().toISOString();
      setNotes((previous) =>
        normalizeNotes(previous).map((note) =>
          note.id === id
            ? {
                ...note,
                md,
                updatedAt: now,
                ...(opts.openedAt ? { openedAt: opts.openedAt } : {}),
                ...(opts.color !== undefined ? { color: opts.color } : {}),
                ...(opts.fontSize !== undefined ? { fontSize: opts.fontSize } : {}),
              }
            : note
        )
      );
    },
    [setNotes]
  );

  const deleteNote = useCallback(
    (id) => {
      setNotes((previous) =>
        normalizeNotes(previous).filter((note) => note.id !== id)
      );
    },
    [setNotes]
  );

  const notesStatusLabel = annotationStatusLabel(notesStatus);
  const notesApi = useMemo(
    () => ({
      notes: noteList,
      status: notesStatus,
      statusLabel: notesStatusLabel,
      saveNote,
      deleteNote,
    }),
    [noteList, notesStatus, notesStatusLabel, saveNote, deleteNote]
  );

  // Stable component map: re-rendering with new function identities would
  // remount the markdown and detach the ranges backing the highlights.
  const components = useMemo(
    () => ({
      ...ARTICLE_BLOCKS,
      strong: ({ children }) => (
        <strong className="font-semibold text-slate-900 dark:text-white">
          {children}
        </strong>
      ),
      a: ({ href, children }) => (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="text-emerald-700 underline decoration-emerald-300 underline-offset-2 hover:text-emerald-600 dark:text-emerald-400 dark:decoration-emerald-700"
        >
          {children}
        </a>
      ),
      code: ({ className: codeClass, children }) => {
        const isBlock = /language-|hljs/.test(codeClass || "");
        return (
          <code
            className={
              isBlock
                ? `${codeClass || ""} font-code text-[0.9375rem] leading-7 text-slate-100`
                : "rounded bg-slate-100 px-1.5 py-0.5 font-code text-[1em] text-emerald-800 dark:bg-slate-800 dark:text-emerald-300"
            }
          >
            {children}
          </code>
        );
      },
      table: ({ children, node }) => {
        const anchor = anchorFor(node);
        return (
          <>
            <div
              data-note-anchor={anchor || undefined}
              className="my-4 overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800"
            >
              <table className="w-full text-left text-sm">{children}</table>
            </div>
            {anchor && <NoteSlot anchor={anchor} />}
          </>
        );
      },
      th: ({ children }) => (
        <th className="border-b border-slate-300 px-3 py-2 font-semibold text-slate-900 dark:border-slate-700 dark:text-white">
          {children}
        </th>
      ),
      td: ({ children }) => (
        <td className="border-b border-slate-200 px-3 py-2 align-top dark:border-slate-800">
          {children}
        </td>
      ),
      img: ({ src, alt, title }) => {
        if (String(src || "").startsWith(INLINE_SVG_PREFIX)) {
          return inlineSvgFromMarkup(
            decodeInlineSvgToken(src),
            undefined,
            alt || "SVG diagram"
          );
        }
        const match = /^image:(\d+)$/.exec(src || "");
        const resolved =
          match && images[Number(match[1])] ? images[Number(match[1])] : src;
        // Markdown has no width syntax, so resized note/article images store
        // the pixel width in the link title as `w=320`.
        const size = /^w=(\d{2,5})$/i.exec((title || "").trim());
        return (
          <img
            src={resolved}
            alt={alt || "diagram"}
            loading="lazy"
            style={size ? { width: `${Number(size[1])}px` } : undefined}
            className="my-4 max-w-full max-h-[60vh] w-auto h-auto rounded-lg border border-slate-200 dark:border-slate-800"
          />
        );
      },
    }),
    [images]
  );

  const htmlContent = useMemo(() => getHtmlContent(content), [content]);

  const htmlData = useMemo(
    () =>
      htmlContent && typeof DOMParser !== "undefined"
        ? buildHtmlTree(htmlContent, images)
        : null,
    [htmlContent, images]
  );

  const rendered = useMemo(() => {
    if (htmlData) return htmlData.tree;
    return (
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkColorText]}
        rehypePlugins={[[rehypeHighlight, { detect: false, languages: common }]]}
        urlTransform={(url) => url}
        components={components}
      >
        {markdownSvgToImages(content)}
      </ReactMarkdown>
    );
  }, [components, content, htmlData]);

  // Notes anchored to Markdown source positions have no block to attach to in
  // an HTML article (e.g. after the article was converted in the editor).
  // Show them at the top instead of silently hiding the reader's notes.
  const orphanNotes = htmlData
    ? noteList.filter((note) => note.anchor && !htmlData.anchors.has(note.anchor))
    : [];

  // Any change to the rendered article (images loading, video toggling) can
  // replace the text nodes a highlight range points at, so repaint.
  useEffect(() => {
    if (!supported) return undefined;
    const root = contentRef.current;
    if (!root) return undefined;
    let frame = 0;
    const observer = new MutationObserver(() => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        paintHighlights(root, highlightsRef.current);
      });
    });
    observer.observe(root, {
      childList: true,
      subtree: true,
      characterData: true,
    });
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [supported, content]);

  useEffect(() => {
    const root = contentRef.current;
    if (!root) return;
    const sig = JSON.stringify(formatList);
    const applied = appliedFormatsRef.current;
    // React can rebuild the article DOM (new images, new content object) and
    // drop our wrappers while the annotation list itself is unchanged, so also
    // check that the wrappers are still in place.
    const intact = !formatList.length || Boolean(root.querySelector("[data-format]"));
    if (applied.sig === sig && applied.content === content && intact) return;
    applyFormatsToDom(root, formatList);
    appliedFormatsRef.current = { sig, content };
  }, [formatList, content, htmlData]);

  useEffect(() => {
    const root = contentRef.current;
    if (!root) return;
    paintHighlights(root, highlights);
  }, [highlights, content, notes]);

  useEffect(() => {
    const root = contentRef.current;
    if (!root) return undefined;
    const repaint = () => paintHighlights(root, highlightsRef.current);
    let observer;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(repaint);
      observer.observe(root);
    }
    window.addEventListener("resize", repaint);
    document.fonts?.ready.then(repaint);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", repaint);
    };
  }, [content]);

  useEffect(() => () => clearHighlightLayers(), []);

  const showForSelection = useCallback(() => {
    if (!supported) return;
    // Don't show the highlight toolbar while the right-click/long-press menu is open.
    if (menuOpenRef.current) return;
    const root = contentRef.current;
    const selection = window.getSelection();
    if (!root || !selection || selection.rangeCount === 0 || selection.isCollapsed) {
      setPopover(null);
      return;
    }
    const anchorNode = selection.anchorNode;
    const anchorElement =
      anchorNode?.nodeType === 1 ? anchorNode : anchorNode?.parentElement;
    if (anchorElement?.closest?.("[data-note-ui]")) {
      setPopover(null);
      return;
    }
    const range = selection.getRangeAt(0);
    const offsets = offsetsFromRange(root, range);
    const selectedText = range.toString();
    if (!offsets) {
      setPopover(null);
      return;
    }
    const rect = range.getBoundingClientRect();
    if (!rect || (rect.width === 0 && rect.height === 0)) {
      setPopover(null);
      return;
    }
    const existing = findEntryContaining(
      highlightsRef.current,
      offsets.start,
      offsets.end,
      selectedText
    );
    const sizeEntry = formatsRef.current.find(
      (entry) =>
        entry.prop === "size" &&
        entry.start <= offsets.start &&
        entry.end >= offsets.end
    );
    setArticleFontScale(sizeEntry?.value || "md");
    setPopover({
      start: offsets.start,
      end: offsets.end,
      color: existing?.color || activeColor,
      centerX: rect.left + rect.width / 2,
      anchorTop: rect.top,
      anchorBottom: rect.bottom,
    });
  }, [supported, activeColor]);

  useEffect(() => {
    if (!supported) return undefined;

    const onSelectionChange = () => {
      if (selectionTimer.current) clearTimeout(selectionTimer.current);
      selectionTimer.current = setTimeout(showForSelection, 160);
    };
    // Keep the toolbar open while the reader scrolls. Recalculate its fixed
    // position from the live selection instead of dismissing it.
    const repositionPalette = (event) => {
      if (popoverRef.current?.contains(event.target)) return;
      showForSelection();
    };
    const onKeyDown = (event) => {
      if (event.key === "Escape") setPopover(null);
    };

    document.addEventListener("selectionchange", onSelectionChange);
    window.addEventListener("scroll", repositionPalette, true);
    window.addEventListener("keydown", onKeyDown);

    return () => {
      if (selectionTimer.current) clearTimeout(selectionTimer.current);
      document.removeEventListener("selectionchange", onSelectionChange);
      window.removeEventListener("scroll", repositionPalette, true);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [showForSelection, supported]);

  useEffect(() => {
    if (!popover) return undefined;
    const onPointerDown = (event) => {
      if (popoverRef.current?.contains(event.target)) return;
      setPopover(null);
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    return () => document.removeEventListener("pointerdown", onPointerDown, true);
  }, [popover]);

  useEffect(() => {
    if (!menu) return undefined;
    const close = () => {
      menuOpenRef.current = false;
      setMenu(null);
    };
    const onPointerDown = (event) => {
      if (menuRef.current?.contains(event.target)) return;
      close();
    };
    const onKeyDown = (event) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [menu]);

  const applyColor = (color) => {
    if (!popover) return;
    const { start, end } = popover;
    const root = contentRef.current;
    const selection = window.getSelection();
    const range = selection && selection.rangeCount > 0 ? selection.getRangeAt(0) : null;
    const selectedText = range ? range.toString() : "";
    setHighlights((previous) => {
      const base = previous || {};
      if (color === "eraser") return withoutOverlap(base, start, end);
      return addRange(base, color, start, end, selectedText);
    });
    if (color !== "eraser") setActiveColor(color);
    window.getSelection()?.removeAllRanges();
    setPopover(null);
  };

  const onContentClick = (event) => {
    if (!supported) return;
    if (event.target.closest?.("[data-note-ui]")) return;
    const selection = window.getSelection();
    if (selection && !selection.isCollapsed) return;
    const root = contentRef.current;
    if (!root) return;
    const offset = textOffsetAt(root, event.clientX, event.clientY);
    if (offset == null) return;
    const entry = findEntryAt(highlightsRef.current, offset);
    if (!entry) return;
    const range = rangeFromOffsets(root, entry.start, entry.end);
    const rect = range?.getBoundingClientRect();
    if (!rect) return;
    setPopover({
      start: entry.start,
      end: entry.end,
      color: entry.color,
      centerX: rect.left + rect.width / 2,
      anchorTop: rect.top,
      anchorBottom: rect.bottom,
    });
  };

  const anchorAt = (event) => {
    const root = contentRef.current;
    if (!root) return null;
    const direct = event.target.closest?.("[data-note-anchor]");
    if (direct && root.contains(direct)) {
      return { anchor: direct.getAttribute("data-note-anchor"), element: direct };
    }
    const blocks = Array.from(
      root.querySelectorAll("[data-note-anchor]")
    ).filter((element) => element.getClientRects().length > 0);
    let candidate = null;
    for (const block of blocks) {
      if (block.getBoundingClientRect().top <= event.clientY) candidate = block;
      else break;
    }
    if (!candidate) candidate = blocks[0] || null;
    if (!candidate) return null;
    return { anchor: candidate.getAttribute("data-note-anchor"), element: candidate };
  };

  const onContextMenu = (event) => {
    const root = contentRef.current;
    if (!root || !root.contains(event.target)) return;
    if (
      event.target.closest?.(
        "a, img, input, textarea, select, button, [data-note-ui]"
      )
    ) {
      return;
    }
    const found = anchorAt(event);
    if (!found?.anchor) return;

    event.preventDefault();
    setPopover(null);
    const width = 260;
    // Two rows (edit + note) for admins, one for readers.
    const height = onEditArticle ? 116 : 58;
    menuOpenRef.current = true;
    const isMobile = window.innerWidth < 640;
    const yOffset = isMobile ? 40 : 20; // keep clear of finger/selection and highlight bar
    setMenu({
      x: Math.max(8, Math.min(event.clientX, window.innerWidth - width - 8)),
      y: Math.max(8, Math.min(event.clientY + yOffset, window.innerHeight - height - 8)),
      anchor: found.anchor,
      snippet: noteText(found.element),
    });
  };

  const addNote = () => {
    if (!menu) return;
    const now = new Date().toISOString();
    const note = {
      id: makeId(),
      anchor: menu.anchor,
      md: "",
      createdAt: now,
      updatedAt: now,
    };
    setNotes((previous) => [...normalizeNotes(previous), note]);
    menuOpenRef.current = false;
    setMenu(null);
  };

  if (!content) return null;

  const isMobileViewport =
    typeof window !== "undefined" ? window.innerWidth < 640 : false;
  const paletteGap = isMobileViewport ? 18 : 12;
  const paletteHeight = isMobileViewport ? 96 : 56;
  const paletteTop = popover
    ? Math.min(
        popover.anchorTop > 90
          ? popover.anchorTop - (paletteHeight + paletteGap)
          : popover.anchorBottom + paletteGap,
        window.innerHeight - (paletteHeight + 8)
      )
    : 0;

  return (
    <NotesContext.Provider value={notesApi}>
      <div ref={wrapRef} className="relative">
        <div
          ref={contentRef}
          onMouseUp={(event) => {
            if (event.button === 0) showForSelection();
          }}
          onClick={onContentClick}
          onContextMenu={onContextMenu}
          className={`markdown-body font-reading break-words [overflow-wrap:anywhere] leading-[1.75] text-slate-700 dark:text-slate-300 ${className}`}
        >
          {orphanNotes.length > 0 && (
            <div data-note-ui="true" className="relative z-10 my-3 space-y-2.5">
              {orphanNotes.map((note) => (
                <NoteCard key={note.id} note={note} />
              ))}
            </div>
          )}
          {rendered}
        </div>
      </div>

      {popover && supported && (
        <div
          ref={popoverRef}
          role="toolbar"
          aria-label="Highlight, bold, italic and text size"
          onMouseDown={(event) => event.preventDefault()}
          style={{
            top: paletteTop,
            left: clampLeft(popover.centerX, PALETTE_WIDTH),
            width: "max-content",
            maxWidth: "calc(100vw - 16px)",
          }}
          className="font-ios fixed z-[60] flex flex-wrap items-center justify-center gap-1.5 overflow-visible rounded-2xl border border-black/[0.06] bg-white/90 p-2 shadow-[0_12px_40px_rgba(0,0,0,0.16)] backdrop-blur-xl backdrop-saturate-150 dark:border-white/10 dark:bg-slate-800/90 dark:shadow-[0_12px_40px_rgba(0,0,0,0.5)]"
        >
          <div className="flex shrink-0 items-center gap-[3px]">
            {HIGHLIGHT_PALETTE.map((color) => (
              <button
                key={color.key}
                type="button"
                title={`${color.label} highlight`}
                aria-label={`${color.label} highlight`}
                onClick={() => applyColor(color.key)}
                className={`h-[22px] w-[22px] shrink-0 rounded-full border border-black/10 transition-transform hover:scale-110 ${
                  popover.color === color.key
                    ? "ring-2 ring-slate-400 ring-offset-1 dark:ring-slate-500 dark:ring-offset-slate-900"
                    : ""
                }`}
                style={{ backgroundColor: color.swatch }}
              />
            ))}
          </div>
          <span className="h-5 w-px shrink-0 bg-slate-300 dark:bg-slate-700" />
          <button
            type="button"
            title="Remove highlight"
            aria-label="Remove highlight"
            onClick={() => applyColor("eraser")}
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[13px] text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            ⌫
          </button>
          <span className="h-5 w-px shrink-0 bg-slate-300 dark:bg-slate-700" />
          <button
            type="button"
            title="Bold"
            aria-label="Bold"
            onClick={() => formatArticleSelection("strong")}
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[12px] font-bold text-slate-700 transition hover:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            B
          </button>
          <button
            type="button"
            title="Italic"
            aria-label="Italic"
            onClick={() => formatArticleSelection("em")}
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[12px] italic text-slate-700 transition hover:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            I
          </button>
          <button
            type="button"
            title="Clear formatting on the selection"
            aria-label="Clear formatting"
            onClick={clearArticleFormatting}
            className="flex h-6 min-w-[24px] shrink-0 items-center justify-center rounded-full px-1 text-[10px] font-semibold text-slate-600 transition hover:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            Tx
          </button>
          <span className="h-5 w-px shrink-0 bg-slate-300 dark:bg-slate-700" />
          <div className="flex shrink-0 items-center gap-0.5">
            {ARTICLE_FONT_SCALES.map((preset) => (
              <button
                key={preset.key}
                type="button"
                title={`Selected text size ${preset.label}`}
                aria-label={`Selected text size ${preset.label}`}
                onClick={() => applyArticleFontScale(preset)}
                className={`flex h-6 min-w-[24px] shrink-0 items-center justify-center rounded-full px-1.5 text-[10px] font-semibold transition ${
                  articleFontScale === preset.key
                    ? "bg-slate-700 text-white dark:bg-slate-200 dark:text-slate-900"
                    : "text-slate-600 hover:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-700"
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {menu && (
        <div
          ref={menuRef}
          role="menu"
          aria-label="Article actions"
          style={{ top: menu.y, left: menu.x, width: 260 }}
          className="ec-reader-context-menu font-ios fixed z-[70] overflow-hidden rounded-[18px] border border-black/[0.06] bg-white/75 p-1 shadow-[0_16px_50px_rgba(0,0,0,0.20),0_3px_12px_rgba(0,0,0,0.08)] backdrop-blur-2xl backdrop-saturate-150 dark:border-white/10 dark:bg-slate-800/75 dark:shadow-[0_16px_50px_rgba(0,0,0,0.55)]"
        >
          {onEditArticle && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                menuOpenRef.current = false;
                setMenu(null);
                onEditArticle?.();
              }}
              className="flex w-full items-center gap-2.5 rounded-[13px] px-2.5 py-2 text-left transition hover:bg-black/[0.05] active:bg-black/[0.08] dark:hover:bg-white/10 dark:active:bg-white/[0.14]"
            >
              <span
                aria-hidden="true"
                className="flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-[8px] bg-emerald-500 text-[13px] leading-none text-white shadow-sm"
              >
                ✎
              </span>
              <span className="min-w-0">
                <span className="block text-[15px] font-medium leading-tight text-slate-900 dark:text-slate-50">
                  Edit article
                </span>
                <span className="mt-0.5 block truncate text-[12px] leading-tight text-slate-400 dark:text-slate-500">
                  Admin · edits in place
                </span>
              </span>
            </button>
          )}
          <button
            type="button"
            role="menuitem"
            onClick={addNote}
            className="flex w-full items-center gap-2.5 rounded-[13px] px-2.5 py-2 text-left transition hover:bg-black/[0.05] active:bg-black/[0.08] dark:hover:bg-white/10 dark:active:bg-white/[0.14]"
          >
            <span
              aria-hidden="true"
              className="flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-[8px] bg-[#FFCC00] text-[13px] leading-none text-slate-900 shadow-sm"
            >
              ✎
            </span>
            <span className="min-w-0">
              <span className="block text-[15px] font-medium leading-tight text-slate-900 dark:text-slate-50">
                Add Note
              </span>
              <span className="mt-0.5 block truncate text-[12px] leading-tight text-slate-400 dark:text-slate-500">
                {menu.snippet || "This paragraph"}
              </span>
            </span>
          </button>
        </div>
      )}
    </NotesContext.Provider>
  );
};

export default MarkdownContent;
