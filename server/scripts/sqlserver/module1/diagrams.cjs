// Hand-drawn "notebook sketch" diagrams for the SQL Server track (Module 1).
// Styled after the EatCode reference set: wobbly ink borders, pastel hatched
// fills, sticky notes with folded corners, orange annotations, circled numbers,
// stars and hand-drawn arrows.

const { Sketch, P } = require("./sketch.cjs");

const MUTED = "#334155";
const SUB = "#475569";

function card(s, x, y, w, h, opts = {}) {
  const {
    fill = P.yellow,
    title = "",
    lines = [],
    titleSize = 18,
    lineSize = 13.5,
    lineH = 24,
    hatch = true,
    badge = null,
    align = "center",
    dash = null,
    titleY = null,
    lineStartY = null,
    titleFill = null,
    lineFill = MUTED,
    sketchStroke = null,
  } = opts;
  s.box(x, y, w, h, {
    fill,
    hatch,
    dash,
    stroke: sketchStroke || "#1F2937",
  });
  const cx = align === "start" ? x + 24 : x + w / 2;
  const anchor = align === "start" ? "start" : "middle";
  if (badge != null) s.badge(x + 4, y + 4, badge);
  const ty = titleY ?? y + (badge != null ? 36 : 32);
  if (title) {
    s.put(cx + (badge != null && align !== "start" ? 9 : 0), ty, title, {
      size: titleSize,
      weight: "700",
      anchor,
      fill: titleFill || "#1F2937",
    });
  }
  const sy = lineStartY ?? (title ? ty + 27 : y + 30);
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
  s.el(
    s.put(x, y, str, {
      size,
      fill,
      weight,
      anchor,
      rot,
    })
  );
}

// ---------------------------------------------------------------- Part 1 ---

function p1Layers() {
  const s = new Sketch({
    w: 900,
    h: 490,
    title: "Each layer adds a guarantee",
    subtitle: "Data  →  DBMS  →  RDBMS  →  Microsoft SQL Server",
    seed: 11,
  });

  const rows = [
    { y: 98, fill: P.slate, title: "Data", lines: ["42  ·  'Asha'  ·  2026-12-17  —  facts with no meaning on their own"] },
    { y: 178, fill: P.peach, title: "DBMS", lines: ["software that stores, secures, queries, backs up and controls access"] },
    { y: 258, fill: P.green, title: "RDBMS", lines: ["tables + keys + relations + ACID transactions + SQL"] },
    { y: 338, fill: P.yellow, title: "Microsoft SQL Server", lines: ["RDBMS + T-SQL + tools  ·  runs on Windows and Linux"] },
  ];

  rows.forEach((row, i) => {
    card(s, 118, row.y, 512, 64, {
      fill: row.fill,
      title: row.title,
      lines: row.lines,
      titleSize: 18,
      lineSize: 13,
      badge: i + 1,
      titleY: row.y + 27,
      lineStartY: row.y + 51,
    });
    if (i < rows.length - 1) {
      // spacing between layers is carried by the upward guarantees arrow
    }
  });

  // Upward "guarantees" arrow on the left
  s.arrow(66, 404, 66, 96, { sw: 2.4, curve: 0.04, color: P.orange });
  label(s, 34, 250, "more", { size: 12.5, rot: -90 });
  label(s, 50, 250, "guarantees", { size: 12.5, rot: -90 });

  // Right-hand notes
  s.sticky(668, 108, 204, 84, {
    fill: P.yellow,
    rot: -1.4,
    lines: ["SQL Server is an", "RDBMS, which is", "a DBMS."],
    size: 14,
    lineH: 22,
  });
  s.sticky(668, 230, 204, 90, {
    fill: P.blue,
    rot: 1.1,
    lines: ["NoSQL stores are", "DBMSes, but not", "relational ones."],
    size: 14,
    lineH: 22,
  });
  s.sticky(668, 350, 204, 84, {
    fill: P.pink,
    rot: -0.8,
    lines: ["A spreadsheet is", "not a DBMS: no", "concurrency or ACID."],
    size: 13.5,
    lineH: 22,
  });

  s.arrow(760, 252, 760, 198, { sw: 1.8, dashed: true, curve: -0.15, color: P.orange });
  s.star(596, 370, 13, { fill: P.yellowDeep });
  label(s, 450, 448, "RDBMS is a type of DBMS — every RDBMS is a DBMS, not the other way round.", { size: 14.5, rot: -0.4 });

  return s.render();
}

function p1Hierarchy() {
  const s = new Sketch({
    w: 900,
    h: 520,
    title: "Instance → database → schema → table",
    subtitle: "Containers inside containers  ·  four-part name = SERVER.Database.Schema.Table",
    seed: 21,
  });

  s.dashedBox(28, 88, 552, 344, {
    label: "SQL Server instance   SERVER\\SQLEXPRESS",
    labelFill: P.orange,
    labelSize: 14,
    labelX: 60,
    labelY: 112,
    dash: "9 7",
  });

  s.box(52, 128, 504, 284, { fill: P.blue, hatch: true });
  s.put(96, 154, "Database   ShopDB", { size: 15.5, anchor: "start", weight: "700" });

  s.box(78, 168, 452, 224, { fill: P.green, hatch: true });
  s.put(122, 193, "Schema   sales", { size: 15, anchor: "start", weight: "700" });

  s.box(104, 208, 400, 164, { fill: P.peach, hatch: true });
  s.put(148, 231, "Table   Orders", { size: 14.5, anchor: "start", weight: "700" });
  s.star(480, 226, 11, { fill: P.yellowDeep });

  // Hand-drawn mini table
  const tx = 124;
  const ty = 244;
  const cols = ["OrderID", "Customer", "Total", "CreatedAt"];
  const cw = 92;
  const hh = 32;
  const rh = 30;
  const totalH = hh + rh * 2;
  s.box(tx, ty, cw * 4, totalH, { fill: P.white, hatch: false, r: 4, sw: 1.6 });
  cols.forEach((c, i) => {
    s.put(tx + cw * i + cw / 2, ty + 21, c, { size: 11.5, weight: "700" });
    if (i > 0) s.line(tx + cw * i, ty, tx + cw * i, ty + totalH, { sw: 1.2 });
  });
  s.line(tx, ty + hh, tx + cw * 4, ty + hh, { sw: 1.2 });
  const rows = [
    ["1001", "Asha", "249.00", "2026-12-17"],
    ["1002", "Ravi", "89.50", "2026-12-17"],
  ];
  rows.forEach((row, r) => {
    const ry = ty + hh + r * rh;
    if (r > 0) s.line(tx, ry, tx + cw * 4, ry, { sw: 1.2 });
    row.forEach((cell, c) => {
      s.put(tx + cw * c + cw / 2, ry + 21, cell, { size: 11, fill: r ? SUB : MUTED });
    });
  });
  s.pill(154, 346, 140, 24, "rows = records", { fill: P.white, size: 11.5 });
  s.pill(302, 346, 156, 24, "columns = fields", { fill: P.white, size: 11.5 });

  // Right-hand notes
  s.sticky(618, 100, 254, 112, {
    fill: P.yellow,
    rot: 1.2,
    lines: ["Two schemas in one DB", "can both have Orders:", "sales.Orders", "archive.Orders"],
    size: 13.5,
    lineH: 23,
  });
  s.dashedBox(628, 244, 234, 108, {
    label: "Four-part name",
    labelFill: P.orange,
    labelSize: 14,
    labelX: 648,
    labelY: 270,
    fill: "#FFFFFF",
  });
  s.put(745, 298, "SERVER.ShopDB", { size: 14, weight: "700" });
  s.put(745, 322, "sales.Orders", { size: 14, weight: "700" });

  s.sticky(636, 376, 220, 74, {
    fill: P.green,
    rot: -1,
    lines: ["dbo is the default", "schema — not a user."],
    size: 13.5,
    lineH: 22,
  });

  // Badges on container corners
  s.badge(18, 88, 1);
  s.badge(42, 122, 2);
  s.badge(68, 162, 3);
  s.badge(94, 202, 4);

  label(s, 450, 468, "A database belongs to one instance; a schema is a namespace inside that database.", { size: 14 });

  return s.render();
}

