// Hand-drawn "notebook sketch" toolkit for EatCode SQL Server diagrams.
// Matches the reference style: wobbly ink strokes, pastel hatched fills,
// yellow-highlighter titles, folded sticky notes, orange annotations,
// circled numbers, stars, checks/crosses and hand-drawn arrows.

const fs = require("fs");
const path = require("path");

// Comic Neue (SIL Open Font License 1.1) is a free Comic Sans-style face.
// The subset covering the diagram glyphs is embedded as a data-URI @font-face
// so every viewer gets the same look without relying on installed fonts.
const SKETCH_FONT_FAMILY = "Comic Neue, Comic Sans MS, Segoe Print, Segoe UI Symbol, cursive";
const SKETCH_FONT_B64 = fs
  .readFileSync(path.join(__dirname, "..", "fonts", "ComicNeue-subset.woff2"))
  .toString("base64");
const SKETCH_FONT_FACE =
  "@font-face{font-family:'Comic Neue';" +
  `src:url(data:font/woff2;base64,${SKETCH_FONT_B64}) format('woff2');` +
  "font-weight:400;font-style:normal;}";

const INK = "#1F2937";
const PAPER = "#FFFDF6";
const GRID = "#DCE9F6";

const P = {
  yellow: "#FFF0A8",
  yellowDeep: "#FFE45C",
  purple: "#E6D9FF",
  blue: "#CDE8FF",
  green: "#CFF0D3",
  peach: "#FFD9C2",
  pink: "#FFD3DD",
  slate: "#EEF1F7",
  white: "#FFFFFF",
  red: "#F9C9CC",
  teal: "#C7EEE8",
  orange: "#E8590C",
  redInk: "#D9480F",
  star: "#F08C00",
};

const SHADE = {
  [P.yellow]: "#EBD584",
  [P.purple]: "#C6B0EE",
  [P.blue]: "#A6CBEA",
  [P.green]: "#A6D6AF",
  [P.peach]: "#EDB596",
  [P.pink]: "#F2A6B7",
  [P.slate]: "#CBD1DC",
  [P.white]: "#D8DEE8",
  [P.red]: "#EDA9AE",
  [P.teal]: "#9CD5CC",
};

function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const esc = (value) =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

// Conservative per-character width estimate (em) used for text fitting.
// Measured on Segoe Print bold; Comic Neue runs ~15% narrower, so layouts
// calibrated with these values stay comfortably inside their containers.
const SEGOE_PRINT_W = {
  " ": 0.4, "!": 0.322, '"': 0.402, "#": 0.795, $: 0.547, "%": 0.728, "&": 0.876, "'": 0.229,
  "(": 0.4, ")": 0.362, "*": 0.512, "+": 0.569, ",": 0.34, "-": 0.639, ".": 0.249, "/": 0.573,
  ":": 0.296, ";": 0.328, "<": 0.534, "=": 0.624, ">": 0.571, "?": 0.513, "@": 0.821,
  A: 0.775, B: 0.732, C: 0.697, D: 0.792, E: 0.682, F: 0.591, G: 0.774, H: 0.804, I: 0.315,
  J: 0.594, K: 0.742, L: 0.627, M: 0.944, N: 0.806, O: 0.802, P: 0.705, Q: 0.807, R: 0.727,
  S: 0.637, T: 0.67, U: 0.773, V: 0.715, W: 1.011, X: 0.731, Y: 0.669, Z: 0.783,
  "[": 0.404, "\\": 0.547, "]": 0.417, "^": 0.573, _: 0.415, "`": 0.312,
  a: 0.585, b: 0.58, c: 0.505, d: 0.659, e: 0.518, f: 0.371, g: 0.572, h: 0.624, i: 0.287,
  j: 0.32, k: 0.589, l: 0.284, m: 1, n: 0.661, o: 0.563, p: 0.645, q: 0.571, r: 0.507, s: 0.422,
  t: 0.467, u: 0.608, v: 0.544, w: 0.879, x: 0.537, y: 0.589, z: 0.5,
  "{": 0.421, "|": 0.321, "}": 0.401, "~": 0.776,
  "–": 0.803, "—": 1.141, "→": 0.998, "·": 0.254, "…": 0.81, "≤": 0.569, "≥": 0.571, "≠": 0.58,
  "×": 0.569, "’": 0.235, "‘": 0.309, "“": 0.58, "”": 0.572, ë: 0.518, é: 0.518, "€": 0.823, "£": 0.667,
  "•": 0.45, "✓": 0.65, "✗": 0.65, "⚠": 0.7,
};
for (let d = 0; d <= 9; d++) SEGOE_PRINT_W[d] = 0.729;

