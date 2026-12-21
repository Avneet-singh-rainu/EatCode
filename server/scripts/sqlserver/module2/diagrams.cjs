// Hand-drawn "notebook sketch" diagrams for SQL Server Module 2
// (SQL and T-SQL Fundamentals). Uses the same toolkit as Module 1.

const { Sketch, P } = require("../module1/sketch.cjs");

const MUTED = "#334155";
const SUB = "#475569";

function card(s, x, y, w, h, opts = {}) {
  const {
    fill = P.yellow,
    title = "",
    lines = [],
    titleSize = 18,
    lineSize = 13,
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
  const { size = 13.5, fill = P.orange, weight = "700", anchor = "middle", rot = 0 } = opts;
  s.put(x, y, str, { size, fill, weight, anchor, rot });
}

// Small hand-drawn table. Rows can be arrays of strings or arrays of line-arrays.
function sketchTable(s, { x, y, widths, headH = 42, rowH = 54, headers, rows, headFill = P.slate, rowFills = null, badgeCol = false }) {
  let cx = x;
  headers.forEach((hdr, i) => {
    s.box(cx, y, widths[i], headH, { fill: headFill, hatch: true, r: 6, sw: 2 });
    s.put(cx + widths[i] / 2, y + headH / 2 + 5, hdr, { size: 13, weight: "700" });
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
          size: badgeCol && c === 0 ? 14 : 12,
          weight: badgeCol && c === 0 ? "700" : "600",
          fill: badgeCol && c === 0 ? "#1F2937" : MUTED,
        });
      });
      rx += widths[c];
    });
  });
}

// ================================================================== PART 1 ==

function a1Map() {
  const s = new Sketch({
    w: 900,
    h: 530,
    title: "Five SQL command families",
    subtitle: "Every T-SQL statement you write belongs to one of these",
    seed: 1101,
  });

  const cardH = 132;
  card(s, 34, 92, 262, cardH, {
    fill: P.blue,
    title: "DDL",
    lines: ["Data Definition Language", "CREATE · ALTER · DROP · TRUNCATE", "changes the schema / objects"],
    titleSize: 21,
    lineSize: 12.5,
    lineH: 23,
    badge: 1,
    titleY: 128,
    lineStartY: 154,
  });
  card(s, 319, 92, 262, cardH, {
    fill: P.peach,
    title: "DML",
    lines: ["Data Manipulation Language", "INSERT · UPDATE · DELETE · MERGE", "changes rows inside tables"],
    titleSize: 21,
    lineSize: 12.5,
    lineH: 23,
    badge: 2,
    titleY: 128,
    lineStartY: 154,
  });
  card(s, 604, 92, 262, cardH, {
    fill: P.green,
    title: "DQL",
    lines: ["Data Query Language", "SELECT", "reads rows — never changes data"],
    titleSize: 21,
    lineSize: 12.5,
    lineH: 23,
    badge: 3,
    titleY: 128,
    lineStartY: 154,
  });
  card(s, 176, 252, 262, cardH, {
    fill: P.purple,
    title: "DCL",
    lines: ["Data Control Language", "GRANT · REVOKE · DENY", "controls who can do what"],
    titleSize: 21,
    lineSize: 12.5,
    lineH: 23,
    badge: 4,
    titleY: 288,
    lineStartY: 314,
  });
  card(s, 461, 252, 262, cardH, {
    fill: P.yellow,
    title: "TCL",
    lines: ["Transaction Control Language", "BEGIN TRAN · COMMIT · ROLLBACK", "SAVE TRAN · groups work atomically"],
    titleSize: 21,
    lineSize: 12.5,
    lineH: 23,
    badge: 5,
    titleY: 288,
    lineStartY: 314,
  });

  s.sticky(140, 412, 620, 66, {
    fill: P.slate,
    rot: -0.3,
    lines: ["TRUNCATE TABLE is the bridge: it removes rows like DML but behaves like DDL", "(resets IDENTITY, deallocates pages, cannot use WHERE — and can be rolled back in a transaction)."],
    size: 12.5,
    lineH: 21,
  });
  label(s, 450, 508, "Exam map: DDL defines · DML changes rows · DQL reads · DCL controls access · TCL transactions.", { size: 13 });

  return s.render();
}

function a1Differences() {
  const s = new Sketch({
    w: 900,
    h: 540,
    title: "DDL vs DML vs DQL vs DCL vs TCL",
    subtitle: "What changes, what is transactional, and what an interview expects",
    seed: 1111,
  });

  const rows = [
    {
      fill: P.blue,
      cells: [
        "DDL",
        ["Define / change objects", "(schema, tables, indexes)"],
        ["CREATE · ALTER · DROP", "TRUNCATE · RENAME"],
        "structure",
        ["Autocommit standalone;", "rollback inside explicit txn"],
      ],
    },
    {
      fill: P.peach,
      cells: [
        "DML",
        ["Change rows:", "insert, update, delete"],
        ["INSERT · UPDATE", "DELETE · MERGE"],
        "data (rows)",
        ["Autocommit standalone;", "rollback inside explicit txn"],
      ],
    },
    {
      fill: P.green,
      cells: [
        "DQL",
        ["Read rows", "without changing them"],
        ["SELECT"],
        "nothing",
        ["Read-only", "(no txn change)"],
      ],
    },
    {
      fill: P.purple,
      cells: [
        "DCL",
        ["Control permissions", "for users and roles"],
        ["GRANT · REVOKE", "DENY"],
        "rights",
        "Immediate",
      ],
    },
    {
      fill: P.yellow,
      cells: [
        "TCL",
        ["Begin, end or undo", "a transaction"],
        ["BEGIN TRAN · COMMIT", "ROLLBACK · SAVE TRAN"],
        "transaction state",
        ["Starts / ends", "the unit of work"],
      ],
    },
  ];

  sketchTable(s, {
    x: 30,
    y: 90,
    widths: [104, 198, 230, 132, 176],
    headH: 40,
    rowH: 62,
    headers: ["Family", "Purpose", "Statements", "What changes", "Transaction behaviour"],
    rows: rows.map((r) => r.cells),
    rowFills: rows.map((r) => r.fill),
    badgeCol: true,
  });

  s.sticky(80, 444, 740, 68, {
    fill: P.pink,
    rot: -0.2,
    lines: [
      "Trap: TRUNCATE resets IDENTITY and deallocates pages, but in SQL Server it is still rollbackable inside a transaction.",
      "DDL is transactional in SQL Server too: most CREATE/ALTER/DROP TABLE statements can be rolled back in an explicit transaction.",
    ],
    size: 12,
    lineH: 21,
  });

  return s.render();
}

function a1Verbs() {
  const s = new Sketch({
    w: 900,
    h: 520,
    title: "One table, four DML verbs — and DDL around it",
    subtitle: "DML changes rows · DQL reads rows · DDL shapes the table",
    seed: 1121,
  });

  // central mini table
  s.box(310, 168, 280, 190, { fill: P.white, hatch: false, r: 10, sw: 2.2 });
  s.box(310, 168, 280, 44, { fill: P.yellow, hatch: true, r: 8, sw: 1.7 });
  s.put(384, 196, "OrderID", { size: 13, weight: "700" });
  s.put(516, 196, "Total", { size: 13, weight: "700" });
  const rows = [
    ["1001", "249.00"],
    ["1002", "89.50"],
    ["1003", "1200.00"],
  ];
  rows.forEach((r, i) => {
    const ry = 212 + i * 48;
    s.line(310, ry + 48, 590, ry + 48, { sw: 1.2, color: MUTED });
    s.put(384, ry + 34, r[0], { size: 13, weight: "600" });
    s.put(516, ry + 34, r[1], { size: 13, weight: "600" });
  });
  s.line(450, 212, 450, 358, { sw: 1.2, color: MUTED });
  s.put(450, 158, "Orders", { size: 15, weight: "700" });

  const calls = [
    { x: 34, y: 100, w: 240, fill: P.blue, title: "DDL: ALTER TABLE", lines: ["add / drop / change a column"], from: [274, 152], to: [382, 166] },
    { x: 626, y: 100, w: 240, fill: P.green, title: "DQL: SELECT", lines: ["read rows; never changes them"], from: [626, 152], to: [520, 166] },
    { x: 34, y: 270, w: 240, fill: P.peach, title: "DML: INSERT", lines: ["add new rows"], from: [274, 306], to: [308, 306] },
    { x: 626, y: 270, w: 240, fill: P.yellow, title: "DML: UPDATE", lines: ["change existing rows (use WHERE)"], from: [626, 306], to: [592, 306] },
    { x: 330, y: 406, w: 240, fill: P.pink, title: "DML: DELETE", lines: ["remove rows (use WHERE)"], from: [450, 406], to: [450, 362] },
  ];

  calls.forEach((c) => {
    card(s, c.x, c.y, c.w, 88, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 15.5,
      lineSize: 12,
      titleY: c.y + 32,
      lineStartY: c.y + 58,
    });
    s.arrow(c.from[0], c.from[1], c.to[0], c.to[1], { sw: 2, curve: 0.06, head: 9, color: MUTED });
  });

  s.box(626, 396, 240, 62, { fill: P.purple, hatch: true, r: 10, sw: 2 });
  s.put(746, 422, "DCL: GRANT / REVOKE", { size: 14, weight: "700" });
  s.put(746, 444, "controls access", { size: 12, weight: "600", fill: MUTED });

  return s.render();
}

