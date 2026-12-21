// Module 4 diagrams — Data modeling & warehouse design (4.5) and
// lifecycle / hierarchy / scale modeling (4.5 continued).

const { Sketch, P, MUTED, card, label, codePanel, sketchTable } = require("../module3/shared.cjs");

// ================================================================== 4.5 ==

function m4ErDiagram() {
  const s = new Sketch({
    w: 900,
    h: 610,
    title: "ER diagram: entities, attributes and relationships",
    subtitle: "Boxes are entities, lines are relationships, PK marks identity and FK marks the link",
    seed: 4501,
  });

  card(s, 34, 108, 230, 132, {
    fill: P.blue,
    title: "CUSTOMER",
    lines: ["CustomerID  (PK)", "FullName", "Email  (UQ)"],
    titleSize: 15,
    lineSize: 11.4,
    lineH: 21,
    titleY: 136,
    lineStartY: 164,
    align: "start",
  });
  card(s, 335, 108, 230, 132, {
    fill: P.green,
    title: "ORDER",
    lines: ["OrderID  (PK)", "CustomerID  (FK)", "OrderDate, Total"],
    titleSize: 15,
    lineSize: 11.4,
    lineH: 21,
    titleY: 136,
    lineStartY: 164,
    align: "start",
  });
  card(s, 636, 108, 230, 152, {
    fill: P.yellow,
    title: "ORDER_LINE",
    lines: ["OrderID  (PK, FK)", "LineNo  (PK)", "ProductID  (FK)", "Qty, Price"],
    titleSize: 15,
    lineSize: 11.4,
    lineH: 21,
    titleY: 136,
    lineStartY: 164,
    align: "start",
  });
  card(s, 34, 344, 230, 110, {
    fill: P.purple,
    title: "CATEGORY",
    lines: ["CategoryID  (PK)", "Name"],
    titleSize: 15,
    lineSize: 11.4,
    lineH: 21,
    titleY: 374,
    lineStartY: 402,
    align: "start",
  });
  card(s, 335, 344, 230, 132, {
    fill: P.peach,
    title: "PRODUCT",
    lines: ["ProductID  (PK)", "CategoryID  (FK)", "Name, UnitPrice"],
    titleSize: 15,
    lineSize: 11.4,
    lineH: 21,
    titleY: 374,
    lineStartY: 402,
    align: "start",
  });

  s.line(264, 150, 335, 150, { sw: 2.2 });
  label(s, 278, 140, "1", { size: 12 });
  label(s, 320, 140, "N", { size: 12 });

  s.line(565, 170, 636, 170, { sw: 2.2 });
  label(s, 579, 160, "1", { size: 12 });
  label(s, 621, 160, "N", { size: 12 });

  s.line(264, 390, 335, 390, { sw: 2.2 });
  label(s, 278, 380, "1", { size: 12 });
  label(s, 320, 380, "N", { size: 12 });

  s.line(565, 390, 684, 262, { sw: 2.2 });
  label(s, 590, 380, "1", { size: 12 });
  label(s, 676, 288, "N", { size: 12 });

  label(s, 580, 408, "Crow's foot reading:", { size: 11.5, anchor: "start" });
  label(s, 580, 432, "1 ORDER has many ORDER_LINE", { size: 11.5, anchor: "start" });
  label(s, 580, 456, "1 CATEGORY has many PRODUCT", { size: 11.5, anchor: "start" });
  label(s, 580, 480, "1 CUSTOMER places many ORDER", { size: 11.5, anchor: "start" });

  s.sticky(100, 522, 700, 66, {
    fill: P.slate,
    rot: -0.2,
    lines: [
      "ER model: entities (boxes), attributes (columns), relationships (lines with cardinality).",
      "M:N relationships get a junction entity; entities map to tables in logical/physical design.",
    ],
    size: 11.6,
    lineH: 21,
  });

  return s.render();
}

