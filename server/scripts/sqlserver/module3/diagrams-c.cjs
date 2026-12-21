// Module 3 diagrams — Derived tables (3.7), Grouping (3.8), Pivoting (3.9),
// Window functions (3.10) and Interview query patterns (3.11).

const { Sketch, P, MUTED, card, label, codePanel, sketchTable } = require("./shared.cjs");

// ================================================================== 3.7 DERIVED / TABLE EXPRESSIONS ==

function m3Derived() {
  const s = new Sketch({
    w: 900,
    h: 580,
    title: "Derived tables, inline TVFs and APPLY",
    subtitle: "Table expressions you can join, nest and correlate",
    seed: 3701,
  });

  const cards = [
    { x: 34, fill: P.blue, title: "Derived table", lines: ["a subquery in the FROM clause", "must have an alias: AS d", "columns come from the inner SELECT", "can be nested inside another"] },
    { x: 319, fill: P.yellow, title: "Inline table-valued function", lines: ["parameterized table expression", "CREATE FUNCTION ... RETURNS TABLE", "used with CROSS / OUTER APPLY", "runs per outer row with params"] },
    { x: 604, fill: P.green, title: "APPLY / lateral", lines: ["right side can see left row", "CROSS APPLY = INNER-like", "OUTER APPLY = LEFT-like", "SQL Server's lateral join"] },
  ];
  cards.forEach((c) => {
    card(s, c.x, 92, 262, 172, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 16,
      lineSize: 11.8,
      lineH: 23,
      titleY: 124,
      lineStartY: 152,
    });
  });

  codePanel(s, 34, 284, 832, 238, "Derived table + inline TVF", [
    "SELECT c.CustomerID, d.LastTotal",
    "FROM dbo.Customers c",
    "LEFT JOIN (",
    "    SELECT CustomerID, MAX(Total) AS LastTotal",
    "    FROM dbo.Orders GROUP BY CustomerID",
    ") AS d ON d.CustomerID = c.CustomerID;",
    "",
    "-- CREATE FUNCTION dbo.TopOrders(@CustomerID INT, @N INT) RETURNS TABLE AS ...",
    "-- SELECT c.FullName, t.* FROM dbo.Customers c",
    "-- CROSS APPLY dbo.TopOrders(c.CustomerID, 3) t;",
  ], { size: 11.4, lineH: 19.5, startY: 52 });

  s.sticky(110, 532, 680, 44, {
    fill: P.pink,
    rot: -0.2,
    lines: ["A derived table can't be reused elsewhere — use a CTE for named steps or a #temp table."],
    size: 12.2,
  });

  return s.render();
}

function m3Values() {
  const s = new Sketch({
    w: 900,
    h: 580,
    title: "VALUES table constructor and table value expressions",
    subtitle: "Build a small inline table — no SELECT ... UNION ALL needed",
    seed: 3711,
  });

  codePanel(s, 34, 92, 470, 342, "VALUES as a derived table", [
    "SELECT v.ID, v.Name",
    "FROM (VALUES (1,'New'), (2,'Paid'),",
    "             (3,'Shipped')) AS v(ID, Name)",
    "WHERE v.ID >= 2;",
    "",
    "INSERT INTO dbo.Lookup (ID, Name)      -- multi-row",
    "VALUES (4,'Cancelled'), (5,'Refunded');",
    "",
    "-- recursive CTE + VALUES seed (date series)",
    "WITH days(d) AS (",
    "  SELECT CAST('2026-01-01' AS DATE)",
    "  UNION ALL SELECT DATEADD(day, 1, d) FROM days",
    "  WHERE d < '2026-01-05')",
    "SELECT d FROM days;",
  ], { size: 11.2, lineH: 19, startY: 52 });

  card(s, 524, 92, 346, 122, {
    fill: P.blue,
    title: "VALUES constructor",
    lines: ["inline rows: (a, b), (c, d)", "column names come from alias (ID, Name)", "works in FROM, INSERT, MERGE"],
    titleSize: 16.5,
    lineSize: 11.8,
    lineH: 22,
    titleY: 122,
    lineStartY: 148,
  });
  card(s, 524, 226, 346, 116, {
    fill: P.yellow,
    title: "Table value expression",
    lines: ["anything usable in FROM", "derived table, CTE, TVF, VALUES", "joined like a regular table"],
    titleSize: 16.5,
    lineSize: 11.8,
    lineH: 22,
    titleY: 256,
    lineStartY: 282,
  });

  s.sticky(120, 452, 660, 116, {
    fill: P.green,
    rot: -0.2,
    lines: [
      "Lateral join concept: the right table expression may reference",
      "columns from the left row. SQL Server spells this APPLY;",
      "a derived table itself is NOT lateral (it cannot see other FROM items).",
      "Use CROSS/OUTER APPLY or an inline TVF when you need per-row context.",
    ],
    size: 12.2,
    lineH: 24,
  });

  return s.render();
}