function p1SqlVsTsql() {
  const s = new Sketch({
    w: 900,
    h: 530,
    title: "T-SQL = SQL standard + Microsoft extensions",
    subtitle: "Same SELECT core  ·  T-SQL adds procedural and SQL Server-only features",
    seed: 31,
  });

  // Left: SQL standard
  s.box(34, 92, 306, 306, { fill: P.blue, hatch: true });
  s.put(187, 124, "SQL standard", { size: 19, weight: "700" });
  s.put(187, 146, "ANSI / ISO", { size: 12.5, fill: MUTED });
  const sqlItems = ["SELECT", "INSERT · UPDATE · DELETE", "JOIN · GROUP BY · HAVING", "PRIMARY KEY · FOREIGN KEY", "CREATE TABLE · ALTER TABLE", "GRANT · REVOKE"];
  sqlItems.forEach((item, i) => {
    const y = 182 + i * 32;
    s.check(58, y - 5, 10, { sw: 2.2 });
    s.put(84, y, item, { size: 14, anchor: "start", weight: "600" });
  });
  s.put(187, 378, "portable across database engines", { size: 12.5, fill: SUB, style: "italic" });

  // Plus badge
  s.el(`<circle cx="356" cy="246" r="23" fill="${P.yellowDeep}" stroke="#1F2937" stroke-width="2.2"/>`);
  s.put(356, 256, "+", { size: 34, weight: "700" });

  // Right: T-SQL superset
  s.box(376, 92, 490, 306, { fill: P.peach, hatch: true });
  s.put(621, 124, "T-SQL (Transact-SQL)", { size: 19, weight: "700" });
  s.put(621, 146, "Microsoft dialect used by SQL Server", { size: 12.5, fill: MUTED });
  const tsqlItems = [
    "TOP n · OFFSET / FETCH",
    "GETDATE() · DATEADD() · DATEDIFF()",
    "ISNULL() · IIF() · TRY_CAST()",
    "IF / WHILE · variables · TRY...CATCH",
    "stored procedures · functions · triggers",
    "@@IDENTITY · SCOPE_IDENTITY() · IDENTITY",
  ];
  tsqlItems.forEach((item, i) => {
    const y = 182 + i * 32;
    s.star(418, y - 5, 9, { fill: P.yellowDeep, sw: 1.6 });
    s.put(442, y, item, { size: 14, anchor: "start", weight: "600" });
  });
  s.put(621, 378, "SQL Server only (minor Azure SQL differences)", { size: 12.5, fill: SUB, style: "italic" });

  // Bottom sticky note
  s.sticky(180, 418, 540, 66, {
    fill: P.pink,
    rot: -0.6,
    lines: ["GO is a client-side batch separator — SSMS / sqlcmd", "split batches on it; the engine never receives GO."],
    size: 13.5,
    lineH: 23,
  });

  s.arrow(342, 160, 374, 160, { sw: 2.2, curve: 0.1, head: 10, color: P.orange });
  label(s, 358, 148, "adds", { size: 11.5 });

  return s.render();
}

function p1Architecture() {
  const s = new Sketch({
    w: 900,
    h: 530,
    title: "Query to page: SQL Server engine layers",
    subtitle: "Client → SNI/TDS → relational engine → storage engine → files  ·  SQLOS underneath",
    seed: 41,
  });

  const rowY = 100;
  const bw = 150;
  const bh = 96;
  const boxes = [
    { x: 24, fill: P.slate, title: "Client", lines: ["SSMS · app", "driver"] },
    { x: 196, fill: P.purple, title: "Protocol SNI", lines: ["TDS over", "TCP / shared mem"] },
    { x: 368, fill: P.blue, title: "Relational", lines: ["parse → optimize", "→ execute plan"] },
    { x: 540, fill: P.peach, title: "Storage", lines: ["8 KB pages", "locks · log"] },
    { x: 712, fill: P.green, title: "Files", lines: [".mdf / .ndf", "+ .ldf"] },
  ];
  boxes.forEach((b, i) => {
    card(s, b.x, rowY, bw, bh, {
      fill: b.fill,
      title: b.title,
      lines: b.lines,
      titleSize: 16.5,
      lineSize: 12,
      lineH: 20,
      titleY: rowY + 30,
      lineStartY: rowY + 58,
      badge: i + 1,
    });
    if (i < boxes.length - 1) {
      const ax1 = b.x + bw + 2;
      const ax2 = boxes[i + 1].x - 4;
      s.arrow(ax1, rowY + 50, ax2, rowY + 50, { sw: 2, curve: 0, head: 9 });
    }
  });

  // Notes under the row
  s.sticky(64, 232, 354, 92, {
    fill: P.blue,
    rot: -0.8,
    lines: ["Relational engine decides", "WHAT to do: parse, bind,", "optimize, execute the plan."],
    size: 13.5,
    lineH: 23,
  });
  s.sticky(474, 232, 364, 92, {
    fill: P.peach,
    rot: 0.9,
    lines: ["Storage engine decides HOW:", "fetch/write pages, manage locks,", "transactions and log records."],
    size: 13.5,
    lineH: 23,
  });

  s.arrow(430, 234, 430, 200, { dashed: true, curve: -0.1, sw: 1.8, color: P.orange, head: 9 });

  // SQLOS platform
  s.box(190, 356, 520, 68, { fill: P.teal, hatch: true });
  s.put(450, 384, "SQLOS", { size: 17, weight: "700" });
  s.put(450, 408, "CPU scheduling · memory · I/O · synchronisation", { size: 13, fill: MUTED, weight: "600" });
  s.arrow(306, 354, 392, 202, { dashed: true, curve: -0.16, sw: 1.8, color: MUTED, head: 9 });
  s.arrow(604, 354, 604, 202, { dashed: true, curve: 0.1, sw: 1.8, color: MUTED, head: 9 });

  s.sticky(200, 444, 500, 54, {
    fill: P.yellow,
    rot: -0.4,
    lines: ["Slow query? It can be a bad plan OR an I/O wait — check waits first."],
    size: 13.5,
  });

  return s.render();
}

