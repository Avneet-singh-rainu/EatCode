// Module 4 diagrams — Relational fundamentals (4.1) and Relationships (4.2).

const { Sketch, P, MUTED, card, label, codePanel, sketchTable } = require("../module3/shared.cjs");

// ================================================================== 4.1 ==

function m4RelationalModel() {
  const s = new Sketch({
    w: 900,
    h: 560,
    title: "The relational model: relations, tuples, attributes",
    subtitle: "A table is a set of rows — keys identify, domains constrain, order means nothing",
    seed: 4101,
  });

  sketchTable(s, {
    x: 34,
    y: 118,
    widths: [140, 210, 160],
    headH: 42,
    rowH: 44,
    headers: ["CustomerID", "FullName", "City"],
    rows: [
      ["1", "Asha", "Pune"],
      ["2", "Ravi", "Mumbai"],
      ["3", "Neha", "Pune"],
    ],
    rowSize: 11.8,
    headSize: 12.2,
  });

  const right = [
    { y: 118, fill: P.blue, title: "Attribute", lines: ["one named column with a data type and domain"] },
    { y: 178, fill: P.yellow, title: "Tuple", lines: ["one row = one occurrence of an entity"] },
    { y: 238, fill: P.green, title: "Relation", lines: ["the table itself: a set of tuples"] },
  ];
  right.forEach((c) => {
    card(s, 574, c.y, 292, 54, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 14.5,
      lineSize: 11,
      titleY: c.y + 21,
      lineStartY: c.y + 40,
    });
  });

  label(s, 300, 332, "Domain = the set of legal values for an attribute (data type + CHECK)", { size: 12.2 });

  const cards = [
    { x: 34, fill: P.pink, title: "No duplicate tuples", lines: ["a relation is a SET", "every row must be distinguishable (key)"] },
    { x: 319, fill: P.purple, title: "No row order", lines: ["rows have no position", "use ORDER BY to present rows"] },
    { x: 604, fill: P.teal, title: "Atomic values", lines: ["1NF: one value per cell", "no repeating groups or lists"] },
  ];
  cards.forEach((c) => {
    card(s, c.x, 352, 262, 108, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 16,
      lineSize: 11.5,
      lineH: 21,
      titleY: 380,
      lineStartY: 408,
    });
  });

  s.sticky(110, 476, 680, 60, {
    fill: P.slate,
    rot: -0.2,
    lines: [
      "Relation = table · Tuple = row · Attribute = column · Domain = allowed values",
      "Because rows are a set, a table needs a key to tell rows apart.",
    ],
    size: 11.8,
    lineH: 21,
  });

  return s.render();
}

function m4KeyHierarchy() {
  const s = new Sketch({
    w: 900,
    h: 570,
    title: "Keys: super, candidate, primary and alternate",
    subtitle: "Every primary key is a candidate key; every candidate key is a super key",
    seed: 4111,
  });

  s.box(60, 106, 780, 300, { fill: P.slate, label: "SUPER KEY — any set of columns that uniquely identifies a row", labelY: 137, labelSize: 15, sw: 2.2, r: 16, hatch: true });
  s.box(110, 158, 680, 200, { fill: P.blue, label: "CANDIDATE KEY — minimal super key (no redundant attribute)", labelY: 189, labelSize: 14.5, sw: 2.2, r: 14, hatch: true });
  s.box(160, 216, 270, 112, { fill: P.green, label: "PRIMARY KEY", sub: "the chosen candidate key", labelY: 252, subY: 282, size: 17, subSize: 11.5, sw: 2.2, r: 12, hatch: true });
  s.box(480, 216, 270, 112, { fill: P.yellow, label: "ALTERNATE KEY", sub: "other candidate keys (UNIQUE)", labelY: 252, subY: 282, size: 17, subSize: 11.5, sw: 2.2, r: 12, hatch: true });

  label(s, 450, 422, "Minimal = drop any column and uniqueness breaks", { size: 12.2 });

  s.sticky(110, 456, 680, 84, {
    fill: P.pink,
    rot: -0.2,
    lines: [
      "Super key: unique but may have extra columns  ·  Candidate key: unique + minimal",
      "Primary key: one chosen candidate key, NOT NULL  ·  Alternate key: the rest via UNIQUE",
      "A table can have many candidate keys but only one primary key.",
    ],
    size: 11.8,
    lineH: 21,
  });

  return s.render();
}

