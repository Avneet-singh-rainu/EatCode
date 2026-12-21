// Module 5 — Triggers (5.4).

const { Sketch, P, MUTED, card, label, codePanel, sketchTable } = require("../module3/shared.cjs");

function m5TriggerFiring() {
  const s = new Sketch({
    w: 900,
    h: 690,
    title: "DML triggers: AFTER vs INSTEAD OF + INSERTED and DELETED",
    subtitle: "A trigger is a special stored procedure that runs automatically in response to a table event",
    seed: 5401,
  });

  card(s, 34, 92, 400, 122, {
    fill: P.yellow,
    title: "AFTER trigger (FOR)",
    lines: [
      "runs after the statement's rows are changed",
      "constraint violations roll back before the trigger fires",
      "great for audit logs, change history, cascading logic",
    ],
    titleSize: 15.8,
    lineSize: 11,
    lineH: 22,
    titleY: 122,
    lineStartY: 150,
    align: "start",
  });
  card(s, 466, 92, 400, 122, {
    fill: P.purple,
    title: "INSTEAD OF trigger",
    lines: [
      "replaces the original DML statement entirely",
      "used for updatable views and complex inserts",
      "you write the real INSERT / UPDATE / DELETE yourself",
    ],
    titleSize: 15.8,
    lineSize: 11,
    lineH: 22,
    titleY: 122,
    lineStartY: 150,
    align: "start",
  });

  label(s, 450, 236, "INSERTED and DELETED — the two logical tables inside a DML trigger", { size: 12.2 });

  sketchTable(s, {
    x: 34,
    y: 250,
    widths: [160, 150, 150, 372],
    headH: 40,
    rowH: 42,
    headers: ["Statement", "INSERTED holds", "DELETED holds", "Trigger sees"],
    rows: [
      ["INSERT", "new rows", "empty", "validate / log newly inserted rows"],
      ["UPDATE", "new values", "old values", "compare old vs new (audit, guard)"],
      ["DELETE", "empty", "removed rows", "archive deleted rows / block deletes"],
    ],
    rowFills: [P.white, P.slate],
    rowSize: 11.2,
    headSize: 11.6,
  });

  codePanel(s, 34, 422, 832, 174, "Minimal DML trigger", [
    "CREATE OR ALTER TRIGGER dbo.trg_Orders_Audit ON dbo.Orders",
    "AFTER INSERT, UPDATE, DELETE AS",
    "BEGIN",
    "  SET NOCOUNT ON;",
    "  INSERT INTO dbo.OrderAudit (OrderID, Action, ChangedAt)",
    "  SELECT OrderID, 'U', SYSUTCDATETIME() FROM INSERTED;  -- also handle DELETED",
    "END;",
  ], { size: 11.1, lineH: 19, startY: 44 });

  s.sticky(100, 608, 700, 68, {
    fill: P.blue,
    rot: -0.2,
    lines: [
      "Triggers fire once per statement, not once per row — INSERTED / DELETED can hold many rows.",
      "AFTER triggers run after constraints; INSTEAD OF triggers replace the DML (often on views).",
    ],
    size: 11.3,
    lineH: 21,
  });

  return s.render();
}