function p1TableAnatomy() {
  const s = new Sketch({
    w: 900,
    h: 500,
    title: "Anatomy of one table",
    subtitle: "A table is a relation: columns are attributes, rows are records",
    seed: 51,
  });

  label(s, 450, 96, "column = field = attribute  (name + data type + constraints)", { size: 13.5 });
  s.arrow(450, 102, 450, 114, { sw: 1.6, curve: 0, color: P.orange, head: 8 });

  const x = 86;
  const y = 118;
  const cw = 182;
  const hh = 58;
  const rh = 54;
  const cols = ["OrderID", "Customer", "Total", "CreatedAt"];
  const types = ["INT · PK", "NVARCHAR(80)", "DECIMAL(10,2)", "DATETIME2"];

  s.box(x, y, cw * 4, hh, { fill: P.blue, hatch: true, r: 8 });
  cols.forEach((col, i) => {
    s.put(x + cw * i + cw / 2, y + 25, col, { size: 14.5, weight: "700", anchor: "middle" });
    s.put(x + cw * i + cw / 2, y + 45, types[i], { size: 11.5, fill: MUTED, weight: "600" });
    if (i > 0) s.line(x + cw * i, y, x + cw * i, y + hh, { sw: 1.3 });
  });
  s.star(x + cw - 26, y + 18, 9, { fill: P.yellowDeep, sw: 1.5 });

  const rows = [
    ["1001", "Asha", "249.00", "2026-12-17 10:14"],
    ["1002", "Ravi", "89.50", "2026-12-17 10:19"],
    ["1003", "Meera", "1200.00", "2026-12-17 11:02"],
  ];
  rows.forEach((row, r) => {
    const ry = y + hh + r * rh;
    s.box(x, ry, cw * 4, rh, { fill: r % 2 ? P.white : P.slate, hatch: false, r: 4, sw: 1.7 });
    row.forEach((cell, c) => {
      s.put(x + cw * c + cw / 2, ry + 33, cell, { size: 12.5, fill: r % 2 ? MUTED : SUB, weight: "600" });
      if (c > 0) s.line(x + cw * c, ry, x + cw * c, ry + rh, { sw: 1.2 });
    });
  });

  // Left callout for row
  s.arrow(70, y + hh + rh / 2, x - 4, y + hh + rh / 2, { sw: 1.8, curve: 0, color: P.orange, head: 8 });
  label(s, 42, y + hh + rh / 2 + 4, "row", { size: 13 });
  label(s, 42, y + hh + rh / 2 + 20, "record", { size: 12 });

  const noteY = 372;
  card(s, 48, noteY, 258, 84, {
    fill: P.yellow,
    title: "Degree = 4",
    lines: ["number of columns"],
    titleSize: 16.5,
    lineSize: 13.5,
    titleY: noteY + 33,
    lineStartY: noteY + 60,
  });
  card(s, 321, noteY, 258, 84, {
    fill: P.green,
    title: "Cardinality = 3",
    lines: ["number of rows"],
    titleSize: 16.5,
    lineSize: 13.5,
    titleY: noteY + 33,
    lineStartY: noteY + 60,
  });
  card(s, 594, noteY, 258, 84, {
    fill: P.peach,
    title: "Keys",
    lines: ["PK identifies a row", "FK points to another table"],
    titleSize: 16.5,
    lineSize: 12.5,
    lineH: 21,
    titleY: noteY + 30,
    lineStartY: noteY + 53,
  });

  return s.render();
}

// ---------------------------------------------------------------- Part 2 ---

function p2Instances() {
  const s = new Sketch({
    w: 900,
    h: 540,
    title: "One machine, many instances",
    subtitle: "Default instance vs named instance  ·  a database belongs to exactly one instance",
    seed: 61,
  });

  s.dashedBox(28, 88, 508, 358, {
    label: "Windows / Linux server   10.0.0.12",
    labelFill: P.orange,
    labelSize: 14.5,
    labelX: 50,
    labelY: 112,
  });

  s.box(50, 130, 462, 104, { fill: P.blue, hatch: true });
  s.badge(50, 130, 1);
  s.put(281, 168, "Default instance · MSSQLSERVER", { size: 18, weight: "700" });
  s.put(281, 194, "service: MSSQLSERVER  ·  TCP port 1433", { size: 13.5, fill: MUTED, weight: "600" });
  s.put(281, 216, "connect as:  SERVER  or  SERVER,1433", { size: 12.5, fill: SUB, weight: "600" });

  s.box(50, 278, 462, 132, { fill: P.peach, hatch: true });
  s.badge(50, 278, 2);
  s.put(281, 316, "Named instance · SQLEXPRESS", { size: 18, weight: "700" });
  s.put(281, 342, "service: MSSQL$SQLEXPRESS  ·  dynamic port (e.g. 52143)", { size: 13, fill: MUTED, weight: "600" });
  s.put(281, 366, "connect as:  SERVER\\SQLEXPRESS", { size: 13, fill: SUB, weight: "600" });
  s.put(281, 390, "SQL Browser on UDP 1434 answers the name lookup", { size: 12.5, fill: P.orange, weight: "700" });

  s.sticky(642, 150, 220, 88, {
    fill: P.slate,
    rot: 1.2,
    lines: ["Client", "SSMS · app · sqlcmd"],
    size: 15,
    lineH: 24,
    firstBold: true,
  });

  s.arrow(642, 190, 516, 176, { sw: 2.2, curve: -0.1, head: 10, label: "SERVER,1433", labelX: 590, labelY: 162, labelSize: 11.5 });
  s.arrow(642, 214, 516, 322, { sw: 2.2, curve: 0.12, head: 10, label: "SERVER\\SQLEXPRESS", labelX: 610, labelY: 284, labelSize: 11 });

  s.sticky(646, 366, 212, 80, {
    fill: P.green,
    rot: -1.2,
    lines: ["Fix the port in", "Configuration Manager", "for production."],
    size: 13,
    lineH: 21,
  });

  s.el(`<circle cx="886" cy="86" r="0"/>`);
  label(s, 450, 484, "Up to 50 instances on one machine  ·  each has its own service, databases, logins and tempdb.", { size: 13.5 });

  return s.render();
}

