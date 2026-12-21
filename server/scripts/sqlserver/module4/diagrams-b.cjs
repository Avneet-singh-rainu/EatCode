// Module 4 diagrams — Constraints (4.3) and Normalization (4.4).

const { Sketch, P, MUTED, card, label, codePanel, sketchTable } = require("../module3/shared.cjs");

// ================================================================== 4.3 ==

function m4ConstraintTypes() {
  const s = new Sketch({
    w: 900,
    h: 600,
    title: "Six constraints that protect data",
    subtitle: "Declarative rules enforced by SQL Server for every INSERT, UPDATE and DELETE",
    seed: 4301,
  });

  const cards = [
    { x: 34, y: 92, fill: P.blue, title: "PRIMARY KEY", lines: ["unique row identifier, NOT NULL", "one per table", "clustered index by default", "composite allowed"] },
    { x: 319, y: 92, fill: P.yellow, title: "FOREIGN KEY", lines: ["enforces referential integrity", "references a PK or UNIQUE key", "NULL allowed for optional links", "index is NOT created automatically"] },
    { x: 604, y: 92, fill: P.green, title: "UNIQUE", lines: ["no duplicate values allowed", "many per table", "one NULL allowed (single column)", "creates a unique nonclustered index by default"] },
    { x: 34, y: 292, fill: P.peach, title: "NOT NULL", lines: ["value must be supplied", "a column property, not a constraint object", "add DEFAULT to supply one automatically"] },
    { x: 319, y: 292, fill: P.purple, title: "CHECK", lines: ["row-level boolean predicate", "NULL → UNKNOWN → passes the check!", "no subqueries / other rows", "e.g. CHECK (Total >= 0)"] },
    { x: 604, y: 292, fill: P.pink, title: "DEFAULT", lines: ["value used when column is omitted", "stored as a separate DEFAULT constraint", "does not stop an explicit NULL", "can be bound with NOT NULL"] },
  ];
  cards.forEach((c) => {
    card(s, c.x, c.y, 262, 176, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 16.5,
      lineSize: 11.2,
      lineH: 22,
      titleY: c.y + 32,
      lineStartY: c.y + 62,
    });
  });

  s.sticky(110, 494, 680, 72, {
    fill: P.slate,
    rot: -0.2,
    lines: [
      "PRIMARY KEY = UNIQUE + NOT NULL, but a UNIQUE constraint allows NULLs.",
      "Name every constraint (PK_Orders, FK_Orders_Customers) — unnamed constraints get random names.",
    ],
    size: 11.8,
    lineH: 21,
  });

  return s.render();
}

function m4ConstraintSyntax() {
  const s = new Sketch({
    w: 900,
    h: 590,
    title: "Declaring named constraints in CREATE TABLE",
    subtitle: "Column-level vs table-level syntax — all constraints can be named",
    seed: 4311,
  });

  codePanel(s, 34, 92, 832, 364, "CREATE TABLE dbo.Orders — named constraints", [
    "CREATE TABLE dbo.Orders (",
    "  OrderID    INT IDENTITY(1,1)",
    "             CONSTRAINT PK_Orders PRIMARY KEY,",
    "  CustomerID INT NOT NULL",
    "             CONSTRAINT FK_Orders_Customers",
    "               FOREIGN KEY REFERENCES dbo.Customers(CustomerID),",
    "  OrderNo    VARCHAR(40) NOT NULL",
    "             CONSTRAINT UQ_Orders_OrderNo UNIQUE,",
    "  Total      DECIMAL(10,2) NOT NULL",
    "             CONSTRAINT DF_Orders_Total DEFAULT (0),",
    "  Status     VARCHAR(20) NOT NULL",
    "             CONSTRAINT CK_Orders_Status",
    "               CHECK (Status IN ('New','Paid','Shipped')),",
    "  CreatedAt  DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()",
    ");",
  ], { size: 11.4, lineH: 21, startY: 50 });

  s.sticky(110, 472, 680, 88, {
    fill: P.green,
    rot: -0.2,
    lines: [
      "Table-level syntax is required for composite keys: PRIMARY KEY (OrderID, LineNo).",
      "Naming constraints makes errors readable and migrations predictable.",
      "DEFAULT constraints are schema-bound objects and are dropped explicitly when needed.",
    ],
    size: 11.8,
    lineH: 21,
  });

  return s.render();
}