function m4LogicalPhysical() {
  const s = new Sketch({
    w: 900,
    h: 580,
    title: "Logical vs physical database design",
    subtitle: "What data and rules? versus how it is stored, indexed and accessed",
    seed: 4511,
  });

  card(s, 34, 92, 400, 190, {
    fill: P.blue,
    title: "Logical design",
    lines: ["entities, attributes and relationships", "business rules + candidate keys", "ER diagram and normalized relations", "DBMS-independent — no SQL types or indexes"],
    titleSize: 16.5,
    lineSize: 11.6,
    lineH: 23,
    titleY: 124,
    lineStartY: 154,
    align: "start",
  });
  label(s, 450, 194, "→", { size: 18 });
  card(s, 466, 92, 400, 190, {
    fill: P.green,
    title: "Physical design",
    lines: ["tables and columns with exact SQL types", "PK, FK, UNIQUE, CHECK, DEFAULT", "indexes, filegroups, partitioning", "storage, compression and growth settings"],
    titleSize: 16.5,
    lineSize: 11.6,
    lineH: 23,
    titleY: 124,
    lineStartY: 154,
    align: "start",
  });

  codePanel(s, 34, 302, 832, 174, "Logical relationship → physical implementation", [
    "Logical:  Customer has many Orders (1:N, Orders.CustomerID is a foreign key)",
    "Physical: CREATE TABLE dbo.Orders (",
    "            OrderID INT PRIMARY KEY, CustomerID INT NOT NULL",
    "            CONSTRAINT FK_Orders_Customers FOREIGN KEY REFERENCES dbo.Customers(CustomerID));",
    "          CREATE INDEX IX_Orders_CustomerID ON dbo.Orders(CustomerID);",
  ], { size: 11.3, lineH: 21, startY: 48 });

  s.sticky(100, 492, 700, 64, {
    fill: P.pink,
    rot: -0.2,
    lines: [
      "Logical design answers 'what data and rules?'; physical design answers 'how is it stored and accessed?'.",
      "Same logical model can have several physical implementations.",
    ],
    size: 11.6,
    lineH: 20,
  });

  return s.render();
}

function m4OltpOlap() {
  const s = new Sketch({
    w: 900,
    h: 560,
    title: "OLTP modeling vs OLAP modeling",
    subtitle: "Transactional applications and analytical warehouses are designed for opposite workloads",
    seed: 4521,
  });

  sketchTable(s, {
    x: 26,
    y: 92,
    widths: [170, 330, 330],
    headH: 44,
    rowH: 50,
    headers: ["Aspect", "OLTP (application DB)", "OLAP / warehouse"],
    rows: [
      ["Workload", "many small reads/writes per second", "few large analytical reads"],
      ["Data", "current, detailed, constantly changing", "historical, aggregated, read-mostly"],
      ["Schema", "normalized (3NF / BCNF)", "star or snowflake, denormalized dimensions"],
      ["Transactions", "short, ACID, single-row operations", "long scans, bulk loads, ETL"],
      ["Indexing", "narrow B-tree, covering indexes", "columnstore, aggregates, partitions"],
      ["Goal", "fast, consistent transactions", "fast aggregation over millions of rows"],
    ],
    rowFills: [P.white, P.slate],
    rowSize: 11.2,
    headSize: 12.4,
  });

  s.sticky(100, 452, 700, 66, {
    fill: P.green,
    rot: -0.2,
    lines: [
      "OLTP = write-optimized, normalized, current state.  OLAP = read-optimized, historical, star schema.",
      "Separate them: reporting on the OLTP primary hurts transactions; feed a warehouse or replica instead.",
    ],
    size: 11.6,
    lineH: 20,
  });

  return s.render();
}