function p2Files() {
  const s = new Sketch({
    w: 900,
    h: 520,
    title: "Every database = data files + log file",
    subtitle: "MDF + NDF live in filegroups  ·  LDF is the transaction log (not in a filegroup)",
    seed: 71,
  });

  s.dashedBox(28, 88, 530, 316, {
    label: "Database   ShopDB",
    labelFill: P.orange,
    labelSize: 15.5,
    labelX: 50,
    labelY: 114,
  });

  card(s, 50, 128, 230, 92, {
    fill: P.blue,
    title: "ShopDB.mdf",
    lines: ["primary data file", "exactly 1 per database"],
    titleSize: 17,
    lineSize: 12.5,
    titleY: 162,
    lineStartY: 188,
    badge: 1,
  });
  card(s, 298, 128, 238, 92, {
    fill: P.blue,
    title: "ShopDB_2.ndf",
    lines: ["optional secondary file", "more data pages"],
    titleSize: 17,
    lineSize: 12.5,
    titleY: 162,
    lineStartY: 188,
    badge: 2,
  });
  card(s, 50, 246, 486, 90, {
    fill: P.green,
    title: "ShopDB_log.ldf",
    lines: ["transaction log  ·  at least 1 per database", "sequential log records, managed as one stream"],
    titleSize: 17,
    lineSize: 12.5,
    titleY: 280,
    lineStartY: 306,
    badge: 3,
  });

  s.put(293, 370, "MDF / NDF / LDF are naming conventions, not technical requirements.", { size: 12.5, fill: SUB, weight: "600" });

  s.sticky(592, 104, 276, 112, {
    fill: P.peach,
    rot: 1.1,
    lines: ["Filegroup PRIMARY", "holds the MDF + NDF files", "one filegroup = logical", "container for data files"],
    size: 13.5,
    lineH: 22,
  });
  s.sticky(594, 232, 272, 96, {
    fill: P.yellow,
    rot: -1.2,
    lines: ["Log is NOT in a filegroup:", "it is a sequential stream", "of log records and VLFs."],
    size: 13.5,
    lineH: 22,
  });
  s.sticky(602, 344, 254, 78, {
    fill: P.pink,
    rot: 0.8,
    lines: ["Up to 32,767 data files", "per database."],
    size: 13.5,
    lineH: 22,
  });

  label(s, 320, 446, "Page = 8 KB", { size: 14.5 });
  label(s, 560, 446, "Extent = 8 pages = 64 KB", { size: 14.5 });
  s.star(222, 440, 10, { fill: P.yellowDeep });

  label(s, 450, 490, "Rough rule: many small data files spread I/O; the log stays sequential and is never shrink-fixed.", { size: 13 });

  return s.render();
}

function p2Wal() {
  const s = new Sketch({
    w: 900,
    h: 540,
    title: "Write-ahead logging (WAL)",
    subtitle: "The log record reaches disk before the data page",
    seed: 81,
  });

  // Step 1
  card(s, 36, 128, 190, 92, {
    fill: P.slate,
    title: "UPDATE Orders",
    lines: ["SET Total = 300", "WHERE OrderID = 1001"],
    titleSize: 16,
    lineSize: 12.5,
    titleY: 162,
    lineStartY: 188,
    badge: 1,
  });

  // Buffer cache + log buffer
  card(s, 298, 92, 250, 96, {
    fill: P.peach,
    title: "Buffer cache",
    lines: ["dirty 8 KB page in memory", "modified first"],
    titleSize: 17,
    lineSize: 12.5,
    titleY: 128,
    lineStartY: 156,
    badge: 2,
  });
  card(s, 298, 268, 250, 94, {
    fill: P.green,
    title: "Log buffer",
    lines: ["log record for the change", "sequential, append-only"],
    titleSize: 17,
    lineSize: 12.5,
    titleY: 304,
    lineStartY: 330,
    badge: 3,
  });

  // Data file + log file
  card(s, 628, 92, 236, 96, {
    fill: P.blue,
    title: "Data file .mdf",
    lines: ["written later", "by checkpoint / lazy writer"],
    titleSize: 17,
    lineSize: 12.5,
    titleY: 128,
    lineStartY: 156,
    badge: 5,
  });
  card(s, 628, 268, 236, 94, {
    fill: P.green,
    title: "Log file .ldf",
    lines: ["flushed at COMMIT", "before the page hits disk"],
    titleSize: 17,
    lineSize: 12.5,
    titleY: 304,
    lineStartY: 330,
    badge: 4,
  });

  s.arrow(228, 156, 296, 140, { sw: 2, curve: -0.08, head: 9 });
  label(s, 262, 126, "modify page", { size: 11.5 });

  s.arrow(228, 196, 296, 296, { sw: 2, curve: 0.05, head: 9 });
  label(s, 242, 248, "write log", { size: 11.5, anchor: "start" });

  s.arrow(550, 140, 626, 140, { sw: 2, curve: 0.08, head: 9, dashed: true });
  label(s, 588, 125, "later", { size: 12 });

  s.arrow(550, 310, 626, 310, { sw: 2.4, curve: 0.08, head: 10, color: P.orange });
  label(s, 588, 294, "COMMIT flush", { size: 11.5 });

  // Notes bottom
  s.sticky(56, 398, 468, 80, {
    fill: P.yellow,
    rot: -0.6,
    lines: ["Crash after COMMIT? Recovery replays the log —", "the committed change survives. Uncommitted work is rolled back."],
    size: 13,
    lineH: 22,
  });
  s.sticky(560, 398, 292, 80, {
    fill: P.pink,
    rot: 1,
    lines: ["Never delete or shrink an LDF", "to 'save space' — size it and", "take log backups instead."],
    size: 12.5,
    lineH: 21,
  });

  return s.render();
}