// ================================================================== 3.8 GROUPING ==

function m3GroupBy() {
  const s = new Sketch({
    w: 900,
    h: 650,
    title: "GROUP BY and HAVING",
    subtitle: "Collapse rows into groups, then filter the groups",
    seed: 3801,
  });

  card(s, 34, 92, 400, 150, {
    fill: P.blue,
    title: "Rules of GROUP BY",
    lines: ["every non-aggregated SELECT column is listed", "NULLs form one group", "one row per distinct group", "WHERE filters rows — HAVING filters groups"],
    titleSize: 17,
    lineSize: 12,
    lineH: 23,
    titleY: 124,
    lineStartY: 152,
  });
  card(s, 466, 92, 400, 150, {
    fill: P.yellow,
    title: "COUNT(*) vs COUNT(column)",
    lines: ["COUNT(*) counts every row", "COUNT(col) skips NULL values", "SUM / AVG / MIN / MAX skip NULLs", "AVG of INT uses integer division"],
    titleSize: 17,
    lineSize: 12,
    lineH: 23,
    titleY: 124,
    lineStartY: 152,
  });

  codePanel(s, 34, 262, 832, 284, "Grouping + conditional aggregation", [
    "SELECT CustomerID, Status,",
    "       COUNT(*)                     AS AllRows,",
    "       COUNT(Email)                 AS WithEmail,",
    "       SUM(CASE WHEN Total >= 500 THEN 1 ELSE 0 END) AS BigOrders,",
    "       AVG(CAST(Total AS DECIMAL(12,2))) AS AvgOrder",
    "FROM dbo.Orders",
    "WHERE OrderDate >= '2026-01-01'",
    "GROUP BY CustomerID, Status",
    "HAVING COUNT(*) > 1",
    "ORDER BY BigOrders DESC;",
  ], { size: 12, lineH: 21, startY: 50 });

  s.sticky(110, 558, 680, 68, {
    fill: P.green,
    rot: -0.2,
    lines: [
      "Conditional aggregation pivots data without PIVOT: SUM(CASE WHEN ... THEN 1 ELSE 0 END).",
      "Use WHERE for row filters (fast), HAVING for group filters (aggregates).",
    ],
    size: 12.2,
    lineH: 22,
  });

  return s.render();
}

function m3GroupingSets() {
  const s = new Sketch({
    w: 900,
    h: 600,
    title: "GROUPING SETS, ROLLUP, CUBE and GROUPING()",
    subtitle: "One result set with multiple grouping levels — subtotals and grand totals",
    seed: 3811,
  });

  const cards = [
    { x: 34, fill: P.blue, title: "GROUPING SETS", lines: ["explicit list of grouping levels", "GROUPING SETS ((Region), (Product), ())", "() = grand total row", "NULL marks a subtotal column"] },
    { x: 319, fill: P.yellow, title: "ROLLUP", lines: ["hierarchical subtotals", "ROLLUP(Year, Quarter, Month)", "(Y,Q,M) → (Y,Q) → (Y) → ()", "great for time hierarchies"] },
    { x: 604, fill: P.peach, title: "CUBE", lines: ["every combination of columns", "CUBE(Region, Product)", "4 sets for 2 columns (2ⁿ)", "watch row explosion"] },
  ];
  cards.forEach((c) => {
    card(s, c.x, 92, 262, 176, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 16.5,
      lineSize: 11.8,
      lineH: 23,
      titleY: 124,
      lineStartY: 152,
    });
  });

  codePanel(s, 34, 286, 832, 196, "Telling a real NULL from a subtotal", [
    "SELECT Region, Product,",
    "       GROUPING(Region) AS IsRegionSubtotal,",
    "       GROUPING_ID(Region, Product) AS Lvl,",
    "       SUM(Amount) AS Total",
    "FROM dbo.Sales",
    "GROUP BY ROLLUP (Region, Product);",
    "-- GROUPING(col) = 1 for subtotal rows; GROUPING_ID = bitmask of levels",
  ], { size: 11.6, lineH: 21, startY: 50 });

  s.sticky(110, 496, 680, 80, {
    fill: P.pink,
    rot: -0.2,
    lines: [
      "Subtotal rows show NULL in the grouped columns — GROUPING() / GROUPING_ID()",
      "lets you label them correctly instead of confusing them with real NULL data.",
      "ROLLUP = prefixes of the column list; CUBE = all combinations; GROUPING SETS = exact list.",
    ],
    size: 12.2,
    lineH: 22,
  });

  return s.render();
}