function m4KeysCompared() {
  const s = new Sketch({
    w: 900,
    h: 610,
    title: "Key types compared with examples",
    subtitle: "Identity, uniqueness and relationships — which key does what",
    seed: 4121,
  });

  sketchTable(s, {
    x: 30,
    y: 96,
    widths: [180, 330, 330],
    headH: 42,
    rowH: 49,
    headers: ["Key type", "Definition", "Example"],
    rows: [
      ["Super key", "any column set that uniquely identifies a row (minimal or not)", "Employees(EmployeeID, Email, FullName)"],
      ["Candidate key", "minimal super key — no column can be removed", "EmployeeID; Email; NationalID"],
      ["Primary key", "chosen candidate key; NOT NULL and unique", "Employees.EmployeeID"],
      ["Alternate key", "candidate key not chosen as primary (UNIQUE)", "Employees.Email"],
      ["Foreign key", "column(s) referencing a primary/unique key of another table", "Orders.CustomerID → Customers.CustomerID"],
      ["Composite key", "key made of 2+ columns together", "OrderLines(OrderID, LineNo)"],
      ["Natural key", "real-world attribute used as key", "NationalID, ISBN, Email"],
      ["Surrogate key", "system-generated meaningless key", "IDENTITY / SEQUENCE / GUID ID"],
    ],
    rowFills: [P.white, P.slate],
    rowSize: 11.4,
    headSize: 12.6,
  });

  s.sticky(100, 536, 700, 54, {
    fill: P.green,
    rot: -0.2,
    lines: ["Prefer a surrogate primary key + UNIQUE natural key: stable joins and still enforced uniqueness."],
    size: 11.8,
  });

  return s.render();
}

function m4EmployeesKeys() {
  const s = new Sketch({
    w: 900,
    h: 590,
    title: "Keys in practice: Employees and OrderLines",
    subtitle: "Primary, alternate, natural, surrogate and composite keys on real tables",
    seed: 4131,
  });

  sketchTable(s, {
    x: 34,
    y: 104,
    widths: [120, 170, 130, 130],
    headH: 40,
    rowH: 42,
    headers: ["EmployeeID", "Email", "NationalID", "FullName"],
    rows: [
      ["1", "asha@corp.com", "PAN-1042", "Asha"],
      ["2", "ravi@corp.com", "PAN-2087", "Ravi"],
      ["3", "neha@corp.com", "PAN-3190", "Neha"],
    ],
    rowSize: 11.2,
    headSize: 11.6,
    rowFills: [P.white, P.slate],
  });

  card(s, 622, 104, 244, 84, {
    fill: P.green,
    title: "Primary key",
    lines: ["EmployeeID — surrogate", "IDENTITY, never reused/changed"],
    titleSize: 14.5,
    lineSize: 10.8,
    titleY: 126,
    lineStartY: 146,
    align: "start",
  });
  card(s, 622, 198, 244, 84, {
    fill: P.yellow,
    title: "Alternate keys",
    lines: ["Email, NationalID — candidate", "natural keys enforced by UNIQUE"],
    titleSize: 14.5,
    lineSize: 10.8,
    titleY: 220,
    lineStartY: 240,
    align: "start",
  });

  label(s, 300, 316, "OrderLines — composite primary key", { size: 13.2, fill: P.orange });
  sketchTable(s, {
    x: 34,
    y: 330,
    widths: [140, 100, 180, 150],
    headH: 38,
    rowH: 40,
    headers: ["OrderID", "LineNo", "Product", "Qty"],
    rows: [
      ["1001", "1", "Keyboard", "2"],
      ["1001", "2", "Mouse", "1"],
    ],
    rowSize: 11.5,
    headSize: 12,
    badgeCol: false,
    rowFills: [P.white, P.slate],
  });
  s.star(436, 350, 13);

  card(s, 622, 330, 244, 88, {
    fill: P.blue,
    title: "Composite key",
    lines: ["(OrderID, LineNo) together", "unique — LineNo repeats per order"],
    titleSize: 14.5,
    lineSize: 10.8,
    titleY: 354,
    lineStartY: 374,
    align: "start",
  });

  s.sticky(110, 478, 680, 82, {
    fill: P.pink,
    rot: -0.2,
    lines: [
      "Natural key: meaningful real-world value (Email, PAN) — can change.",
      "Surrogate key: meaningless system number (IDENTITY) — stable, narrow, joins fast.",
      "Best practice: surrogate PK + UNIQUE constraint on the natural key.",
    ],
    size: 11.8,
    lineH: 21,
  });

  return s.render();
}