function p2Editions() {
  const s = new Sketch({
    w: 900,
    h: 530,
    title: "SQL Server 2025 editions: pick by limits",
    subtitle: "Limits for SQL Server 2025  ·  Developer = Enterprise features, dev/test only",
    seed: 91,
  });

  const baseY = 418;
  const cols = [
    {
      x: 38,
      y: 234,
      w: 244,
      fill: P.green,
      title: "Express",
      sub: "free · learning & small apps",
      lines: ["50 GB per database", "1 socket / 4 cores", "1.41 GB buffer pool", "no Agent · no TDE"],
    },
    {
      x: 326,
      y: 160,
      w: 250,
      fill: P.blue,
      title: "Standard",
      sub: "growing production workloads",
      lines: ["524 PB per database", "4 sockets / 32 cores", "256 GB buffer pool", "basic availability groups"],
    },
    {
      x: 620,
      y: 96,
      w: 244,
      fill: P.purple,
      title: "Enterprise",
      sub: "mission-critical scale",
      lines: ["OS max compute & memory", "full Always On", "online index rebuild", "partitioning · TDE · audit", "resource governor"],
    },
  ];

  cols.forEach((c, idx) => {
    const h = baseY - c.y;
    card(s, c.x, c.y, c.w, h, {
      fill: c.fill,
      title: c.title,
      lines: [c.sub, ...c.lines],
      titleSize: 20,
      lineSize: 12.5,
      lineH: 26,
      titleY: c.y + 36,
      lineStartY: c.y + 68,
      badge: idx + 1,
    });
    // Underline style between subtitle and bullets (drawn wavy)
    s.wavy(c.x + 26, c.x + c.w - 26, c.y + 80, { color: "#1F2937", amp: 1.6, period: 22, sw: 1.4 });
  });

  // rising check marks and star for enterprise
  s.star(842, 86, 14, { fill: P.yellowDeep });
  s.check(250, 296, 11);
  s.check(550, 224, 11);

  s.line(30, baseY + 2, 870, baseY + 2, { sw: 1.6, dashed: true, color: MUTED });

  s.sticky(44, 438, 392, 62, {
    fill: P.yellow,
    rot: -0.5,
    lines: ["Developer: Enterprise features for dev/test only"],
    size: 13.5,
  });
  s.sticky(462, 438, 396, 62, {
    fill: P.peach,
    rot: 0.5,
    lines: ["Azure SQL Database / MI: same engine as a service"],
    size: 13.5,
  });

  return s.render();
}

function p2Versions() {
  const s = new Sketch({
    w: 900,
    h: 480,
    title: "Versions & compatibility levels",
    subtitle: "Compatibility level is a per-database behaviour switch — not the engine version",
    seed: 101,
  });

  const lineY = 196;
  s.line(56, lineY, 836, lineY, { sw: 2.2, amp: 1.6 });
  s.arrow(820, lineY, 862, lineY, { sw: 2, curve: 0, head: 9 });

  const nodes = [
    { x: 108, year: "2016", engine: "13.x", compat: "130" },
    { x: 280, year: "2017", engine: "14.x", compat: "140" },
    { x: 452, year: "2019", engine: "15.x", compat: "150" },
    { x: 624, year: "2022", engine: "16.x", compat: "160" },
    { x: 796, year: "2025", engine: "17.x", compat: "170" },
  ];

  nodes.forEach((n, i) => {
    const fill = i === nodes.length - 1 ? P.yellowDeep : P.white;
    s.el(`<circle cx="${n.x}" cy="${lineY}" r="12" fill="${fill}" stroke="#1F2937" stroke-width="2.3"/>`);
    s.el(`<path d="M ${n.x - 9},${lineY - 6} A 10 10 0 0 1 ${n.x + 7},${lineY - 8}" fill="none" stroke="#1F2937" stroke-width="1.2" opacity="0.5"/>`);
    s.put(n.x, 160, n.year, { size: 19, weight: "700" });
    s.put(n.x, 180, "engine " + n.engine, { size: 11.5, fill: SUB, weight: "600" });
    s.pill(n.x - 55, lineY + 26, 110, 28, "compat " + n.compat, {
      fill: fill === P.white ? P.blue : P.yellow,
      size: 12.5,
      hatch: true,
    });
  });

  s.star(830, 130, 13, { fill: P.yellowDeep });
  label(s, 828, 106, "current", { size: 12 });

  s.sticky(186, 280, 528, 96, {
    fill: P.yellow,
    rot: -0.6,
    lines: [
      "Controls T-SQL behaviour + query optimizer features",
      "(cardinality estimator, UDF inlining, regex in 170…)",
      "ALTER DATABASE ShopDB SET COMPATIBILITY_LEVEL = 170;",
    ],
    size: 13,
    lineH: 23,
  });
  s.arrow(450, 278, 796, 212, { dashed: true, sw: 1.8, color: P.orange, head: 9, curve: 0.1 });

  label(s, 450, 414, "New DB inherits model's level  ·  restored DB keeps its own  ·  changing it clears the plan cache", { size: 13 });

  return s.render();
}

// ---------------------------------------------------------------- Part 3 ---

function p3Map() {
  const s = new Sketch({
    w: 900,
    h: 540,
    title: "Five system databases, five jobs",
    subtitle: "Created by setup  ·  every instance has all five",
    seed: 111,
  });

  const topY = 96;
  const bottomY = 260;
  const w = 258;
  const h = 128;

  card(s, 36, topY, w, h, {
    fill: P.blue,
    title: "master",
    lines: ["logins · databases · files", "server config · endpoints", "back it up after changes"],
    titleSize: 19,
    lineSize: 12.5,
    lineH: 23,
    badge: 1,
  });
  card(s, 322, topY, w, h, {
    fill: P.green,
    title: "model",
    lines: ["template for new databases", "and for tempdb at start", "keep it clean · backup once"],
    titleSize: 19,
    lineSize: 12.5,
    lineH: 23,
    badge: 2,
  });
  card(s, 608, topY, w, h, {
    fill: P.peach,
    title: "msdb",
    lines: ["Agent jobs · schedules", "backup & restore history", "Database Mail · log shipping"],
    titleSize: 19,
    lineSize: 12.5,
    lineH: 23,
    badge: 3,
  });

  card(s, 178, bottomY, w, h, {
    fill: P.yellow,
    title: "tempdb",
    lines: ["temp tables · sorts · spills", "version store · cursors", "rebuilt every start — NO backup"],
    titleSize: 19,
    lineSize: 12.5,
    lineH: 23,
    badge: 4,
  });
  card(s, 464, bottomY, w, h, {
    fill: P.purple,
    title: "Resource",
    lines: ["hidden system objects", "database_id = 32767", "read-only · never move or edit"],
    titleSize: 19,
    lineSize: 12.5,
    lineH: 23,
    badge: 5,
  });

  // Little connector arrows from top row to bottom row
  s.arrow(200, 226, 250, 256, { dashed: true, sw: 1.6, curve: 0.1, color: MUTED, head: 8 });
  s.arrow(430, 226, 430, 256, { dashed: true, sw: 1.6, curve: 0.05, color: MUTED, head: 8 });
  s.arrow(640, 226, 600, 290, { dashed: true, sw: 1.6, curve: -0.1, color: MUTED, head: 8 });

  s.sticky(150, 416, 600, 70, {
    fill: P.yellow,
    rot: -0.4,
    lines: ["Only master, model and msdb need backups —", "tempdb is recreated, Resource is managed by setup."],
    size: 13,
    lineH: 22,
  });

  label(s, 450, 510, "master must be restored first: the instance needs it to know the other databases exist.", { size: 13 });

  return s.render();
}