function m4StarSnowflake() {
  const s = new Sketch({
    w: 900,
    h: 610,
    title: "Star schema vs snowflake schema",
    subtitle: "Fact table holds measures and keys; dimension tables hold descriptive context",
    seed: 4531,
  });

  s.dashedBox(20, 92, 410, 396, { label: "STAR SCHEMA", labelX: 44, labelY: 120, labelSize: 14.5, r: 14 });
  s.dashedBox(454, 92, 426, 396, { label: "SNOWFLAKE SCHEMA", labelX: 478, labelY: 120, labelSize: 14.5, r: 14 });

  // Star schema
  s.box(145, 144, 140, 50, { fill: P.blue, label: "DimDate", sub: "DateKey PK", labelY: 168, subY: 186, size: 13.5, subSize: 10.2, r: 10, sw: 2, hatch: true });
  s.box(34, 236, 112, 54, { fill: P.yellow, label: "DimCustomer", sub: "CustomerKey", labelY: 260, subY: 277, size: 12.5, subSize: 9.8, r: 10, sw: 2, hatch: true });
  s.box(304, 236, 112, 54, { fill: P.green, label: "DimProduct", sub: "ProductKey", labelY: 260, subY: 277, size: 12.5, subSize: 9.8, r: 10, sw: 2, hatch: true });
  s.box(160, 310, 150, 82, { fill: P.peach, label: "FactSales", sub: "keys + Qty, Amount", labelY: 342, subY: 364, size: 15, subSize: 10.6, r: 10, sw: 2, hatch: true });
  s.box(160, 420, 130, 50, { fill: P.purple, label: "DimStore", sub: "StoreKey PK", labelY: 444, subY: 462, size: 13.5, subSize: 10.2, r: 10, sw: 2, hatch: true });

  s.arrow(215, 194, 232, 310, { sw: 1.9, curve: 0.06, color: P.orange });
  s.arrow(146, 263, 160, 342, { sw: 1.9, curve: 0.06, color: P.orange });
  s.arrow(304, 263, 310, 342, { sw: 1.9, curve: 0.06, color: P.orange });
  s.arrow(232, 392, 232, 420, { sw: 1.9, curve: 0.04, color: P.orange });

  // Snowflake schema
  s.box(580, 144, 130, 50, { fill: P.blue, label: "DimDate", sub: "DateKey PK", labelY: 168, subY: 186, size: 13.5, subSize: 10.2, r: 10, sw: 2, hatch: true });
  s.box(462, 236, 112, 54, { fill: P.yellow, label: "DimCustomer", sub: "CustomerKey", labelY: 260, subY: 277, size: 12.5, subSize: 9.8, r: 10, sw: 2, hatch: true });
  s.box(752, 236, 112, 54, { fill: P.green, label: "DimProduct", sub: "ProductKey", labelY: 260, subY: 277, size: 12.5, subSize: 9.8, r: 10, sw: 2, hatch: true });
  s.box(732, 144, 132, 50, { fill: P.teal, label: "DimCategory", sub: "CategoryKey", labelY: 168, subY: 186, size: 13, subSize: 9.8, r: 10, sw: 2, hatch: true });
  s.box(586, 310, 150, 82, { fill: P.peach, label: "FactSales", sub: "keys + Qty, Amount", labelY: 342, subY: 364, size: 15, subSize: 10.6, r: 10, sw: 2, hatch: true });
  s.box(600, 420, 130, 50, { fill: P.purple, label: "DimStore", sub: "StoreKey PK", labelY: 444, subY: 462, size: 13.5, subSize: 10.2, r: 10, sw: 2, hatch: true });

  s.arrow(645, 194, 660, 310, { sw: 1.9, curve: 0.06, color: P.orange });
  s.arrow(574, 263, 586, 342, { sw: 1.9, curve: 0.06, color: P.orange });
  s.arrow(752, 263, 736, 342, { sw: 1.9, curve: 0.06, color: P.orange });
  s.arrow(665, 392, 665, 420, { sw: 1.9, curve: 0.04, color: P.orange });
  s.arrow(800, 236, 798, 194, { sw: 1.9, curve: 0.04, color: P.orange });
  label(s, 770, 214, "normalized ✓", { size: 10.5 });

  s.sticky(100, 504, 700, 82, {
    fill: P.slate,
    rot: -0.2,
    lines: [
      "Fact table: numeric measures + foreign keys to dimensions (one row per business event).",
      "Star: dimension tables are denormalized — one join away. Snowflake: dimensions normalized into sub-tables",
      "(Product → Category), saving space at the cost of extra joins.",
    ],
    size: 11.4,
    lineH: 21,
  });

  return s.render();
}

