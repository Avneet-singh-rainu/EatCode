// Shared helpers for Module 3 diagram files.

const { Sketch, P } = require("../module1/sketch.cjs");

const MUTED = "#334155";

function card(s, x, y, w, h, opts = {}) {
  const {
    fill = P.yellow,
    title = "",
    lines = [],
    titleSize = 16,
    lineSize = 12,
    lineH = 22,
    hatch = true,
    badge = null,
    align = "center",
    dash = null,
    titleY = null,
    lineStartY = null,
    titleFill = null,
    lineFill = MUTED,
    titleHatch = true,
  } = opts;
  s.box(x, y, w, h, { fill, hatch, dash });
  const cx = align === "start" ? x + 22 : x + w / 2;
  const anchor = align === "start" ? "start" : "middle";
  if (badge != null) s.badge(x + 2, y + 2, badge, { r: 13, size: 12.5 });
  const ty = titleY ?? y + (badge != null ? 34 : 30);
  if (title) {
    s.put(cx + (badge != null && align !== "start" ? 8 : 0), ty, title, {
      size: titleSize,
      weight: "700",
      anchor,
      fill: titleFill || "#1F2937",
    });
  }
  const sy = lineStartY ?? (title ? ty + 25 : y + 26);
  lines.forEach((ln, i) => {
    s.put(cx, sy + i * lineH, ln, {
      size: lineSize,
      weight: "600",
      anchor,
      fill: lineFill,
    });
  });
}

function label(s, x, y, str, opts = {}) {
  const { size = 13, fill = P.orange, weight = "700", anchor = "middle", rot = 0 } = opts;
  s.put(x, y, str, { size, fill, weight, anchor, rot });
}

function codePanel(s, x, y, w, h, title, lines, opts = {}) {
  const { size = 12.2, lineH = 23, startY = 56, titleSize = 15.5, fill = P.slate, padX = 22 } = opts;
  s.box(x, y, w, h, { fill, hatch: true, r: 10, sw: 2 });
  s.put(x + padX, y + 22, title, { size: titleSize, weight: "700", anchor: "start" });
  lines.forEach((item, i) => {
    const text = typeof item === "string" ? item : item.t;
    const color = typeof item === "string" ? MUTED : item.fill || MUTED;
    s.put(x + padX, y + startY + i * lineH, text, { size, weight: "600", anchor: "start", fill: color });
  });
}

function sketchTable(s, { x, y, widths, headH = 42, rowH = 50, headers, rows, headFill = P.slate, rowFills = null, badgeCol = false, headSize = 13, rowSize = 12 }) {
  let cx = x;
  headers.forEach((hdr, i) => {
    s.box(cx, y, widths[i], headH, { fill: headFill, hatch: true, r: 6, sw: 2 });
    s.put(cx + widths[i] / 2, y + headH / 2 + 5, hdr, { size: headSize, weight: "700" });
    cx += widths[i];
  });
  rows.forEach((row, r) => {
    const ry = y + headH + r * rowH;
    let rx = x;
    row.forEach((cell, c) => {
      const fill = rowFills ? rowFills[r % rowFills.length] : r % 2 === 0 ? P.white : P.slate;
      s.box(rx, ry, widths[c], rowH, { fill, hatch: r % 2 !== 0 && !rowFills, r: 4, sw: 1.5 });
      const lines = Array.isArray(cell) ? cell : [cell];
      const lineStep = Math.min(21, rowH / Math.max(lines.length, 1) / 1.25);
      lines.forEach((ln, li) => {
        s.put(rx + widths[c] / 2, ry + (lines.length === 1 ? rowH / 2 + 5 : rowH / 2 - ((lines.length - 1) * lineStep) / 2 + 4 + li * lineStep), ln, {
          size: badgeCol && c === 0 ? 13.5 : rowSize,
          weight: badgeCol && c === 0 ? "700" : "600",
          fill: badgeCol && c === 0 ? "#1F2937" : MUTED,
        });
      });
      rx += widths[c];
    });
  });
}

module.exports = { Sketch, P, MUTED, card, label, codePanel, sketchTable };
