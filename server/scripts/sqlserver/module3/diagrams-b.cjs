// Module 3 diagrams — Joins (3.3), Subqueries (3.4), Set Operators (3.5), CTEs (3.6).

const { Sketch, P, MUTED, card, label, codePanel, sketchTable } = require("./shared.cjs");

// ================================================================== 3.3 JOINS ==

function m3JoinTypes() {
  const s = new Sketch({
    w: 900,
    h: 580,
    title: "Join types at a glance",
    subtitle: "Which rows survive when the ON condition matches or does not match",
    seed: 3301,
  });

  const cards = [
    { x: 30, y: 88, fill: P.blue, title: "INNER JOIN", lines: ["only rows matching in BOTH", "unmatched rows are dropped", "ON A.id = B.a_id", "most common join"] },
    { x: 317, y: 88, fill: P.yellow, title: "LEFT JOIN", lines: ["ALL rows from left table", "matched right row or NULLs", "A LEFT JOIN B ON ...", "keep unmatched customers"] },
    { x: 604, y: 88, fill: P.green, title: "RIGHT JOIN", lines: ["ALL rows from right table", "matched left row or NULLs", "A RIGHT JOIN B", "same as B LEFT JOIN A"] },
    { x: 30, y: 292, fill: P.peach, title: "FULL OUTER JOIN", lines: ["ALL rows from both tables", "NULLs on either side", "FULL OUTER JOIN ... ON", "= LEFT ∪ RIGHT"] },
    { x: 317, y: 292, fill: P.purple, title: "CROSS JOIN", lines: ["every A row × every B row", "no ON clause", "rows = rows(A) × rows(B)", "calendars, combinations"] },
    { x: 604, y: 292, fill: P.pink, title: "SELF JOIN", lines: ["join a table to itself", "aliases are mandatory", "employee → manager, hierarchy", "FROM Emp e JOIN Emp m ..."] },
  ];
  cards.forEach((c) => {
    card(s, c.x, c.y, 266, 188, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 18,
      lineSize: 12.2,
      lineH: 24,
      titleY: c.y + 34,
      lineStartY: c.y + 68,
    });
  });

  s.sticky(120, 500, 660, 58, {
    fill: P.slate,
    rot: -0.2,
    lines: [
      "In Venn diagrams INNER is the overlap, LEFT/RIGHT keep one whole circle, FULL keeps both.",
      "OUTER keyword is optional: LEFT JOIN = LEFT OUTER JOIN.",
    ],
    size: 12.2,
    lineH: 21,
  });

  return s.render();
}

function m3JoinSyntax() {
  const s = new Sketch({
    w: 900,
    h: 540,
    title: "ON vs WHERE, multiple joins and composite keys",
    subtitle: "The same ON vs WHERE difference decides whether a LEFT JOIN stays LEFT",
    seed: 3311,
  });

  codePanel(s, 34, 92, 430, 270, "ON vs WHERE on an outer join", [
    "SELECT c.FullName, o.OrderID",
    "FROM dbo.Customers c",
    "LEFT JOIN dbo.Orders o",
    "  ON o.CustomerID = c.CustomerID",
    "  AND o.Status = 'Paid'   -- stays LEFT",
    "WHERE c.Status = 'Active';",
    "",
    "-- move o.Status to WHERE:",
    "-- NULL right rows are removed",
    "-- → the join behaves like INNER",
  ], { size: 12.2, lineH: 22 });

  card(s, 490, 92, 380, 126, {
    fill: P.blue,
    title: "ON condition",
    lines: ["filters pairs during matching", "unmatched left rows survive", "non-key filter here for OUTER"],
    titleSize: 16.5,
    lineSize: 12,
    lineH: 22,
    titleY: 124,
    lineStartY: 152,
  });
  card(s, 490, 232, 380, 130, {
    fill: P.pink,
    title: "WHERE condition",
    lines: ["filters rows after the join", "WHERE o.Status = 'Paid'", "drops NULLs → INNER result"],
    titleSize: 16.5,
    lineSize: 12,
    lineH: 22,
    titleY: 264,
    lineStartY: 292,
  });

  codePanel(s, 34, 380, 836, 128, "Multiple table joins + composite key", [
    "FROM dbo.Customers c",
    "JOIN dbo.Orders o   ON o.CustomerID = c.CustomerID",
    "JOIN dbo.Payments p ON p.OrderID = o.OrderID AND p.TryNo = o.TryNo;  -- composite key",
  ], { size: 12.2, lineH: 23, fill: P.slate });

  return s.render();
}