function m4EnableDisable() {
  const s = new Sketch({
    w: 900,
    h: 610,
    title: "Enabling, disabling and validating constraints",
    subtitle: "Disabled vs untrusted — two different flags with two different meanings",
    seed: 4321,
  });

  codePanel(s, 34, 92, 420, 244, "Disable / enable a constraint", [
    "-- disable: new AND existing rows not checked",
    "ALTER TABLE dbo.Orders NOCHECK CONSTRAINT CK_Orders_Status;",
    "",
    "-- validate existing rows, then keep checking",
    "ALTER TABLE dbo.Orders WITH CHECK CHECK CONSTRAINT CK_Orders_Status;",
    "",
    "-- add without validating existing rows (untrusted)",
    "ALTER TABLE dbo.Orders WITH NOCHECK",
    "  ADD CONSTRAINT CK_Orders_Total CHECK (Total >= 0);",
  ], { size: 11.1, lineH: 19, startY: 46 });

  card(s, 478, 92, 388, 118, {
    fill: P.blue,
    title: "WITH CHECK vs WITH NOCHECK",
    lines: ["WITH CHECK: validate existing rows, then enforce", "WITH NOCHECK: skip validating old rows", "ADD CONSTRAINT defaults to WITH CHECK"],
    titleSize: 15.5,
    lineSize: 11.2,
    lineH: 21,
    titleY: 120,
    lineStartY: 148,
    align: "start",
  });
  card(s, 478, 222, 388, 118, {
    fill: P.pink,
    title: "Disabled vs untrusted",
    lines: ["is_disabled = 1 → no enforcement at all", "is_not_trusted = 1 → new rows checked, old unverified", "re-enabling needs WITH CHECK to become trusted"],
    titleSize: 15.5,
    lineSize: 11.2,
    lineH: 21,
    titleY: 250,
    lineStartY: 278,
    align: "start",
  });

  codePanel(s, 34, 354, 832, 164, "Inspect constraint state", [
    "SELECT name, is_disabled, is_not_trusted,",
    "       OBJECT_NAME(parent_object_id) AS TableName",
    "FROM sys.check_constraints;   -- also sys.foreign_keys, sys.default_constraints",
    "",
    "SELECT name FROM sys.foreign_keys WHERE is_not_trusted = 1;",
  ], { size: 11.5, lineH: 21, startY: 48 });

  s.sticky(100, 532, 700, 58, {
    fill: P.slate,
    rot: -0.2,
    lines: ["Disable a constraint for a bulk load, then re-enable WITH CHECK to validate and restore trust."],
    size: 11.8,
  });

  return s.render();
}

function m4TrustedUntrusted() {
  const s = new Sketch({
    w: 900,
    h: 580,
    title: "Trusted vs untrusted constraints",
    subtitle: "A constraint is only 'trusted' when existing rows are known to satisfy it",
    seed: 4331,
  });

  card(s, 34, 92, 400, 178, {
    fill: P.green,
    title: "Trusted (is_not_trusted = 0)",
    lines: ["every existing row satisfies the rule", "SQL Server guarantees it going forward", "optimizer can rely on it to simplify plans", "e.g. remove joins or detect impossible predicates"],
    titleSize: 16,
    lineSize: 11.4,
    lineH: 22,
    titleY: 124,
    lineStartY: 154,
    align: "start",
  });
  card(s, 466, 92, 400, 178, {
    fill: P.pink,
    title: "Untrusted (is_not_trusted = 1)",
    lines: ["created WITH NOCHECK or re-enabled WITHOUT validating", "new rows are still checked unless disabled", "old rows may violate the rule", "optimizer cannot rely on it → ignored for rewrites"],
    titleSize: 16,
    lineSize: 11.4,
    lineH: 22,
    titleY: 124,
    lineStartY: 154,
    align: "start",
  });

  codePanel(s, 34, 288, 832, 174, "Find untrusted constraints and restore trust", [
    "SELECT OBJECT_NAME(parent_object_id) AS Tbl, name, is_not_trusted",
    "FROM sys.check_constraints WHERE is_not_trusted = 1",
    "UNION ALL",
    "SELECT OBJECT_NAME(parent_object_id), name, is_not_trusted",
    "FROM sys.foreign_keys WHERE is_not_trusted = 1;",
    "",
    "ALTER TABLE dbo.Orders WITH CHECK CHECK CONSTRAINT FK_Orders_Customers;",
  ], { size: 11.4, lineH: 20, startY: 46 });

  s.sticky(100, 482, 700, 66, {
    fill: P.yellow,
    rot: -0.2,
    lines: [
      "WITH CHECK CHECK CONSTRAINT re-validates existing rows and flips is_not_trusted back to 0.",
      "Fix data issues first — validation fails if any old row violates the rule.",
    ],
    size: 11.6,
    lineH: 20,
  });

  return s.render();
}

