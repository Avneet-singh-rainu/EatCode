// Module 5 — Dynamic SQL (5.6).

const { Sketch, P, MUTED, card, label, codePanel, sketchTable } = require("../module3/shared.cjs");

function m5DynamicSql() {
  const s = new Sketch({
    w: 900,
    h: 570,
    title: "Dynamic SQL: EXEC() vs sp_executesql",
    subtitle: "Build SQL at runtime — prefer sp_executesql so parameters stay typed and plans are reused",
    seed: 5601,
  });

  codePanel(s, 34, 92, 400, 200, "EXEC() — string built by concatenation", [
    "DECLARE @sql NVARCHAR(MAX);",
    "SET @sql = 'SELECT * FROM dbo.Orders '",
    "  + 'WHERE CustomerID = ' + CAST(@id AS NVARCHAR(10));",
    "EXEC (@sql);",
    "  -- literal text: SQL injection risk",
    "  -- new plan per distinct id",
  ], { size: 10.7, lineH: 19.5, startY: 46 });

  codePanel(s, 466, 92, 400, 200, "sp_executesql — parameterized", [
    "DECLARE @sql NVARCHAR(MAX) =",
    "  N'SELECT * FROM dbo.Orders WHERE CustomerID = @cid';",
    "EXEC sp_executesql @sql,",
    "  N'@cid INT', @cid = @id;",
    "  -- typed parameter, one cached plan",
    "  -- no injection; also supports OUTPUT",
  ], { size: 10.7, lineH: 19.5, startY: 46 });

  codePanel(s, 34, 304, 832, 130, "sp_executesql with an OUTPUT parameter", [
    "DECLARE @sql NVARCHAR(MAX) = N'SELECT @cnt = COUNT(*) FROM dbo.Orders WHERE CustomerID = @cid';",
    "EXEC sp_executesql @sql, N'@cid INT, @cnt INT OUTPUT', @cid = @id, @cnt = @cnt OUTPUT;",
    "SELECT @cnt;   -- parameter definition lists types; values are bound separately",
  ], { size: 11.1, lineH: 20, startY: 46 });

  s.sticky(100, 450, 700, 78, {
    fill: P.yellow,
    rot: -0.2,
    lines: [
      "EXEC(string) runs raw SQL: no parameters, new plan per literal, injection-prone.",
      "sp_executesql takes a parameter definition + values: typed, cached plans, OUTPUT supported.",
      "Dynamic SQL runs with the caller's permissions — combine with least-privilege logins.",
    ],
    size: 11.2,
    lineH: 21,
  });

  return s.render();
}

function m5SqlInjection() {
  const s = new Sketch({
    w: 900,
    h: 630,
    title: "SQL injection: how it happens and how to stop it",
    subtitle: "Untrusted input must never become SQL code — parameterize, whitelist and QUOTENAME identifiers",
    seed: 5611,
  });

  s.box(34, 94, 360, 76, {
    fill: P.pink,
    hatch: true,
    r: 10,
    sw: 2,
    label: "Attacker input",
    sub: "'; DROP TABLE dbo.Orders; --",
    labelY: 122,
    subY: 144,
    size: 13.2,
    subSize: 11,
  });
  s.arrow(394, 132, 440, 132, { sw: 2.2, curve: 0.05, color: P.orange });
  s.box(442, 94, 424, 76, {
    fill: P.red,
    hatch: true,
    r: 10,
    sw: 2,
    label: "Concatenated SQL — input becomes code",
    sub: "SELECT * FROM Orders WHERE Name = ''; DROP TABLE dbo.Orders; --'",
    labelY: 122,
    subY: 144,
    size: 12.2,
    subSize: 10.4,
  });

  codePanel(s, 34, 190, 832, 172, "Vulnerable concatenation vs safe parameterization", [
    "DECLARE @name NVARCHAR(100) = N''' OR 1=1; DROP TABLE dbo.Orders; --';",
    "-- DANGER: input becomes SQL code",
    "DECLARE @bad NVARCHAR(MAX) = N'SELECT * FROM dbo.Customers WHERE FullName = ''' + @name + N'''';",
    "EXEC (@bad);",
    "-- SAFE: value stays a value",
    "DECLARE @sql NVARCHAR(MAX) = N'SELECT * FROM dbo.Customers WHERE FullName = @n';",
    "EXEC sp_executesql @sql, N'@n NVARCHAR(100)', @n = @name;",
  ], { size: 10.9, lineH: 18, startY: 42 });

  const cards = [
    { x: 34, fill: P.green, title: "1. Parameterize", lines: ["sp_executesql / command params", "values never parsed as SQL", "always use for values and dates"] },
    { x: 319, fill: P.yellow, title: "2. Whitelist identifiers", lines: ["allow-list table / column names", "reject everything else", "dynamic search: optional predicates"] },
    { x: 604, fill: P.blue, title: "3. QUOTENAME()", lines: ["QUOTENAME(col) wraps identifiers", "validated names only; check length", "never quote values — parameterize them"] },
  ];
  cards.forEach((c) => {
    card(s, c.x, 376, 262, 128, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 14.6,
      lineSize: 10.8,
      lineH: 21,
      titleY: 404,
      lineStartY: 432,
    });
  });

  s.sticky(100, 514, 700, 82, {
    fill: P.slate,
    rot: -0.2,
    lines: [
      "Order: fixed SQL → parameters → validated identifiers with QUOTENAME() → never raw concatenation.",
      "Also: least-privilege login, avoid dynamic SQL in hot paths, alert on injection-shaped errors.",
      "EXEC() is acceptable only for fully static strings with no user input.",
    ],
    size: 11.2,
    lineH: 21,
  });

  return s.render();
}

