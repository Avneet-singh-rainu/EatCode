// Module 5 diagrams — User-Defined Functions (5.3).

const { Sketch, P, MUTED, card, label, codePanel, sketchTable } = require("../module3/shared.cjs");

function m5UdfTypes() {
  const s = new Sketch({
    w: 900,
    h: 700,
    title: "User-defined functions: scalar, inline TVF and multi-statement TVF",
    subtitle: "UDFs return one value or a table and are called from SELECT / WHERE / JOIN",
    seed: 5301,
  });

  const cards = [
    { x: 34, fill: P.blue, title: "Scalar-valued", lines: ["RETURNS one value", "called per row: dbo.fn_X(col)", "usable in SELECT / WHERE", "runs row by row (inlining helps)"] },
    { x: 319, fill: P.yellow, title: "Inline TVF (iTVF)", lines: ["RETURNS TABLE — one SELECT", "inlined like a view with params", "call: FROM dbo.fn_X(@id)", "optimizer sees the base query"] },
    { x: 604, fill: P.green, title: "Multi-statement TVF", lines: ["RETURNS @t TABLE (...)", "BEGIN ... INSERT ... RETURN END", "table variable + estimate 1 row", "not inlined; use sparingly"] },
  ];
  cards.forEach((c) => {
    card(s, c.x, 92, 262, 154, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 15.5,
      lineSize: 11,
      lineH: 22,
      titleY: 122,
      lineStartY: 150,
    });
  });

  codePanel(s, 34, 262, 832, 350, "Same job — three function shapes", [
    "-- 1) Scalar: returns one value (runs per row when called in SELECT)",
    "CREATE FUNCTION dbo.fn_CustomerLevel (@Total DECIMAL(12,2))",
    "RETURNS VARCHAR(10) AS",
    "BEGIN",
    "  RETURN CASE WHEN @Total >= 10000 THEN 'Gold'",
    "              WHEN @Total >= 2000  THEN 'Silver' ELSE 'Bronze' END;",
    "END;",
    "-- 2) Inline TVF: a parameterized view — one SELECT, inlined by the optimizer",
    "CREATE FUNCTION dbo.fn_OrdersByCustomer (@CustomerID INT)",
    "RETURNS TABLE AS RETURN",
    "  SELECT OrderID, OrderDate, Total FROM dbo.Orders WHERE CustomerID = @CustomerID;",
    "-- 3) Multi-statement TVF: table variable + body (not inlined; 1-row estimate)",
    "CREATE FUNCTION dbo.fn_RecentOrders (@Days INT)",
    "RETURNS @t TABLE (OrderID INT) AS",
    "BEGIN",
    "  INSERT INTO @t SELECT OrderID FROM dbo.Orders",
    "    WHERE OrderDate >= DATEADD(day, -@Days, CAST(GETDATE() AS date));",
    "  RETURN;",
    "END;",
  ], { size: 10.8, lineH: 16.6, startY: 42 });

  s.sticky(100, 624, 700, 62, {
    fill: P.slate,
    rot: -0.2,
    lines: [
      "Prefer iTVF for table results (inlined, fast); MSTVF and scalar UDFs can hurt performance.",
      "Scalar UDF inlining (SQL Server 2019+) folds only eligible scalar UDFs into the query.",
    ],
    size: 11.2,
    lineH: 20,
  });

  return s.render();
}