function m4ScdTypes() {
  const s = new Sketch({
    w: 900,
    h: 660,
    title: "Slowly Changing Dimensions: SCD Type 0, 1, 2, 3",
    subtitle: "How a warehouse tracks changes to dimension attributes over time",
    seed: 4541,
  });

  const cards = [
    { x: 34, y: 92, fill: P.blue, title: "Type 0 — Retain original", lines: ["keep the value as first captured", "never update (e.g. birth date, signup date)", "no history rows needed"] },
    { x: 466, y: 92, fill: P.yellow, title: "Type 1 — Overwrite", lines: ["replace old value with new value", "no history kept — simplest", "e.g. fixing a typo in a name"] },
    { x: 34, y: 248, fill: P.green, title: "Type 2 — Add new row", lines: ["insert a new row per change", "surrogate key + ValidFrom/ValidTo/IsCurrent", "full history — most common in warehouses"] },
    { x: 466, y: 248, fill: P.peach, title: "Type 3 — Previous value column", lines: ["add a 'previous_city' column", "keeps only one prior version", "limited history; rarely used"] },
  ];
  cards.forEach((c) => {
    card(s, c.x, c.y, 400, 140, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 16.5,
      lineSize: 11.4,
      lineH: 23,
      titleY: c.y + 32,
      lineStartY: c.y + 62,
      align: "start",
    });
  });

  label(s, 450, 420, "Type 2 example — CustomerID 42 moves Pune → Mumbai", { size: 12.6 });

  sketchTable(s, {
    x: 34,
    y: 434,
    widths: [130, 140, 130, 140, 140, 150],
    headH: 38,
    rowH: 38,
    headers: ["CustomerSK", "CustomerID", "City", "ValidFrom", "ValidTo", "IsCurrent"],
    rows: [
      ["1001", "42", "Pune", "2025-01-01", "2026-03-14", "0"],
      ["1047", "42", "Mumbai", "2026-03-15", "NULL", "1"],
      ["1050", "43", "Pune", "2025-06-10", "NULL", "1"],
    ],
    rowFills: [P.white, P.slate],
    rowSize: 11.2,
    headSize: 11.8,
  });

  s.sticky(100, 592, 700, 56, {
    fill: P.pink,
    rot: -0.2,
    lines: ["Type 2 load: expire the current row (IsCurrent = 0), then insert the new row."],
    size: 11.6,
  });

  return s.render();
}

// ================================================================== 4.5 continued ==