// ================================================================== 3.9 PIVOTING ==

function m3Pivot() {
  const s = new Sketch({
    w: 900,
    h: 600,
    title: "PIVOT and UNPIVOT",
    subtitle: "Turn rows into columns (PIVOT) and columns back into rows (UNPIVOT)",
    seed: 3901,
  });

  label(s, 210, 110, "Source rows", { size: 13.5 });
  sketchTable(s, {
    x: 34,
    y: 122,
    widths: [116, 116, 116],
    headH: 36,
    rowH: 38,
    headers: ["Customer", "Month", "Amount"],
    rows: [
      ["Asha", "Jan", "100"],
      ["Asha", "Feb", "250"],
      ["Ravi", "Jan", "80"],
    ],
    rowSize: 11.8,
    headSize: 12.5,
  });

  s.arrow(404, 222, 476, 222, { sw: 2.4, curve: 0.05 });
  label(s, 440, 196, "PIVOT", { size: 13, fill: P.orange });
  label(s, 440, 250, "UNPIVOT", { size: 12.5, fill: P.orange });

  label(s, 690, 110, "Pivoted columns", { size: 13.5 });
  sketchTable(s, {
    x: 488,
    y: 122,
    widths: [120, 100, 100],
    headH: 36,
    rowH: 38,
    headers: ["Customer", "Jan", "Feb"],
    rows: [
      ["Asha", "100", "250"],
      ["Ravi", "80", "NULL"],
    ],
    rowSize: 11.8,
    headSize: 12.5,
  });

  codePanel(s, 34, 310, 832, 190, "Static PIVOT syntax", [
    "SELECT Customer, [Jan], [Feb]",
    "FROM (SELECT Customer, Month, Amount FROM dbo.Sales) AS src",
    "PIVOT (SUM(Amount) FOR Month IN ([Jan], [Feb])) AS p;",
    "",
    "-- UNPIVOT: columns Jan/Feb become rows again",
    "SELECT Customer, Month, Amount FROM dbo.Pivoted",
    "UNPIVOT (Amount FOR Month IN ([Jan], [Feb])) AS u;",
  ], { size: 11.5, lineH: 20, startY: 52 });

  s.sticky(110, 514, 680, 66, {
    fill: P.pink,
    rot: -0.2,
    lines: [
      "PIVOT needs a known, fixed column list — unknown months require dynamic SQL.",
      "PIVOT implicitly groups by every column not listed in FOR; aggregate must be specified.",
    ],
    size: 12,
    lineH: 21,
  });

  return s.render();
}