function m4DefaultCheck() {
  const s = new Sketch({
    w: 900,
    h: 550,
    title: "PRIMARY KEY vs UNIQUE vs CHECK vs DEFAULT",
    subtitle: "Nuances that interviewers probe",
    seed: 4341,
  });

  sketchTable(s, {
    x: 26,
    y: 92,
    widths: [180, 160, 160, 160, 168],
    headH: 44,
    rowH: 58,
    headers: ["Aspect", "PRIMARY KEY", "UNIQUE", "CHECK", "DEFAULT"],
    rows: [
      ["Allows NULL?", "No", "Yes — one NULL only", "Yes — UNKNOWN passes", "N/A — fills omitted column"],
      ["How many per table?", "One", "Many", "Many", "One per column"],
      ["Index created?", "Clustered by default", "Nonclustered unique index", "No", "No"],
      ["Composite allowed?", "Yes", "Yes", "Multi-column row predicate", "No"],
      ["Main job", "Identify the row", "Enforce alternate key", "Restrict values", "Supply default value"],
    ],
    rowFills: [P.white, P.slate],
    rowSize: 10.8,
    headSize: 11.6,
  });

  s.sticky(100, 480, 700, 58, {
    fill: P.slate,
    rot: -0.2,
    lines: [
      "UNIQUE still allows one NULL per single-column index; PK never allows NULLs.",
      "DEFAULT is a constraint object — adding it does not make an existing column NOT NULL.",
    ],
    size: 11.6,
  });

  return s.render();
}

// ================================================================== 4.4 ==

function m4Anomalies() {
  const s = new Sketch({
    w: 900,
    h: 600,
    title: "Data redundancy and the three anomalies",
    subtitle: "One flat table repeats facts and breaks on update, insert and delete",
    seed: 4401,
  });

  sketchTable(s, {
    x: 34,
    y: 112,
    widths: [82, 120, 190, 130, 84, 70],
    headH: 40,
    rowH: 42,
    headers: ["OrderID", "Customer", "Email", "Product", "Price", "Qty"],
    rows: [
      ["101", "Asha", "asha@corp.com", "Keyboard", "45.00", "2"],
      ["102", "Asha", "asha@corp.com", "Mouse", "25.00", "1"],
      ["103", "Asha", "asha@corp.com", "Monitor", "180.00", "1"],
      ["104", "Ravi", "ravi@corp.com", "Keyboard", "45.00", "1"],
    ],
    rowSize: 11.2,
    headSize: 11.6,
    rowFills: [P.white, P.slate],
  });

  s.dashedBox(716, 128, 152, 112, { fill: P.yellow, hatch: true, label: "Repeated facts", labelSize: 13.5, labelX: 730, labelY: 156 });
  s.put(792, 182, "same email in", { size: 11, weight: "600", fill: MUTED });
  s.put(792, 200, "every Asha row", { size: 11, weight: "600", fill: MUTED });
  s.put(792, 218, "price per product", { size: 11, weight: "600", fill: MUTED });
  s.arrow(716, 190, 676, 222, { sw: 1.8, curve: 0.1, color: P.orange });

  const cards = [
    { x: 34, fill: P.pink, title: "Update anomaly", lines: ["Changing Asha's email means", "editing every row — miss one", "and the data disagrees with itself"] },
    { x: 319, fill: P.yellow, title: "Insert anomaly", lines: ["Cannot add a customer with", "no order, or a product that", "hasn't been ordered yet"] },
    { x: 604, fill: P.blue, title: "Delete anomaly", lines: ["Deleting Asha's last order", "also erases the only record", "of the customer's email"] },
  ];
  cards.forEach((c) => {
    card(s, c.x, 336, 262, 150, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 16,
      lineSize: 11.4,
      lineH: 22,
      titleY: 368,
      lineStartY: 398,
    });
  });

  s.sticky(110, 506, 680, 66, {
    fill: P.green,
    rot: -0.2,
    lines: [
      "Redundancy = the same fact stored in more than one place.",
      "Normalization removes redundancy by splitting facts into their own tables.",
    ],
    size: 11.8,
  });

  return s.render();
}