function a1Transactions() {
  const s = new Sketch({
    w: 900,
    h: 530,
    title: "Autocommit vs explicit transaction",
    subtitle: "Default: each statement commits on success · wrap work in BEGIN TRAN to undo it",
    seed: 1131,
  });

  // Lane 1: autocommit
  card(s, 40, 96, 210, 80, {
    fill: P.blue,
    title: "DDL / DML statement",
    lines: ["CREATE · ALTER · INSERT · UPDATE"],
    titleSize: 15.5,
    lineSize: 11.5,
    titleY: 130,
    lineStartY: 154,
  });
  s.arrow(254, 136, 300, 136, { sw: 2.2, curve: 0, head: 9 });
  label(s, 277, 122, "autocommit", { size: 11 });
  card(s, 304, 96, 270, 80, {
    fill: P.green,
    title: "Commits immediately",
    lines: ["each statement is its own transaction"],
    titleSize: 16,
    lineSize: 12,
    titleY: 130,
    lineStartY: 154,
  });
  s.sticky(632, 84, 224, 92, {
    fill: P.yellow,
    rot: 0.8,
    lines: ["Need to undo? Wrap it:", "SQL Server lets most DDL", "(CREATE/ALTER/DROP TABLE)", "roll back in a transaction."],
    size: 12.5,
    lineH: 20,
  });

  // Lane 2: explicit transaction
  card(s, 40, 214, 180, 90, {
    fill: P.peach,
    title: "BEGIN TRAN",
    lines: ["then run DML / most DDL"],
    titleSize: 16.5,
    lineSize: 12,
    titleY: 250,
    lineStartY: 276,
  });
  s.arrow(224, 259, 272, 259, { sw: 2.2, curve: 0, head: 9 });
  card(s, 276, 214, 270, 90, {
    fill: P.yellow,
    title: "Transaction is open",
    lines: ["changes visible only in your session", "until COMMIT or ROLLBACK"],
    titleSize: 16,
    lineSize: 12,
    titleY: 248,
    lineStartY: 274,
  });

  // branches
  s.arrow(550, 244, 640, 218, { sw: 2.2, curve: -0.05, head: 9, color: "#2B8A3E" });
  card(s, 644, 184, 216, 72, {
    fill: P.green,
    title: "COMMIT",
    lines: ["changes become permanent"],
    titleSize: 16.5,
    lineSize: 12,
    titleY: 216,
    lineStartY: 240,
  });
  s.arrow(550, 282, 640, 316, { sw: 2.2, curve: 0.05, head: 9, color: P.redInk });
  card(s, 644, 292, 216, 72, {
    fill: P.pink,
    title: "ROLLBACK",
    lines: ["changes undone"],
    titleSize: 16.5,
    lineSize: 12,
    titleY: 324,
    lineStartY: 348,
  });

  s.sticky(140, 392, 620, 66, {
    fill: P.blue,
    rot: -0.4,
    lines: ["SET IMPLICIT_TRANSACTIONS ON → each statement opens a transaction that stays open", "until you explicitly COMMIT or ROLLBACK. Default is autocommit per statement."],
    size: 12.5,
    lineH: 21,
  });
  label(s, 450, 502, "SAVE TRAN = savepoint; ROLLBACK TRAN name undoes later work, transaction stays open.", { size: 12.5 });

  return s.render();
}

// ================================================================== PART 2 ==

function a2Integers() {
  const s = new Sketch({
    w: 900,
    h: 540,
    title: "Numeric types: exact numbers",
    subtitle: "Pick the smallest integer that fits · DECIMAL/NUMERIC are exact base-10",
    seed: 1201,
  });

  const ints = [
    { fill: P.blue, title: "TINYINT", lines: ["1 byte", "0 to 255", "unsigned only"], badge: 1 },
    { fill: P.green, title: "SMALLINT", lines: ["2 bytes", "-32,768 to 32,767", "signed"], badge: 2 },
    { fill: P.peach, title: "INT", lines: ["4 bytes", "-2.1 billion to 2.1 billion", "default choice"], badge: 3 },
    { fill: P.purple, title: "BIGINT", lines: ["8 bytes", "±9.2 quintillion", "IDs beyond INT"], badge: 4 },
  ];
  ints.forEach((it, i) => {
    card(s, 30 + i * 213, 92, 198, 138, {
      fill: it.fill,
      title: it.title,
      lines: it.lines,
      titleSize: 18,
      lineSize: 12,
      lineH: 23,
      titleY: 126,
      lineStartY: 152,
      badge: it.badge,
    });
  });

  label(s, 450, 260, "Exact decimal & money", { size: 14.5 });

  card(s, 30, 286, 414, 144, {
    fill: P.yellow,
    title: "DECIMAL(p, s)  =  NUMERIC(p, s)",
    lines: [
      "exact base-10 · up to 38 digits total",
      "p = precision (total digits), s = scale (after decimal)",
      "storage 5–17 bytes; default (18, 0)",
      "DECIMAL and NUMERIC are functionally identical",
    ],
    titleSize: 17.5,
    lineSize: 12.5,
    lineH: 22,
    titleY: 320,
    lineStartY: 346,
  });

  card(s, 456, 286, 414, 144, {
    fill: P.peach,
    title: "MONEY / SMALLMONEY",
    lines: [
      "MONEY: 8 bytes · 4 decimal places fixed",
      "range ±922,337,203,685,477.5808",
      "SMALLMONEY: 4 bytes · ±214,748.3647",
      "legacy type; DECIMAL is safer for maths",
    ],
    titleSize: 17.5,
    lineSize: 12.5,
    lineH: 22,
    titleY: 320,
    lineStartY: 346,
  });

  label(s, 450, 456, "Storage: 1–9 digits = 5 B · 10–19 = 9 B · 20–28 = 13 B · 29–38 = 17 B (DECIMAL/NUMERIC)", { size: 12.5 });
  s.sticky(160, 474, 580, 52, {
    fill: P.pink,
    rot: -0.3,
    lines: ["For new money columns use DECIMAL(19,4) or similar — not FLOAT (rounding) or MONEY (fixed scale)."],
    size: 12.5,
  });

  return s.render();
}

function a2Float() {
  const s = new Sketch({
    w: 900,
    h: 500,
    title: "Exact vs approximate: DECIMAL vs FLOAT/REAL",
    subtitle: "Exact base-10 is not the same as binary floating point",
    seed: 1211,
  });

  card(s, 34, 92, 400, 190, {
    fill: P.yellow,
    title: "Exact: DECIMAL / NUMERIC",
    lines: [
      "Stores every digit exactly as written",
      "0.1 + 0.2 = 0.3 exactly",
      "You choose precision p and scale s (max 38 digits)",
      "Best for money, invoices, quantities you will sum",
    ],
    titleSize: 18,
    lineSize: 13,
    lineH: 25,
    titleY: 130,
    lineStartY: 164,
  });
  s.check(382, 112, 11);

  card(s, 466, 92, 400, 190, {
    fill: P.blue,
    title: "Approximate: FLOAT / REAL",
    lines: [
      "IEEE binary floating point — stores an approximation",
      "REAL: 4 bytes · ~7 significant digits",
      "FLOAT: 8 bytes (default float(53)) · ~15 digits",
      "0.1 + 0.2 may be 0.30000000000000004",
    ],
    titleSize: 18,
    lineSize: 13,
    lineH: 25,
    titleY: 130,
    lineStartY: 164,
  });
  s.cross(832, 114, 9);

  // code/result strip
  s.box(70, 310, 760, 104, { fill: P.slate, hatch: true, r: 10, sw: 2 });
  s.put(96, 344, "SELECT CAST(0.1 AS FLOAT) + CAST(0.2 AS FLOAT);    -- 0.30000000000000004", { size: 14, anchor: "start", weight: "600" });
  s.put(96, 374, "SELECT CAST(0.1 AS DECIMAL(5,1)) + CAST(0.2 AS DECIMAL(5,1)); -- 0.30", { size: 14, anchor: "start", weight: "600" });
  s.put(96, 400, "SELECT FLOAT(24) = 4 bytes (same as REAL) · FLOAT(53) = 8 bytes (default)", { size: 12, anchor: "start", fill: MUTED, weight: "600" });

  s.sticky(140, 434, 620, 66, {
    fill: P.peach,
    rot: -0.3,
    lines: ["Use FLOAT/REAL for scientific measurements and approximations —", "never for exact money totals."],
    size: 13,
    lineH: 21,
  });

  return s.render();
}

function a2Special() {
  const s = new Sketch({
    w: 900,
    h: 560,
    title: "Other SQL Server data types",
    subtitle: "Flags, IDs, bytes, XML, variants, spatial and user-defined types",
    seed: 1221,
  });

  const cards = [
    { fill: P.yellow, title: "BIT", lines: ["0, 1 or NULL", "any non-zero value → 1"] },
    { fill: P.blue, title: "UNIQUEIDENTIFIER", lines: ["16-byte GUID", "NEWID() random · NEWSEQUENTIALID()"] },
    { fill: P.green, title: "BINARY(n)", lines: ["fixed-length bytes 1–8000", "padded; hashes, crypto tokens"] },
    { fill: P.green, title: "VARBINARY(n / MAX)", lines: ["variable bytes 1–8000 or MAX (2 GB)", "files, images, ciphertext"] },
    { fill: P.peach, title: "XML", lines: ["stores XML document / fragment", ".value() .query() .exist() .modify()"] },
    { fill: P.pink, title: "SQL_VARIANT", lines: ["any type (max 8016 bytes)", "avoid: slow, unpredictable"] },
    { fill: P.purple, title: "GEOMETRY", lines: ["flat-earth planar shapes", "local points, lines, polygons"] },
    { fill: P.purple, title: "GEOGRAPHY", lines: ["round-earth lat/long", "global distances (SRID 4326)"] },
    { fill: P.teal, title: "User-defined types", lines: ["alias: CREATE TYPE ... FROM", "table type / CLR UDT"] },
  ];

  cards.forEach((c, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = 34 + col * 282;
    const y = 94 + row * 148;
    card(s, x, y, 262, 128, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 15.5,
      lineSize: 12,
      lineH: 22,
      titleY: y + 32,
      lineStartY: y + 62,
      badge: null,
    });
  });

  label(s, 450, 536, "Rule of thumb: pick a type by its job; avoid SQL_VARIANT in tables; prefer NVARCHAR for text.", { size: 13 });

  return s.render();
}