function p3Breakage() {
  const s = new Sketch({
    w: 900,
    h: 540,
    title: "What breaks when a system database is lost",
    subtitle: "Symptom  →  recovery  →  your backup rule",
    seed: 121,
  });

  const widths = [128, 258, 232, 212];
  const x0 = 35;
  const headers = ["Database", "What it holds", "If it is lost or corrupt", "Your job"];
  const rows = [
    {
      fill: P.blue,
      cells: [
        ["master"],
        ["logins, database list,", "endpoints, server config"],
        ["server may not start —", "rebuild with setup"],
        ["full backup after", "any change"],
      ],
    },
    {
      fill: P.green,
      cells: [
        ["model"],
        ["new-database defaults:", "size, growth, recovery"],
        ["new databases inherit", "wrong defaults"],
        ["backup once, after", "tuning"],
      ],
    },
    {
      fill: P.peach,
      cells: [
        ["msdb"],
        ["Agent jobs, schedules,", "backup & restore history"],
        ["jobs and history", "disappear"],
        ["regular full backup"],
      ],
    },
    {
      fill: P.yellow,
      cells: [
        ["tempdb"],
        ["temp tables, sorts,", "version store"],
        ["instance restarts;", "tempdb is rebuilt"],
        ["NO backup —", "it is recreated"],
      ],
    },
  ];

  const hy = 92;
  const hh = 44;
  let cx = x0;
  headers.forEach((hdr, i) => {
    s.box(cx, hy, widths[i], hh, { fill: P.slate, hatch: true, r: 6, sw: 2 });
    s.put(cx + widths[i] / 2, hy + 28, hdr, { size: 14, weight: "700" });
    cx += widths[i];
  });

  const rh = 76;
  rows.forEach((row, r) => {
    const ry = hy + hh + r * rh;
    let rx = x0;
    row.cells.forEach((lines, c) => {
      s.box(rx, ry, widths[c], rh, {
        fill: r % 2 === 0 ? P.white : row.fill,
        hatch: r % 2 !== 0,
        r: 4,
        sw: 1.6,
      });
      lines.forEach((ln, li) => {
        s.put(rx + widths[c] / 2, ry + (lines.length === 1 ? 42 : 31 + li * 20), ln, {
          size: c === 0 ? 15 : 12.5,
          weight: c === 0 ? "700" : "600",
          fill: c === 0 ? "#1F2937" : MUTED,
        });
      });
      rx += widths[c];
    });
  });

  const lastY = hy + hh + rows.length * rh;
  s.arrow(190, lastY + 8, 190, lastY + 28, { sw: 1.8, curve: 0, color: P.redInk, head: 8 });
  s.sticky(240, lastY + 8, 470, 54, {
    fill: P.green,
    rot: -0.4,
    lines: ["tempdb is the exception: rebuilt from model at every start — never back it up."],
    size: 13,
  });

  return s.render();
}

function p3Tempdb() {
  const s = new Sketch({
    w: 900,
    h: 530,
    title: "tempdb lifecycle: rebuilt on every start",
    subtitle: "One shared scratch space per instance  ·  no user backups, ever",
    seed: 131,
  });

  card(s, 36, 128, 180, 96, {
    fill: P.slate,
    title: "Instance starts",
    lines: ["service start", "or failover"],
    titleSize: 16,
    lineSize: 12.5,
    titleY: 164,
    lineStartY: 190,
    badge: 1,
  });

  card(s, 258, 128, 214, 96, {
    fill: P.blue,
    title: "tempdb recreated",
    lines: ["copied from model", "fresh, empty files"],
    titleSize: 16,
    lineSize: 12.5,
    titleY: 164,
    lineStartY: 190,
    badge: 2,
  });

  card(s, 516, 96, 348, 170, {
    fill: P.yellow,
    title: "Workload uses it",
    lines: [
      "user temp tables (#t, ##t)",
      "sorts, hash joins, spills",
      "row-version store (RCSI, triggers)",
      "table variables, cursors, DBCC",
    ],
    titleSize: 17,
    lineSize: 13,
    lineH: 25,
    titleY: 132,
    lineStartY: 160,
    badge: 3,
  });

  s.arrow(218, 176, 254, 176, { sw: 2, curve: 0, head: 9 });
  s.arrow(474, 176, 512, 176, { sw: 2, curve: 0, head: 9 });

  s.arrow(690, 268, 690, 312, { sw: 2.2, curve: 0.05, color: P.redInk, head: 9 });

  card(s, 516, 316, 348, 94, {
    fill: P.pink,
    title: "Restart wipes everything",
    lines: ["no user backups, ever", "next start = back to step 1"],
    titleSize: 17,
    lineSize: 13,
    lineH: 23,
    titleY: 352,
    lineStartY: 380,
  });
  s.cross(842, 396, 10);

  s.sticky(56, 432, 500, 62, {
    fill: P.green,
    rot: -0.5,
    lines: ["Sizing is a startup setting: pre-size data files equally — not one-time growth."],
    size: 13,
  });
  s.sticky(584, 432, 268, 62, {
    fill: P.peach,
    rot: 0.8,
    lines: ["Find the consumer:", "sys.dm_db_session_space_usage"],
    size: 11.5,
    lineH: 20,
  });

  return s.render();
}

function p3Model() {
  const s = new Sketch({
    w: 900,
    h: 470,
    title: "model is the template, not a workspace",
    subtitle: "New databases copy model  ·  tempdb is rebuilt from model at every start",
    seed: 141,
  });

  card(s, 44, 108, 252, 164, {
    fill: P.green,
    title: "model",
    lines: ["size · growth · recovery", "compatibility level · options", "keep it clean — it is a template"],
    titleSize: 20,
    lineSize: 12.5,
    lineH: 25,
    titleY: 146,
    lineStartY: 178,
    badge: 1,
  });

  card(s, 372, 108, 272, 152, {
    fill: P.blue,
    title: "ShopDB",
    lines: ["private copy of defaults", "independent after creation"],
    titleSize: 19,
    lineSize: 13,
    lineH: 24,
    titleY: 148,
    lineStartY: 180,
    badge: 2,
  });

  s.arrow(296, 176, 368, 176, { sw: 2.2, curve: 0.08, head: 10 });
  label(s, 332, 156, "CREATE DATABASE", { size: 11 });

  s.sticky(662, 112, 208, 138, {
    fill: P.slate,
    rot: 1.2,
    lines: ["Later changes to", "model do NOT", "change databases", "that already exist."],
    size: 13,
    lineH: 23,
  });
  s.cross(800, 130, 9);

  // tempdb path
  card(s, 372, 296, 272, 88, {
    fill: P.yellow,
    title: "tempdb at every start",
    lines: ["recreated from model's settings"],
    titleSize: 16.5,
    lineSize: 13,
    titleY: 334,
    lineStartY: 362,
    badge: 3,
  });
  s.arrow(170, 272, 368, 338, { sw: 2, curve: 0.14, color: P.orange, head: 10 });
  label(s, 258, 322, "every start", { size: 12.5 });

  s.sticky(48, 340, 280, 84, {
    fill: P.pink,
    rot: -0.8,
    lines: ["Never put user tables in", "model — they leak into", "every new database."],
    size: 13,
    lineH: 22,
  });

  s.sticky(674, 304, 196, 76, {
    fill: P.blue,
    rot: -1,
    lines: ["Pre-size model on", "purpose, then back", "it up."],
    size: 12.5,
    lineH: 21,
  });

  label(s, 450, 438, "Backup rule: model needs one backup after tuning; changing it never rewrites existing databases.", { size: 13 });

  return s.render();
}

