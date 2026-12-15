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
  "teal",
  "indigo",
  "lime",
  "rose",
]);

const TOKEN = /(==|\+\+)(?:([a-zA-Z]+):)?([\s\S]+?)\1/g;

const splitText = (value) => {
  const nodes = [];
  let cursor = 0;
  let match;

  TOKEN.lastIndex = 0;
  while ((match = TOKEN.exec(value))) {
    const [whole, delimiter, named, body] = match;
    const color = named?.toLowerCase();
    const known = color && COLORS.has(color);

    if (match.index > cursor) {
      nodes.push({ type: "text", value: value.slice(cursor, match.index) });
    }

    // An unknown prefix (==foo:bar==) is left as literal text rather than
    // silently eating "foo:".
    const text = known ? body : named ? `${named}:${body}` : body;

    // Use a real inline mdast node. hName metadata on a plain text node is
    // ignored by remark-rehype, which leaves the original token unrendered.
    const tag = delimiter === "==" ? "mark" : "span";
    const prefix = delimiter === "==" ? "hl" : "ink";
    nodes.push({
      type: "emphasis",
      children: [{ type: "text", value: text }],
      data: {
        hName: tag,
        hProperties: { className: `${prefix}-${known ? color : delimiter === "==" ? "yellow" : "emerald"}` },
      },
    });

    cursor = match.index + whole.length;
  }

  if (nodes.length === 0) return null;
  if (cursor < value.length) {
    nodes.push({ type: "text", value: value.slice(cursor) });
  }
  return nodes;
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