function m5TriggerTypes() {
  const s = new Sketch({
    w: 900,
    h: 670,
    title: "DML, DDL and LOGON triggers — scope and events",
    subtitle: "Triggers can watch table rows, database/schema objects, or server logins",
    seed: 5411,
  });

  const cards = [
    { x: 34, fill: P.blue, title: "DML triggers", lines: ["on a table or view", "AFTER or INSTEAD OF", "INSERT, UPDATE, DELETE", "INSERTED / DELETED tables", "once per statement"] },
    { x: 319, fill: P.yellow, title: "DDL triggers", lines: ["database or server scope", "CREATE / ALTER / DROP events", "EVENTDATA() returns event XML", "audit or block schema changes", "can ROLLBACK the DDL"] },
    { x: 604, fill: P.green, title: "LOGON triggers", lines: ["server scope only", "after authentication, before session", "ROLLBACK rejects the login", "audit logon attempts", "affects all logins — keep it tiny"] },
  ];
  cards.forEach((c) => {
    card(s, c.x, 92, 262, 212, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 15.6,
      lineSize: 10.9,
      lineH: 22,
      titleY: 122,
      lineStartY: 152,
    });
  });

  codePanel(s, 34, 322, 832, 256, "DDL trigger and LOGON trigger sketches", [
    "-- Database-scoped DDL trigger: block new tables (or log EVENTDATA() instead)",
    "CREATE OR ALTER TRIGGER trg_NoCreateTable ON DATABASE",
    "FOR CREATE_TABLE AS",
    "BEGIN",
    "  ROLLBACK;   -- undo the DDL; use EVENTDATA() to inspect EventType/ObjectName/TSQLCommand",
    "END;",
    "-- Server-scoped LOGON trigger: restrict a login to business hours",
    "CREATE TRIGGER trg_LogonHours ON ALL SERVER WITH EXECUTE AS 'sa'",
    "FOR LOGON AS",
    "BEGIN",
    "  IF DATEPART(hour, GETDATE()) NOT BETWEEN 8 AND 19 ROLLBACK;",
    "END;",
  ], { size: 10.9, lineH: 17.6, startY: 42 });

  s.sticky(100, 590, 700, 66, {
    fill: P.slate,
    rot: -0.2,
    lines: [
      "DML = rows, DDL = schema (database/server), LOGON = server sessions.",
      "DDL event details via EVENTDATA() XML; LOGON triggers need server-level permission.",
    ],
    size: 11.2,
    lineH: 20,
  });

  return s.render();
}

function m5TriggerMultiRow() {
  const s = new Sketch({
    w: 900,
    h: 670,
    title: "Multi-row triggers and set-based audit logging",
    subtitle: "One UPDATE can touch 1000 rows — your trigger still runs once",
    seed: 5421,
  });

  s.box(34, 92, 832, 46, {
    fill: P.yellow,
    hatch: true,
    r: 10,
    sw: 2,
    label: "UPDATE dbo.Orders SET Total = Total * 1.1 WHERE CustomerID = 42   -- one statement, 3 rows",
    labelY: 122,
    size: 12.2,
  });

  label(s, 149, 166, "DELETED — old values", { size: 11.4 });
  label(s, 439, 166, "INSERTED — new values", { size: 11.4 });
  s.arrow(272, 218, 316, 218, { sw: 2.2, curve: 0.05, color: P.orange });

  sketchTable(s, {
    x: 34,
    y: 178,
    widths: [110, 120],
    headH: 36,
    rowH: 36,
    headers: ["OrderID", "Total (old)"],
    rows: [["101", "100.00"], ["102", "200.00"], ["103", "300.00"]],
    rowSize: 11,
    headSize: 11.2,
    rowFills: [P.white, P.slate],
  });
  sketchTable(s, {
    x: 324,
    y: 178,
    widths: [110, 120],
    headH: 36,
    rowH: 36,
    headers: ["OrderID", "Total (new)"],
    rows: [["101", "110.00"], ["102", "220.00"], ["103", "330.00"]],
    rowSize: 11,
    headSize: 11.2,
    rowFills: [P.white, P.slate],
  });

  card(s, 580, 178, 286, 144, {
    fill: P.green,
    title: "Set-based rule",
    lines: ["join INSERTED to DELETED", "on the primary key", "process ALL affected rows", "in one statement"],
    titleSize: 14,
    lineSize: 10.8,
    lineH: 21,
    titleY: 206,
    lineStartY: 234,
    align: "start",
  });

  codePanel(s, 34, 342, 832, 188, "Correct trigger: treat INSERTED / DELETED as sets", [
    "CREATE OR ALTER TRIGGER dbo.trg_Orders_PriceGuard ON dbo.Orders AFTER UPDATE AS",
    "BEGIN",
    "  SET NOCOUNT ON;",
    "  -- one trigger call for ALL updated rows: never fetch a single @OrderID",
    "  IF EXISTS (SELECT 1 FROM INSERTED i JOIN DELETED d ON d.OrderID = i.OrderID",
    "             WHERE i.Total < d.Total)   -- reject total decreases",
    "    THROW 50002, 'Total cannot decrease.', 1;",
    "END;",
  ], { size: 11.1, lineH: 18.6, startY: 44 });

  s.sticky(100, 542, 700, 96, {
    fill: P.pink,
    rot: -0.2,
    lines: [
      "WRONG: SELECT @id = OrderID FROM INSERTED; — one row only, and nothing on a 0-row update.",
      "RIGHT: INSERT ... SELECT ... FROM INSERTED JOIN DELETED — handles 0, 1 or N rows at once.",
      "Never assume exactly one row: triggers are statement-level in SQL Server.",
    ],
    size: 11.2,
    lineH: 21,
  });

  return s.render();
}