function m3DynamicPivot() {
  const s = new Sketch({
    w: 900,
    h: 540,
    title: "Dynamic PIVOT vs conditional aggregation",
    subtitle: "When the column list is not known until runtime",
    seed: 3911,
  });

  codePanel(s, 34, 92, 500, 260, "Dynamic PIVOT (build the SQL string)", [
    "DECLARE @cols NVARCHAR(MAX), @sql NVARCHAR(MAX);",
    "SELECT @cols = STRING_AGG(QUOTENAME(Month), ',')",
    "FROM (SELECT DISTINCT Month FROM dbo.Sales) m;",
    "",
    "SET @sql = N'SELECT Customer, ' + @cols +",
    "  N' FROM (SELECT Customer, Month, Amount FROM dbo.Sales) s",
    "     PIVOT (SUM(Amount) FOR Month IN (' + @cols + N')) p;';",
    "",
    "EXEC sp_executesql @sql;",
    "-- validate/shorten @cols; parameterize values where possible",
  ], { size: 11.5, lineH: 22 });

  card(s, 554, 92, 316, 122, {
    fill: P.blue,
    title: "Dynamic PIVOT",
    lines: ["column list is data-dependent", "build SQL with QUOTENAME + STRING_AGG", "sp_executesql, not EXEC(@sql)"],
    titleSize: 16,
    lineSize: 11.6,
    lineH: 22,
    titleY: 122,
    lineStartY: 148,
  });
  card(s, 554, 226, 316, 126, {
    fill: P.yellow,
    title: "Conditional aggregation",
    lines: ["SUM(CASE WHEN Month='Jan' THEN Amount END)", "fixed columns, one scan, set-based", "SQL Server 2022: static + dynamic pivot", "easier to index and tune"],
    titleSize: 16,
    lineSize: 11.6,
    lineH: 21,
    titleY: 256,
    lineStartY: 282,
  });

  s.sticky(100, 374, 700, 130, {
    fill: P.green,
    rot: -0.2,
    lines: [
      "Query plan: static PIVOT and conditional aggregation usually compile similarly;",
      "dynamic PIVOT pays for string building and a separate plan cache entry.",
      "For a fixed set of columns, prefer conditional aggregation or static PIVOT.",
      "Dynamic PIVOT is still the tool when columns are months, categories or tenants.",
      "Always quote identifiers with QUOTENAME() to avoid SQL injection.",
    ],
    size: 12,
    lineH: 23,
  });

  return s.render();
}

// ================================================================== 3.10 WINDOW FUNCTIONS ==

function m3WindowBasics() {
  const s = new Sketch({
    w: 900,
    h: 565,
    title: "Window functions and the OVER clause",
    subtitle: "Compute across related rows without collapsing them",
    seed: 31001,
  });

  const cards = [
    { x: 34, fill: P.blue, title: "What is a window function?", lines: ["adds a value per row from a window", "rows stay separate — no collapse", "aggregates + ranking helpers", "runs after WHERE / GROUP BY / HAVING"] },
    { x: 319, fill: P.yellow, title: "OVER clause", lines: ["OVER () = whole result set", "PARTITION BY = restart per group", "ORDER BY = order rows inside the window", "ROWS / RANGE = frame boundaries"] },
    { x: 604, fill: P.green, title: "GROUP BY vs Window", lines: ["one row per group (collapses)", "every row + group value (keeps)", "same aggregates: SUM/AVG/COUNT", "filter windows in an outer CTE"] },
  ];
  cards.forEach((c) => {
    card(s, c.x, 92, 262, 176, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 16,
      lineSize: 11.8,
      lineH: 23,
      titleY: 124,
      lineStartY: 152,
    });
  });

  codePanel(s, 34, 284, 832, 190, "Syntax skeleton", [
    "SELECT CustomerID, OrderID, Total,",
    "       SUM(Total) OVER (PARTITION BY CustomerID) AS CustomerTotal,",
    "       SUM(Total) OVER (PARTITION BY CustomerID ORDER BY OrderDate",
    "                        ROWS UNBOUNDED PRECEDING) AS RunningTotal,",
    "       ROW_NUMBER() OVER (PARTITION BY CustomerID ORDER BY Total DESC) AS rn",
    "FROM dbo.Orders;",
    "-- filter a window? wrap the query in a CTE, then WHERE rn <= 3",
  ], { size: 11.8, lineH: 20, startY: 52 });

  s.sticky(110, 492, 680, 56, {
    fill: P.pink,
    rot: -0.2,
    lines: [
      "Window functions execute after WHERE / GROUP BY / HAVING but before final ORDER BY.",
      "Add ORDER BY to the outer query separately — OVER's ORDER BY does not sort the result.",
    ],
    size: 12,
    lineH: 21,
  });

  return s.render();
}