function m4FkLink() {
  const s = new Sketch({
    w: 900,
    h: 570,
    title: "Primary key ↔ Foreign key: referential integrity",
    subtitle: "A foreign key is a copy of a parent key kept in sync by the database",
    seed: 4141,
  });

  sketchTable(s, {
    x: 34,
    y: 108,
    widths: [140, 180],
    headH: 40,
    rowH: 42,
    headers: ["CustomerID", "FullName"],
    rows: [
      ["1", "Asha"],
      ["2", "Ravi"],
    ],
    rowSize: 11.8,
    headSize: 12,
    rowFills: [P.white, P.slate],
  });

  sketchTable(s, {
    x: 468,
    y: 108,
    widths: [130, 150, 150],
    headH: 40,
    rowH: 42,
    headers: ["OrderID", "CustomerID", "Total"],
    rows: [
      ["101", "1", "249.00"],
      ["102", "2", "89.50"],
    ],
    rowSize: 11.8,
    headSize: 12,
    rowFills: [P.white, P.slate],
  });

  s.arrow(468, 188, 356, 188, { sw: 2.2, curve: 0.06, color: P.orange });
  label(s, 412, 172, "FK → PK", { size: 11.8 });

  sketchTable(s, {
    x: 468,
    y: 310,
    widths: [120, 100, 120, 90],
    headH: 38,
    rowH: 40,
    headers: ["OrderID", "LineNo", "Product", "Qty"],
    rows: [
      ["101", "1", "Keyboard", "2"],
      ["101", "2", "Mouse", "1"],
    ],
    rowSize: 11.4,
    headSize: 11.8,
    rowFills: [P.white, P.slate],
  });

  s.arrow(560, 310, 560, 240, { sw: 2.2, curve: 0.06, color: P.orange });
  label(s, 642, 280, "FK OrderID → Orders.OrderID", { size: 11.6 });

  card(s, 34, 302, 380, 138, {
    fill: P.blue,
    title: "Referential integrity",
    lines: ["every FK value must match a PK/UNIQUE value in the parent", "or be NULL when the relationship is optional", "prevents orphan rows automatically"],
    titleSize: 16,
    lineSize: 11.4,
    lineH: 22,
    titleY: 334,
    lineStartY: 364,
    align: "start",
  });

  s.sticky(110, 462, 680, 78, {
    fill: P.pink,
    rot: -0.2,
    lines: [
      "A primary key is unique + NOT NULL and only one per table.",
      "A foreign key may be NULL and may repeat (1:N) — and it does NOT create an index automatically.",
    ],
    size: 11.8,
    lineH: 21,
  });

  return s.render();
}

// ================================================================== 4.2 ==