function charWidth(ch) {
  return SEGOE_PRINT_W[ch] ?? (ch >= "A" && ch <= "Z" ? 0.72 : 0.58);
}

function measureText(str, size) {
  let w = 0;
  for (const ch of String(str)) w += charWidth(ch) * size;
  return w;
}

// Shrink a text run just enough to stay inside its rounded container.
function fitSize(size, str, x, y, anchor, box, fontScale) {
  if (!box) return size;
  let scaled = size * fontScale;
  const padX = 7;
  const left = box.x + padX;
  const right = box.x + box.w - padX;
  let availW = box.w - padX * 2;
  if (anchor === "middle") {
    availW = Math.min(availW, 2 * (x - left), 2 * (right - x));
  } else if (anchor === "end") {
    availW = Math.min(availW, x - left);
  } else {
    availW = Math.min(availW, right - x);
  }
  if (availW > 10) {
    const w = measureText(str, scaled);
    if (w > availW) scaled *= availW / w;
  }
  const topLimit = box.y + 3;
  const bottomLimit = box.y + box.h - 3;
  if (y - 0.86 * scaled < topLimit) {
    const byTop = (y - topLimit) / 0.86;
    if (byTop > 0) scaled = Math.min(scaled, byTop);
  }
  if (y + 0.27 * scaled > bottomLimit) {
    const maxScaled = (bottomLimit - y) / 0.27;
    if (maxScaled > 0) scaled = Math.min(scaled, maxScaled);
  }
  return Math.max(7.2, scaled / fontScale);
}

class Sketch {
  constructor({ w = 900, h = 440, title, subtitle, seed = 7, fontScale = 1.3, fontFamily = SKETCH_FONT_FAMILY }) {
    this.w = w;
    this.h = h;
    this.title = title;
    this.subtitle = subtitle;
    this.fontScale = fontScale;
    this.fontFamily = fontFamily;
    this.rand = makeRng(seed);
    this.j = (amp = 1.5) => (this.rand() * 2 - 1) * amp;
    this.defs = [];
    this.parts = [];
    this.idc = 0;
    this.boxes = [];
  }

  // Estimate the final scaled size for a text run placed at (x, y).
  fitText(size, str, x, y, opts = {}) {
    const anchor = opts.anchor || "middle";
    if (opts.rot || opts.noFit) return size;
    const scaled = size * this.fontScale;
    const textW = measureText(str, scaled);
    const midX = anchor === "start" ? x + textW / 2 : anchor === "end" ? x - textW / 2 : x;
    let box = null;
    for (const b of this.boxes) {
      if (midX >= b.x && midX <= b.x + b.w && y - scaled * 0.3 >= b.y && y - scaled * 0.3 <= b.y + b.h) {
        if (!box || b.w * b.h < box.w * box.h) box = b;
      }
    }
    return box ? fitSize(size, str, x, y, anchor, box, this.fontScale) : size;
  }

  el(str) {
    this.parts.push(str);
  }

  nextId(prefix = "c") {
    return `${prefix}${this.idc++}`;
  }

  text(x, y, str, opts = {}) {
    const {
      size = 15,
      fill = INK,
      anchor = "middle",
      weight = "600",
      style = "normal",
      rot = 0,
      opacity = 1,
      letter = 0,
    } = opts;
    const transform = rot ? ` transform="rotate(${rot} ${x} ${y})"` : "";
    const scaledSize = Math.round(size * this.fontScale * 10) / 10;
    return `<text x="${x}" y="${y}" font-size="${scaledSize}" fill="${fill}" text-anchor="${anchor}" font-weight="${weight}" font-style="${style}" opacity="${opacity}"${letter ? ` letter-spacing="${letter}"` : ""}${transform}>${esc(str)}</text>`;
  }