function m4HierarchyModels() {
  const s = new Sketch({
    w: 900,
    h: 640,
    title: "Modeling hierarchies: adjacency list, nested sets, closure table",
    subtitle: "Three classic ways to store a tree in a relational table",
    seed: 4551,
  });

  const cards = [
    { x: 34, fill: P.blue, title: "Adjacency list", lines: ["parent_id on every row", "Employees(EmployeeID, ManagerID)", "simple writes; recursive CTE to traverse", "risk: deep recursion / cycles"] },
    { x: 319, fill: P.yellow, title: "Nested sets", lines: ["left/right numbers encode subtree", "subtree read: lft BETWEEN lft AND rgt", "fast reads, costly inserts/moves", "fragile if numbers get corrupted"] },
    { x: 604, fill: P.green, title: "Closure table", lines: ["table (ancestor, descendant, depth)", "one row per reachable pair", "fast ancestor/descendant queries", "more rows; maintained on move"] },
  ];
  cards.forEach((c) => {
    card(s, c.x, 92, 262, 222, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 16.5,
      lineSize: 11.2,
      lineH: 22,
      titleY: 124,
      lineStartY: 154,
    });
  });

  codePanel(s, 34, 330, 832, 214, "Adjacency list traversal — recursive CTE", [
    "WITH org AS (",
    "  SELECT EmployeeID, ManagerID, 0 AS Lvl",
    "  FROM dbo.Employees WHERE ManagerID IS NULL",
    "  UNION ALL",
    "  SELECT e.EmployeeID, e.ManagerID, o.Lvl + 1",
    "  FROM dbo.Employees e JOIN org o ON e.ManagerID = o.EmployeeID",
    ")",
    "SELECT * FROM org ORDER BY Lvl;",
  ], { size: 11.5, lineH: 21, startY: 48 });

  s.sticky(100, 564, 700, 60, {
    fill: P.slate,
    rot: -0.2,
    lines: ["Adjacency list = easiest · nested sets = fastest subtree reads · closure table = most flexible deep trees."],
    size: 11.6,
  });

  return s.render();
}

function m4TemporalTables() {
  const s = new Sketch({
    w: 900,
    h: 620,
    title: "Temporal data modeling and system-versioned tables",
    subtitle: "Business time vs system time — SQL Server can keep history automatically",
    seed: 4561,
  });

  card(s, 34, 92, 400, 150, {
    fill: P.blue,
    title: "Temporal data modeling",
    lines: ["business time: when the fact was true", "system time: when the database knew it", "SCD Type 2 columns (ValidFrom / ValidTo)", "temporal tables track system time automatically"],
    titleSize: 16,
    lineSize: 11.4,
    lineH: 22,
    titleY: 122,
    lineStartY: 150,
    align: "start",
  });
  card(s, 466, 92, 400, 150, {
    fill: P.green,
    title: "System-versioned temporal table",
    lines: ["current table + automatic history table", "SQL Server writes the old row on UPDATE/DELETE", "query with FOR SYSTEM_TIME AS OF / BETWEEN", "period columns are GENERATED ALWAYS"],
    titleSize: 16,
    lineSize: 11.4,
    lineH: 22,
    titleY: 122,
    lineStartY: 150,
    align: "start",
  });

  codePanel(s, 34, 258, 832, 258, "Temporal table + time-travel query", [
    "CREATE TABLE dbo.Employees (",
    "  EmployeeID INT PRIMARY KEY, FullName VARCHAR(100), Salary DECIMAL(12,2),",
    "  ValidFrom DATETIME2 GENERATED ALWAYS AS ROW START NOT NULL,",
    "  ValidTo   DATETIME2 GENERATED ALWAYS AS ROW END   NOT NULL,",
    "  PERIOD FOR SYSTEM_TIME (ValidFrom, ValidTo)",
    ") WITH (SYSTEM_VERSIONING = ON (HISTORY_TABLE = dbo.EmployeeHistory));",
    "",
    "SELECT EmployeeID, Salary, ValidFrom, ValidTo",
    "FROM dbo.Employees FOR SYSTEM_TIME AS OF '2026-01-01';",
  ], { size: 11.3, lineH: 21, startY: 48 });

  s.sticky(100, 532, 700, 68, {
    fill: P.pink,
    rot: -0.2,
    lines: [
      "Temporal table = automatic system-time history (no triggers).",
      "SCD Type 2 = business-time history maintained by ETL. They can be combined.",
    ],
    size: 11.6,
    lineH: 21,
  });

  return s.render();
}