function m3Apply() {
  const s = new Sketch({
    w: 900,
    h: 510,
    title: "CROSS APPLY and OUTER APPLY",
    subtitle: "Join a table to a per-row table expression — ideal for TOP N per group",
    seed: 3321,
  });

  card(s, 34, 92, 400, 156, {
    fill: P.blue,
    title: "CROSS APPLY",
    lines: ["like INNER JOIN to a table expression", "right side runs per left row", "drops left rows returning nothing", "TOP N per group with ORDER BY"],
    titleSize: 18,
    lineSize: 12.2,
    lineH: 23,
    titleY: 128,
    lineStartY: 158,
  });
  card(s, 466, 92, 400, 156, {
    fill: P.yellow,
    title: "OUTER APPLY",
    lines: ["like LEFT JOIN to a table expression", "keeps left rows with NULL right side", "uses a correlated table expression", "great for table-valued functions"],
    titleSize: 18,
    lineSize: 12.2,
    lineH: 23,
    titleY: 128,
    lineStartY: 158,
  });

  codePanel(s, 60, 264, 780, 150, "CROSS APPLY — latest 2 orders per customer", [
    "SELECT c.CustomerID, c.FullName, o.OrderID, o.Total",
    "FROM dbo.Customers c",
    "CROSS APPLY (SELECT TOP (2) OrderID, Total FROM dbo.Orders",
    "             WHERE CustomerID = c.CustomerID",
    "             ORDER BY OrderDate DESC) o;",
  ], { size: 12.2, lineH: 22 });

  s.sticky(120, 428, 660, 60, {
    fill: P.green,
    rot: -0.2,
    lines: [
      "APPLY is SQL Server's lateral join: the right side can reference the left row.",
      "Use CROSS APPLY for per-row TOP N or a TVF; OUTER APPLY keeps unmatched rows.",
    ],
    size: 12.2,
    lineH: 21,
  });

  return s.render();
}

function m3JoinAlgorithms() {
  const s = new Sketch({
    w: 900,
    h: 580,
    title: "Physical join operators",
    subtitle: "Nested Loops, Hash and Merge — the optimizer picks by cost",
    seed: 3331,
  });

  const cards = [
    { x: 34, fill: P.blue, title: "Nested Loops", lines: ["for each outer row, seek the inner", "best: small input + index", "low startup — fast for TOP N", "index seek per outer row", "cost ≈ outer rows × seek"] },
    { x: 316, fill: P.yellow, title: "Hash Join", lines: ["build hash table on smaller input", "probe with the larger input", "best: big, unsorted inputs", "equality joins, no index needed", "needs memory — may spill"] },
    { x: 598, fill: P.green, title: "Merge Join", lines: ["both inputs sorted on join key", "walk them once side by side", "needs sorted inputs (indexes)", "great for large ranges", "many-to-many needs a worktable"] },
  ];
  cards.forEach((c) => {
    card(s, c.x, 92, 268, 226, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 18,
      lineSize: 12.2,
      lineH: 24,
      titleY: 130,
      lineStartY: 162,
    });
  });

  codePanel(s, 40, 336, 820, 136, "What the optimizer considers", [
    "Join order is not fixed by the FROM list — INNER joins can be reordered (cost-based).",
    "Estimated rows, statistics, indexes and memory grant choose the physical operator.",
    "OUTER joins limit reordering; stale statistics cause bad join choices — keep stats updated.",
    "Check the Actual Execution Plan: thickness of arrows = row counts flowing between operators.",
  ], { size: 12.2, lineH: 23 });

  s.sticky(110, 492, 680, 58, {
    fill: P.pink,
    rot: -0.2,
    lines: [
      "Interview: Nested Loops = lookups with indexes; Hash = big unsorted equality;",
      "Merge = large inputs already sorted by the join key.",
    ],
    size: 12.2,
    lineH: 21,
  });

  return s.render();
}