  // Append a text element directly to the drawing.
  put(x, y, str, opts = {}) {
    const size = opts.size ?? 15;
    const fitted = { ...opts, size: this.fitText(size, str, x, y, opts) };
    this.el(this.text(x, y, str, fitted));
    return this;
  }

  // Wobbly rounded-rectangle outline path.
  roughPath(x, y, w, h, r = 14, amp = 1.6) {
    const j = () => this.j(amp);
    const r1 = Math.max(2, r);
    const x0 = x + j();
    const y0 = y + j();
    const x1 = x + w + j();
    const y1 = y + j();
    const x2 = x + w + j();
    const y2 = y + h + j();
    const x3 = x + j();
    const y3 = y + h + j();
    const p = [
      `M ${x0 + r1},${y0}`,
      `C ${x + w * 0.3 + j()},${y0} ${x + w * 0.7 + j()},${y0} ${x1 - r1},${y1}`,
      `Q ${x1},${y1} ${x1},${y1 + r1}`,
      `C ${x1},${y + h * 0.33 + j()} ${x2},${y + h * 0.66 + j()} ${x2},${y2 - r1}`,
      `Q ${x2},${y2} ${x2 - r1},${y2}`,
      `C ${x + w * 0.7 + j()},${y3} ${x + w * 0.3 + j()},${y3} ${x3 + r1},${y3}`,
      `Q ${x3},${y3} ${x3},${y3 - r1}`,
      `C ${x3},${y + h * 0.66 + j()} ${x0},${y + h * 0.33 + j()} ${x0},${y0 + r1}`,
      `Q ${x0},${y0} ${x0 + r1},${y0}`,
      "Z",
    ];
    return p.join(" ");
  }

  stroke(x, y, w, h, opts = {}) {
    const { r = 14, sw = 2.2, stroke = INK, dash = null, opacity = 1, amp = 1.6 } = opts;
    const d = this.roughPath(x, y, w, h, r, amp);
    const dashAttr = dash ? ` stroke-dasharray="${dash}"` : "";
    return (
      `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" opacity="${opacity}"${dashAttr}/>` +
      `<path d="${this.roughPath(x, y, w, h, r, amp * 0.7)}" fill="none" stroke="${stroke}" stroke-width="${Math.max(0.8, sw * 0.45)}" stroke-linecap="round" stroke-linejoin="round" opacity="${opacity * 0.28}"/>`
    );
  }

  // Pastel filled box with optional diagonal hatching and rough outline.
  box(x, y, w, h, opts = {}) {
    const {
      fill = P.yellow,
      hatch = true,
      hatchOpacity = 1,
      r = 14,
      label = "",
      sub = "",
      lines = null,
      size = 17,
      subSize = 12.5,
      textFill = INK,
      subFill = "#475569",
      dash = null,
      stroke = INK,
      sw = 2.2,
      labelY = null,
      subY = null,
      align = "center",
      padX = 16,
      lineH = 21,
      opacity = 1,
    } = opts;
    const id = this.nextId("clip");
    const boxRect = { x, y, w, h };
    this.boxes.push(boxRect);
    this.defs.push(
      `<clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/></clipPath>`
    );
    let s = `<g opacity="${opacity}"><g clip-path="url(#${id})"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`;
    if (hatch) s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#hatch)" opacity="${hatchOpacity}"/>`;
    s += `</g>`;
    s += this.stroke(x, y, w, h, { r, sw, stroke, dash });
    s += `</g>`;

    const cx = align === "start" ? x + padX : x + w / 2;
    const anchor = align === "start" ? "start" : "middle";
    if (lines && lines.length) {
      const totalH = (lines.length - 1) * lineH;
      const startY = labelY ?? y + h / 2 - totalH / 2 + 5;
      lines.forEach((ln, i) => {
        const ly = startY + i * lineH;
        const sz = fitSize(size, ln, cx, ly, anchor, boxRect, this.fontScale);
        s += this.text(cx, ly, ln, { size: sz, fill: textFill, anchor, weight: i === 0 ? "700" : "600" });
      });
    } else if (label) {
      const hasSub = Boolean(sub);
      const ly = labelY ?? (hasSub ? y + h / 2 - 4 : y + h / 2 + 6);
      s += this.text(cx, ly, label, {
        size: fitSize(size, label, cx, ly, anchor, boxRect, this.fontScale),
        fill: textFill,
        anchor,
        weight: "700",
      });
      if (hasSub) {
        const sy = subY ?? ly + 20;
        s += this.text(cx, sy, sub, {
          size: fitSize(subSize, sub, cx, sy, anchor, boxRect, this.fontScale),
          fill: subFill,
          anchor,
          weight: "600",
        });
      }
    }
    this.el(s);
  }