function m4AuditSoftDelete() {
  const s = new Sketch({
    w: 900,
    h: 600,
    title: "Audit columns, soft delete and hard delete",
    subtitle: "Track who changed what and keep deleted rows recoverable — or remove them for good",
    seed: 4571,
  });

  const cards = [
    { x: 34, fill: P.blue, title: "Audit columns", lines: ["CreatedAt / CreatedBy", "UpdatedAt / UpdatedBy (or rowversion)", "write on every INSERT / UPDATE", "never edit audit values manually"] },
    { x: 319, fill: P.yellow, title: "Soft delete", lines: ["IsDeleted BIT + DeletedAt / DeletedBy", "row stays for history, undo, audit", "every query must filter IsDeleted = 0", "filtered indexes / RLS help enforce it"] },
    { x: 604, fill: P.pink, title: "Hard delete", lines: ["physical DELETE of rows", "irrecoverable without backup/audit", "cascades can remove children too", "use for junk / GDPR erasure when allowed"] },
  ];
  cards.forEach((c) => {
    card(s, c.x, 92, 262, 186, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 16.5,
      lineSize: 11.2,
      lineH: 23,
      titleY: 124,
      lineStartY: 154,
    });
  });

  codePanel(s, 34, 294, 832, 204, "Audit columns + soft delete + filtered unique index", [
    "CREATE TABLE dbo.Customers (",
    "  CustomerID INT PRIMARY KEY, Email VARCHAR(200) NOT NULL,",
    "  IsDeleted BIT NOT NULL DEFAULT (0), DeletedAt DATETIME2 NULL,",
    "  CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),",
    "  UpdatedAt DATETIME2 NULL, RowVer ROWVERSION",
    ");",
    "CREATE UNIQUE INDEX UX_Customers_Email ON dbo.Customers(Email) WHERE IsDeleted = 0;",
    "-- read path: SELECT ... FROM dbo.Customers WHERE IsDeleted = 0;",
  ], { size: 11.2, lineH: 20, startY: 46 });

  s.sticky(100, 512, 700, 66, {
    fill: P.green,
    rot: -0.2,
    lines: [
      "Soft delete keeps referential/history integrity but every query (or a view/RLS policy) must exclude deleted rows.",
      "Filtered unique indexes let a deleted email be re-used while live emails stay unique.",
    ],
    size: 11.4,
    lineH: 21,
  });

  return s.render();
}

function m4MultiTenant() {
  const s = new Sketch({
    w: 900,
    h: 640,
    title: "Multi-tenant database design patterns",
    subtitle: "Shared schema, schema-per-tenant or database-per-tenant — isolation vs cost",
    seed: 4581,
  });

  const cards = [
    { x: 34, fill: P.blue, title: "Shared DB, shared schema", lines: ["single DB + TenantID column", "lowest cost, easy onboarding", "filter every query (RLS + indexes)", "risk: noisy neighbor, leaked rows"] },
    { x: 319, fill: P.yellow, title: "Schema per tenant", lines: ["one schema per tenant in one DB", "moderate isolation, shared backups", "migrations loop over schemas", "object count grows with tenants"] },
    { x: 604, fill: P.green, title: "Database per tenant", lines: ["one database per tenant", "strongest isolation + per-DB restore", "higher cost; many DBs to patch", "best for regulated / enterprise"] },
  ];
  cards.forEach((c) => {
    card(s, c.x, 92, 262, 204, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 16,
      lineSize: 11.2,
      lineH: 23,
      titleY: 124,
      lineStartY: 154,
    });
  });

  sketchTable(s, {
    x: 26,
    y: 314,
    widths: [200, 200, 200, 200],
    headH: 44,
    rowH: 44,
    headers: ["Aspect", "Shared schema", "Schema per tenant", "Database per tenant"],
    rows: [
      ["Isolation", "Low (RLS / row filters)", "Medium (object names)", "High (separate DB)"],
      ["Cost / ops", "Lowest", "Medium", "Highest"],
      ["Migrations", "One run", "Per schema", "Per database"],
      ["Best for", "SMB SaaS", "Mid-market", "Regulated / enterprise"],
    ],
    rowFills: [P.white, P.slate],
    rowSize: 11.2,
    headSize: 11.8,
  });

  s.sticky(100, 540, 700, 78, {
    fill: P.pink,
    rot: -0.2,
    lines: [
      "Start shared-schema with TenantID + Row-Level Security (RLS) and composite indexes.",
      "Split to schema-per-tenant or database-per-tenant when isolation or compliance demands it.",
    ],
    size: 11.4,
    lineH: 19,
  });

  return s.render();
}