function m5TriggerOps() {
  const s = new Sketch({
    w: 900,
    h: 630,
    title: "Trigger order, nesting, recursion, performance and alternatives",
    subtitle: "Triggers are powerful but easy to misuse — know the controls before you ship one",
    seed: 5431,
  });

  const cards = [
    { x: 34, y: 92, fill: P.blue, title: "Execution order", lines: ["sp_settriggerorder sets First / Last", "other triggers run in undefined order", "set per table and statement event", "AFTER triggers run after constraints"] },
    { x: 466, y: 92, fill: P.yellow, title: "Nested triggers", lines: ["a trigger runs DML that fires another trigger", "server option 'nested triggers' (on by default)", "TRIGGER_NESTLEVEL() inspects nesting depth", "disable: sp_configure 'nested triggers', 0"] },
    { x: 34, y: 252, fill: P.green, title: "Recursive triggers", lines: ["trigger updates its own table → fires again", "direct recursion needs RECURSIVE_TRIGGERS ON", "indirect recursion counts as nested triggers", "RECURSIVE_TRIGGERS is OFF by default"] },
    { x: 466, y: 252, fill: P.pink, title: "Trigger vs stored procedure", lines: ["trigger implicit on DML; proc called with EXEC", "trigger shares the statement's transaction/locks", "proc returns result sets and takes parameters", "prefer constraints when they can enforce the rule"] },
  ];
  cards.forEach((c) => {
    card(s, c.x, c.y, 400, 150, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 15.4,
      lineSize: 10.8,
      lineH: 22,
      titleY: c.y + 30,
      lineStartY: c.y + 58,
      align: "start",
    });
  });

  codePanel(s, 34, 416, 832, 134, "Controlling triggers", [
    "-- set execution order for multiple AFTER triggers on the same event",
    "EXEC sp_settriggerorder @trigname = 'trg_Orders_Audit', @order = 'First', @stmttype = 'UPDATE';",
    "-- recursion switch (database option) and nested triggers (server option)",
    "ALTER DATABASE Sales SET RECURSIVE_TRIGGERS ON;",
    "EXEC sp_configure 'nested triggers', 0; RECONFIGURE;",
  ], { size: 11.1, lineH: 19.5, startY: 44 });

  s.sticky(100, 560, 700, 58, {
    fill: P.slate,
    rot: -0.2,
    lines: [
      "Anti-patterns: cursors, hidden business logic, chained audit triggers, heavy work holding locks.",
      "Keep triggers tiny and set-based; put real processing in a procedure; disable triggers deliberately during bulk loads.",
    ],
    size: 11.1,
    lineH: 20,
  });

  return s.render();
}

module.exports = {
  m5TriggerFiring,
  m5TriggerTypes,
  m5TriggerMultiRow,
  m5TriggerOps,
};