function m5UdfRules() {
  const s = new Sketch({
    w: 900,
    h: 610,
    title: "UDF rules, determinism and schema binding",
    subtitle: "Functions are sandboxed: no side effects, limited T-SQL, and they cannot change database state",
    seed: 5311,
  });

  card(s, 34, 92, 400, 206, {
    fill: P.pink,
    title: "What a function cannot do",
    lines: [
      "no INSERT / UPDATE / DELETE on base tables",
      "no temp tables (#t), dynamic SQL or TRY...CATCH",
      "no transactions, DDL, or changing database state",
      "no stored procedure calls with side effects",
      "cannot return multiple result sets or OUTPUT parameters",
    ],
    titleSize: 15.8,
    lineSize: 10.9,
    lineH: 22,
    titleY: 124,
    lineStartY: 154,
    align: "start",
  });
  card(s, 466, 92, 400, 206, {
    fill: P.blue,
    title: "Deterministic vs nondeterministic",
    lines: [
      "deterministic: same inputs → same output (UPPER, ABS)",
      "nondeterministic: GETDATE(), NEWID(), RAND()",
      "indexed computed columns / views need deterministic functions",
      "SCHEMABINDING locks dependencies (no ALTER/DROP of columns)",
    ],
    titleSize: 15.8,
    lineSize: 11,
    lineH: 22,
    titleY: 124,
    lineStartY: 154,
    align: "start",
  });

  codePanel(s, 34, 314, 832, 184, "Deterministic scalar function with schema binding", [
    "CREATE FUNCTION dbo.fn_OrderTax (@Total DECIMAL(12,2))",
    "RETURNS DECIMAL(12,2)",
    "WITH SCHEMABINDING",
    "AS",
    "BEGIN",
    "  RETURN @Total * 0.18;      -- deterministic: same input -> same output",
    "END;",
    "-- GETDATE() / NEWID() are nondeterministic -> blocked in schemabound computed columns",
  ], { size: 11.2, lineH: 18.5, startY: 44 });

  s.sticky(100, 508, 700, 82, {
    fill: P.green,
    rot: -0.2,
    lines: [
      "Limitations: no state changes, temp tables, dynamic SQL, TRY...CATCH or OUTPUT parameters.",
      "WITH SCHEMABINDING locks dependencies — referenced columns cannot be altered or dropped.",
      "Determinism is required for indexed views, computed columns and schemabound refs.",
    ],
    size: 11.3,
    lineH: 21,
  });

  return s.render();
}

function m5UdfVsProc() {
  const s = new Sketch({
    w: 900,
    h: 600,
    title: "Function vs stored procedure + performance",
    subtitle: "Functions compute inside a query; procedures run a process and return result sets",
    seed: 5321,
  });

  sketchTable(s, {
    x: 26,
    y: 92,
    widths: [170, 330, 332],
    headH: 42,
    rowH: 46,
    headers: ["Aspect", "User-defined function", "Stored procedure"],
    rows: [
      ["Return", "One value or one table (no result sets)", "Zero or more result sets + RETURN int"],
      ["Call from", "SELECT / WHERE / JOIN (inline)", "EXEC / EXECUTE (own batch)"],
      ["Parameters", "Input only; no DEFAULT, no OUTPUT", "Input, OUTPUT and DEFAULT values"],
      ["Side effects", "None — state-changing SQL forbidden", "Any DML, DDL, transactions, temp tables"],
      ["Transactions", "Cannot start / commit transactions", "Can manage transactions"],
      ["Error handling", "No TRY...CATCH inside the function", "TRY...CATCH, THROW, RAISERROR"],
      ["Typical use", "Reusable expression or parameterized table", "Business process / API / multi-step logic"],
    ],
    rowFills: [P.white, P.slate],
    rowSize: 11,
    headSize: 12.2,
  });

  s.sticky(100, 474, 700, 90, {
    fill: P.pink,
    rot: -0.2,
    lines: [
      "Performance: iTVF inlines and is fast; MSTVF gets a 1-row estimate and can force bad plans.",
      "Scalar UDFs run per row; SQL Server 2019+ scalar UDF inlining folds eligible ones into the query.",
      "Prefer joins over per-row UDFs, and iTVF over MSTVF; avoid UDFs in predicates on huge tables.",
    ],
    size: 11.3,
    lineH: 21,
  });

  return s.render();
}

module.exports = {
  m5UdfTypes,
  m5UdfRules,
  m5UdfVsProc,
};