function m5DynamicPatterns() {
  const s = new Sketch({
    w: 900,
    h: 620,
    title: "Dynamic SQL patterns: search conditions, pivoting and plan caching",
    subtitle: "One procedure for optional filters, runtime-chosen columns, and reusable plans",
    seed: 5621,
  });

  codePanel(s, 34, 92, 832, 272, "Optional-filter search procedure (dynamic search conditions)", [
    "CREATE OR ALTER PROCEDURE dbo.usp_SearchOrders",
    "  @CustomerID INT = NULL, @Status VARCHAR(20) = NULL, @FromDate DATE = NULL",
    "AS",
    "BEGIN",
    "  DECLARE @sql NVARCHAR(MAX) =",
    "    N'SELECT OrderID, CustomerID, Status, Total FROM dbo.Orders WHERE 1=1';",
    "  IF @CustomerID IS NOT NULL SET @sql += N' AND CustomerID = @cid';",
    "  IF @Status     IS NOT NULL SET @sql += N' AND Status = @st';",
    "  IF @FromDate   IS NOT NULL SET @sql += N' AND OrderDate >= @fd';",
    "  EXEC sp_executesql @sql, N'@cid INT, @st VARCHAR(20), @fd DATE',",
    "       @cid = @CustomerID, @st = @Status, @fd = @FromDate;",
    "END;",
  ], { size: 10.9, lineH: 18.2, startY: 42 });

  const cards = [
    { x: 34, fill: P.yellow, title: "Dynamic pivoting", lines: ["PIVOT column list must be fixed in SQL text", "build list with STRING_AGG + QUOTENAME", "concatenate into PIVOT, run with sp_executesql", "fixed columns? use conditional aggregation"] },
    { x: 466, fill: P.green, title: "Plan caching & parameterization", lines: ["dynamic SQL gets its own cache entries", "sp_executesql reuses the plan for the same shape", "EXEC() with literals creates many plans", "avoid concatenating values — bind parameters"] },
  ];
  cards.forEach((c) => {
    card(s, c.x, 378, 400, 154, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 15.2,
      lineSize: 10.9,
      lineH: 22,
      titleY: 408,
      lineStartY: 438,
      align: "start",
    });
  });

  s.sticky(100, 542, 700, 62, {
    fill: P.slate,
    rot: -0.2,
    lines: [
      "Dynamic SQL parses the string as SQL — allow-list identifiers and keep all values in parameters.",
      "Use QUOTENAME() + validation for every dynamic name; never splice data values into SQL text.",
    ],
    size: 11.2,
    lineH: 20,
  });

  return s.render();
}

module.exports = {
  m5DynamicSql,
  m5SqlInjection,
  m5DynamicPatterns,
};