  dashedBox(x, y, w, h, opts = {}) {
    const { fill = "transparent", label = "", labelFill = INK, labelSize = 14.5, r = 18, dash = "9 7", labelX = null, labelY = null, align = "start", hatch = false } = opts;
    const id = this.nextId("clip");
    const boxRect = { x, y, w, h };
    this.boxes.push(boxRect);
    this.defs.push(
      `<clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/></clipPath>`
    );
    let s = "";
    if (fill !== "transparent" || hatch) {
      s += `<g clip-path="url(#${id})"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill === "transparent" ? "#FFFFFF" : fill}" opacity="${fill === "transparent" ? 0 : 1}"/>`;
      if (hatch) s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#hatch)"/>`;
      s += `</g>`;
    }
    s += this.stroke(x, y, w, h, { r, sw: 2, dash });
    if (label) {
      const lx = labelX ?? x + 24;
      const ly = labelY ?? y + 28;
      const anchor = align === "start" ? "start" : "middle";
      s += this.text(lx, ly, label, {
        size: fitSize(labelSize, label, lx, ly, anchor, boxRect, this.fontScale),
        fill: labelFill,
        anchor,
        weight: "700",
      });
    }
    this.el(s);
  }

  sticky(x, y, w, h, opts = {}) {
    const {
      fill = P.yellow,
      rot = 0,
      lines = [],
      size = 14.5,
      align = "center",
      lineH = 23,
      fold = 20,
      padX = 18,
      textFill = INK,
      firstBold = false,
      yOffset = 0,
    } = opts;
    const cx = x + w / 2;
    const cy = y + h / 2;
    const j = (a = 1.2) => this.j(a);
    const pts = [
      [x + j(), y + j()],
      [x + w + j(), y + j()],
      [x + w + j(), y + h - fold + j()],
      [x + w - fold + j(), y + h + j()],
      [x + j(), y + h + j()],
    ];
    const poly = pts.map((p) => `${p[0]},${p[1]}`).join(" ");
    const foldPts = `${x + w - fold},${y + h} ${x + w - fold},${y + h - fold} ${x + w},${y + h - fold}`;
    const shadowPts = pts.map(([px, py]) => `${px + 4},${py + 5}`).join(" ");
    const id = this.nextId("stk");
    const boxRect = { x, y, w, h };
    this.boxes.push(boxRect);
    this.defs.push(`<clipPath id="${id}"><polygon points="${poly}"/></clipPath>`);

    let s = `<g transform="rotate(${rot} ${cx} ${cy})">`;
    s += `<polygon points="${shadowPts}" fill="#0F172A" opacity="0.10"/>`;
    s += `<polygon points="${poly}" fill="${fill}"/>`;
    s += `<g clip-path="url(#${id})"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#hatch)" opacity="0.7"/></g>`;
    s += `<polygon points="${foldPts}" fill="${SHADE[fill] || "#E5D9A8"}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>`;
    s += `<polygon points="${poly}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`;
    s += `<path d="M ${x + w - fold},${y + h} L ${x + w - fold},${y + h - fold} L ${x + w},${y + h - fold}" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>`;

    const totalH = (lines.length - 1) * lineH;
    const startY = y + h / 2 - totalH / 2 + 5 + yOffset;
    const tx = align === "start" ? x + padX : cx;
    const anchor = align === "start" ? "start" : "middle";
    lines.forEach((ln, i) => {
      const ly = startY + i * lineH;
      s += this.text(tx, ly, ln, {
        size: fitSize(size, ln, tx, ly, anchor, boxRect, this.fontScale),
        fill: textFill,
        anchor,
        weight: firstBold && i === 0 ? "700" : "600",
      });
    });
    s += `</g>`;
    this.el(s);
  }