// ================================================================== 3.4 SUBQUERIES ==

function m3SubqueryTypes() {
  const s = new Sketch({
    w: 900,
    h: 500,
    title: "Subquery types",
    subtitle: "One SELECT nested inside another statement — classify by what it returns",
    seed: 3401,
  });

  card(s, 34, 92, 400, 140, {
    fill: P.blue,
    title: "What is a subquery?",
    lines: ["a SELECT nested inside another statement", "always wrapped in parentheses ( )", "can sit in WHERE, SELECT, FROM, HAVING", "returns a value, row(s) or a table"],
    titleSize: 17,
    lineSize: 12.2,
    lineH: 22,
    titleY: 124,
    lineStartY: 152,
  });
  card(s, 466, 92, 400, 140, {
    fill: P.yellow,
    title: "Scalar subquery",
    lines: ["exactly 1 row × 1 column", "usable anywhere a value is allowed", "SELECT Total - (SELECT AVG(Total) ...)", "more than 1 row → error"],
    titleSize: 17,
    lineSize: 12.2,
    lineH: 22,
    titleY: 124,
    lineStartY: 152,
  });

  const bottom = [
    { x: 34, fill: P.green, title: "Single-row subquery", lines: ["at most one row", "used with = > < >= <=", "WHERE Total = (SELECT MAX(...))", "2+ rows → error"] },
    { x: 319, fill: P.peach, title: "Multi-row subquery", lines: ["returns many rows", "use IN, ANY, ALL, EXISTS", "WHERE CustomerID IN (...)", "cannot use = or > alone"] },
    { x: 604, fill: P.purple, title: "Table subquery", lines: ["returns a result set", "FROM (SELECT ...) AS d", "WITH x AS (SELECT ...)", "derived table or CTE"] },
  ];
  bottom.forEach((c) => {
    card(s, c.x, 250, 262, 156, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 16.5,
      lineSize: 12,
      lineH: 24,
      titleY: 282,
      lineStartY: 312,
    });
  });

  s.sticky(100, 426, 700, 56, {
    fill: P.slate,
    rot: -0.2,
    lines: [
      "Non-correlated = runs once, independent of the outer query.",
      "Correlated = references the outer row and runs per outer row (can be rewritten as JOIN/APPLY).",
    ],
    size: 12,
    lineH: 20,
  });

  return s.render();
}

function m3Correlated() {
  const s = new Sketch({
    w: 900,
    h: 520,
    title: "Non-correlated vs correlated subqueries",
    subtitle: "Does the inner query depend on the outer row?",
    seed: 3411,
  });

  card(s, 34, 92, 400, 136, {
    fill: P.blue,
    title: "Non-correlated",
    lines: ["independent of the outer query", "executes once, result reused", "can run on its own", "WHERE Total > (SELECT AVG(Total) FROM ...)"],
    titleSize: 17,
    lineSize: 12.2,
    lineH: 22,
    titleY: 124,
    lineStartY: 152,
  });
  card(s, 466, 92, 400, 136, {
    fill: P.yellow,
    title: "Correlated",
    lines: ["references the outer row (c.CustomerID)", "logically runs for each outer row", "can use an index per lookup", "WHERE x.CustomerID = o.CustomerID"],
    titleSize: 17,
    lineSize: 12.2,
    lineH: 22,
    titleY: 124,
    lineStartY: 152,
  });

  codePanel(s, 34, 244, 832, 178, "Correlated subquery + nested subquery", [
    "SELECT o.OrderID, o.CustomerID, o.Total",
    "FROM dbo.Orders o",
    "WHERE o.Total > (SELECT AVG(x.Total) FROM dbo.Orders x",
    "                  WHERE x.CustomerID = o.CustomerID);   -- correlated",
    "Nested = a subquery inside another subquery (SQL Server allows 32 levels).",
  ], { size: 12.2, lineH: 22 });

  s.sticky(130, 434, 640, 66, {
    fill: P.pink,
    rot: -0.2,
    lines: [
      "Correlated does not always mean slow: the optimizer may rewrite it as JOIN / APPLY.",
      "Without an index on the correlation column the cost grows with outer rows.",
    ],
    size: 12.2,
    lineH: 21,
  });

  return s.render();
}

