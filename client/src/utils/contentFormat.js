// Article bodies can be stored in two formats:
//
// - Markdown (legacy and problem-kind content), rendered by MarkdownContent
//   through react-markdown.
// - HTML, produced by the TipTap visual editor in Admin and rendered by
//   MarkdownContent through its HTML converter.
//
// Detection is heuristic on purpose: the `content` column has no format flag,
// and TipTap output always starts with a block-level tag.

const HTML_START =
  /^\s*<(p|h1|h2|h3|h4|h5|h6|ul|ol|blockquote|pre|table|img|hr|div|svg)[\s>]/i;

export function isHtmlContent(content) {
  if (!content || typeof content !== "string") return false;
  return HTML_START.test(content);
}