function m4NormalForms() {
  const s = new Sketch({
    w: 900,
    h: 610,
    title: "Normal forms: 1NF → 2NF → 3NF → BCNF → 4NF → 5NF",
    subtitle: "Each form removes a specific kind of dependency or anomaly",
    seed: 4411,
  });

  const cards = [
    { x: 34, y: 92, fill: P.blue, title: "1NF", lines: ["atomic values in every cell", "no repeating groups or lists", "each row uniquely identifiable"] },
    { x: 319, y: 92, fill: P.yellow, title: "2NF", lines: ["must be in 1NF", "no partial dependency", "non-key columns depend on the WHOLE key"] },
    { x: 604, y: 92, fill: P.green, title: "3NF", lines: ["must be in 2NF", "no transitive dependency", "non-key → non-key removed"] },
    { x: 34, y: 290, fill: P.peach, title: "BCNF", lines: ["stricter than 3NF", "every determinant is a candidate key", "handles overlapping candidate keys"] },
    { x: 319, y: 290, fill: P.purple, title: "4NF", lines: ["must be in BCNF", "no multi-valued dependency", "split independent multi-valued facts"] },
    { x: 604, y: 290, fill: P.pink, title: "5NF (PJNF)", lines: ["must be in 4NF", "no join dependency", "every projection joins losslessly on keys"] },
  ];
  cards.forEach((c) => {
    card(s, c.x, c.y, 262, 172, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 16.5,
      lineSize: 11.2,
      lineH: 22,
      titleY: c.y + 32,
      lineStartY: c.y + 62,
    });
  });

  s.sticky(100, 486, 700, 92, {
    fill: P.slate,
    rot: -0.2,
    lines: [
      "Memory: 1NF removes repeating groups · 2NF removes partial dependency ·",
      "3NF removes transitive dependency · BCNF checks every determinant.",
      "Practical OLTP target: 3NF or BCNF; 4NF/5NF are rare interview-advanced cases.",
    ],
    size: 11.8,
    lineH: 22,
  });

  return s.render();
}

function m4FunctionalDeps() {
  const s = new Sketch({
    w: 900,
    h: 570,
    title: "Functional dependencies: the engine behind normalization",
    subtitle: "X → Y means each X value determines exactly one Y value",
    seed: 4421,
  });

  s.box(60, 118, 170, 46, { fill: P.blue, label: "EmployeeID", labelY: 146, size: 14.5, r: 10, sw: 2, hatch: true });
  s.arrow(230, 141, 344, 141, { sw: 2.2, curve: 0.05, color: P.orange });
  label(s, 287, 164, "determines", { size: 11, fill: P.orange });
  s.box(346, 118, 236, 46, { fill: P.yellow, label: "FullName, DeptID", labelY: 146, size: 14, r: 10, sw: 2, hatch: true });

  s.box(346, 208, 146, 46, { fill: P.blue, label: "DeptID", labelY: 236, size: 14.5, r: 10, sw: 2, hatch: true });
  s.arrow(492, 231, 592, 231, { sw: 2.2, curve: 0.05, color: P.orange });
  label(s, 542, 254, "determines", { size: 11, fill: P.orange });
  s.box(594, 208, 232, 46, { fill: P.yellow, label: "DeptName, Location", labelY: 236, size: 14, r: 10, sw: 2, hatch: true });

  const cards = [
    { x: 34, fill: P.green, title: "Full functional dependency", lines: ["depends on ALL columns of a composite key", "(OrderID, LineNo) → Qty", "required for 2NF"] },
    { x: 319, fill: P.peach, title: "Partial dependency", lines: ["depends on ONLY PART of a composite key", "(OrderID, LineNo) → OrderDate (needs OrderID only)", "violates 2NF"] },
    { x: 604, fill: P.pink, title: "Transitive dependency", lines: ["non-key column determines another non-key", "EmployeeID → DeptID → DeptName", "violates 3NF"] },
  ];
  cards.forEach((c) => {
    card(s, c.x, 300, 262, 164, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 15.5,
      lineSize: 11.2,
      lineH: 23,
      titleY: 332,
      lineStartY: 362,
    });
  });

  s.sticky(100, 480, 700, 64, {
    fill: P.slate,
    rot: -0.2,
    lines: ["Find every determinant (left side); a minimal determinant is a candidate key. Remove partial first, then transitive."],
    size: 11.6,
  });

  return s.render();
}