function m4Cardinality() {
  const s = new Sketch({
    w: 900,
    h: 570,
    title: "Relationship cardinality: 1:1, 1:N and M:N",
    subtitle: "Read the relationship from both sides and place the foreign key on the right side",
    seed: 4201,
  });

  const top = [
    { x: 34, fill: P.blue, title: "One-to-One (1:1)", lines: ["Customer ↔ CustomerProfile", "one row on each side", "FK + UNIQUE on one side", "or share the primary key"] },
    { x: 319, fill: P.yellow, title: "One-to-Many (1:N)", lines: ["Customer → Orders", "one customer, many orders", "FK goes on the MANY side", "Orders.CustomerID"] },
    { x: 604, fill: P.green, title: "Many-to-Many (M:N)", lines: ["Students ↔ Courses", "needs a junction table", "composite PK of two FKs", "Enrollments"] },
  ];
  top.forEach((c) => {
    card(s, c.x, 92, 262, 176, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 16.5,
      lineSize: 11.6,
      lineH: 23,
      titleY: 124,
      lineStartY: 154,
    });
  });

  const bottom = [
    { x: 34, fill: P.slate, title: "1:1 — where is the FK?", lines: ["Put FK on the dependent side and make it UNIQUE", "Example: Profile.CustomerID UNIQUE FK"] },
    { x: 319, fill: P.slate, title: "1:N — where is the FK?", lines: ["Always on the N side (child table)", "A customer can have zero, one or many orders"] },
    { x: 604, fill: P.slate, title: "M:N — resolved schema", lines: ["Junction table holds both FKs + relationship columns", "Example: Enrollments(StudentID, CourseID, Grade)"] },
  ];
  bottom.forEach((c) => {
    card(s, c.x, 288, 262, 136, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 14.8,
      lineSize: 11.2,
      lineH: 22,
      titleY: 316,
      lineStartY: 344,
    });
  });

  s.sticky(110, 452, 680, 76, {
    fill: P.pink,
    rot: -0.2,
    lines: [
      "1:1: shared primary key also works (CustomerID is PK and FK in both tables).",
      "1:N and M:N always use foreign keys; M:N always needs a bridge/junction table.",
    ],
    size: 11.8,
    lineH: 21,
  });

  return s.render();
}

function m4ManyToMany() {
  const s = new Sketch({
    w: 900,
    h: 600,
    title: "Resolving many-to-many with a junction table",
    subtitle: "Students ↔ Courses becomes two 1:N relationships through Enrollments",
    seed: 4211,
  });

  sketchTable(s, {
    x: 34,
    y: 108,
    widths: [140, 190],
    headH: 40,
    rowH: 40,
    headers: ["StudentID", "FullName"],
    rows: [
      ["1", "Asha"],
      ["2", "Ravi"],
    ],
    rowSize: 11.8,
    headSize: 12,
    rowFills: [P.white, P.slate],
  });

  sketchTable(s, {
    x: 604,
    y: 108,
    widths: [140, 190],
    headH: 40,
    rowH: 40,
    headers: ["CourseID", "Title"],
    rows: [
      ["101", "Databases"],
      ["102", "Networks"],
    ],
    rowSize: 11.8,
    headSize: 12,
    rowFills: [P.white, P.slate],
  });

  label(s, 482, 148, "Junction / Bridge table", { size: 14, fill: P.orange });

  sketchTable(s, {
    x: 170,
    y: 302,
    widths: [145, 145, 130, 120],
    headH: 40,
    rowH: 42,
    headers: ["StudentID", "CourseID", "EnrolledAt", "Grade"],
    rows: [
      ["1", "101", "2026-01-10", "A"],
      ["1", "102", "2026-01-12", "B"],
      ["2", "101", "2026-01-11", "A"],
    ],
    rowSize: 11.5,
    headSize: 11.8,
    rowFills: [P.white, P.slate],
  });

  s.arrow(230, 302, 150, 192, { sw: 2, curve: 0.14, color: P.orange });
  s.arrow(560, 302, 700, 192, { sw: 2, curve: -0.14, color: P.orange });
  label(s, 130, 262, "N → 1", { size: 11.5 });
  label(s, 730, 262, "N → 1", { size: 11.5 });

  s.sticky(100, 482, 700, 94, {
    fill: P.green,
    rot: -0.2,
    lines: [
      "Composite PK (StudentID, CourseID) prevents enrolling the same student twice.",
      "Extra columns (EnrolledAt, Grade) describe the relationship itself.",
      "Both columns are FKs: Enrollments.StudentID → Students, Enrollments.CourseID → Courses.",
    ],
    size: 11.6,
    lineH: 21,
  });

  return s.render();
}