// ---------------------------------------------------------------- Part 4 ---

function p4Tools() {
  const s = new Sketch({
    w: 900,
    h: 540,
    title: "The tools you will actually open",
    subtitle: "All clients talk to the same engine over TDS",
    seed: 151,
  });

  // centre engine
  card(s, 346, 200, 208, 96, {
    fill: P.blue,
    title: "SQL Server",
    lines: ["instance + databases", "speaks TDS"],
    titleSize: 18,
    lineSize: 12.5,
    titleY: 236,
    lineStartY: 262,
  });

  const nodes = [
    { x: 46, y: 92, fill: P.purple, title: "SSMS 22", lines: ["query · Object Explorer · plans"], from: [296, 150], to: [392, 198] },
    { x: 604, y: 92, fill: P.green, title: "VS Code MSSQL", lines: ["cross-platform queries + notebooks"], from: [700, 178], to: [510, 198] },
    { x: 28, y: 214, fill: P.peach, title: "sqlcmd / bcp", lines: ["scripts · CLI · bulk import"], from: [282, 258], to: [342, 250] },
    { x: 630, y: 214, fill: P.yellow, title: "Configuration", lines: ["services · protocols · ports"], from: [630, 258], to: [558, 250] },
    { x: 52, y: 366, fill: P.slate, title: "Agent", lines: ["jobs · schedules · alerts"], from: [232, 364], to: [398, 300] },
    { x: 598, y: 366, fill: P.red, title: "XE / Profiler", lines: ["trace waits and deadlocks"], from: [618, 364], to: [510, 300] },
  ];

  nodes.forEach((n) => {
    const w = 252;
    card(s, n.x, n.y, w, 84, {
      fill: n.fill,
      title: n.title,
      lines: n.lines,
      titleSize: 16.5,
      lineSize: 12,
      titleY: n.y + 30,
      lineStartY: n.y + 58,
    });
    s.arrow(n.from[0], n.from[1], n.to[0], n.to[1], { sw: 1.9, curve: 0.08, head: 9, color: MUTED });
  });

  // Badges near the central engine corners
  s.star(544, 190, 11, { fill: P.yellowDeep });
  label(s, 450, 470, "SSMS is Windows-only  ·  VS Code + the MSSQL extension is the cross-platform option.", { size: 13.5 });
  s.sticky(270, 486, 360, 42, {
    fill: P.yellow,
    rot: -0.3,
    lines: ["SSMS and sqlcmd are clients — not the server."],
    size: 12.5,
  });

  return s.render();
}

function p4Services() {
  const s = new Sketch({
    w: 900,
    h: 530,
    title: "Services behind one instance name",
    subtitle: "Configuration Manager changes account, start mode and protocol",
    seed: 161,
  });

  const rows = [
    ["SQL Server (MSSQLSERVER)", "the database engine itself — no engine, no data", P.blue],
    ["SQL Server Agent", "jobs · schedules · alerts · maintenance plans", P.peach],
    ["SQL Server Browser", "named-instance lookup on UDP 1434", P.green],
    ["Full-text filter daemon", "word breaking for full-text indexes", P.purple],
    ["SSIS / SSRS", "ETL packages and reports (separate installs)", P.teal],
    ["PolyBase / ML services", "external data · Python / R execution", P.yellow],
  ];

  const x = 46;
  const w = 808;
  const ry0 = 90;
  const rh = 54;
  const gap = 10;

  rows.forEach(([name, role, fill], i) => {
    const y = ry0 + i * (rh + gap);
    s.box(x, y, w, rh, { fill, hatch: true, r: 10, sw: 2 });
    s.badge(x - 2, y + rh / 2, i + 1, { r: 13, size: 12.5, fill: "#FFFDF6" });
    s.put(x + 36, y + 34, name, { size: 15, anchor: "start", weight: "700" });
    s.line(x + 315, y + 12, x + 315, y + rh - 12, { sw: 1.3, dashed: true, color: MUTED });
    s.put(x + 338, y + 34, role, { size: 13, anchor: "start", weight: "600", fill: MUTED });
  });

  const endY = ry0 + rows.length * (rh + gap) - gap;
  label(s, 450, endY + 38, "Services use separate accounts — follow least privilege (virtual account, gMSA or domain account).", { size: 13 });

  return s.render();
}

function p4Auth() {
  const s = new Sketch({
    w: 900,
    h: 540,
    title: "Choosing an authentication mode",
    subtitle: "Windows auth = no stored app password  ·  SQL login = Mixed Mode + TLS",
    seed: 171,
  });

  s.sticky(36, 88, 232, 80, {
    fill: P.yellow,
    rot: -1,
    lines: ["sa is the built-in SQL admin:", "disable it or set a strong,", "unique password."],
    size: 12,
    lineH: 20,
  });
  s.sticky(632, 88, 232, 80, {
    fill: P.purple,
    rot: 1,
    lines: ["Azure SQL adds Entra ID;", "contained users keep the", "password in the database."],
    size: 12,
    lineH: 20,
  });

  card(s, 330, 92, 240, 78, {
    fill: P.slate,
    title: "Who is connecting?",
    lines: ["human · service · app"],
    titleSize: 16,
    lineSize: 12.5,
    titleY: 126,
    lineStartY: 150,
  });

  s.arrow(360, 170, 236, 206, { sw: 2, curve: 0.08, head: 10 });
  s.arrow(540, 170, 664, 206, { sw: 2, curve: -0.08, head: 10 });

  card(s, 48, 212, 336, 108, {
    fill: P.blue,
    title: "Windows Authentication",
    lines: ["Kerberos / NTLM ticket", "no password in the app or connection string"],
    titleSize: 16.5,
    lineSize: 12.5,
    titleY: 250,
    lineStartY: 276,
    badge: 1,
  });
  s.check(352, 292, 11);

  card(s, 516, 212, 336, 108, {
    fill: P.peach,
    title: "SQL login + password",
    lines: ["password hash stored in master", "requires Mixed Mode on the instance"],
    titleSize: 16.5,
    lineSize: 12.5,
    titleY: 250,
    lineStartY: 276,
    badge: 2,
  });

  s.arrow(216, 322, 216, 356, { sw: 2, curve: 0, head: 9 });
  s.arrow(684, 322, 684, 356, { sw: 2, curve: 0, head: 9 });

  card(s, 48, 358, 336, 84, {
    fill: P.green,
    title: "Best default in a domain",
    lines: ["central lifecycle · Kerberos delegation"],
    titleSize: 15.5,
    lineSize: 12.5,
    titleY: 394,
    lineStartY: 420,
  });
  card(s, 516, 358, 336, 84, {
    fill: P.yellow,
    title: "Mixed Mode = both",
    lines: ["LoginMode = 2 · needs an engine restart"],
    titleSize: 15.5,
    lineSize: 12.5,
    titleY: 394,
    lineStartY: 420,
  });

  s.sticky(160, 456, 580, 58, {
    fill: P.pink,
    rot: 0.4,
    lines: ["SQL auth sends a password hash in the login packet — use Encrypt=True with a trusted cert."],
    size: 13,
  });

  return s.render();
}