function m4Partitioning() {
  const s = new Sketch({
    w: 900,
    h: 580,
    title: "Database partitioning considerations",
    subtitle: "One logical table split into storage units — partition elimination makes it pay off",
    seed: 4591,
  });

  s.box(34, 106, 250, 54, { fill: P.yellow, label: "Partition function", sub: "RANGE RIGHT (OrderDate)", labelY: 127, subY: 146, size: 14, subSize: 10.2, r: 10, sw: 2, hatch: true });
  s.arrow(284, 133, 340, 133, { sw: 2.1, curve: 0.05 });
  s.box(340, 106, 240, 54, { fill: P.blue, label: "Partition scheme", sub: "maps partitions to filegroups", labelY: 127, subY: 146, size: 14, subSize: 10.2, r: 10, sw: 2, hatch: true });

  s.line(460, 160, 460, 188, { sw: 2 });
  s.line(160, 188, 760, 188, { sw: 2 });
  s.arrow(160, 188, 160, 210, { sw: 2, curve: 0.02 });
  s.arrow(460, 188, 460, 210, { sw: 2, curve: 0.02 });
  s.arrow(760, 188, 760, 210, { sw: 2, curve: 0.02 });

  s.box(40, 212, 240, 62, { fill: P.green, label: "Orders_2024", sub: "partition 1 — older rows", labelY: 238, subY: 258, size: 14.5, subSize: 10.4, r: 10, sw: 2, hatch: true });
  s.box(340, 212, 240, 62, { fill: P.peach, label: "Orders_2025", sub: "partition 2", labelY: 238, subY: 258, size: 14.5, subSize: 10.4, r: 10, sw: 2, hatch: true });
  s.box(640, 212, 240, 62, { fill: P.pink, label: "Orders_2026", sub: "partition 3 — current year", labelY: 238, subY: 258, size: 14.5, subSize: 10.4, r: 10, sw: 2, hatch: true });

  const cards = [
    { x: 34, fill: P.slate, title: "Partition elimination", lines: ["WHERE OrderDate >= '2025-01-01'", "reads only 2025 + 2026 partitions", "verify 'Actual Partition Count' in the plan"] },
    { x: 319, fill: P.slate, title: "Partitioning vs sharding", lines: ["partitioning = one DB, one table", "sharding = split across databases/servers", "SQL Server table partitioning is NOT sharding"] },
    { x: 604, fill: P.slate, title: "Design cautions", lines: ["choose a key used by most queries (date)", "align indexes with the partition scheme", "switch / archive partitions for fast loads"] },
  ];
  cards.forEach((c) => {
    card(s, c.x, 296, 262, 156, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 15.5,
      lineSize: 11.2,
      lineH: 23,
      titleY: 326,
      lineStartY: 356,
    });
  });

  s.sticky(100, 468, 700, 86, {
    fill: P.pink,
    rot: -0.2,
    lines: [
      "Partition switching: load a staging table, then SWITCH it in/out in metadata time.",
      "Sliding window: add a new future partition and switch out the oldest.",
      "Unique indexes must include the partition column.",
    ],
    size: 11.4,
    lineH: 21,
  });

  return s.render();
}

module.exports = {
  m4ErDiagram,
  m4LogicalPhysical,
  m4OltpOlap,
  m4StarSnowflake,
  m4ScdTypes,
  m4HierarchyModels,
  m4TemporalTables,
  m4AuditSoftDelete,
  m4MultiTenant,
  m4Partitioning,
};
