import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import rehypeStringify from "rehype-stringify";
import remarkColorText from "./remarkColorText.js";

// One-way Markdown -> HTML conversion used when an existing Markdown article
// is opened in the TipTap visual editor. The converted HTML becomes the new
// stored format on save; untouched Markdown articles keep rendering as
// Markdown on the reader side.
const MARK_HEX = {
  yellow: "#fde68a",
  green: "#bbf7d0",
  blue: "#bfdbfe",
  pink: "#fbcfe8",
  orange: "#fed7aa",
  red: "#fecaca",
  emerald: "#a7f3d0",
  purple: "#ddd6fe",
  teal: "#bfdbfe",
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
  teal: "#1d4ed8",
  indigo: "#4338ca",
  pink: "#be185d",
  rose: "#be123c",
  yellow: "#a16207",
  lime: "#4d7c0f",
};

// remarkColorText emits <mark class="hl-…"> / <span class="ink-…">. TipTap
// understands inline styles, so translate the classes to style attributes.
function classesToStyles(html) {
  return html
    .replace(/<mark class="hl-([a-z]+)">/g, (_, key) =>
      `<span style="background-color: ${MARK_HEX[key] || MARK_HEX.yellow}">`
    )
    .replace(/<\/mark>/g, "</span>")
    .replace(/<span class="ink-([a-z]+)">/g, (_, key) =>
      `<span style="color: ${INK_HEX[key] || INK_HEX.emerald}">`
    );
}

export function markdownToHtml(markdown) {
  if (!markdown || typeof markdown !== "string") return "";
  try {
    const file = unified()
      .use(remarkParse)
      .use(remarkGfm)
      .use(remarkColorText)
      .use(remarkRehype, { allowDangerousHtml: true })
      .use(rehypeStringify, { allowDangerousHtml: true })
      .processSync(markdown);
    return classesToStyles(String(file));
  } catch {
    return markdown;
  }
}