function m4SelfRef() {
  const s = new Sketch({
    w: 900,
    h: 580,
    title: "Self-referencing relationships",
    subtitle: "A table whose foreign key points back to its own primary key",
    seed: 4221,
  });

  s.box(190, 112, 150, 42, { fill: P.blue, label: "Asha · CEO", labelY: 139, size: 14.5, r: 10, sw: 2, hatch: true });
  s.box(80, 212, 150, 42, { fill: P.green, label: "Ravi · Mgr", labelY: 239, size: 14.5, r: 10, sw: 2, hatch: true });
  s.box(350, 212, 150, 42, { fill: P.green, label: "Neha · Mgr", labelY: 239, size: 14.5, r: 10, sw: 2, hatch: true });
  s.box(34, 312, 120, 40, { fill: P.yellow, label: "Kiran", labelY: 338, size: 14, r: 10, sw: 2, hatch: true });
  s.box(170, 312, 120, 40, { fill: P.yellow, label: "Meera", labelY: 338, size: 14, r: 10, sw: 2, hatch: true });
  s.box(350, 312, 130, 40, { fill: P.yellow, label: "Arjun", labelY: 338, size: 14, r: 10, sw: 2, hatch: true });

  s.arrow(265, 154, 155, 212, { sw: 2, curve: 0.08 });
  s.arrow(265, 154, 425, 212, { sw: 2, curve: -0.08 });
  s.arrow(135, 254, 94, 312, { sw: 2, curve: 0.08 });
  s.arrow(135, 254, 215, 312, { sw: 2, curve: -0.08 });
  s.arrow(425, 254, 415, 312, { sw: 2, curve: 0.06 });

  label(s, 270, 378, "ManagerID → EmployeeID (same table)", { size: 12.2 });

  codePanel(s, 520, 108, 346, 212, "Self-referencing foreign key", [
    "CREATE TABLE dbo.Employees (",
    "  EmployeeID INT PRIMARY KEY,",
    "  FullName   VARCHAR(100),",
    "  ManagerID  INT NULL,",
    "  CONSTRAINT FK_Emp_Manager",
    "    FOREIGN KEY (ManagerID)",
    "    REFERENCES dbo.Employees(EmployeeID)",
    ");",
  ], { size: 11.4, lineH: 20, startY: 46 });

  card(s, 520, 334, 346, 92, {
    fill: P.yellow,
    title: "Query with two aliases",
    lines: ["FROM dbo.Employees e", "JOIN dbo.Employees m ON e.ManagerID = m.EmployeeID"],
    titleSize: 15,
    lineSize: 11.2,
    lineH: 21,
    titleY: 358,
    lineStartY: 380,
    align: "start",
  });

  s.sticky(110, 480, 680, 76, {
    fill: P.pink,
    rot: -0.2,
    lines: [
      "ManagerID NULL marks the root (the CEO).",
      "A self join needs aliases — e for employee, m for manager — or the table name is ambiguous.",
    ],
    size: 11.8,
    lineH: 21,
  });

  return s.render();
}

