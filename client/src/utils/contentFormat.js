// Article bodies can be stored in two formats:
//
// - Markdown (legacy and problem-kind content), rendered by MarkdownContent
//   through react-markdown.
// - HTML, produced by the TipTap visual editor in Admin and rendered by
//   MarkdownContent through its HTML converter.
//
// Some API/debug payloads expose a JSON-serialized string rather than the
// already-decoded content value. Normalize that wrapper before detecting HTML
// so a leading quote or byte-order mark cannot send HTML through Markdown.

const HTML_START =
  /^(?:(?:<!--[\\s\\S]*?-->\\s*)|(?:<!doctype[^>]*>\\s*)|(?:<\\?xml[^>]*>\\s*))*<(p|h[1-6]|ul|ol|blockquote|pre|table|img|hr|div|svg|html|body)[\\s>]/i;

export function getHtmlContent(content) {
  if (typeof content !== "string" || !content) return null;

  let candidate = content.replace(/^\\uFEFF/, "").trimStart();

  // Accept a JSON-stringified HTML body as well as the normal decoded API
  // value. Do not parse arbitrary JSON objects or change Markdown content.
  if (candidate.startsWith('"')) {
    try {
      const decoded = JSON.parse(candidate);
      if (typeof decoded === "string") candidate = decoded;
    } catch {
      // Keep the original value; the HTML check below will reject it.
    }
    candidate = candidate.replace(/^\\uFEFF/, "").trimStart();
  }

  return HTML_START.test(candidate) ? candidate : null;
}

export function isHtmlContent(content) {
  return getHtmlContent(content) !== null;
}