function m3WindowFrames() {
  const s = new Sketch({
    w: 900,
    h: 540,
    title: "Window frames: ROWS vs RANGE",
    subtitle: "Which rows belong to the window at the current row",
    seed: 31011,
  });

  sketchTable(s, {
    x: 30,
    y: 92,
    widths: [90, 120, 130, 240, 260],
    headH: 44,
    rowH: 48,
    headers: ["Order", "Day", "Amount", "ROWS frame", "RANGE frame"],
    rows: [
      ["1", "Mon", "10", "rows 1..1 → 10", "same day rows → 10"],
      ["2", "Tue", "20", "rows 1..2 → 30", "same day rows → 20"],
      ["3", "Tue", "30", "rows 1..3 → 60", "same day (both Tue) → 50"],
      ["4", "Wed", "40", "rows 1..4 → 100", "same day rows → 40"],
    ],
    rowFills: [P.white, P.slate],
    rowSize: 11.8,
    headSize: 12.5,
  });

  card(s, 34, 338, 400, 136, {
    fill: P.blue,
    title: "ROWS",
    lines: ["counts physical rows", "ties are separate rows", "no ORDER BY → frame = all rows", "running totals: ROWS UNBOUNDED PRECEDING"],
    titleSize: 16.5,
    lineSize: 11.8,
    lineH: 22,
    titleY: 368,
    lineStartY: 394,
  });
  card(s, 466, 338, 400, 136, {
    fill: P.yellow,
    title: "RANGE / default frame",
    lines: ["default: RANGE UNBOUNDED PRECEDING → CURRENT ROW", "ties (same ORDER BY value) share a value", "no ORDER BY → whole partition", "ROWS is deterministic for ties"],
    titleSize: 16.5,
    lineSize: 11.4,
    lineH: 22,
    titleY: 368,
    lineStartY: 394,
  });

  s.sticky(110, 486, 680, 44, {
    fill: P.pink,
    rot: -0.2,
    lines: ["Frame clause: ROWS BETWEEN 2 PRECEDING AND CURRENT ROW — ROWS is deterministic for date ties."],
    size: 12,
  });

  return s.render();
}

function m3Ranking() {
  const s = new Sketch({
    w: 900,
    h: 590,
    title: "ROW_NUMBER vs RANK vs DENSE_RANK vs NTILE",
    subtitle: "Ranking over the same salary values: 100, 100, 90, 80",
    seed: 31021,
  });

  sketchTable(s, {
    x: 60,
    y: 92,
    widths: [160, 180, 180, 180, 180],
    headH: 42,
    rowH: 46,
    headers: ["Salary", "ROW_NUMBER()", "RANK()", "DENSE_RANK()", "NTILE(2)"],
    rows: [
      ["100", "1", "1", "1", "1"],
      ["100", "2", "1", "1", "1"],
      ["90", "3", "3", "2", "2"],
      ["80", "4", "4", "3", "2"],
    ],
    rowFills: [P.white, P.slate],
    rowSize: 12.5,
    headSize: 12.5,
  });

  const cards = [
    { x: 34, fill: P.blue, title: "ROW_NUMBER()", lines: ["unique sequential number", "even for tied values", "ties need a tiebreaker column", "dedupe + top N per group"] },
    { x: 319, fill: P.yellow, title: "RANK()", lines: ["ties get the same rank", "gaps follow ties (1, 1, 3)", "use for 2nd highest salary", "ORDER BY must be deterministic"] },
    { x: 604, fill: P.green, title: "DENSE_RANK()", lines: ["ties get the same rank", "NO gaps (1, 1, 2, 3)", "Nth distinct value", "NTILE(n): equal buckets"] },
  ];
  cards.forEach((c) => {
    card(s, c.x, 336, 262, 158, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 16.5,
      lineSize: 11.6,
      lineH: 23,
      titleY: 368,
      lineStartY: 396,
    });
  });

  s.sticky(100, 510, 700, 68, {
    fill: P.pink,
    rot: -0.2,
    lines: [
      "Memory hook: ROW_NUMBER always 1,2,3,4; RANK skips after ties (1,1,3,4);",
      "DENSE_RANK never skips (1,1,2,3); NTILE(n) splits rows into n buckets.",
    ],
    size: 12.2,
    lineH: 22,
  });

  return s.render();
}