  pill(x, y, w, h, label, opts = {}) {
    const { fill = P.white, size = 13, textFill = INK, hatch = false } = opts;
    const r = h / 2;
    const id = this.nextId("pill");
    const boxRect = { x, y, w, h };
    this.boxes.push(boxRect);
    this.defs.push(`<clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/></clipPath>`);
    let s = `<g clip-path="url(#${id})"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`;
    if (hatch) s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#hatch)"/>`;
    s += `</g>` + this.stroke(x, y, w, h, { r, sw: 1.9, amp: 1.1 });
    const size2 = fitSize(size, label, x + w / 2, y + h / 2 + 5, "middle", boxRect, this.fontScale);
    s += this.text(x + w / 2, y + h / 2 + 5, label, { size: size2, fill: textFill, weight: "700" });
    this.el(s);
  }

  line(x1, y1, x2, y2, opts = {}) {
    const { color = INK, sw = 2, dashed = false, amp = 1.2 } = opts;
    const j = () => this.j(amp);
    const mx = (x1 + x2) / 2 + j();
    const my = (y1 + y2) / 2 + j();
    const dash = dashed ? ' stroke-dasharray="7 6"' : "";
    this.el(
      `<path d="M ${x1 + j()},${y1 + j()} Q ${mx},${my} ${x2 + j()},${y2 + j()}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round"${dash}/>`
    );
  }

  arrow(x1, y1, x2, y2, opts = {}) {
    const {
      color = INK,
      sw = 2.2,
      curve = 0.12,
      head = 11,
      dashed = false,
      label = "",
      labelX = null,
      labelY = null,
      labelSize = 13,
      labelFill = P.orange,
      both = false,
    } = opts;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const cx = (x1 + x2) / 2 + nx * curve * len + this.j(4);
    const cy = (y1 + y2) / 2 + ny * curve * len + this.j(4);
    const qx = 2 * cx - (x1 + x2) / 2;
    const qy = 2 * cy - (y1 + y2) / 2;
    const dash = dashed ? ' stroke-dasharray="7 6"' : "";
    let s = `<path d="M ${x1},${y1} Q ${qx},${qy} ${x2},${y2}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round"${dash}/>`;
    const headAt = (tx, ty, fx, fy) => {
      const ang = Math.atan2(ty - fy, tx - fx);
      const a1 = ang + Math.PI - 0.52;
      const a2 = ang + Math.PI + 0.52;
      return (
        `<path d="M ${tx + Math.cos(a1) * head},${ty + Math.sin(a1) * head} L ${tx},${ty} L ${tx + Math.cos(a2) * head},${ty + Math.sin(a2) * head}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`
      );
    };
    s += headAt(x2, y2, qx, qy);
    if (both) s += headAt(x1, y1, qx, qy);
    if (label) {
      s += this.text(labelX ?? (x1 + x2) / 2, labelY ?? (y1 + y2) / 2 - 8, label, {
        size: labelSize,
        fill: labelFill,
        weight: "700",
      });
    }
    this.el(s);
  }

  badge(x, y, n, opts = {}) {
    const { r = 15, color = P.orange, size = 15, fill = P.paper || PAPER, sw = 2 } = opts;
    this.el(
      `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${color}" stroke-width="${sw}"/>` +
        `<path d="M ${x - r + 3},${y - 3} A ${r - 1},${r - 1} 0 0 1 ${x + r - 4},${y - 5}" fill="none" stroke="${color}" stroke-width="1.4" stroke-linecap="round" opacity="0.65"/>` +
        this.text(x, y + size * 0.36, String(n), { size, fill: color, weight: "700" })
    );
  }