function m3ExistsIn() {
  const s = new Sketch({
    w: 900,
    h: 560,
    title: "EXISTS, NOT EXISTS, IN and ANY / ALL",
    subtitle: "Row-existence tests compared with value-list comparisons",
    seed: 3421,
  });

  const cards = [
    { x: 34, fill: P.blue, title: "EXISTS / NOT EXISTS", lines: ["is the subquery returning any row?", "stops at the first match", "NULL-safe row-existence test", "WHERE EXISTS (SELECT 1 ...)", "NOT EXISTS = returns no rows"] },
    { x: 319, fill: P.yellow, title: "IN / NOT IN", lines: ["compare a value with a list", "WHERE Status IN ('New','Paid')", "uncorrelated: evaluated once", "NOT IN + NULL → no rows!", "prefer NOT EXISTS with NULLs"] },
    { x: 604, fill: P.green, title: "ANY / ALL (SOME)", lines: ["> ANY = above the minimum", "> ALL = above the maximum", "< ALL = below every value", "SOME is a synonym for ANY", "NULLs can yield UNKNOWN"] },
  ];
  cards.forEach((c) => {
    card(s, c.x, 92, 262, 190, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 16.5,
      lineSize: 12,
      lineH: 23,
      titleY: 124,
      lineStartY: 152,
    });
  });

  codePanel(s, 34, 296, 832, 138, "IN vs EXISTS — same meaning, different plans", [
    "SELECT c.CustomerID FROM dbo.Customers c",
    "WHERE EXISTS (SELECT 1 FROM dbo.Orders o WHERE o.CustomerID = c.CustomerID);",
    "SELECT c.CustomerID FROM dbo.Customers c",
    "WHERE c.CustomerID IN (SELECT o.CustomerID FROM dbo.Orders o);",
  ], { size: 12, lineH: 22 });

  s.sticky(130, 448, 640, 72, {
    fill: P.pink,
    rot: -0.2,
    lines: [
      "Both often optimize to the same semi-join; EXISTS can stop at the first match.",
      "NOT IN (1, 2, NULL) never matches — use NOT EXISTS when NULLs are possible.",
    ],
    size: 12.2,
    lineH: 21,
  });

  return s.render();
}

// ================================================================== 3.5 SET OPERATORS ==

function m3SetOps() {
  const s = new Sketch({
    w: 900,
    h: 520,
    title: "Set operators: UNION, UNION ALL, INTERSECT, EXCEPT",
    subtitle: "Combine rows from two queries vertically — columns stay side by side",
    seed: 3501,
  });

  const cards = [
    { x: 34, y: 90, fill: P.blue, title: "UNION", lines: ["stack rows; remove duplicates", "needs sort/hash to dedupe", "SELECT a FROM T1 UNION SELECT a FROM T2", "slower than UNION ALL"] },
    { x: 466, y: 90, fill: P.yellow, title: "UNION ALL", lines: ["stack rows; keep every duplicate", "no dedupe cost — usually faster", "T1 UNION ALL T2", "use when duplicates are impossible"] },
    { x: 34, y: 246, fill: P.green, title: "INTERSECT", lines: ["rows present in BOTH queries", "distinct result", "T1 INTERSECT T2", "common customers / overlap"] },
    { x: 466, y: 246, fill: P.peach, title: "EXCEPT", lines: ["rows in the first query only", "distinct result", "T1 EXCEPT T2  (not commutative)", "missing / difference"] },
  ];
  cards.forEach((c) => {
    card(s, c.x, c.y, 400, 146, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 18,
      lineSize: 12.2,
      lineH: 23,
      titleY: c.y + 30,
      lineStartY: c.y + 58,
    });
  });

  codePanel(s, 34, 404, 832, 98, "Set operators vs joins", [
    "Set operators combine rows vertically; joins combine columns horizontally (matched by ON).",
    "ORDER BY appears once at the end; output column names come from the first query.",
    "Both branches need the same number of compatible columns.",
  ], { size: 12.2, lineH: 21, startY: 50 });

  return s.render();
}