function m3OffsetWindows() {
  const s = new Sketch({
    w: 900,
    h: 595,
    title: "LAG / LEAD, FIRST_VALUE / LAST_VALUE and windows",
    subtitle: "Compare rows and compute running or moving values without self-joins",
    seed: 31031,
  });

  card(s, 34, 92, 400, 148, {
    fill: P.blue,
    title: "LAG / LEAD",
    lines: ["LAG(col, n, default) → previous row", "LEAD(col, n, default) → next row", "default is NULL if omitted", "needs ORDER BY inside OVER"],
    titleSize: 17,
    lineSize: 12,
    lineH: 23,
    titleY: 124,
    lineStartY: 152,
  });
  card(s, 466, 92, 400, 148, {
    fill: P.yellow,
    title: "FIRST_VALUE / LAST_VALUE",
    lines: ["FIRST_VALUE: first row of the frame", "LAST_VALUE: defaults to CURRENT ROW!", "extend the frame to UNBOUNDED FOLLOWING", "the same idea works with aggregates"],
    titleSize: 17,
    lineSize: 11.4,
    lineH: 23,
    titleY: 124,
    lineStartY: 152,
  });

  codePanel(s, 34, 256, 832, 218, "Running total, moving average, difference from previous row", [
    "SELECT OrderDate, Total,",
    "       SUM(Total) OVER (ORDER BY OrderDate, OrderID",
    "                        ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS RunningTotal,",
    "       AVG(Total) OVER (ORDER BY OrderDate",
    "                        ROWS BETWEEN 6 PRECEDING AND CURRENT ROW) AS MovingAvg7,",
    "       Total - LAG(Total) OVER (ORDER BY OrderDate, OrderID) AS ChangeVsPrev,",
    "       FIRST_VALUE(Total) OVER (PARTITION BY CustomerID ORDER BY OrderDate) AS FirstOrder",
    "FROM dbo.Orders;",
  ], { size: 11.6, lineH: 20, startY: 52 });

  s.sticky(100, 488, 700, 84, {
    fill: P.green,
    rot: -0.2,
    lines: [
      "GROUP BY collapses rows; window functions keep every row — use windows for running totals,",
      "moving averages, previous/next comparisons and Top N per group (ROW_NUMBER in a CTE).",
      "LAST_VALUE gotcha: the default frame ends at CURRENT ROW — write the full frame.",
    ],
    size: 12.2,
    lineH: 22,
  });

  return s.render();
}

// ================================================================== 3.11 INTERVIEW PATTERNS ==

function m3SalaryPatterns() {
  const s = new Sketch({
    w: 900,
    h: 690,
    title: "Salary patterns: 2nd highest, Nth highest, top N per department",
    subtitle: "One pattern per classic interview question",
    seed: 31101,
  });

  codePanel(s, 34, 92, 832, 410, "Classic answers", [
    "-- 2nd highest salary (one value): OFFSET/FETCH (2012+)",
    "SELECT DISTINCT Salary FROM dbo.Employees",
    "ORDER BY Salary DESC OFFSET 1 ROW FETCH NEXT 1 ROW ONLY;",
    "-- Nth highest with DENSE_RANK (returns ties, works for any N)",
    "WITH ranked AS (",
    "  SELECT Salary, DENSE_RANK() OVER (ORDER BY Salary DESC) AS rnk",
    "  FROM dbo.Employees)",
    "SELECT DISTINCT Salary FROM ranked WHERE rnk = 2;",
    "-- Top 3 salaries per department",
    "WITH d AS (",
    "  SELECT EmployeeID, DepartmentID, Salary,",
    "         ROW_NUMBER() OVER (PARTITION BY DepartmentID ORDER BY Salary DESC) AS rn",
    "  FROM dbo.Employees)",
    "SELECT * FROM d WHERE rn <= 3;",
    "-- Highest salary per department (keep ties): RANK() = 1 per partition",
  ], { size: 11.2, lineH: 19.5, startY: 52 });

  const cards = [
    { x: 34, fill: P.blue, title: "2nd / Nth highest", lines: ["OFFSET/FETCH: one row, no ties", "DENSE_RANK: ties + any N", "MAX(Salary) < (SELECT MAX ...)"] },
    { x: 319, fill: P.yellow, title: "Top N per group", lines: ["ROW_NUMBER() in a CTE + rn <= N", "RANK() keeps ties at the cutoff", "DENSE_RANK() keeps tied ranks"] },
    { x: 604, fill: P.green, title: "Highest salary per dept", lines: ["GROUP BY dept + JOIN for details", "RANK() = 1 per partition", "MAX() OVER (PARTITION BY dept)"] },
  ];
  cards.forEach((c) => {
    card(s, c.x, 522, 262, 148, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 16,
      lineSize: 11.4,
      lineH: 23,
      titleY: 552,
      lineStartY: 580,
    });
  });

  return s.render();
}

