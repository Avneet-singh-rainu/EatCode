// Hand-drawn "notebook sketch" diagrams for SQL Server Module 3
// (Querying, Filtering, Joins and Advanced Queries).
// Reuses the same visual language as Modules 1 and 2.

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

function sketchTable(s, { x, y, widths, headH = 42, rowH = 50, headers, rows, headFill = P.slate, rowFills = null, badgeCol = false }) {
  let cx = x;
  headers.forEach((hdr, i) => {
    s.box(cx, y, widths[i], headH, { fill: headFill, hatch: true, r: 6, sw: 2 });
    s.put(cx + widths[i] / 2, y + headH / 2 + 5, hdr, { size: 12.5, weight: "700" });
    cx += widths[i];
  });
  rows.forEach((row, r) => {
    const ry = y + headH + r * rowH;
    let rx = x;
    row.forEach((cell, c) => {
      const fill = rowFills ? rowFills[r % rowFills.length] : r % 2 === 0 ? P.white : P.slate;
      s.box(rx, ry, widths[c], rowH, { fill, hatch: r % 2 !== 0 && !rowFills, r: 4, sw: 1.5 });
      const lines = Array.isArray(cell) ? cell : [cell];
      lines.forEach((ln, li) => {
        s.put(rx + widths[c] / 2, ry + (lines.length === 1 ? rowH / 2 + 5 : rowH / 2 - 6 + li * 18), ln, {
          size: badgeCol && c === 0 ? 13.5 : 11.5,
          weight: badgeCol && c === 0 ? "700" : "600",
          fill: badgeCol && c === 0 ? "#1F2937" : MUTED,
        });
      });
      rx += widths[c];
    });
  });
}

// ================================================================== 3.1 ==

function m3SelectAnatomy() {
  const s = new Sketch({
    w: 900,
    h: 520,
    title: "Anatomy of a SELECT statement",
    subtitle: "Clauses are written in one order but evaluated in another",
    seed: 2101,
  });

  s.box(34, 92, 470, 330, { fill: P.slate, hatch: true, r: 10, sw: 2 });
  s.put(56, 120, "Query shape", { size: 16, weight: "700", anchor: "start" });
  const code = [
    "SELECT   c.CustomerID,",
    "         c.FullName,",
    "         COUNT(o.OrderID) AS OrderCount",
    "FROM     dbo.Customers AS c",
    "LEFT JOIN dbo.Orders AS o",
    "       ON o.CustomerID = c.CustomerID",
    "WHERE    c.Status = 'Active'",
    "GROUP BY c.CustomerID, c.FullName",
    "HAVING   COUNT(o.OrderID) > 0",
    "ORDER BY OrderCount DESC;",
  ];
  code.forEach((ln, i) => {
    s.put(56, 156 + i * 24.5, ln, { size: 12.2, weight: "600", anchor: "start", fill: i < 3 ? "#1F2937" : MUTED });
  });

  const cards = [
    { fill: P.blue, title: "SELECT", lines: ["columns, expressions, aliases"] },
    { fill: P.yellow, title: "FROM + JOIN", lines: ["tables and how they match"] },
    { fill: P.green, title: "WHERE", lines: ["filters rows before grouping"] },
    { fill: P.peach, title: "GROUP BY / HAVING", lines: ["groups rows, then filters groups"] },
    { fill: P.purple, title: "ORDER BY / TOP", lines: ["sorts; TOP or OFFSET-FETCH limits"] },
  ];
  cards.forEach((c, i) => {
    const y = 92 + i * 84;
    card(s, 530, y, 336, 70, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 15.5,
      lineSize: 11.5,
      titleY: y + 26,
      lineStartY: y + 50,
    });
  });

  return s.render();
}

function m3LogicalOrder() {
  const s = new Sketch({
    w: 900,
    h: 560,
    title: "Logical query processing order",
    subtitle: "SQL is written SELECT-first but evaluated FROM-first",
    seed: 2111,
  });

  const left = [
    { n: 1, fill: P.blue, title: "FROM", lines: ["tables and joins"] },
    { n: 2, fill: P.yellow, title: "ON / JOIN", lines: ["match rows"] },
    { n: 3, fill: P.green, title: "WHERE", lines: ["filter rows"] },
    { n: 4, fill: P.peach, title: "GROUP BY", lines: ["collapse into groups"] },
  ];
  const right = [
    { n: 5, fill: P.purple, title: "HAVING", lines: ["filter groups"] },
    { n: 6, fill: P.blue, title: "SELECT", lines: ["compute columns and aliases"] },
    { n: 7, fill: P.yellow, title: "DISTINCT", lines: ["remove duplicate rows"] },
    { n: 8, fill: P.green, title: "ORDER BY", lines: ["sort the final rows"] },
    { n: 9, fill: P.peach, title: "TOP / OFFSET-FETCH", lines: ["limit the result"] },
  ];
  left.forEach((c, i) => {
    const y = 86 + i * 76;
    card(s, 50, y, 370, 66, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 16,
      lineSize: 11.8,
      titleY: y + 24,
      lineStartY: y + 47,
      badge: c.n,
    });
  });
  right.forEach((c, i) => {
    const y = 86 + i * 76;
    card(s, 480, y, 370, 66, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 16,
      lineSize: 11.8,
      titleY: y + 24,
      lineStartY: y + 47,
      badge: c.n,
    });
  });

  s.sticky(50, 472, 400, 76, {
    fill: P.slate,
    rot: -0.2,
    lines: ["Physical execution can reorder joins, skip steps", "and use parallelism — logical order only defines", "the meaning of the query."],
    size: 12.2,
    lineH: 22,
  });
  s.sticky(470, 472, 390, 76, {
    fill: P.pink,
    rot: 0.2,
    lines: ["No ORDER BY = no guaranteed row order.", "ORDER BY guarantees presentation order."],
    size: 12.6,
    lineH: 24,
  });

  return s.render();
}