function m4ReferentialActions() {
  const s = new Sketch({
    w: 900,
    h: 610,
    title: "ON DELETE / ON UPDATE referential actions",
    subtitle: "What happens to child rows when the parent key is deleted or updated",
    seed: 4231,
  });

  const cards = [
    { x: 34, y: 92, fill: P.blue, title: "NO ACTION (default)", lines: ["blocks parent delete/update if child rows exist", "SQL Server's strict option — no RESTRICT keyword", "check runs immediately (no deferred constraints)"] },
    { x: 466, y: 92, fill: P.green, title: "CASCADE", lines: ["deletes/updates matching child rows too", "chains through multiple levels", "use carefully — one DELETE can wipe a tree"] },
    { x: 34, y: 250, fill: P.yellow, title: "SET NULL", lines: ["child FK becomes NULL", "FK column must be nullable", "good for optional relationships"] },
    { x: 466, y: 250, fill: P.peach, title: "SET DEFAULT", lines: ["child FK reset to its DEFAULT value", "default must still satisfy the FK", "e.g. move orders to a generic customer"] },
  ];
  cards.forEach((c) => {
    card(s, c.x, c.y, 400, 144, {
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

  codePanel(s, 34, 414, 832, 128, "Defining actions on a foreign key", [
    "CONSTRAINT FK_Orders_Customers FOREIGN KEY (CustomerID)",
    "  REFERENCES dbo.Customers(CustomerID)",
    "  ON DELETE CASCADE      -- or NO ACTION / SET NULL / SET DEFAULT",
    "  ON UPDATE NO ACTION;   -- default; CASCADE/SET NULL/SET DEFAULT also allowed",
  ], { size: 11.6, lineH: 21, startY: 48 });

  s.sticky(120, 554, 660, 52, {
    fill: P.pink,
    rot: -0.2,
    lines: ["ON DELETE controls deleting a parent; ON UPDATE controls changing its key."],
    size: 11.4,
  });

  return s.render();
}

function m4Orphans() {
  const s = new Sketch({
    w: 900,
    h: 620,
    title: "Orphan records: causes, detection and prevention",
    subtitle: "A child row whose foreign key value has no matching parent row",
    seed: 4241,
  });

  card(s, 34, 92, 400, 156, {
    fill: P.pink,
    title: "What is an orphan?",
    lines: ["Orders.CustomerID = 999 but no Customer 999 exists", "causes: FK disabled/dropped, bulk load with NOCHECK", "legacy data, app bugs, manual SQL edits", "a broken logical relationship"],
    titleSize: 16.5,
    lineSize: 11.6,
    lineH: 22,
    titleY: 124,
    lineStartY: 154,
    align: "start",
  });

  card(s, 466, 92, 400, 156, {
    fill: P.blue,
    title: "Prevention",
    lines: ["keep the FK enabled and trusted", "validate after bulk load or migrations", "pick deliberate ON DELETE behavior", "never drop constraints to 'fix' loads"],
    titleSize: 16.5,
    lineSize: 11.6,
    lineH: 22,
    titleY: 124,
    lineStartY: 154,
    align: "start",
  });

  codePanel(s, 34, 266, 832, 232, "Detect orphans with an anti-join", [
    "SELECT o.OrderID, o.CustomerID",
    "FROM dbo.Orders o",
    "LEFT JOIN dbo.Customers c ON c.CustomerID = o.CustomerID",
    "WHERE c.CustomerID IS NULL;          -- child has no matching parent",
    "",
    "-- same idea with NOT EXISTS",
    "SELECT o.OrderID FROM dbo.Orders o",
    "WHERE NOT EXISTS (SELECT 1 FROM dbo.Customers c",
    "                  WHERE c.CustomerID = o.CustomerID);",
  ], { size: 11.5, lineH: 19.5, startY: 46 });

  card(s, 34, 512, 400, 84, {
    fill: P.green,
    title: "Fix",
    lines: ["reassign the FK, delete the orphan, or insert the missing parent"],
    titleSize: 15,
    lineSize: 11.4,
    lineH: 20,
    titleY: 538,
    lineStartY: 560,
    align: "start",
  });
  card(s, 466, 512, 400, 84, {
    fill: P.yellow,
    title: "Verify after repair",
    lines: ["re-enable with WITH CHECK so existing rows are validated"],
    titleSize: 15,
    lineSize: 11.4,
    lineH: 20,
    titleY: 538,
    lineStartY: 560,
    align: "start",
  });

  return s.render();
}

module.exports = {
  m4RelationalModel,
  m4KeyHierarchy,
  m4KeysCompared,
  m4EmployeesKeys,
  m4FkLink,
  m4Cardinality,
  m4ManyToMany,
  m4SelfRef,
  m4ReferentialActions,
  m4Orphans,
};