function a2Choose() {
  const s = new Sketch({
    w: 900,
    h: 530,
    title: "Pick the type by the question you ask",
    subtitle: "Whole number? exact money? flag? id? bytes? XML?",
    seed: 1231,
  });

  card(s, 330, 88, 240, 62, {
    fill: P.slate,
    hatch: false,
    title: "What are you storing?",
    lines: [],
    titleSize: 16.5,
    titleY: 124,
  });

  const top = [
    { x: 28, fill: P.blue, title: "Whole number", lines: ["TINYINT → SMALLINT", "→ INT → BIGINT"] },
    { x: 242, fill: P.peach, title: "Fraction / science", lines: ["FLOAT / REAL", "approximate, 4 or 8 bytes"] },
    { x: 456, fill: P.yellow, title: "Exact money", lines: ["DECIMAL(p, s) / NUMERIC", "never FLOAT for currency"] },
    { x: 670, fill: P.pink, title: "Legacy money", lines: ["MONEY / SMALLMONEY", "fixed 4 decimal places"] },
  ];
  top.forEach((c) => {
    card(s, c.x, 190, 198, 104, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 15.5,
      lineSize: 11.5,
      lineH: 21,
      titleY: 220,
      lineStartY: 248,
    });
    s.arrow(450, 152, c.x + 99, 186, { sw: 1.8, curve: 0.08, head: 8, color: P.orange });
  });

  const bottom = [
    { x: 28, fill: P.yellow, title: "Yes / no flag", lines: ["BIT", "NULL = unknown"] },
    { x: 242, fill: P.blue, title: "Global unique id", lines: ["UNIQUEIDENTIFIER", "GUID, 16 bytes"] },
    { x: 456, fill: P.green, title: "Binary payload", lines: ["BINARY / VARBINARY", "VARBINARY(MAX) up to 2 GB"] },
    { x: 670, fill: P.peach, title: "Structured XML", lines: ["XML", "or JSON in NVARCHAR(MAX)"] },
  ];
  bottom.forEach((c) => {
    card(s, c.x, 322, 198, 104, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 15.5,
      lineSize: 11.5,
      lineH: 21,
      titleY: 352,
      lineStartY: 380,
    });
  });

  s.sticky(160, 446, 580, 66, {
    fill: P.green,
    rot: -0.3,
    lines: ["Text → CHAR/VARCHAR/NCHAR/NVARCHAR", "Dates → DATE / DATETIME2 / DATETIMEOFFSET (next part)"],
    size: 12.5,
    lineH: 21,
  });

  return s.render();
}

function a2Pick() {
  const s = new Sketch({
    w: 900,
    h: 500,
    title: "Choosing a numeric type",
    subtitle: "Whole numbers → integers · exact decimals → DECIMAL · approximations → FLOAT/REAL",
    seed: 1241,
  });

  card(s, 330, 86, 240, 62, {
    fill: P.slate,
    hatch: false,
    title: "What kind of number?",
    lines: [],
    titleSize: 16.5,
    titleY: 122,
  });

  const opts = [
    { x: 30, fill: P.blue, title: "Whole number", lines: ["TINYINT · SMALLINT", "INT · BIGINT", "pick the smallest that fits"] },
    { x: 240, fill: P.yellow, title: "Exact decimal", lines: ["DECIMAL(p, s)", "NUMERIC(p, s)", "money, totals, rates"] },
    { x: 450, fill: P.green, title: "Approximate", lines: ["REAL (4 bytes)", "FLOAT (8 bytes)", "science / sensors"] },
    { x: 660, fill: P.peach, title: "Legacy money", lines: ["MONEY", "SMALLMONEY", "fixed 4 decimals"] },
  ];
  opts.forEach((c) => {
    card(s, c.x, 196, 190, 114, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 15.5,
      lineSize: 11.5,
      lineH: 21,
      titleY: 226,
      lineStartY: 254,
    });
    s.arrow(450, 150, c.x + 95, 192, { sw: 1.8, curve: 0.08, head: 8, color: P.orange });
  });

  s.sticky(140, 418, 620, 66, {
    fill: P.pink,
    rot: -0.3,
    lines: [
      "If you will SUM or compare money → DECIMAL(19,4) or similar, never FLOAT.",
      "IDs beyond 2.1 billion → BIGINT; flags → BIT (next part).",
    ],
    size: 12.5,
    lineH: 21,
  });

  return s.render();
}

// ================================================================== PART 3 ==

function a3Strings() {
  const s = new Sketch({
    w: 900,
    h: 510,
    title: "Character data types at a glance",
    subtitle: "CHAR / VARCHAR are non-Unicode · NCHAR / NVARCHAR are Unicode",
    seed: 1301,
  });

  const cols = [
    { fill: P.blue, title: "CHAR(n)", lines: ["fixed length", "1–8000 bytes", "pads with spaces", "codes / fixed IDs"] },
    { fill: P.yellow, title: "VARCHAR(n)", lines: ["variable length", "1–8000 bytes", "actual chars + overhead", "most text columns"] },
    { fill: P.green, title: "NCHAR(n)", lines: ["fixed Unicode", "1–4000 chars", "2 bytes per char", "fixed intl codes"] },
    { fill: P.peach, title: "NVARCHAR(n)", lines: ["variable Unicode", "1–4000 chars", "2 bytes per char", "default for user text"] },
  ];
  cols.forEach((c, i) => {
    card(s, 34 + i * 211, 92, 198, 150, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 17,
      lineSize: 11.5,
      lineH: 22,
      titleY: 128,
      lineStartY: 156,
    });
  });

  card(s, 50, 270, 386, 112, {
    fill: P.blue,
    title: "VARCHAR(MAX)",
    lines: ["up to 2 GB of non-Unicode text", "use for large JSON, logs, HTML"],
    titleSize: 17,
    lineSize: 12.5,
    lineH: 23,
    titleY: 306,
    lineStartY: 334,
  });
  card(s, 464, 270, 386, 112, {
    fill: P.yellow,
    title: "NVARCHAR(MAX)",
    lines: ["up to 2 GB of Unicode text", "use for large multilingual content"],
    titleSize: 17,
    lineSize: 12.5,
    lineH: 23,
    titleY: 306,
    lineStartY: 334,
  });

  s.sticky(120, 404, 660, 72, {
    fill: P.pink,
    rot: -0.3,
    lines: [
      "TEXT / NTEXT are deprecated. Use VARCHAR(MAX) / NVARCHAR(MAX) —",
      "they work with string functions and small values can stay in-row.",
    ],
    size: 12.5,
    lineH: 22,
  });

  return s.render();
}

function a3CharVsVarchar() {
  const s = new Sketch({
    w: 900,
    h: 500,
    title: "CHAR vs VARCHAR — fixed vs variable",
    subtitle: "CHAR always stores n characters; VARCHAR stores only what you give it",
    seed: 1311,
  });

  card(s, 34, 92, 400, 200, {
    fill: P.blue,
    title: "CHAR(10)",
    lines: [
      "always stores all 10 characters",
      "'AB' → 'AB        ' (8 trailing spaces)",
      "storage: always n bytes",
      "good for codes: 'IN', 'USD', 'M'",
    ],
    titleSize: 19,
    lineSize: 13,
    lineH: 26,
    titleY: 132,
    lineStartY: 166,
  });

  card(s, 466, 92, 400, 200, {
    fill: P.yellow,
    title: "VARCHAR(10)",
    lines: [
      "stores only the characters you give it",
      "'AB' → 2 characters + length overhead",
      "storage: actual length + 2 bytes",
      "good default for names, emails, notes",
    ],
    titleSize: 19,
    lineSize: 13,
    lineH: 26,
    titleY: 132,
    lineStartY: 166,
  });

  s.box(74, 308, 360, 44, { fill: P.white, hatch: false, r: 8, sw: 1.8 });
  s.put(254, 336, "A B _ _ _ _ _ _ _ _   (fixed 10 cells)", { size: 12.5, weight: "700", fill: "#1F2937" });
  s.box(506, 308, 360, 44, { fill: P.white, hatch: false, r: 8, sw: 1.8 });
  s.put(686, 336, "A B   (2 chars + 2-byte length)", { size: 12.5, weight: "700", fill: "#1F2937" });

  s.sticky(120, 374, 660, 76, {
    fill: P.green,
    rot: -0.3,
    lines: [
      "Trap: LEN('AB        ') returns 2 — SQL Server ignores trailing spaces in LEN.",
      "Use DATALENGTH to see stored bytes. Comparisons ignore trailing spaces too.",
    ],
    size: 12.5,
    lineH: 22,
  });
  label(s, 450, 476, "Exactly n characters every time → CHAR · variable length → VARCHAR", { size: 13 });

  return s.render();
}