function m4NormalizeExample() {
  const s = new Sketch({
    w: 900,
    h: 590,
    title: "Normalizing a flat order table step by step",
    subtitle: "UNF → 1NF → 2NF → 3NF",
    seed: 4431,
  });

  const cards = [
    { x: 34, y: 92, fill: P.pink, title: "0 — Unnormalized (UNF)", lines: ["OrderID 1 | Asha | Items: 'Pen; Book'", "repeating group inside one cell", "customer data repeated on every order"] },
    { x: 466, y: 92, fill: P.yellow, title: "1 — First Normal Form (1NF)", lines: ["one row per order line", "OrderID | LineNo | Product | Qty", "atomic cells; customer still repeated"] },
    { x: 34, y: 270, fill: P.blue, title: "2 — Second Normal Form (2NF)", lines: ["composite key (OrderID, LineNo)", "Product price depends only on Product", "split Products; keep Qty on the line"] },
    { x: 466, y: 270, fill: P.green, title: "3 — Third Normal Form (3NF)", lines: ["OrderID → CustomerID → Email (transitive)", "split Customers; Orders stores CustomerID FK", "no non-key → non-key dependency"] },
  ];
  cards.forEach((c) => {
    card(s, c.x, c.y, 400, 156, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 16,
      lineSize: 11.4,
      lineH: 23,
      titleY: c.y + 32,
      lineStartY: c.y + 62,
      align: "start",
    });
  });

  s.sticky(100, 448, 700, 108, {
    fill: P.slate,
    rot: -0.2,
    lines: [
      "1NF: atomic cells, no repeating groups  ·  2NF: remove partial dependencies",
      "3NF: remove transitive dependencies (non-key → non-key)",
      "Most OLTP schemas stop at 3NF/BCNF; higher forms only for special dependencies.",
    ],
    size: 11.8,
    lineH: 23,
  });

  return s.render();
}

function m4Denormalize() {
  const s = new Sketch({
    w: 900,
    h: 570,
    title: "Normalization vs denormalization",
    subtitle: "Normalize for integrity; denormalize deliberately for read performance",
    seed: 4441,
  });

  card(s, 34, 92, 400, 176, {
    fill: P.blue,
    title: "Normalize (OLTP default)",
    lines: ["one fact stored in one place", "eliminates update/insert/delete anomalies", "writes stay consistent and simple", "cost: more tables and joins on reads"],
    titleSize: 16.5,
    lineSize: 11.6,
    lineH: 23,
    titleY: 124,
    lineStartY: 154,
    align: "start",
  });
  card(s, 466, 92, 400, 176, {
    fill: P.yellow,
    title: "Denormalize (deliberate)",
    lines: ["duplicate or precompute data for reads", "fewer joins → faster reporting", "risk: stale copies, update anomalies", "must document and sync (trigger/ETL/job)"],
    titleSize: 16.5,
    lineSize: 11.6,
    lineH: 23,
    titleY: 124,
    lineStartY: 154,
    align: "start",
  });

  const cards = [
    { x: 34, fill: P.green, title: "Stored totals", lines: ["Orders.Total cached from lines", "recompute on line change"] },
    { x: 319, fill: P.peach, title: "Reporting snapshots", lines: ["duplicate CustomerName on Order", "or star-schema dimensions"] },
    { x: 604, fill: P.purple, title: "Precomputed aggregates", lines: ["materialized summary tables", "or indexed views / marts"] },
  ];
  cards.forEach((c) => {
    card(s, c.x, 286, 262, 126, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 15.5,
      lineSize: 11.4,
      lineH: 22,
      titleY: 316,
      lineStartY: 344,
    });
  });

  s.sticky(100, 432, 700, 70, {
    fill: P.pink,
    rot: -0.2,
    lines: [
      "Normalize first; denormalize only with a measured reason (read performance, reporting, audit).",
      "Every duplicated fact needs an owner and a sync strategy.",
    ],
    size: 11.8,
    lineH: 21,
  });

  return s.render();
}

module.exports = {
  m4ConstraintTypes,
  m4ConstraintSyntax,
  m4EnableDisable,
  m4TrustedUntrusted,
  m4DefaultCheck,
  m4Anomalies,
  m4NormalForms,
  m4FunctionalDeps,
  m4NormalizeExample,
  m4Denormalize,
};