function m3Duplicates() {
  const s = new Sketch({
    w: 900,
    h: 585,
    title: "Find, deduplicate and delete duplicate records",
    subtitle: "Detect with GROUP BY, keep one row per set with ROW_NUMBER",
    seed: 31111,
  });

  codePanel(s, 34, 92, 832, 190, "Find duplicates", [
    "SELECT Email, COUNT(*) AS Copies",
    "FROM dbo.Customers",
    "GROUP BY Email",
    "HAVING COUNT(*) > 1;",
    "",
    "-- full duplicate rows",
    "SELECT Email, COUNT(*) AS Copies, MIN(CustomerID) AS KeepID, MAX(CustomerID) AS DropID",
    "FROM dbo.Customers GROUP BY Email HAVING COUNT(*) > 1;",
  ], { size: 11.8, lineH: 21 });

  codePanel(s, 34, 298, 832, 192, "Delete duplicates safely (keep the lowest ID)", [
    "WITH dups AS (",
    "  SELECT CustomerID,",
    "         ROW_NUMBER() OVER (PARTITION BY Email ORDER BY CustomerID) AS rn",
    "  FROM dbo.Customers)",
    "DELETE FROM dups WHERE rn > 1;   -- test with SELECT first!",
    "",
    "-- test with SELECT COUNT(*) first; same CTE returning rn = 1 dedupes output",
  ], { size: 11.6, lineH: 20, startY: 52 });

  s.sticky(100, 506, 700, 62, {
    fill: P.pink,
    rot: -0.2,
    lines: [
      "ROW_NUMBER needs a deterministic tiebreaker (ORDER BY Email, CustomerID).",
      "For full-row duplicates use all duplicate columns in PARTITION BY; test inside BEGIN TRAN ... ROLLBACK.",
    ],
    size: 11.8,
    lineH: 20,
  });

  return s.render();
}

function m3GapsIslands() {
  const s = new Sketch({
    w: 900,
    h: 645,
    title: "Gaps, islands, running totals and missing records",
    subtitle: "Date-series interview patterns built with windows and anti-joins",
    seed: 31121,
  });

  codePanel(s, 34, 92, 832, 272, "Consecutive dates / gaps and islands", [
    "-- islands: consecutive dates group together",
    "WITH d AS (",
    "  SELECT DISTINCT OrderDate,",
    "         DATEADD(day, -ROW_NUMBER() OVER (ORDER BY OrderDate), OrderDate) AS grp",
    "  FROM dbo.Orders)",
    "SELECT MIN(OrderDate) AS IslandStart, MAX(OrderDate) AS IslandEnd, COUNT(*) AS Days",
    "FROM d GROUP BY grp;",
    "-- gaps: compare with LAG",
    "SELECT OrderDate, LAG(OrderDate) OVER (ORDER BY OrderDate) AS PrevDate,",
    "       DATEDIFF(day, LAG(OrderDate) OVER (ORDER BY OrderDate), OrderDate) AS GapDays",
    "FROM (SELECT DISTINCT OrderDate FROM dbo.Orders) d;",
  ], { size: 11.4, lineH: 19, startY: 50 });

  const cards = [
    { x: 34, fill: P.blue, title: "Running totals / moving avg", lines: ["SUM() OVER (ORDER BY d", "  ROWS UNBOUNDED PRECEDING)", "AVG() OVER (ORDER BY d ROWS", "  6 PRECEDING .. CURRENT ROW)", "add a date/ID tiebreaker"] },
    { x: 319, fill: P.yellow, title: "Overlapping ranges", lines: ["a.Start < b.End", "AND b.Start < a.End", "or LAG/LEAD adjacent ranges", "hotel bookings, shifts"] },
    { x: 604, fill: P.green, title: "Missing records", lines: ["LEFT JOIN ... IS NULL", "NOT EXISTS (correlated)", "EXCEPT compares two sets", "date series to fill gaps"] },
  ];
  cards.forEach((c) => {
    card(s, c.x, 380, 262, 172, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 15.5,
      lineSize: 11.2,
      lineH: 22,
      titleY: 410,
      lineStartY: 438,
    });
  });

  s.sticky(100, 564, 700, 66, {
    fill: P.slate,
    rot: -0.2,
    lines: [
      "Gaps-and-islands trick: date − ROW_NUMBER() stays constant within a consecutive run.",
      "Use LAG() for previous rows; fill missing days with a recursive date series.",
    ],
    size: 12,
    lineH: 21,
  });

  return s.render();
}