function a3Unicode() {
  const s = new Sketch({
    w: 900,
    h: 510,
    title: "Unicode vs non-Unicode, VARCHAR vs NVARCHAR",
    subtitle: "Code pages vs UTF-16 — and what it means for international text",
    seed: 1321,
  });

  card(s, 34, 92, 400, 156, {
    fill: P.blue,
    title: "VARCHAR(n) · non-Unicode",
    lines: [
      "uses one code page (from the collation)",
      "1 byte per ASCII char; varies for others",
      "outside the code page → '?' or loss",
      "smaller storage for ASCII-only data",
    ],
    titleSize: 17,
    lineSize: 12.5,
    lineH: 24,
    titleY: 128,
    lineStartY: 158,
  });

  card(s, 466, 92, 400, 156, {
    fill: P.yellow,
    title: "NVARCHAR(n) · Unicode",
    lines: [
      "stores UTF-16 (2 bytes per character)",
      "handles almost every language in one column",
      "prefix Unicode literals with N'...'",
      "about twice the storage of VARCHAR for ASCII",
    ],
    titleSize: 17,
    lineSize: 12.5,
    lineH: 24,
    titleY: 128,
    lineStartY: 158,
  });

  card(s, 34, 270, 400, 96, {
    fill: P.green,
    title: "VARCHAR is fine for...",
    lines: ["ASCII-only tags, codes, emails, URLs", "data under a known collation"],
    titleSize: 15.5,
    lineSize: 12,
    lineH: 22,
    titleY: 302,
    lineStartY: 328,
  });
  card(s, 466, 270, 400, 96, {
    fill: P.peach,
    title: "NVARCHAR is required for...",
    lines: ["names, addresses, comments, emoji", "multi-language apps and user input"],
    titleSize: 15.5,
    lineSize: 12,
    lineH: 22,
    titleY: 302,
    lineStartY: 328,
  });

  s.sticky(110, 392, 680, 78, {
    fill: P.pink,
    rot: -0.3,
    lines: [
      "Trap: 'Zoë' without N is VARCHAR — it can become 'Zoe' or 'Zo?' under another code page.",
      "Write N'Zoë' for Unicode literals, and store multilingual text in NVARCHAR.",
    ],
    size: 12.5,
    lineH: 22,
  });

  return s.render();
}

function a3Max() {
  const s = new Sketch({
    w: 900,
    h: 500,
    title: "VARCHAR(MAX), NVARCHAR(MAX) and deprecated TEXT",
    subtitle: "For large text use the MAX types; avoid TEXT and NTEXT",
    seed: 1331,
  });

  const cols = [
    { fill: P.blue, title: "VARCHAR(MAX)", lines: ["non-Unicode up to 2 GB", "same functions as VARCHAR", "JSON, logs, HTML, CSV"] },
    { fill: P.yellow, title: "NVARCHAR(MAX)", lines: ["Unicode up to 2 GB", "same functions as NVARCHAR", "multilingual documents"] },
    { fill: P.red, title: "TEXT / NTEXT", lines: ["deprecated legacy LOB types", "no direct string functions", "cannot compare with =", "migrate to MAX types"] },
  ];
  cols.forEach((c, i) => {
    card(s, 34 + i * 285, 92, 262, 140, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 16.5,
      lineSize: 12,
      lineH: 22,
      titleY: 128,
      lineStartY: 156,
    });
  });

  card(s, 80, 258, 740, 104, {
    fill: P.slate,
    align: "start",
    title: "Why avoid TEXT / NTEXT?",
    lines: [
      "TEXT is non-Unicode; NTEXT is Unicode. Both are deprecated and should not be used in new tables.",
      "Many functions (LEN, SUBSTRING, REPLACE) require conversion; VARCHAR(MAX) / NVARCHAR(MAX) do not.",
    ],
    titleSize: 16,
    lineSize: 12.5,
    lineH: 24,
    titleY: 290,
    lineStartY: 318,
  });

  s.sticky(140, 386, 620, 68, {
    fill: P.green,
    rot: -0.3,
    lines: [
      "MAX values up to 8,000 bytes can be stored in-row; larger values go to LOB pages.",
      "You cannot index a whole MAX column — use full-text or persisted/hash computed columns.",
    ],
    size: 12.5,
    lineH: 22,
  });
  label(s, 450, 482, "n for known limits (8,000 bytes / 4,000 Unicode chars) · MAX when size is unknown", { size: 12.5 });

  return s.render();
}

// ================================================================== PART 4 ==

function a4Dates() {
  const s = new Sketch({
    w: 900,
    h: 530,
    title: "Date and time data types",
    subtitle: "Range, size and precision decide which one to use",
    seed: 1401,
  });

  sketchTable(s, {
    x: 30,
    y: 88,
    widths: [140, 100, 270, 330],
    headH: 40,
    rowH: 49,
    headers: ["Type", "Size", "Range", "Precision / notes"],
    rows: [
      ["DATE", ["3 B"], ["0001-01-01 to 9999-12-31"], ["day precision — no time"]],
      ["TIME(n)", ["3–5 B"], ["00:00:00 to 23:59:59.9999999"], ["0–7 fractional digits (default 7)"]],
      ["DATETIME", ["8 B"], ["1753-01-01 to 9999-12-31"], ["~3.33 ms; legacy, not ANSI"]],
      ["DATETIME2(n)", ["6–8 B"], ["0001-01-01 to 9999-12-31"], ["100 ns (n=7); ANSI, preferred"]],
      ["SMALLDATETIME", ["4 B"], ["1900-01-01 to 2079-06-06"], ["minute precision; seconds rounded"]],
      ["DATETIMEOFFSET(n)", ["8–10 B"], ["0001-01-01 to 9999-12-31"], ["UTC + offset (-14:00 to +14:00)"]],
    ],
    badgeCol: true,
  });

  s.sticky(140, 438, 620, 64, {
    fill: P.yellow,
    rot: -0.3,
    lines: [
      "Prefer DATE for birthdays and due dates, DATETIME2 for timestamps,",
      "DATETIMEOFFSET when you must preserve the original time-zone offset.",
    ],
    size: 12.5,
    lineH: 21,
  });

  return s.render();
}

function a4DateCompare() {
  const s = new Sketch({
    w: 900,
    h: 520,
    title: "DATETIME vs DATETIME2, and storing time zones",
    subtitle: "Why modern schemas use DATETIME2 and UTC",
    seed: 1411,
  });

  card(s, 34, 92, 400, 180, {
    fill: P.pink,
    title: "DATETIME (legacy)",
    lines: [
      "8 bytes · 1753-01-01 to 9999-12-31",
      "precision ~3.33 ms (.000 .003 .007)",
      "uses 8 bytes even for date-only values",
      "string parsing depends on DATEFORMAT",
    ],
    titleSize: 18,
    lineSize: 12.5,
    lineH: 25,
    titleY: 130,
    lineStartY: 162,
  });
  s.cross(392, 110, 9);

  card(s, 466, 92, 400, 180, {
    fill: P.green,
    title: "DATETIME2(n) (recommended)",
    lines: [
      "6–8 bytes · 0001-01-01 to 9999-12-31",
      "precision up to 100 ns (n = 0–7)",
      "ISO-8601 safe: '2026-12-17T09:30:00'",
      "choose n=0 (seconds) or n=3 (ms) to save space",
    ],
    titleSize: 18,
    lineSize: 12.5,
    lineH: 25,
    titleY: 130,
    lineStartY: 162,
  });
  s.check(834, 112, 11);

  card(s, 34, 294, 832, 124, {
    fill: P.teal,
    align: "start",
    title: "Time zones & UTC storage",
    lines: [
      "Store UTC in DATETIME2 with SYSUTCDATETIME(), then convert to local time for display.",
      "Or store DATETIMEOFFSET to keep the original offset; AT TIME ZONE converts between zones.",
      "Do not store future local times - daylight-saving rules can change.",
    ],
    titleSize: 16.5,
    lineSize: 12.5,
    lineH: 24,
    titleY: 322,
    lineStartY: 350,
  });

  s.sticky(140, 426, 620, 68, {
    fill: P.yellow,
    rot: -0.3,
    lines: [
      "DATETIMEOFFSET remembers the offset, not the zone name.",
      "'2026-07-01 10:00 -07:00' does not know future daylight-saving rules.",
    ],
    size: 12.5,
    lineH: 22,
  });

  return s.render();
}

function a4Conversion() {
  const s = new Sketch({
    w: 900,
    h: 500,
    title: "Implicit vs explicit conversion",
    subtitle: "SQL Server converts automatically when safe — or you ask with CAST / CONVERT / TRY_*",
    seed: 1421,
  });

  card(s, 34, 92, 240, 116, {
    fill: P.blue,
    title: "Implicit (automatic)",
    lines: ["INT + DECIMAL → DECIMAL", "lower precedence → higher", "bad strings can fail the query"],
    titleSize: 16,
    lineSize: 11.5,
    lineH: 21,
    titleY: 126,
    lineStartY: 154,
  });
  card(s, 310, 92, 260, 116, {
    fill: P.yellow,
    title: "CAST(expr AS type)",
    lines: ["ANSI standard syntax", "CAST('42' AS INT) → 42", "invalid input raises an error"],
    titleSize: 17,
    lineSize: 12,
    lineH: 21,
    titleY: 126,
    lineStartY: 154,
  });
  card(s, 606, 92, 260, 116, {
    fill: P.green,
    title: "CONVERT(type, expr, style)",
    lines: ["T-SQL specific syntax", "style code formats dates", "CONVERT(VARCHAR(10), d, 120)"],
    titleSize: 16,
    lineSize: 12,
    lineH: 21,
    titleY: 126,
    lineStartY: 154,
  });
  s.arrow(276, 150, 306, 150, { sw: 1.8, curve: 0, head: 8, color: P.orange });
  s.arrow(572, 150, 602, 150, { sw: 1.8, curve: 0, head: 8, color: P.orange });

  card(s, 100, 242, 320, 124, {
    fill: P.pink,
    title: "TRY_CAST / TRY_CONVERT",
    lines: ["same syntax as CAST / CONVERT", "invalid value → NULL instead of error", "TRY_CAST('abc' AS INT) → NULL"],
    titleSize: 16.5,
    lineSize: 12,
    lineH: 22,
    titleY: 276,
    lineStartY: 304,
  });
  card(s, 480, 242, 320, 124, {
    fill: P.peach,
    title: "Why TRY_* wins in ETL",
    lines: ["one bad row does not abort the batch", "NULL marks rows needing cleanup", "validate, quarantine, then cast"],
    titleSize: 16.5,
    lineSize: 12,
    lineH: 22,
    titleY: 276,
    lineStartY: 304,
  });
  s.arrow(424, 304, 476, 304, { sw: 1.8, curve: 0.05, head: 8, color: P.orange });

  s.sticky(100, 392, 700, 76, {
    fill: P.blue,
    rot: -0.3,
    lines: [
      "CONVERT style codes: 101 = mm/dd/yyyy · 103 = dd/mm/yyyy · 112 = yyyymmdd",
      "120 = yyyy-mm-dd hh:mi:ss · 126 = ISO-8601 · TRY_CONVERT returns NULL on failure.",
    ],
    size: 12.5,
    lineH: 22,
  });

  return s.render();
}