function m3SetRules() {
  const s = new Sketch({
    w: 900,
    h: 520,
    title: "Rules for set operators",
    subtitle: "Column compatibility, naming, sorting and duplicate elimination",
    seed: 3511,
  });

  sketchTable(s, {
    x: 30,
    y: 92,
    widths: [210, 300, 330],
    headH: 44,
    rowH: 56,
    headers: ["Rule", "What it means", "Example / trap"],
    rows: [
      ["Same column count", "every branch selects the same number of columns", "SELECT a, b UNION SELECT a → error"],
      ["Compatible data types", "types must be implicitly convertible", "INT vs VARCHAR → conversion error"],
      ["Names come from query 1", "result column names follow the first SELECT", "ORDER BY uses the first query's alias"],
      ["ORDER BY once, at the end", "cannot sort branches separately", "(SELECT ... ORDER BY ...) UNION ... is invalid"],
      ["Duplicates removed by default", "UNION, INTERSECT and EXCEPT dedupe", "UNION ALL keeps duplicates and is faster"],
    ],
    rowFills: [P.white, P.slate],
    rowSize: 12,
  });

  s.sticky(90, 442, 720, 62, {
    fill: P.pink,
    rot: -0.2,
    lines: [
      "Precedence: INTERSECT binds before UNION / EXCEPT — use parentheses to force order.",
      "Need per-branch TOP or ORDER BY? Wrap each branch in a CTE or derived table first.",
    ],
    size: 12.2,
    lineH: 21,
  });

  return s.render();
}

// ================================================================== 3.6 CTEs ==

function m3CteBasic() {
  const s = new Sketch({
    w: 900,
    h: 565,
    title: "Common Table Expressions (CTEs)",
    subtitle: "A named temporary result set that lives for one statement",
    seed: 3601,
  });

  codePanel(s, 34, 92, 480, 350, "Basic CTE + multiple CTEs", [
    "WITH ActiveCustomers AS (",
    "    SELECT CustomerID, FullName, City",
    "    FROM dbo.Customers",
    "    WHERE Status = 'Active'",
    "),",
    "RecentOrders AS (          -- second CTE",
    "    SELECT CustomerID, COUNT(*) AS Orders",
    "    FROM dbo.Orders",
    "    GROUP BY CustomerID",
    ")",
    "SELECT c.FullName, r.Orders",
    "FROM ActiveCustomers c",
    "LEFT JOIN RecentOrders r",
    "       ON r.CustomerID = c.CustomerID;",
  ], { size: 12, lineH: 21.5 });

  card(s, 538, 92, 332, 150, {
    fill: P.blue,
    title: "CTE basics",
    lines: ["named temporary result set", "exists only for the next statement", "not stored: no temp table", "can reference an earlier CTE"],
    titleSize: 17,
    lineSize: 12,
    lineH: 23,
    titleY: 124,
    lineStartY: 152,
  });
  card(s, 538, 252, 332, 156, {
    fill: P.yellow,
    title: "Multiple CTEs",
    lines: ["separate definitions with commas", "each may use the previous CTE", "write WITH only once", "ends with SELECT/INSERT/UPDATE/DELETE"],
    titleSize: 17,
    lineSize: 12,
    lineH: 23,
    titleY: 284,
    lineStartY: 312,
  });

  s.sticky(100, 458, 700, 76, {
    fill: P.green,
    rot: -0.2,
    lines: [
      "Readability tip: chain one CTE per step — filter → join → aggregate → select.",
      "A CTE cannot be reused by the next statement; re-declare it or use a temp table.",
      "Recursive CTEs need an anchor plus a recursive member joined by UNION ALL.",
    ],
    size: 12.2,
    lineH: 21,
  });

  return s.render();
}

