// Module 5 diagrams — Views (5.1).

const { Sketch, P, MUTED, card, label, codePanel, sketchTable } = require("../module3/shared.cjs");

function m5ViewConcept() {
  const s = new Sketch({
    w: 900,
    h: 590,
    title: "Views: a stored query that acts like a virtual table",
    subtitle: "The view stores the SELECT definition — not the rows",
    seed: 5101,
  });

  sketchTable(s, {
    x: 34,
    y: 100,
    widths: [130, 130],
    headH: 34,
    rowH: 32,
    headers: ["CustomerID", "FullName"],
    rows: [["1", "Asha"], ["2", "Ravi"]],
    rowSize: 11,
    headSize: 11.4,
    rowFills: [P.white, P.slate],
  });
  sketchTable(s, {
    x: 34,
    y: 206,
    widths: [120, 155],
    headH: 34,
    rowH: 32,
    headers: ["OrderID", "Total"],
    rows: [["101", "249.00"], ["102", "89.50"]],
    rowSize: 11,
    headSize: 11.4,
    rowFills: [P.white, P.slate],
  });

  s.box(340, 136, 266, 128, {
    fill: P.blue,
    label: "vw_CustomerOrders",
    sub: "SELECT c.FullName, o.OrderID, o.Total",
    labelY: 170,
    subY: 190,
    size: 14.5,
    subSize: 10.8,
    r: 12,
    sw: 2.2,
    hatch: true,
  });
  s.put(473, 220, "FROM Customers c JOIN Orders o ...", { size: 10.4, weight: "600", fill: MUTED });
  s.put(473, 240, "a named SELECT — no rows stored", { size: 10.4, weight: "600", fill: MUTED });

  s.box(650, 158, 216, 84, {
    fill: P.yellow,
    label: "Your query / app",
    sub: "SELECT * FROM vw_CustomerOrders",
    labelY: 190,
    subY: 212,
    size: 13.2,
    subSize: 10.2,
    r: 12,
    sw: 2.2,
    hatch: true,
  });

  s.arrow(294, 152, 340, 178, { sw: 2, curve: 0.08, color: P.orange });
  s.arrow(294, 260, 340, 232, { sw: 2, curve: -0.08, color: P.orange });
  s.arrow(606, 200, 650, 200, { sw: 2.2, curve: 0.06, color: P.orange });

  codePanel(s, 34, 318, 832, 158, "CREATE / ALTER / DROP VIEW", [
    "CREATE VIEW dbo.vw_CustomerOrders AS",
    "SELECT c.CustomerID, c.FullName, o.OrderID, o.Total",
    "FROM dbo.Customers c JOIN dbo.Orders o ON o.CustomerID = c.CustomerID;",
    "GO",
    "ALTER VIEW dbo.vw_CustomerOrders AS ...;    -- redefine the query",
    "DROP VIEW IF EXISTS dbo.vw_CustomerOrders;  -- remove the view (2016+)",
  ], { size: 11.2, lineH: 20, startY: 46 });

  s.sticky(100, 496, 700, 74, {
    fill: P.yellow,
    rot: -0.2,
    lines: [
      "A view is a named SELECT stored as metadata; it runs against the base tables every time you query it.",
      "It adds no row storage (unless indexed) and hides complexity — but is not a parameterized procedure.",
    ],
    size: 11.4,
    lineH: 21,
  });

  return s.render();
}

function m5UpdatableView() {
  const s = new Sketch({
    w: 900,
    h: 600,
    title: "Updatable views, WITH CHECK OPTION and read-only views",
    subtitle: "DML through a view works only when SQL Server can map each row to one base-table row",
    seed: 5111,
  });

  card(s, 34, 92, 400, 196, {
    fill: P.blue,
    title: "When is a view updatable?",
    lines: [
      "one base table; no DISTINCT / GROUP BY / HAVING",
      "no aggregates, UNION, window functions or derived columns",
      "DML through the view changes the base table",
      "multi-table views: DML on one base table per statement",
    ],
    titleSize: 16,
    lineSize: 11.2,
    lineH: 23,
    titleY: 124,
    lineStartY: 154,
    align: "start",
  });
  card(s, 466, 92, 400, 196, {
    fill: P.green,
    title: "WITH CHECK OPTION",
    lines: [
      "inserted / updated rows must satisfy the view's WHERE",
      "prevents rows silently vanishing from the view",
      "e.g. WHERE Status = 'Paid' blocks inserting Status = 'New'",
      "read-only: aggregates, DISTINCT, UNION, computed joins",
    ],
    titleSize: 16,
    lineSize: 11.2,
    lineH: 23,
    titleY: 124,
    lineStartY: 154,
    align: "start",
  });

  codePanel(s, 34, 304, 832, 196, "Updatable view + WITH CHECK OPTION", [
    "CREATE OR ALTER VIEW dbo.vw_PaidOrders WITH SCHEMABINDING AS",
    "SELECT OrderID, CustomerID, Status, Total",
    "FROM dbo.Orders",
    "WHERE Status = 'Paid'",
    "WITH CHECK OPTION;        -- INSERT/UPDATE must satisfy Status = 'Paid'",
    "",
    "-- UPDATE through the view updates dbo.Orders (the base table)",
    "-- INSERT with Status = 'New' is rejected by WITH CHECK OPTION",
  ], { size: 11.2, lineH: 19.5, startY: 46 });

  s.sticky(100, 512, 700, 68, {
    fill: P.pink,
    rot: -0.2,
    lines: [
      "Aggregated, DISTINCT, UNION or windowed views are read-only — expose writes through a procedure.",
      "WITH CHECK OPTION keeps the view's filter self-consistent; otherwise new rows can vanish.",
    ],
    size: 11.4,
    lineH: 21,
  });

  return s.render();
}