function a4Precedence() {
  const s = new Sketch({
    w: 900,
    h: 520,
    title: "Data type precedence — who gets converted?",
    subtitle: "An expression of lower precedence is converted to the higher-precedence type",
    seed: 1431,
  });

  card(s, 120, 88, 720, 58, {
    fill: P.purple,
    align: "start",
    title: "Higher: user-defined > sql_variant > xml > datetimeoffset > datetime2 > datetime > smalldatetime > date > time",
    lines: [],
    titleSize: 12.5,
    titleY: 122,
  });
  card(s, 120, 156, 720, 52, {
    fill: P.blue,
    align: "start",
    title: "float > real > decimal > money > smallmoney > bigint > int > smallint > tinyint > bit",
    lines: [],
    titleSize: 13,
    titleY: 187,
  });
  card(s, 120, 218, 720, 58, {
    fill: P.slate,
    align: "start",
    title: "Lower: ntext > text > image > timestamp > uniqueidentifier > nvarchar > nchar > varchar > char > varbinary > binary",
    lines: [],
    titleSize: 12.2,
    titleY: 252,
  });
  s.arrow(70, 268, 70, 112, { sw: 2.2, head: 10, color: P.orange });
  label(s, 28, 194, "converts up", { size: 11, rot: -90 });

  card(s, 80, 288, 740, 132, {
    fill: P.yellow,
    align: "start",
    title: "Example: mixing INT and VARCHAR",
    lines: [
      "SELECT 5 + '2'  → 7      (the string '2' is converted to INT)",
      "SELECT '5' + 2  → 7      (INT wins; + is addition, not concatenation)",
      "SELECT '5' + '2' → '52'  (both VARCHAR → string concatenation)",
      "SELECT 'abc' + 5 → error converting VARCHAR to INT",
    ],
    titleSize: 16,
    lineSize: 12.5,
    lineH: 21,
    titleY: 318,
    lineStartY: 344,
  });

  s.sticky(120, 434, 660, 66, {
    fill: P.pink,
    rot: -0.3,
    lines: [
      "CAST / CONVERT override precedence. Guard mixed-type comparisons:",
      "an implicit conversion on an indexed column can stop an index seek.",
    ],
    size: 12.5,
    lineH: 22,
  });

  return s.render();
}

// ================================================================== PART 5 ==

function a5Crud() {
  const s = new Sketch({
    w: 900,
    h: 520,
    title: "The basic SQL command map",
    subtitle: "One table, one lifecycle: create → insert → select → update → delete → drop",
    seed: 1501,
  });

  const cards = [
    { x: 34, y: 92, fill: P.blue, title: "CREATE", lines: ["CREATE DATABASE ShopDB;", "CREATE TABLE dbo.Orders (...);", "defines structure: columns, keys, defaults"] },
    { x: 319, y: 92, fill: P.green, title: "INSERT", lines: ["INSERT INTO dbo.Orders", "(CustomerID, Total) VALUES (1, 99);", "adds new rows"] },
    { x: 604, y: 92, fill: P.yellow, title: "SELECT", lines: ["SELECT OrderID, Total FROM ...", "WHERE ... ORDER BY ...;", "reads rows, never changes them"] },
    { x: 34, y: 230, fill: P.peach, title: "UPDATE", lines: ["UPDATE dbo.Orders SET Total = 120", "WHERE OrderID = 1001;", "changes existing rows — always filter"] },
    { x: 319, y: 230, fill: P.pink, title: "DELETE vs TRUNCATE", lines: ["DELETE FROM ... WHERE ...;", "TRUNCATE TABLE dbo.Orders;", "removes rows; TRUNCATE resets IDENTITY"] },
    { x: 604, y: 230, fill: P.purple, title: "ALTER vs DROP", lines: ["ALTER TABLE ... ADD / DROP COLUMN", "DROP TABLE dbo.Orders;", "ALTER changes shape · DROP removes object"] },
  ];
  cards.forEach((c) => {
    card(s, c.x, c.y, 262, 120, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 16,
      lineSize: 11.2,
      lineH: 22,
      titleY: c.y + 30,
      lineStartY: c.y + 58,
    });
  });

  s.sticky(110, 378, 680, 76, {
    fill: P.yellow,
    rot: -0.2,
    lines: [
      "Safety rule: every UPDATE and DELETE in production gets a WHERE (or TOP) and is tested in a transaction first.",
      "TRUNCATE cannot use WHERE and deallocates pages; DROP removes the table definition itself.",
    ],
    size: 12.5,
    lineH: 22,
  });
  label(s, 450, 492, "Also: SELECT INTO makes a new table · INSERT INTO ... SELECT copies rows into an existing table.", { size: 12.5 });

  return s.render();
}

function a5Identity() {
  const s = new Sketch({
    w: 900,
    h: 500,
    title: "IDENTITY columns and the three identity functions",
    subtitle: "Auto-numbering: how to insert, retrieve and compare the generated values",
    seed: 1511,
  });

  s.box(34, 88, 832, 86, { fill: P.blue, hatch: true, r: 12, sw: 2 });
  s.put(56, 120, "IDENTITY(seed, increment) example", { size: 16, weight: "700", anchor: "start" });
  s.put(56, 146, "OrderID INT IDENTITY(1,1) PRIMARY KEY  →  first row 1, next 2, next 3 ...", { size: 12.5, weight: "600", anchor: "start", fill: MUTED });
  s.put(56, 166, "SET IDENTITY_INSERT dbo.Orders ON  →  insert explicit values (one table per session)", { size: 12, weight: "600", anchor: "start", fill: MUTED });

  const cards = [
    { x: 34, fill: P.green, title: "SCOPE_IDENTITY()", lines: ["last identity in current scope", "and current session", "PREFERRED after INSERT", "SELECT SCOPE_IDENTITY();"] },
    { x: 319, fill: P.yellow, title: "@@IDENTITY", lines: ["last identity in session", "any scope — including triggers", "can return a trigger's identity", "legacy — avoid in apps"] },
    { x: 604, fill: P.peach, title: "IDENT_CURRENT('Orders')", lines: ["last identity for a table", "across ANY session", "race condition under load", "diagnostics only"] },
  ];
  cards.forEach((c) => {
    card(s, c.x, 200, 262, 142, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 16,
      lineSize: 11.5,
      lineH: 23,
      titleY: 234,
      lineStartY: 262,
    });
  });

  s.sticky(120, 368, 660, 72, {
    fill: P.pink,
    rot: -0.3,
    lines: [
      "Trap: a trigger inserting into an audit table changes @@IDENTITY but not SCOPE_IDENTITY().",
      "Application code should use SCOPE_IDENTITY() (or OUTPUT inserted.ID).",
    ],
    size: 12.5,
    lineH: 22,
  });
  label(s, 450, 476, "Identity is tied to one table; a SEQUENCE is a standalone number generator shared by many tables.", { size: 12.5 });

  return s.render();
}

function a5Sequence() {
  const s = new Sketch({
    w: 900,
    h: 520,
    title: "SEQUENCE vs IDENTITY",
    subtitle: "Both generate numbers — a SEQUENCE is independent and reusable",
    seed: 1521,
  });

  card(s, 34, 92, 400, 200, {
    fill: P.blue,
    title: "IDENTITY column property",
    lines: [
      "attached to one table column",
      "generated automatically on INSERT",
      "cannot be reused by another table",
      "IDENTITY_INSERT for explicit values",
      "SCOPE_IDENTITY() to get the last value",
    ],
    titleSize: 18,
    lineSize: 12.5,
    lineH: 26,
    titleY: 130,
    lineStartY: 162,
  });
  card(s, 466, 92, 400, 200, {
    fill: P.yellow,
    title: "SEQUENCE object",
    lines: [
      "independent database object",
      "NEXT VALUE FOR seq anywhere",
      "share one sequence across tables",
      "INCREMENT can be negative; CYCLE optional",
      "CACHE optional for performance",
    ],
    titleSize: 18,
    lineSize: 12.5,
    lineH: 26,
    titleY: 130,
    lineStartY: 162,
  });

  s.box(60, 310, 780, 110, { fill: P.slate, hatch: true, r: 10, sw: 2 });
  s.put(82, 340, "CREATE SEQUENCE dbo.OrderSeq AS BIGINT START WITH 1000 INCREMENT BY 10 CACHE 50;", { size: 12.5, weight: "600", anchor: "start" });
  s.put(82, 366, "SELECT NEXT VALUE FOR dbo.OrderSeq;   -- 1000, then 1010, 1020 ...", { size: 12.5, weight: "600", anchor: "start" });
  s.put(82, 392, "SELECT current_value FROM sys.sequences WHERE name = 'OrderSeq';", { size: 12.5, weight: "600", anchor: "start" });

  s.sticky(110, 438, 680, 66, {
    fill: P.green,
    rot: -0.3,
    lines: [
      "Use SEQUENCE to get numbers before the INSERT, share a counter across tables,",
      "or control cache/cycle behaviour. Use IDENTITY for simple per-table surrogate keys.",
    ],
    size: 12.5,
    lineH: 22,
  });

  return s.render();
}

