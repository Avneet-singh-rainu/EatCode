// Authoring syntax for coloured article copy.
//
//   ==text==            yellow highlight
//   ==green:text==      highlight in a named colour
//   ++text++            emerald ink
//   ++red:text++        coloured text
//
// Colours: yellow, green, blue, pink, orange, red, emerald, purple, teal,
// indigo, lime, rose.
// The plugin rewrites matching text nodes into <mark>/<span> elements, so the
// markup is rendered from the article content itself (not per-reader notes)
// and stays plain markdown in the database and admin editor.
const COLORS = new Set([
  "yellow",
  "green",
  "blue",
  "pink",
  "orange",
  "red",
  "emerald",
  "purple",
  "indigo",
  "lime",
  "rose",
]);

const TOKEN = /(==|\+\+)(?:([a-zA-Z]+):)?([\s\S]+?)\1/g;

// Shared tokenizer: both the Markdown remark plugin and the HTML article
// renderer use it so legacy ++colour:text++ / ==colour:text== markers stored
// inside HTML bodies still render as coloured ink / highlights.
export const splitColorTokens = (value) => {
  const parts = [];
  let cursor = 0;
  let match;

  TOKEN.lastIndex = 0;
  while ((match = TOKEN.exec(value))) {
    const [whole, delimiter, named, body] = match;
    const requestedColor = named?.toLowerCase();
    // Older articles may still use teal syntax; render it with the blue palette.
    const color = requestedColor === "teal" ? "blue" : requestedColor;
    const known = color && COLORS.has(color);

    if (match.index > cursor) {
      parts.push({ kind: "text", value: value.slice(cursor, match.index) });
    }

    // An unknown prefix (==foo:bar==) is left as literal text rather than
    // silently eating "foo:".
    const text = known ? body : named ? `${named}:${body}` : body;

    if (delimiter === "==") {
      parts.push({
        kind: "mark",
        color: known ? color : "yellow",
        value: text,
      });
    } else {
      parts.push({
        kind: "ink",
        color: known ? color : "emerald",
        value: text,
      });
    }

    cursor = match.index + whole.length;
  }

  if (parts.length === 0) return null;
  if (cursor < value.length) {
    parts.push({ kind: "text", value: value.slice(cursor) });
  }
  return parts;
};

const splitText = (value) => {
  const parts = splitColorTokens(value);
  if (!parts) return null;
  return parts.map((part) => {
    if (part.kind === "text") return { type: "text", value: part.value };
    return {
      type: "text",
      value: part.value,
      data: {
        hName: part.kind === "mark" ? "mark" : "span",
        hProperties: {
          className: `${part.kind === "mark" ? "hl" : "ink"}-${part.color}`,
        },
      },
    };
  });
};

const walk = (node) => {
  if (!Array.isArray(node.children)) return;
  const next = [];

  for (const child of node.children) {
    if (child.type === "text") {
      const parts = splitText(child.value);
      if (parts) {
        next.push(...parts);
        continue;
      }
    } else {
      walk(child);
    }
    next.push(child);
  }

  node.children = next;
};

export default function remarkColorText() {
  return (tree) => walk(tree);
}