function m3Hierarchy() {
  const s = new Sketch({
    w: 900,
    h: 660,
    title: "Employees & departments patterns",
    subtitle: "Self joins, anti-joins and recursive hierarchy queries",
    seed: 31131,
  });

  const cards = [
    { x: 34, fill: P.blue, title: "Earn more than manager", lines: ["self join on ManagerID", "e.ManagerID = m.EmployeeID", "WHERE e.Salary > m.Salary", "include manager name"] },
    { x: 319, fill: P.yellow, title: "Employees without dept", lines: ["LEFT JOIN Departments d ON ...", "WHERE d.DepartmentID IS NULL", "or NOT EXISTS (SELECT 1 ...)", "careful if DepartmentID itself can be NULL"] },
    { x: 604, fill: P.green, title: "Departments without employees", lines: ["start from Departments!", "LEFT JOIN Employees e ON ...", "WHERE e.EmployeeID IS NULL", "NOT EXISTS is NULL-safe"] },
  ];
  cards.forEach((c) => {
    card(s, c.x, 92, 262, 160, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 15.5,
      lineSize: 11.4,
      lineH: 23,
      titleY: 124,
      lineStartY: 152,
    });
  });

  codePanel(s, 34, 270, 832, 310, "Four answers", [
    "-- employees earning more than their manager (exclude top-level managers)",
    "SELECT e.EmployeeID, e.Salary, m.Salary AS ManagerSalary",
    "FROM dbo.Employees e JOIN dbo.Employees m ON e.ManagerID = m.EmployeeID",
    "WHERE e.Salary > m.Salary;",
    "-- employees without a department / departments without employees",
    "SELECT e.EmployeeID FROM dbo.Employees e",
    "LEFT JOIN dbo.Departments d ON d.DepartmentID = e.DepartmentID WHERE d.DepartmentID IS NULL;",
    "SELECT d.DepartmentID FROM dbo.Departments d",
    "WHERE NOT EXISTS (SELECT 1 FROM dbo.Employees e WHERE e.DepartmentID = d.DepartmentID);",
    "-- hierarchy: recursive CTE from the CEO (ManagerID IS NULL) down all levels",
  ], { size: 11.2, lineH: 19, startY: 50 });

  s.sticky(110, 594, 680, 50, {
    fill: P.pink,
    rot: -0.2,
    lines: ["Employees with ManagerID IS NULL are dropped by INNER self-join — use LEFT JOIN."],
    size: 11.8,
  });

  return s.render();
}

module.exports = {
  m3Derived,
  m3Values,
  m3GroupBy,
  m3GroupingSets,
  m3Pivot,
  m3DynamicPivot,
  m3WindowBasics,
  m3WindowFrames,
  m3Ranking,
  m3OffsetWindows,
  m3SalaryPatterns,
  m3Duplicates,
  m3GapsIslands,
  m3Hierarchy,
};