function a5Batch() {
  const s = new Sketch({
    w: 900,
    h: 510,
    title: "SELECT INTO, INSERT ... SELECT, DEFAULT and GO",
    subtitle: "Copying rows, default values and batch boundaries",
    seed: 1531,
  });

  const cards = [
    { x: 34, y: 92, fill: P.green, title: "SELECT INTO — creates a new table", lines: ["SELECT * INTO dbo.OrdersBackup", "FROM dbo.Orders;", "table must not exist; copies rows + identity", "indexes / constraints / triggers are NOT copied"] },
    { x: 466, y: 92, fill: P.blue, title: "INSERT ... SELECT — appends rows", lines: ["INSERT INTO dbo.OrdersArchive (OrderID, Total)", "SELECT OrderID, Total FROM dbo.Orders", "WHERE OrderDate < '2026-01-01';", "target table must already exist"] },
    { x: 34, y: 240, fill: P.yellow, title: "DEFAULT values", lines: ["Status VARCHAR(20) NOT NULL DEFAULT 'New'", "INSERT INTO dbo.Orders (CustomerID) VALUES (1);", "omitted column gets 'New'; DEFAULT keyword too"] },
    { x: 466, y: 240, fill: P.peach, title: "GO — batch separator (client tool)", lines: ["not a T-SQL statement — used by SSMS / sqlcmd", "separates batches; local variables die at GO", "CREATE VIEW / PROC / FUNCTION must be first in batch"] },
  ];
  cards.forEach((c) => {
    card(s, c.x, c.y, 400, 140, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 15.5,
      lineSize: 11.3,
      lineH: 21,
      titleY: c.y + 28,
      lineStartY: c.y + 55,
    });
  });

  s.sticky(100, 396, 700, 74, {
    fill: P.pink,
    rot: -0.2,
    lines: [
      "Common error: 'CREATE VIEW must be the only statement in the batch' → put GO before it.",
      "GO is not sent to SQL Server; tools split the script at GO and send each batch separately.",
    ],
    size: 12.5,
    lineH: 22,
  });

  return s.render();
}

// ================================================================== PART 6 ==

function a6Precedence() {
  const s = new Sketch({
    w: 900,
    h: 520,
    title: "Operator precedence in T-SQL",
    subtitle: "Higher rows bind first — use parentheses when in doubt",
    seed: 1601,
  });

  const rungs = [
    { fill: P.purple, text: "~   (bitwise NOT)" },
    { fill: P.blue, text: "*   /   %   (multiply, divide, modulo)" },
    { fill: P.green, text: "+   -   +   (add, subtract, string concatenation)" },
    { fill: P.peach, text: "&   ^   |   (bitwise AND, XOR, OR — evaluated left to right)" },
    { fill: P.yellow, text: "=  >  <  >=  <=  <>  !=  !>  !<   (comparison)" },
    { fill: P.slate, text: "NOT" },
    { fill: P.blue, text: "AND" },
    { fill: P.pink, text: "ALL   ANY   BETWEEN   IN   LIKE   OR" },
  ];
  rungs.forEach((r, i) => {
    const y = 82 + i * 40;
    s.box(140, y, 620, 32, { fill: r.fill, hatch: true, r: 8, sw: 1.8 });
    s.put(450, y + 21, r.text, { size: 12.8, weight: "700" });
  });

  label(s, 450, 426, "Use ( ) to override precedence — 1 + 2 * 3 = 7, but (1 + 2) * 3 = 9", { size: 13 });

  s.sticky(120, 440, 660, 64, {
    fill: P.yellow,
    rot: -0.2,
    lines: [
      "AND binds before OR: A OR B AND C means A OR (B AND C).",
      "Comparisons bind before NOT, and NOT binds before AND.",
    ],
    size: 12.5,
    lineH: 22,
  });

  return s.render();
}

function a6Null() {
  const s = new Sketch({
    w: 900,
    h: 460,
    title: "NULL and three-valued logic",
    subtitle: "TRUE, FALSE and UNKNOWN — NULL means unknown, not zero or empty",
    seed: 1611,
  });

  const cards = [
    { x: 34, fill: P.pink, title: "NULL is not...", lines: ["not 0", "not '' (empty string)", "not false or a date", "means missing / unknown"] },
    { x: 319, fill: P.yellow, title: "Comparing with NULL", lines: ["NULL = NULL → UNKNOWN", "NULL <> NULL → UNKNOWN", "NULL + 1 → NULL", "WHERE UNKNOWN → row filtered"] },
    { x: 604, fill: P.blue, title: "Truth table (AND / OR)", lines: ["TRUE AND UNKNOWN → UNKNOWN", "FALSE AND UNKNOWN → FALSE", "TRUE OR UNKNOWN → TRUE", "FALSE OR UNKNOWN → UNKNOWN"] },
  ];
  cards.forEach((c) => {
    card(s, c.x, 88, 262, 136, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 15.5,
      lineSize: 11.3,
      lineH: 21,
      titleY: 118,
      lineStartY: 144,
    });
  });

  card(s, 70, 234, 760, 118, {
    fill: P.green,
    align: "start",
    title: "Handling NULL safely",
    lines: [
      "IS NULL / IS NOT NULL   →   WHERE Email IS NULL",
      "ISNULL(Email, 'none')   →   replaces NULL; returns type of first argument",
      "COALESCE(Email, AltEmail, 'none')   →   first non-NULL (ANSI)",
      "NULLIF(Total, 0)   →   returns NULL when equal (avoids divide-by-zero)",
    ],
    titleSize: 15.5,
    lineSize: 12,
    lineH: 20,
    titleY: 260,
    lineStartY: 284,
  });

  s.sticky(100, 362, 700, 72, {
    fill: P.pink,
    rot: -0.2,
    lines: [
      "Trap: NOT IN (1, 2, NULL) never matches anything — use NOT EXISTS instead.",
      "COUNT(*) counts rows; COUNT(column) skips NULL. SUM/AVG/MIN/MAX also ignore NULL.",
    ],
    size: 12.5,
    lineH: 22,
  });

  return s.render();
}

function a6Predicates() {
  const s = new Sketch({
    w: 900,
    h: 490,
    title: "BETWEEN, IN and LIKE",
    subtitle: "Three shortcuts for readable WHERE clauses",
    seed: 1621,
  });

  const cards = [
    { x: 34, fill: P.blue, title: "BETWEEN a AND b", lines: ["inclusive on both ends", "Total BETWEEN 100 AND 500", "same as Total >= 100 AND Total <= 500", "works for numbers and dates"] },
    { x: 319, fill: P.green, title: "IN / NOT IN", lines: ["Status IN ('New', 'Paid')", "matches ANY value in the list", "NOT IN + NULL → UNKNOWN → no rows", "prefer NOT EXISTS for nullable lists"] },
    { x: 604, fill: P.yellow, title: "LIKE and wildcards", lines: ["% = any string (including empty)", "_ = exactly one character", "[A-Z] = one char in range", "[^0-9] = not a digit · ESCAPE '\\'"] },
  ];
  cards.forEach((c) => {
    card(s, c.x, 92, 262, 152, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 16,
      lineSize: 11.3,
      lineH: 23,
      titleY: 126,
      lineStartY: 154,
    });
  });

  s.box(50, 264, 800, 112, { fill: P.slate, hatch: true, r: 10, sw: 2 });
  s.put(72, 292, "Examples", { size: 15.5, weight: "700", anchor: "start" });
  s.put(72, 316, "SELECT * FROM dbo.Orders WHERE OrderDate >= '2026-01-01' AND OrderDate < '2026-02-01';", { size: 11.8, weight: "600", anchor: "start" });
  s.put(72, 340, "SELECT * FROM dbo.Customers WHERE Email LIKE '%@example.com';", { size: 11.8, weight: "600", anchor: "start" });
  s.put(72, 364, "SELECT * FROM dbo.Orders WHERE Status IN ('New', 'Paid') AND Total BETWEEN 100 AND 500;", { size: 11.8, weight: "600", anchor: "start" });

  s.sticky(100, 394, 700, 72, {
    fill: P.pink,
    rot: -0.2,
    lines: [
      "NOT IN trap: WHERE Status NOT IN ('New', NULL) returns no rows",
      "because 'Paid' <> NULL is UNKNOWN. Use NOT EXISTS, or add Status IS NOT NULL.",
    ],
    size: 12.5,
    lineH: 22,
  });

  return s.render();
}