function m3TopOffset() {
  const s = new Sketch({
    w: 900,
    h: 520,
    title: "TOP, OFFSET/FETCH, DISTINCT and aliases",
    subtitle: "Limit rows, remove duplicates and name expressions",
    seed: 2121,
  });

  const cards = [
    { x: 34, fill: P.blue, title: "TOP", lines: ["SELECT TOP (10) ...", "TOP (10) PERCENT", "TOP (10) WITH TIES", "add ORDER BY for stable rows"] },
    { x: 319, fill: P.yellow, title: "OFFSET / FETCH", lines: ["ORDER BY OrderDate DESC", "OFFSET 20 ROWS", "FETCH NEXT 10 ROWS ONLY", "needs ORDER BY (2012+)"] },
    { x: 604, fill: P.green, title: "DISTINCT", lines: ["SELECT DISTINCT City", "applies to the whole row", "DISTINCT City, State ≠ City", "ORDER BY items must be selected"] },
  ];
  cards.forEach((c) => {
    card(s, c.x, 92, 262, 164, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 17,
      lineSize: 11.8,
      lineH: 23,
      titleY: 124,
      lineStartY: 150,
    });
  });

  s.box(80, 276, 740, 132, { fill: P.slate, hatch: true, r: 10, sw: 2 });
  s.put(102, 306, "Aliases", { size: 15.5, weight: "700", anchor: "start" });
  s.put(102, 332, "Column alias: SELECT Total * 1.18 AS TotalWithTax", { size: 12.2, weight: "600", anchor: "start" });
  s.put(102, 355, "Table alias: FROM dbo.Orders AS o   (or FROM dbo.Orders o)", { size: 12.2, weight: "600", anchor: "start" });
  s.put(102, 378, "Aliases are assigned in SELECT: WHERE cannot use them; ORDER BY can.", { size: 12.2, weight: "600", anchor: "start" });
  s.put(102, 397, "To filter on an alias, wrap the query in a CTE or derived table.", { size: 12.2, weight: "600", anchor: "start" });

  s.sticky(140, 426, 620, 68, {
    fill: P.pink,
    rot: -0.2,
    lines: ["Trap: TOP without ORDER BY returns an arbitrary set of rows.", "ORDER BY is the only clause that guarantees presentation order."],
    size: 12.4,
    lineH: 22,
  });

  return s.render();
}

// ================================================================== 3.2 ==

function m3Predicates() {
  const s = new Sketch({
    w: 900,
    h: 490,
    title: "Filtering: AND/OR, BETWEEN, IN, LIKE and NULL",
    subtitle: "Write predicates that return exactly the rows you mean",
    seed: 2201,
  });

  const cards = [
    { x: 34, fill: P.blue, title: "AND / OR", lines: ["AND = both true", "OR = either true", "AND binds before OR", "parenthesize mixed logic"] },
    { x: 319, fill: P.yellow, title: "BETWEEN / IN", lines: ["BETWEEN 100 AND 500 (inclusive)", "IN ('New', 'Paid')", "NOT IN + NULL → no rows", "prefer NOT EXISTS"] },
    { x: 604, fill: P.green, title: "LIKE", lines: ["% = any string", "_ = exactly one character", "[A-Z] range · [^0-9] not digit", "ESCAPE for literal % or _"] },
  ];
  cards.forEach((c) => {
    card(s, c.x, 92, 262, 150, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 16.5,
      lineSize: 11.3,
      lineH: 23,
      titleY: 126,
      lineStartY: 154,
    });
  });

  s.box(60, 264, 780, 110, { fill: P.slate, hatch: true, r: 10, sw: 2 });
  s.put(82, 292, "NULL filtering", { size: 15.5, weight: "700", anchor: "start" });
  s.put(82, 318, "WHERE Email IS NULL / IS NOT NULL — never = NULL", { size: 12, weight: "600", anchor: "start" });
  s.put(82, 342, "NULL = NULL → UNKNOWN; WHERE keeps only TRUE", { size: 12, weight: "600", anchor: "start" });
  s.put(82, 366, "NOT IN ('New', NULL) returns no rows", { size: 12, weight: "600", anchor: "start" });

  s.sticky(120, 392, 660, 72, {
    fill: P.pink,
    rot: -0.2,
    lines: ["BETWEEN is inclusive. For datetime ranges use >= start AND < next_day —", "BETWEEN misses the last day when the column has a time."],
    size: 12.2,
    lineH: 21,
  });

  return s.render();
}