function m5IndexedView() {
  const s = new Sketch({
    w: 900,
    h: 650,
    title: "Indexed views: materialized results kept in sync",
    subtitle: "SCHEMABINDING + a unique clustered index turns a view into stored pages",
    seed: 5121,
  });

  const steps = [
    { x: 34, fill: P.blue, label: "1. View", sub: "WITH SCHEMABINDING" },
    { x: 252, fill: P.yellow, label: "2. Clustered index", sub: "UNIQUE on the view" },
    { x: 470, fill: P.green, label: "3. Rows stored", sub: "materialized on disk" },
    { x: 688, fill: P.purple, label: "4. Queries", sub: "auto-match / NOEXPAND" },
  ];
  steps.forEach((b, i) => {
    s.box(b.x, 100, 190, 68, {
      fill: b.fill,
      label: b.label,
      sub: b.sub,
      labelY: 128,
      subY: 148,
      size: 12.4,
      subSize: 9.9,
      r: 10,
      sw: 2,
      hatch: true,
    });
    if (i < steps.length - 1) {
      s.arrow(b.x + 190, 134, steps[i + 1].x, 134, { sw: 2, curve: 0.04, color: P.orange });
    }
  });

  card(s, 34, 188, 400, 174, {
    fill: P.pink,
    title: "Requirements",
    lines: [
      "SCHEMABINDING on view + base tables",
      "first index must be UNIQUE CLUSTERED",
      "no OUTER JOIN / UNION / DISTINCT / scalar subquery",
      "no nondeterministic functions; COUNT_BIG(*) for counts",
    ],
    titleSize: 15.5,
    lineSize: 11.1,
    lineH: 22,
    titleY: 218,
    lineStartY: 246,
    align: "start",
  });
  card(s, 466, 188, 400, 174, {
    fill: P.slate,
    title: "Trade-offs & tips",
    lines: [
      "every base-table write maintains the index → slower OLTP",
      "best for read-mostly aggregates on stable data",
      "avoid on tables with heavy insert / update churn",
      "non-Enterprise editions: query with NOEXPAND",
    ],
    titleSize: 15.5,
    lineSize: 11.1,
    lineH: 22,
    titleY: 218,
    lineStartY: 246,
    align: "start",
  });

  codePanel(s, 34, 378, 832, 142, "Materialize an aggregate view", [
    "CREATE VIEW dbo.vw_SalesByCustomer WITH SCHEMABINDING AS",
    "SELECT CustomerID, COUNT_BIG(*) AS Orders, SUM(Total) AS Revenue",
    "FROM dbo.Orders GROUP BY CustomerID;",
    "GO",
    "CREATE UNIQUE CLUSTERED INDEX IX_vw_SalesByCustomer",
    "  ON dbo.vw_SalesByCustomer(CustomerID);",
  ], { size: 11.2, lineH: 18.5, startY: 44 });

  s.sticky(100, 536, 700, 76, {
    fill: P.yellow,
    rot: -0.2,
    lines: [
      "Indexed views trade write speed for read speed — use them for stable, read-mostly aggregates.",
      "Query with NOEXPAND when needed; watch index maintenance and base-table locking.",
    ],
    size: 11.4,
    lineH: 21,
  });

  return s.render();
}

function m5ViewVs() {
  const s = new Sketch({
    w: 900,
    h: 600,
    title: "View vs Table vs Stored Procedure vs CTE",
    subtitle: "Four ways to reuse a query — different storage, scope and capabilities",
    seed: 5131,
  });

  sketchTable(s, {
    x: 26,
    y: 92,
    widths: [140, 165, 175, 175, 177],
    headH: 42,
    rowH: 50,
    headers: ["Aspect", "Table", "View", "Stored Procedure", "CTE"],
    rows: [
      ["What it is", "rows stored on disk", "stored SELECT definition", "T-SQL code + parameters", "query for one statement"],
      ["Used from", "FROM / JOIN", "FROM / JOIN", "EXEC / EXECUTE", "WITH name AS (...) then query"],
      ["Parameters?", "No", "No (use inline TVF)", "Yes — input / OUTPUT / defaults", "No"],
      ["DML support", "Full DML", "Updatable if simple", "Runs any SQL or process", "SELECT only"],
      ["Lifetime", "Permanent", "Permanent (unless temp object)", "Permanent / #temp", "One statement"],
      ["Best for", "Actual storage", "Reusable abstraction / security", "Business logic / transactions", "Readable complex query"],
    ],
    rowFills: [P.white, P.slate],
    rowSize: 10.8,
    headSize: 11.8,
  });

  s.sticky(100, 464, 700, 84, {
    fill: P.slate,
    rot: -0.2,
    lines: [
      "View = virtual table for SELECTs; CTE = one-statement named query (no DB object).",
      "Stored procedure = executable code with parameters, transactions, DML and result sets.",
      "Reuse a result everywhere → view; run a process → procedure; simplify one query → CTE.",
    ],
    size: 11.2,
    lineH: 21,
  });

  return s.render();
}

module.exports = {
  m5ViewConcept,
  m5UpdatableView,
  m5IndexedView,
  m5ViewVs,
};