function a6ExistsAnyAll() {
  const s = new Sketch({
    w: 900,
    h: 490,
    title: "EXISTS, ANY and ALL",
    subtitle: "Subquery predicates that test for rows or compare a value with a set",
    seed: 1631,
  });

  card(s, 34, 92, 400, 144, {
    fill: P.blue,
    title: "EXISTS / NOT EXISTS",
    lines: [
      "tests whether a correlated subquery returns any row",
      "stops at the first match (often fast)",
      "NULL-safe — no three-valued surprise",
      "WHERE EXISTS (SELECT 1 FROM ... WHERE ...)",
    ],
    titleSize: 17,
    lineSize: 12,
    lineH: 23,
    titleY: 128,
    lineStartY: 156,
  });
  card(s, 466, 92, 400, 144, {
    fill: P.yellow,
    title: "ANY / ALL (and SOME)",
    lines: [
      "compare a value with a set of values",
      "Total > ANY (SELECT Amount FROM ...)",
      "Total > ALL (SELECT Amount FROM ...)",
      "ANY = at least one · ALL = every row",
    ],
    titleSize: 17,
    lineSize: 12,
    lineH: 23,
    titleY: 128,
    lineStartY: 156,
  });

  s.box(50, 246, 800, 112, { fill: P.slate, hatch: true, r: 10, sw: 2 });
  s.put(72, 274, "Example: customers with at least one order over 500", { size: 15.5, weight: "700", anchor: "start" });
  s.put(72, 300, "SELECT c.CustomerID, c.Name FROM dbo.Customers c", { size: 12, weight: "600", anchor: "start" });
  s.put(72, 324, "WHERE EXISTS (SELECT 1 FROM dbo.Orders o WHERE o.CustomerID = c.CustomerID AND o.Total > 500);", { size: 12, weight: "600", anchor: "start" });
  s.put(72, 348, "SELECT OrderID FROM dbo.Orders WHERE Total > ALL (SELECT Total FROM dbo.Orders WHERE CustomerID = 1);", { size: 12, weight: "600", anchor: "start" });

  s.sticky(100, 374, 700, 74, {
    fill: P.pink,
    rot: -0.2,
    lines: [
      "Empty subquery: ALL is TRUE (vacuously) and ANY is FALSE.",
      "ALL with a NULL can make the whole condition UNKNOWN. SOME is a synonym for ANY.",
    ],
    size: 12.5,
    lineH: 22,
  });

  return s.render();
}

function a6Case() {
  const s = new Sketch({
    w: 900,
    h: 490,
    title: "CASE, IIF and NULL helper expressions",
    subtitle: "Turn conditions into values — without repeating the expression",
    seed: 1641,
  });

  s.box(34, 88, 832, 124, { fill: P.yellow, hatch: true, r: 12, sw: 2 });
  s.put(56, 118, "CASE — two forms", { size: 16, weight: "700", anchor: "start" });
  s.put(56, 144, "Searched:  CASE WHEN Total >= 1000 THEN 'VIP' WHEN Total >= 500 THEN 'Gold' ELSE 'Standard' END", { size: 12.3, weight: "600", anchor: "start" });
  s.put(56, 170, "Simple:    CASE Status WHEN 'N' THEN 'New' WHEN 'P' THEN 'Paid' ELSE 'Unknown' END", { size: 12.3, weight: "600", anchor: "start" });
  s.put(56, 194, "Simple CASE never matches NULL with WHEN NULL — use searched CASE WHEN Status IS NULL.", { size: 12, weight: "600", anchor: "start", fill: P.orange });

  card(s, 34, 232, 400, 124, {
    fill: P.green,
    title: "IIF(condition, true_value, false_value)",
    lines: [
      "IIF(Total > 0, 'Positive', 'Zero or less')",
      "SQL Server 2012+ shorthand for CASE",
      "prefer CASE for complex or nested logic",
    ],
    titleSize: 15.5,
    lineSize: 11.8,
    lineH: 23,
    titleY: 266,
    lineStartY: 294,
  });
  card(s, 466, 232, 400, 124, {
    fill: P.blue,
    title: "COALESCE · ISNULL · NULLIF",
    lines: [
      "COALESCE(a, b, c) → first non-NULL (ANSI)",
      "ISNULL(a, 'x') → replace NULL with 'x' (2 args)",
      "NULLIF(a, b) → NULL if a = b, else a",
    ],
    titleSize: 16,
    lineSize: 11.8,
    lineH: 23,
    titleY: 266,
    lineStartY: 294,
  });

  s.sticky(100, 378, 700, 74, {
    fill: P.pink,
    rot: -0.2,
    lines: [
      "COALESCE is ANSI standard and accepts many arguments; ISNULL is T-SQL only and takes two.",
      "NULLIF(Total, 0) returns NULL for zero totals — useful before dividing.",
    ],
    size: 12.5,
    lineH: 22,
  });

  return s.render();
}

// ================================================================== PART 7 ==

function a7Aggregate() {
  const s = new Sketch({
    w: 900,
    h: 490,
    title: "Aggregate functions",
    subtitle: "Collapse many rows into one value — NULLs are ignored (except COUNT(*))",
    seed: 1701,
  });

  const top = [
    { x: 34, fill: P.blue, title: "COUNT", lines: ["COUNT(*) → all rows", "COUNT(col) → non-NULL values", "COUNT(DISTINCT col) → unique"] },
    { x: 319, fill: P.green, title: "SUM", lines: ["adds numeric values", "ignores NULL", "SELECT SUM(Total) FROM Orders;"] },
    { x: 604, fill: P.yellow, title: "AVG", lines: ["average of non-NULL values", "AVG of INT does integer division!", "cast to DECIMAL for decimals"] },
  ];
  top.forEach((c) => {
    card(s, c.x, 92, 262, 128, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 18,
      lineSize: 12,
      lineH: 23,
      titleY: 128,
      lineStartY: 158,
    });
  });

  card(s, 150, 238, 280, 108, {
    fill: P.peach,
    title: "MIN",
    lines: ["smallest non-NULL value", "numbers, dates or strings"],
    titleSize: 17,
    lineSize: 12,
    lineH: 23,
    titleY: 272,
    lineStartY: 300,
  });
  card(s, 470, 238, 280, 108, {
    fill: P.purple,
    title: "MAX",
    lines: ["largest non-NULL value", "MAX(date) → latest date"],
    titleSize: 17,
    lineSize: 12,
    lineH: 23,
    titleY: 272,
    lineStartY: 300,
  });

  s.sticky(100, 370, 700, 84, {
    fill: P.green,
    rot: -0.2,
    lines: [
      "GROUP BY groups rows before aggregation; HAVING filters groups after aggregation.",
      "WHERE filters rows before grouping. AVG(INT) truncates — cast first:",
      "SELECT AVG(CAST(Total AS DECIMAL(10,2))) FROM dbo.Orders;",
    ],
    size: 12.2,
    lineH: 22,
  });

  return s.render();
}

function a7String() {
  const s = new Sketch({
    w: 900,
    h: 520,
    title: "String functions cheat sheet",
    subtitle: "Extract, search, replace, join and split text",
    seed: 1711,
  });

  sketchTable(s, {
    x: 26,
    y: 86,
    widths: [128, 276],
    headH: 38,
    rowH: 44,
    headers: ["Function", "Returns / example"],
    rows: [
      ["LEN(s)", ["length, ignoring trailing spaces", "LEN('SQL  ') → 3"]],
      ["LEFT(s, n)", ["first n characters", "LEFT('SQL Server', 3) → 'SQL'"]],
      ["RIGHT(s, n)", ["last n characters", "RIGHT('SQL Server', 6) → 'Server'"]],
      ["SUBSTRING", ["SUBSTRING(s, start, length)", "1-based: SUBSTRING('SQL Server', 5, 3) → 'Ser'"]],
      ["CHARINDEX", ["position of substring; 0 if missing", "CHARINDEX('SQL', 'SQL Server') → 1"]],
      ["PATINDEX", ["position using wildcards", "PATINDEX('%[0-9]%', 'a1b') → 2"]],
    ],
  });

  sketchTable(s, {
    x: 452,
    y: 86,
    widths: [146, 286],
    headH: 38,
    rowH: 44,
    headers: ["Function", "Returns / example"],
    rows: [
      ["REPLACE", ["REPLACE(s, old, new)", "REPLACE('a-b', '-', ' ') → 'a b'"]],
      ["STUFF", ["delete len chars, insert new text", "STUFF('SQL Server', 4, 6, '2026') → 'SQL 2026'"]],
      ["CONCAT", ["joins args; NULL becomes ''", "CONCAT('A', NULL, 'B') → 'AB'"]],
      ["TRIM", ["removes leading/trailing spaces", "TRIM('  hi  ') → 'hi' (2017+)"]],
      ["STRING_AGG", ["joins row values with a separator", "STRING_AGG(Name, ', ') (2017+)"]],
      ["STRING_SPLIT", ["splits a string into rows", "STRING_SPLIT('a,b,c', ',') (2016+)"]],
    ],
  });

  s.sticky(80, 414, 740, 82, {
    fill: P.blue,
    rot: -0.2,
    lines: [
      "Positions are 1-based; CHARINDEX and PATINDEX return 0 when a match is not found.",
      "STRING_AGG needs WITHIN GROUP (ORDER BY ...) for deterministic order.",
      "STRING_SPLIT has no guaranteed row order unless you use enable_ordinal (SQL Server 2022+).",
    ],
    size: 12.2,
    lineH: 22,
  });

  return s.render();
}