function m3Sort() {
  const s = new Sketch({
    w: 900,
    h: 510,
    title: "Sorting: multiple columns, expressions and NULLs",
    subtitle: "ORDER BY runs last — and is the only guarantee of row order",
    seed: 2211,
  });

  s.box(50, 92, 800, 170, { fill: P.slate, hatch: true, r: 10, sw: 2 });
  s.put(72, 120, "ORDER BY examples", { size: 15.5, weight: "700", anchor: "start" });
  s.put(72, 146, "ORDER BY Department, Salary DESC;                    -- two columns", { size: 12, weight: "600", anchor: "start" });
  s.put(72, 170, "ORDER BY LEN(FullName), FullName;                   -- expression", { size: 12, weight: "600", anchor: "start" });
  s.put(72, 194, "ORDER BY CASE WHEN Status = 'New' THEN 0 ELSE 1 END; -- custom order", { size: 12, weight: "600", anchor: "start" });
  s.put(72, 218, "ORDER BY Total DESC OFFSET 20 ROWS FETCH NEXT 10 ROWS ONLY;", { size: 12, weight: "600", anchor: "start" });
  s.put(72, 242, "ORDER BY OrderCount DESC;  -- column alias is allowed here", { size: 12, weight: "600", anchor: "start" });

  const cards = [
    { x: 34, fill: P.blue, title: "Multiple columns", lines: ["left to right", "first column is primary", "second breaks ties"] },
    { x: 319, fill: P.yellow, title: "Expressions", lines: ["sort by a calculation", "alias allowed in ORDER BY", "alias not allowed in WHERE"] },
    { x: 604, fill: P.green, title: "NULLs", lines: ["SQL Server treats NULL as lowest", "ASC → NULLs first", "DESC → NULLs last"] },
  ];
  cards.forEach((c) => {
    card(s, c.x, 286, 262, 120, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 16,
      lineSize: 11.5,
      lineH: 22,
      titleY: 318,
      lineStartY: 346,
    });
  });

  s.sticky(140, 430, 620, 62, {
    fill: P.pink,
    rot: -0.2,
    lines: ["Without ORDER BY, row order is not guaranteed —", "even if a clustered index seems to return sorted rows."],
    size: 12.2,
    lineH: 20,
  });

  return s.render();
}

function m3WhereHaving() {
  const s = new Sketch({
    w: 900,
    h: 570,
    title: "WHERE vs HAVING",
    subtitle: "Filter rows before grouping; filter groups after",
    seed: 2221,
  });

  card(s, 34, 92, 400, 170, {
    fill: P.blue,
    title: "WHERE",
    lines: ["filters individual rows", "runs before GROUP BY", "cannot use aggregate functions", "WHERE Status = 'Paid'"],
    titleSize: 19,
    lineSize: 13.2,
    lineH: 26,
    titleY: 128,
    lineStartY: 160,
  });
  card(s, 466, 92, 400, 170, {
    fill: P.yellow,
    title: "HAVING",
    lines: ["filters groups", "runs after GROUP BY", "can use aggregate functions", "HAVING SUM(Total) > 1000"],
    titleSize: 19,
    lineSize: 13.2,
    lineH: 26,
    titleY: 128,
    lineStartY: 160,
  });

  s.box(60, 276, 780, 124, { fill: P.slate, hatch: true, r: 10, sw: 2 });
  s.put(82, 304, "Order of operations", { size: 15.5, weight: "700", anchor: "start" });
  s.put(82, 330, "FROM → JOIN → WHERE (rows) → GROUP BY (groups) → HAVING (groups)", { size: 12.2, weight: "600", anchor: "start" });
  s.put(82, 352, "→ SELECT (columns) → DISTINCT → ORDER BY → TOP / OFFSET-FETCH", { size: 12.2, weight: "600", anchor: "start" });
  s.put(82, 378, "Filter early with WHERE for performance; use HAVING only for group-level conditions.", { size: 12.2, weight: "600", anchor: "start" });

  s.sticky(140, 416, 620, 70, {
    fill: P.green,
    rot: -0.2,
    lines: ["A condition on a non-aggregated column usually belongs in WHERE.", "HAVING COUNT(*) > 1 is a group condition — keep it in HAVING."],
    size: 12.5,
    lineH: 22,
  });

  return s.render();
}

module.exports = {
  m3SelectAnatomy,
  m3LogicalOrder,
  m3TopOffset,
  m3Predicates,
  m3Sort,
  m3WhereHaving,
  ...require("./diagrams-b.cjs"),
  ...require("./diagrams-c.cjs"),
};