function m3CteRecursive() {
  const s = new Sketch({
    w: 900,
    h: 630,
    title: "Recursive CTEs",
    subtitle: "Anchor member + recursive member + UNION ALL, repeated until no rows return",
    seed: 3611,
  });

  card(s, 50, 96, 316, 100, {
    fill: P.blue,
    title: "Anchor member",
    lines: ["runs once — the starting rows", "SELECT 1 AS n"],
    titleSize: 17,
    lineSize: 12.5,
    lineH: 23,
    titleY: 128,
    lineStartY: 156,
  });
  s.arrow(208, 198, 208, 244, { sw: 2.2, curve: 0.05 });
  card(s, 50, 250, 316, 120, {
    fill: P.yellow,
    title: "Recursive member",
    lines: ["references the CTE itself", "SELECT n + 1 FROM nums", "WHERE n < 5  -- stop condition"],
    titleSize: 17,
    lineSize: 12.5,
    lineH: 23,
    titleY: 282,
    lineStartY: 310,
  });
  s.arrow(374, 310, 420, 310, { sw: 2.2, curve: 0.18 });
  s.arrow(420, 366, 374, 366, { sw: 2.2, curve: 0.18, color: P.orange });
  label(s, 208, 398, "UNION ALL — repeat until 0 rows return", { size: 12.5 });
  s.sticky(72, 418, 372, 84, {
    fill: P.pink,
    rot: -0.3,
    lines: [
      "Default MAXRECURSION = 100 (0 = unlimited).",
      "Missing stop condition → error 530.",
      "No GROUP BY / HAVING / TOP inside.",
    ],
    size: 11.8,
    lineH: 21,
  });

  codePanel(s, 462, 92, 404, 476, "Numbers 1..5 + employee hierarchy", [
    "WITH nums (n) AS (",
    "    SELECT 1               -- anchor",
    "    UNION ALL",
    "    SELECT n + 1           -- recursive",
    "    FROM nums",
    "    WHERE n < 5            -- stop",
    ")",
    "SELECT n FROM nums",
    "OPTION (MAXRECURSION 100);",
    "",
    "WITH org AS (",
    "    SELECT EmployeeID, ManagerID, 0 AS Lvl",
    "    FROM dbo.Employees",
    "    WHERE ManagerID IS NULL",
    "    UNION ALL",
    "    SELECT e.EmployeeID, e.ManagerID, o.Lvl + 1",
    "    FROM dbo.Employees e",
    "    JOIN org o ON e.ManagerID = o.EmployeeID",
    ")",
    "SELECT * FROM org ORDER BY Lvl;",
  ], { size: 11.5, lineH: 20.8, startY: 46 });

  s.sticky(90, 560, 720, 52, {
    fill: P.slate,
    rot: -0.2,
    lines: [
      "A recursive CTE is set-based iteration, not a cursor loop — use it for hierarchies, graphs and date series.",
    ],
    size: 12.2,
  });

  return s.render();
}

function m3CteVs() {
  const s = new Sketch({
    w: 900,
    h: 570,
    title: "CTE vs derived table vs temporary table",
    subtitle: "Scope, indexing and reuse — plus the materialization myth",
    seed: 3621,
  });

  sketchTable(s, {
    x: 30,
    y: 92,
    widths: [180, 210, 215, 235],
    headH: 44,
    rowH: 52,
    headers: ["Feature", "CTE", "Derived table", "Temp table (#t)"],
    rows: [
      ["Scope", ["one statement", "only"], ["one statement", "only"], ["session / batch until", "DROP or procedure ends"]],
      ["Can be indexed?", "No", "No", "Yes — indexes + statistics"],
      ["Multiple references", "may re-evaluate each time", "duplicate or nest again", "reused cheaply"],
      ["Readability", "best for chained steps", "inline subquery in FROM", "needs CREATE TABLE #t"],
      ["Recursion", "Yes", "No", "emulated in a procedure"],
      ["Best when", "readable steps / recursion", "quick one-off subquery", "heavy reuse + tuning"],
    ],
    rowFills: [P.white, P.slate],
    rowSize: 12,
  });

  s.sticky(90, 458, 720, 88, {
    fill: P.pink,
    rot: -0.2,
    lines: [
      "Myth: 'A CTE is always inlined' or 'a CTE is always materialized' — neither is guaranteed.",
      "A CTE referenced twice may execute twice; the optimizer can inline, spool or materialize.",
      "CTEs carry no indexes or statistics — use #temp when you need to reuse and tune a big set.",
    ],
    size: 12.2,
    lineH: 22,
  });

  return s.render();
}

module.exports = {
  m3JoinTypes,
  m3JoinSyntax,
  m3Apply,
  m3JoinAlgorithms,
  m3SubqueryTypes,
  m3Correlated,
  m3ExistsIn,
  m3SetOps,
  m3SetRules,
  m3CteBasic,
  m3CteRecursive,
  m3CteVs,
};