function a7Date() {
  const s = new Sketch({
    w: 900,
    h: 520,
    title: "Date and time functions",
    subtitle: "Build, shift, diff and format dates in T-SQL",
    seed: 1721,
  });

  const cards = [
    { x: 34, fill: P.blue, title: "Current time", lines: ["GETDATE() → DATETIME local", "SYSDATETIME() → DATETIME2 local", "SYSUTCDATETIME() → UTC", "CURRENT_TIMESTAMP = GETDATE()"] },
    { x: 319, fill: P.green, title: "Shift & difference", lines: ["DATEADD(day, 7, d)", "DATEDIFF(day, start, end) → int", "DATEDIFF_BIG(...) → bigint", "counts boundary crossings"] },
    { x: 604, fill: P.yellow, title: "Parts & end of month", lines: ["DATEPART(month, d) → int", "DATENAME(month, d) → name", "EOMONTH(d) → last day of month", "DATEPART(weekday, d)"] },
  ];
  cards.forEach((c) => {
    card(s, c.x, 92, 262, 146, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 16.5,
      lineSize: 11.5,
      lineH: 23,
      titleY: 126,
      lineStartY: 154,
    });
  });

  s.box(50, 254, 800, 140, { fill: P.slate, hatch: true, r: 10, sw: 2 });
  s.put(72, 284, "Examples (date parts: year, quarter, month, day, weekday, hour, minute, second, millisecond ...)", { size: 14, weight: "700", anchor: "start" });
  s.put(72, 310, "SELECT DATEADD(day, 7, '2026-12-17');             -- 2026-12-24", { size: 12.3, weight: "600", anchor: "start" });
  s.put(72, 332, "SELECT DATEDIFF(day, '2026-12-01', '2026-12-17');   -- 16", { size: 12.3, weight: "600", anchor: "start" });
  s.put(72, 354, "SELECT DATEPART(month, '2026-12-17');        -- 12", { size: 12.3, weight: "600", anchor: "start" });
  s.put(72, 376, "SELECT DATENAME(month, '2026-12-17');        -- December", { size: 12.3, weight: "600", anchor: "start" });

  s.sticky(120, 406, 660, 84, {
    fill: P.pink,
    rot: -0.2,
    lines: [
      "Trap: DATEDIFF counts boundaries, not full units.",
      "DATEDIFF(year, '2026-12-31', '2027-01-01') = 1 even though only one day passed.",
      "EOMONTH('2026-12-17') → 2026-12-31; use DATEADD(day, -1, DATEFROMPARTS(...)) if needed.",
    ],
    size: 12.2,
    lineH: 22,
  });

  return s.render();
}

function a7Math() {
  const s = new Sketch({
    w: 900,
    h: 490,
    title: "Mathematical functions",
    subtitle: "Rounding, sign, powers and roots",
    seed: 1731,
  });

  const top = [
    { x: 28, fill: P.blue, title: "ROUND", lines: ["ROUND(12.345, 2) → 12.35", "negative length rounds left", "3rd arg ≠ 0 truncates"] },
    { x: 236, fill: P.green, title: "CEILING", lines: ["smallest integer ≥ x", "CEILING(4.2) → 5", "CEILING(-4.2) → -4"] },
    { x: 444, fill: P.yellow, title: "FLOOR", lines: ["largest integer ≤ x", "FLOOR(4.8) → 4", "FLOOR(-4.2) → -5"] },
    { x: 652, fill: P.peach, title: "ABS", lines: ["absolute value", "ABS(-7) → 7", "removes the sign only"] },
  ];
  top.forEach((c) => {
    card(s, c.x, 92, 198, 130, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 16.5,
      lineSize: 11.5,
      lineH: 22,
      titleY: 126,
      lineStartY: 154,
    });
  });

  const bottom = [
    { x: 34, fill: P.purple, title: "POWER", lines: ["POWER(base, exponent)", "POWER(2, 10) → 1024", "returns same type as base"] },
    { x: 319, fill: P.blue, title: "SQRT", lines: ["square root", "SQRT(144) → 12", "numeric input only"] },
    { x: 604, fill: P.pink, title: "RAND", lines: ["float between 0 and 1", "RAND() random each call", "RAND(seed) repeatable sequence"] },
  ];
  bottom.forEach((c) => {
    card(s, c.x, 240, 262, 118, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 17,
      lineSize: 12,
      lineH: 22,
      titleY: 274,
      lineStartY: 302,
    });
  });

  s.sticky(120, 382, 660, 76, {
    fill: P.yellow,
    rot: -0.2,
    lines: [
      "RAND() is not cryptographic and is evaluated per call/row; use a seed for repeatable test data.",
      "ROUND on an INT does nothing — cast to DECIMAL or FLOAT first (and ROUND returns the same type).",
    ],
    size: 12.5,
    lineH: 22,
  });

  return s.render();
}

function a7System() {
  const s = new Sketch({
    w: 900,
    h: 520,
    title: "System, metadata and NULL helper functions",
    subtitle: "Who am I, what database, what object, what version?",
    seed: 1741,
  });

  sketchTable(s, {
    x: 26,
    y: 86,
    widths: [150, 264],
    headH: 38,
    rowH: 40,
    headers: ["Function", "Returns / example"],
    rows: [
      ["ISNULL", ["ISNULL(x, 'fallback') → 2 args", "returns type of first argument"]],
      ["COALESCE", ["first non-NULL of many args", "ANSI standard, short-circuits"]],
      ["NULLIF", ["NULL if equal, else first value", "NULLIF(Total, 0)"]],
      ["CHOOSE", ["CHOOSE(2, 'a', 'b', 'c') → 'b'", "1-based; out of range → NULL"]],
      ["GREATEST", ["greatest value in a list", "GREATEST(3, 7, 5) → 7 (2022+)"]],
      ["LEAST", ["least value in a list", "LEAST(3, 7, 5) → 3 (2022+)"]],
    ],
    badgeCol: true,
  });

  sketchTable(s, {
    x: 456,
    y: 86,
    widths: [154, 264],
    headH: 38,
    rowH: 40,
    headers: ["Function", "Returns / example"],
    rows: [
      ["@@VERSION", ["version, OS and architecture", "SELECT @@VERSION;"]],
      ["DB_NAME()", ["current database name", "SELECT DB_NAME();"]],
      ["SUSER_NAME()", ["current login name", "SELECT SUSER_NAME();"]],
      ["SYSTEM_USER", ["current login name (no parens)", "SELECT SYSTEM_USER;"]],
      ["OBJECT_ID", ["object id for 'dbo.Orders'", "IF OBJECT_ID('dbo.Orders') IS NOT NULL"]],
      ["OBJECT_NAME", ["object name for an id", "OBJECT_NAME(OBJECT_ID('dbo.Orders'))"]],
      ["COL_LENGTH", ["column length in bytes", "COL_LENGTH('dbo.Orders', 'Total')"]],
    ],
    badgeCol: true,
  });

  s.sticky(80, 414, 740, 82, {
    fill: P.green,
    rot: -0.2,
    lines: [
      "CHOOSE returns NULL for an out-of-range index and evaluates all arguments in some plans.",
      "OBJECT_ID / OBJECT_NAME / COL_LENGTH are handy for existence checks and dynamic SQL.",
      "GREATEST and LEAST are available in SQL Server 2022 (16.x) and later.",
    ],
    size: 12.2,
    lineH: 22,
  });

  return s.render();
}

function a7Json() {
  const s = new Sketch({
    w: 900,
    h: 580,
    title: "JSON functions in T-SQL",
    subtitle: "Validate, extract and modify JSON stored in NVARCHAR",
    seed: 1751,
  });

  const cards = [
    { x: 34, y: 92, fill: P.blue, title: "ISJSON(json)", lines: ["returns 1 if valid JSON, 0 if not", "NULL input → NULL", "use in CHECK constraints to validate"] },
    { x: 466, y: 92, fill: P.green, title: "JSON_VALUE(json, '$.path')", lines: ["extracts a scalar → nvarchar(4000)", "returns NULL if path not found (lax mode)", "cast result if you need a number/date"] },
    { x: 34, y: 228, fill: P.yellow, title: "JSON_QUERY(json, '$.path')", lines: ["extracts an object or array", "returns JSON text, not a scalar", "use when the result is itself JSON"] },
    { x: 466, y: 228, fill: P.peach, title: "JSON_MODIFY(json, '$.path', value)", lines: ["returns the updated JSON string", "does not update the table by itself", "UPDATE ... SET JsonCol = JSON_MODIFY(...)"] },
  ];
  cards.forEach((c) => {
    card(s, c.x, c.y, 400, 120, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 15.5,
      lineSize: 11.8,
      lineH: 22,
      titleY: c.y + 30,
      lineStartY: c.y + 58,
    });
  });

  s.box(50, 362, 800, 122, { fill: P.slate, hatch: true, r: 10, sw: 2 });
  s.put(72, 390, "Example", { size: 15.5, weight: "700", anchor: "start" });
  s.put(72, 414, "DECLARE @j NVARCHAR(MAX) = N'{\"customer\":{\"name\":\"Asha\"},\"items\":[1,2],\"status\":\"New\"}';", { size: 11.6, weight: "600", anchor: "start" });
  s.put(72, 436, "SELECT ISJSON(@j) AS valid, JSON_VALUE(@j, '$.customer.name') AS name,", { size: 11.6, weight: "600", anchor: "start" });
  s.put(112, 456, "JSON_QUERY(@j, '$.items') AS items;", { size: 11.6, weight: "600", anchor: "start" });
  s.put(72, 476, "UPDATE dbo.Orders SET Payload = JSON_MODIFY(Payload, '$.status', 'Paid') WHERE OrderID = 1001;", { size: 11.6, weight: "600", anchor: "start" });

  s.sticky(90, 494, 720, 72, {
    fill: P.pink,
    rot: -0.2,
    lines: [
      "JSON_VALUE returns nvarchar(4000) — cast it for numbers/dates; use JSON_QUERY for objects/arrays.",
      "JSON_MODIFY returns a new JSON string; persist it with UPDATE. Use 'strict $.path' to error on missing paths.",
    ],
    size: 12.2,
    lineH: 22,
  });

  return s.render();
}

module.exports = {
  a1Map,
  a1Differences,
  a1Verbs,
  a1Transactions,
  a2Integers,
  a2Float,
  a2Special,
  a2Choose,
  a2Pick,
  a3Strings,
  a3CharVsVarchar,
  a3Unicode,
  a3Max,
  a4Dates,
  a4DateCompare,
  a4Conversion,
  a4Precedence,
  a5Crud,
  a5Identity,
  a5Sequence,
  a5Batch,
  a6Precedence,
  a6Null,
  a6Predicates,
  a6ExistsAnyAll,
  a6Case,
  a7Aggregate,
  a7String,
  a7Date,
  a7Math,
  a7System,
  a7Json,
};