function p4Path() {
  const s = new Sketch({
    w: 900,
    h: 520,
    title: "How a connection reaches an instance",
    subtitle: "Every hop must succeed before the next one starts",
    seed: 181,
  });

  const rowY = 114;
  const bw = 178;
  const bh = 92;
  const row = [
    { x: 26, fill: P.slate, title: "Client", lines: ["app · SSMS"] },
    { x: 246, fill: P.red, title: "Firewall", lines: ["allow 1433"] },
    { x: 466, fill: P.blue, title: "Listener", lines: ["1433 or dynamic"] },
    { x: 686, fill: P.peach, title: "Instance", lines: ["MSSQLSERVER"] },
  ];
  row.forEach((b, i) => {
    card(s, b.x, rowY, bw, bh, {
      fill: b.fill,
      title: b.title,
      lines: b.lines,
      titleSize: 17,
      lineSize: 12.5,
      titleY: rowY + 38,
      lineStartY: rowY + 64,
      badge: i + 1,
    });
    if (i < 3) {
      s.arrow(b.x + bw + 2, rowY + 48, row[i + 1].x - 4, rowY + 48, { sw: 2.2, curve: 0.05, head: 10 });
    }
  });

  // local shortcut
  card(s, 30, 282, 380, 104, {
    fill: P.teal,
    title: "Local shortcut",
    lines: ["shared memory: localhost · . · (local)", "no firewall hop · fastest"],
    titleSize: 16.5,
    lineSize: 12.5,
    lineH: 23,
    titleY: 318,
    lineStartY: 344,
  });
  s.arrow(146, 280, 112, 208, { dashed: true, sw: 1.8, curve: 0.1, color: MUTED, head: 9 });

  // SQL Browser
  card(s, 446, 282, 244, 104, {
    fill: P.purple,
    title: "SQL Browser",
    lines: ["UDP 1434", "resolves named instances"],
    titleSize: 16.5,
    lineSize: 12.5,
    lineH: 23,
    titleY: 318,
    lineStartY: 344,
  });
  s.arrow(568, 280, 568, 208, { dashed: true, sw: 1.8, curve: -0.06, color: P.orange, head: 9 });
  label(s, 606, 248, "named only", { size: 11.5 });

  // database under instance
  card(s, 706, 282, 168, 104, {
    fill: P.green,
    title: "Database",
    lines: ["ShopDB", "login → DB user"],
    titleSize: 16.5,
    lineSize: 12.5,
    lineH: 23,
    titleY: 318,
    lineStartY: 344,
  });
  s.arrow(784, 208, 784, 278, { sw: 2.2, curve: 0.05, color: P.orange, head: 10 });

  s.sticky(170, 414, 560, 56, {
    fill: P.yellow,
    rot: -0.4,
    lines: ["Azure SQL: gateway on 1433, then redirects to 11000–11999 — open both ranges."],
    size: 13,
  });

  return s.render();
}

function p4ConnString() {
  const s = new Sketch({
    w: 900,
    h: 540,
    title: "Anatomy of a connection string",
    subtitle: "Keep passwords in env vars or a secret store — never in source control",
    seed: 191,
  });

  // Connection string block
  s.box(40, 90, 820, 94, { fill: P.slate, hatch: true, r: 10, sw: 2 });
  s.put(62, 128, "Server=localhost\\SQLEXPRESS;Database=ShopDB;", { size: 15, anchor: "start", weight: "700" });
  s.put(62, 158, "User Id=app;Password=***;Encrypt=True;TrustServerCertificate=True;", { size: 15, anchor: "start", weight: "700", fill: MUTED });

  // Connectors to first row
  const boxes = [
    { x: 40, y: 220, w: 252, h: 88, fill: P.blue, n: 1, title: "Server", lines: ["host, instance, port"] },
    { x: 320, y: 220, w: 252, h: 88, fill: P.green, n: 2, title: "Database", lines: ["initial catalog"] },
    { x: 600, y: 220, w: 260, h: 88, fill: P.peach, n: 3, title: "Credentials", lines: ["Integrated Security or User Id"] },
  ];
  boxes.forEach((b) => {
    s.line(b.x + b.w / 2, 186, b.x + b.w / 2, 216, { dashed: true, sw: 1.5, color: MUTED });
    card(s, b.x, b.y, b.w, b.h, {
      fill: b.fill,
      title: b.title,
      lines: b.lines,
      titleSize: 16.5,
      lineSize: 12.5,
      titleY: b.y + 32,
      lineStartY: b.y + 58,
      badge: b.n,
    });
  });

  const row2 = [
    { x: 40, y: 326, w: 380, h: 94, fill: P.purple, n: 4, title: "Encrypt=True", lines: ["requires TLS for the connection", "default in Microsoft.Data.SqlClient 4+"] },
    { x: 448, y: 326, w: 412, h: 94, fill: P.yellow, n: 5, title: "TrustServerCertificate=True", lines: ["accepts any server certificate", "LOCAL DEV ONLY — use a trusted cert in prod"] },
  ];
  row2.forEach((b) => {
    card(s, b.x, b.y, b.w, b.h, {
      fill: b.fill,
      title: b.title,
      lines: b.lines,
      titleSize: 15.5,
      lineSize: 12.5,
      lineH: 22,
      titleY: b.y + 32,
      lineStartY: b.y + 56,
      badge: b.n,
    });
  });

  s.sticky(178, 444, 544, 60, {
    fill: P.pink,
    rot: -0.4,
    lines: ["Never commit passwords to Git — rotate secrets and remove unused SQL logins."],
    size: 13,
  });

  s.star(842, 438, 11, { fill: P.yellowDeep });
  label(s, 450, 516, "TDS is the protocol every client speaks — wrapped in TLS when Encrypt=True.", { size: 13 });

  return s.render();
}

module.exports = {
  p1Layers,
  p1Hierarchy,
  p1SqlVsTsql,
  p1Architecture,
  p1TableAnatomy,
  p2Instances,
  p2Files,
  p2Wal,
  p2Editions,
  p2Versions,
  p3Map,
  p3Breakage,
  p3Tempdb,
  p3Model,
  p4Tools,
  p4Services,
  p4Auth,
  p4Path,
  p4ConnString,
};
