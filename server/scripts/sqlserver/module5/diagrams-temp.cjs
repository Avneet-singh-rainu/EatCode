// Module 5 — Temporary and Intermediate Objects (5.5).

const { Sketch, P, MUTED, card, label, codePanel, sketchTable } = require("../module3/shared.cjs");

function m5TempScope() {
  const s = new Sketch({
    w: 900,
    h: 680,
    title: "Temporary objects: scope and lifecycle",
    subtitle: "Where each temporary object lives, who can see it, and when it disappears",
    seed: 5501,
  });

  const cards = [
    { x: 34, y: 92, fill: P.blue, title: "#LocalTemp", lines: ["session-scoped, stored in tempdb", "dropped at end of proc / batch / session", "same name allowed in other sessions", "DROP TABLE #t when finished (explicit cleanup)"] },
    { x: 466, y: 92, fill: P.yellow, title: "##GlobalTemp", lines: ["visible to all sessions, stored in tempdb", "dropped when creating session ends", "and no other session references it", "rare — watch for global name collisions"] },
    { x: 34, y: 242, fill: P.green, title: "Table variable", lines: ["DECLARE @t TABLE (...); batch / proc scope", "no statistics → optimizer estimates 1 row", "PK / UNIQUE constraints only (no extra indexes)", "ROLLBACK does not undo its changes"] },
    { x: 466, y: 242, fill: P.purple, title: "CTE", lines: ["WITH cte AS (...) SELECT ... — one statement", "no tempdb storage of its own; can be recursive", "reusable only inside that query", "readability tool, not a permanent object"] },
  ];
  cards.forEach((c) => {
    card(s, c.x, c.y, 400, 138, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 15.5,
      lineSize: 11.1,
      lineH: 22,
      titleY: c.y + 30,
      lineStartY: c.y + 58,
      align: "start",
    });
  });

  codePanel(s, 34, 396, 832, 186, "Scope in action", [
    "-- #temp: drops at end of procedure / batch / session (or drop it yourself)",
    "SELECT OrderID, Total INTO #BigOrders FROM dbo.Orders WHERE Total > 500;",
    "CREATE INDEX IX_BigOrders ON #BigOrders(OrderID);   -- indexes allowed (unlike table variables)",
    "-- table variable: scope ends with the batch",
    "DECLARE @Big TABLE (OrderID INT PRIMARY KEY, Total DECIMAL(12,2));",
    "INSERT INTO @Big SELECT OrderID, Total FROM dbo.Orders WHERE Total > 500;",
    "-- CTE: only the next statement can use it",
    "WITH Big AS (SELECT OrderID, Total FROM dbo.Orders WHERE Total > 500) SELECT * FROM Big;",
  ], { size: 10.9, lineH: 18, startY: 44 });

  s.sticky(100, 594, 700, 64, {
    fill: P.slate,
    rot: -0.2,
    lines: [
      "All temp objects use tempdb; #temp and table variables consume tempdb pages, while a CTE stores no rows of its own.",
      "Explicit DROP TABLE #t in long sessions and loops; don't rely on scope ending promptly.",
    ],
    size: 11.2,
    lineH: 20,
  });

  return s.render();
}

function m5TableVar() {
  const s = new Sketch({
    w: 900,
    h: 630,
    title: "Temporary table vs table variable vs CTE",
    subtitle: "Same goal — a temporary result — but scope, statistics and indexing differ",
    seed: 5511,
  });

  sketchTable(s, {
    x: 26,
    y: 92,
    widths: [150, 230, 230, 222],
    headH: 42,
    rowH: 48,
    headers: ["Aspect", "#temp table", "@table variable", "CTE"],
    rows: [
      ["Scope", "session / proc + nested procs", "current batch / proc", "single statement"],
      ["Lifetime", "end of scope or DROP TABLE", "automatic at end of scope", "end of statement"],
      ["Statistics", "yes — full stats, good estimates", "no real stats → estimate 1 row", "inlined into the query"],
      ["Indexes", "any index (clustered / nonclustered)", "PK / UNIQUE constraints only", "none"],
      ["Transactions", "participates; ROLLBACK undoes changes", "not rolled back by ROLLBACK", "read-only query definition"],
      ["Parameters", "no — created inside the proc", "no — unless passed as a TVP", "no"],
      ["Best for", "large / unknown row counts, joins", "small fixed row counts", "readability in one query"],
    ],
    rowFills: [P.white, P.slate],
    rowSize: 10.8,
    headSize: 11.8,
  });

  s.sticky(100, 492, 700, 100, {
    fill: P.yellow,
    rot: -0.2,
    lines: [
      "Default to #temp for joins / many rows: real statistics let the optimizer pick good plans.",
      "Table variables for small sets (no statistics!); CTE for a result used once in the same statement.",
      "Trap: ROLLBACK does not undo table-variable changes; #temp also uses tempdb.",
    ],
    size: 11.2,
    lineH: 21,
  });

  return s.render();
}

function m5Tvp() {
  const s = new Sketch({
    w: 900,
    h: 590,
    title: "Table-Valued Parameters (TVPs): pass a table into a procedure",
    subtitle: "Define a table type once, declare a READONLY parameter, and send rows in one round trip",
    seed: 5521,
  });

  codePanel(s, 34, 92, 832, 356, "Creating and using a TVP", [
    "-- 1) Table type (schema-scoped)",
    "CREATE TYPE dbo.OrderItemType AS TABLE (",
    "  ProductID INT NOT NULL, Qty INT NOT NULL, UnitPrice DECIMAL(12,2) NOT NULL",
    ");",
    "GO",
    "-- 2) Procedure with a READONLY table-valued parameter",
    "CREATE OR ALTER PROCEDURE dbo.usp_InsertOrderItems",
    "  @OrderID INT, @Items dbo.OrderItemType READONLY",
    "AS",
    "BEGIN",
    "  SET NOCOUNT ON;",
    "  INSERT INTO dbo.OrderLines (OrderID, ProductID, Qty, UnitPrice)",
    "  SELECT @OrderID, ProductID, Qty, UnitPrice FROM @Items;",
    "END;",
    "-- 3) Call from T-SQL with a table variable",
    "DECLARE @items dbo.OrderItemType;",
    "INSERT INTO @items VALUES (1, 2, 19.99), (2, 1, 9.50);",
    "EXEC dbo.usp_InsertOrderItems @OrderID = 100, @Items = @items;",
  ], { size: 10.8, lineH: 17.2, startY: 42 });

  s.sticky(100, 458, 700, 106, {
    fill: P.green,
    rot: -0.2,
    lines: [
      "READONLY: the proc can SELECT from @Items but cannot modify it.",
      "Types are schema-scoped and cannot be altered — drop and recreate.",
      "No statistics on TVPs (1-row estimate) — big sets: use #temp or memory-optimized TVP.",
      "Memory-optimized table variables / TVPs: faster high-volume loads, still READONLY.",
    ],
    size: 11.3,
    lineH: 20,
  });

  return s.render();
}

module.exports = {
  m5TempScope,
  m5TableVar,
  m5Tvp,
};