  star(x, y, size = 14, opts = {}) {
    const { color = P.star, fill = "none", sw = 2 } = opts;
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 === 0 ? size : size * 0.45;
      const ang = -Math.PI / 2 + (i * Math.PI) / 5;
      pts.push(`${(x + Math.cos(ang) * rad).toFixed(1)},${(y + Math.sin(ang) * rad).toFixed(1)}`);
    }
    this.el(`<polygon points="${pts.join(" ")}" fill="${fill}" stroke="${color}" stroke-width="${sw}" stroke-linejoin="round"/>`);
  }

  check(x, y, size = 12, opts = {}) {
    const { color = "#2B8A3E", sw = 2.6 } = opts;
    this.el(
      `<path d="M ${x},${y} L ${x + size * 0.45},${y + size * 0.55} L ${x + size * 1.25},${y - size * 0.7}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`
    );
  }

  cross(x, y, size = 10, opts = {}) {
    const { color = P.redInk, sw = 2.6 } = opts;
    this.el(
      `<path d="M ${x - size},${y - size} L ${x + size},${y + size} M ${x + size},${y - size} L ${x - size},${y + size}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round"/>`
    );
  }

  wavy(x1, x2, y, opts = {}) {
    const { color = P.orange, amp = 3, period = 16, sw = 2.2 } = opts;
    const pts = [];
    for (let x = x1; x <= x2; x += 4) {
      const py = y + Math.sin(((x - x1) / period) * Math.PI * 2) * amp;
      pts.push(`${x},${py.toFixed(1)}`);
    }
    this.el(`<polyline points="${pts.join(" ")}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round"/>`);
  }

  highlight(cx, y, width, opts = {}) {
    const { color = P.yellowDeep, height = 13, opacity = 0.85, rot = -0.6 } = opts;
    const x = cx - width / 2;
    this.el(
      `<rect x="${x}" y="${y - height + 4}" width="${width}" height="${height}" rx="${height / 2}" fill="${color}" opacity="${opacity}" transform="rotate(${rot} ${cx} ${y})"/>`
    );
  }

  render() {
    const grid = [];
    for (let y = 36; y < this.h - 8; y += 34) {
      grid.push(`<line x1="0" y1="${y}" x2="${this.w}" y2="${y}" stroke="${GRID}" stroke-width="1" opacity="0.7"/>`);
    }
    const titleBase = 23;
    let titleSize = titleBase;
    const titleScaled = titleBase * this.fontScale;
    const titleAvail = this.w - 90;
    const rawTitleW = measureText(this.title, titleScaled);
    if (rawTitleW > titleAvail) titleSize = titleBase * (titleAvail / rawTitleW);
    const titleWidth = Math.min(this.w - 60, Math.max(220, measureText(this.title, titleSize * this.fontScale) + 64));
    const titleY = 40;
    const subtitleBase = 15;
    let subtitleSize = subtitleBase;
    if (this.subtitle) {
      const rawSubW = measureText(this.subtitle, subtitleBase * this.fontScale);
      if (rawSubW > this.w - 70) subtitleSize = subtitleBase * ((this.w - 70) / rawSubW);
    }
    const header =
      `<rect width="${this.w}" height="${this.h}" fill="${PAPER}"/>` +
      grid.join("") +
      `<rect x="3" y="3" width="${this.w - 6}" height="${this.h - 6}" rx="10" fill="none" stroke="#E2E8F0" stroke-width="2"/>` +
      `<rect x="${this.w / 2 - titleWidth / 2}" y="${titleY - 17}" width="${titleWidth}" height="18" rx="9" fill="${P.yellowDeep}" opacity="0.82" transform="rotate(-0.7 ${this.w / 2} ${titleY})"/>` +
      this.text(this.w / 2, titleY + 4, this.title, { size: titleSize, weight: "700", fill: INK, letter: 0.2 }) +
      (this.subtitle ? this.text(this.w / 2, titleY + 30, this.subtitle, { size: subtitleSize, fill: P.orange, weight: "700" }) : "");

    return (
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${this.w} ${this.h}" width="${this.w}" height="${this.h}" font-family="${this.fontFamily}">` +
      `<style>${SKETCH_FONT_FACE}</style>` +
      `<defs>` +
      `<pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(-42)">` +
      `<line x1="0" y1="0" x2="0" y2="7" stroke="#1F2937" stroke-opacity="0.14" stroke-width="1.15"/>` +
      `</pattern>` +
      this.defs.join("") +
      `</defs>` +
      header +
      this.parts.join("") +
      `</svg>`
    );
  }
}

module.exports = { Sketch, P, INK, PAPER, measureText };
