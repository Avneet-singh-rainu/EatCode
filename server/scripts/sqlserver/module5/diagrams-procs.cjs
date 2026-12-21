// Module 5 diagrams — Stored Procedures (5.2).

const { Sketch, P, MUTED, card, label, codePanel, sketchTable } = require("../module3/shared.cjs");

function m5ProcAnatomy() {
  const s = new Sketch({
    w: 900,
    h: 600,
    title: "Anatomy of a stored procedure",
    subtitle: "CREATE OR ALTER PROCEDURE + typed parameters + body; RETURN sends an int status",
    seed: 5201,
  });

  codePanel(s, 34, 92, 832, 360, "CREATE OR ALTER PROCEDURE dbo.usp_GetCustomerOrders", [
    "CREATE OR ALTER PROCEDURE dbo.usp_GetCustomerOrders",
    "  @CustomerID INT,                       -- input, required",
    "  @FromDate   DATE = '2026-01-01',       -- input, default value",
    "  @OrderCount INT OUTPUT                 -- output: caller reads it",
    "AS",
    "BEGIN",
    "  SET NOCOUNT ON;",
    "  IF @CustomerID IS NULL",
    "    THROW 50001, 'CustomerID is required.', 1;   -- parameter validation",
    "",
    "  SELECT OrderID, OrderDate, Total",
    "  FROM dbo.Orders",
    "  WHERE CustomerID = @CustomerID AND OrderDate >= @FromDate;",
    "",
    "  SELECT @OrderCount = COUNT(*)",
    "  FROM dbo.Orders",
    "  WHERE CustomerID = @CustomerID;",
    "  RETURN 0;                              -- 0 = success status",
    "END;",
    "GO",
  ], { size: 10.8, lineH: 16.4, startY: 42 });

  s.sticky(100, 474, 700, 98, {
    fill: P.yellow,
    rot: -0.2,
    lines: [
      "Run: EXEC dbo.usp_GetCustomerOrders @CustomerID = 42, @OrderCount = @n OUTPUT;",
      "CREATE / ALTER / DROP PROCEDURE — CREATE OR ALTER (2016 SP1+) creates or redefines in one script.",
      "Validate parameters in the body; THROW stops execution before any work is done.",
      "A procedure is a database object: stored in the database, with permissions and a cached plan.",
    ],
    size: 11.2,
    lineH: 21,
  });

  return s.render();
}

function m5ProcExec() {
  const s = new Sketch({
    w: 900,
    h: 600,
    title: "Calling procedures: EXEC, parameters, defaults and return values",
    subtitle: "Inputs can be positional or named; OUTPUT parameters bring values back to the caller",
    seed: 5211,
  });

  codePanel(s, 34, 92, 832, 194, "EXEC patterns", [
    "-- positional (fragile) vs named (recommended, order-independent)",
    "EXEC dbo.usp_GetCustomerOrders 42, '2026-01-01', @n OUTPUT;",
    "EXEC dbo.usp_GetCustomerOrders @CustomerID = 42, @OrderCount = @n OUTPUT;",
    "-- defaults: omit the parameter (or pass DEFAULT); RETURN gives an integer status",
    "DECLARE @rc INT, @n INT;",
    "EXEC @rc = dbo.usp_GetCustomerOrders @CustomerID = 42, @OrderCount = @n OUTPUT;",
    "SELECT @rc AS ReturnStatus, @n AS OrderCount;",
  ], { size: 11.1, lineH: 20.5, startY: 46 });

  const cards = [
    { x: 34, fill: P.blue, title: "Input parameters", lines: ["@CustomerID INT — required", "defaults make parameters optional", "validate NULL / range inside the body", "never concatenate user input into SQL"] },
    { x: 319, fill: P.yellow, title: "Output parameters", lines: ["@OrderCount INT OUTPUT", "caller also passes @n OUTPUT", "value written by the proc returns", "use result sets for rows, OUTPUT for a value"] },
    { x: 604, fill: P.green, title: "Return status & EXEC", lines: ["RETURN 0 = success; nonzero = error/status", "EXEC @rc = proc ... captures it", "no RETURN → status 0", "EXEC / EXECUTE is required for procedures"] },
  ];
  cards.forEach((c) => {
    card(s, c.x, 306, 262, 172, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 15.2,
      lineSize: 10.9,
      lineH: 22,
      titleY: 336,
      lineStartY: 366,
    });
  });

  s.sticky(100, 500, 700, 76, {
    fill: P.slate,
    rot: -0.2,
    lines: [
      "Temporary procedures: #usp_Local is private to the session; ##usp_Global is visible to all sessions (rare).",
      "Nested procedures: a proc calls another proc — @@NESTLEVEL reports the depth (SQL Server allows up to 32 levels).",
    ],
    size: 11.3,
    lineH: 21,
  });

  return s.render();
}

function m5PlanReuse() {
  const s = new Sketch({
    w: 900,
    h: 640,
    title: "Plan reuse, recompilation and parameter sniffing",
    subtitle: "One cached plan for many calls is fast — unless that plan is wrong for today's parameter",
    seed: 5221,
  });

  const flow = [
    { x: 34, w: 176, fill: P.blue, label: "1st EXEC", sub: "@Status = 'New' (5 rows)" },
    { x: 252, w: 196, fill: P.yellow, label: "Optimizer", sub: "compiles for 'New'" },
    { x: 490, w: 176, fill: P.green, label: "Plan cache", sub: "stored by SQL hash" },
    { x: 708, w: 158, fill: P.pink, label: "Next EXEC", sub: "@Status = 'Paid' (90%)" },
  ];
  flow.forEach((b, i) => {
    s.box(b.x, 96, b.w, 64, {
      fill: b.fill,
      label: b.label,
      sub: b.sub,
      labelY: 123,
      subY: 142,
      size: 12.4,
      subSize: 9.8,
      r: 10,
      sw: 2,
      hatch: true,
    });
    if (i < flow.length - 1) {
      s.arrow(b.x + b.w, 128, flow[i + 1].x, 128, { sw: 2, curve: 0.04, color: P.orange });
    }
  });
  s.cross(860, 142, 6);
  label(s, 450, 182, "Reused plan for skewed data may scan instead of seek → parameter sniffing", { size: 11.4 });

  card(s, 34, 198, 400, 176, {
    fill: P.pink,
    title: "Parameter sniffing",
    lines: [
      "optimizer compiles the plan using the first call's parameter values",
      "great for typical values, terrible for outliers",
      "symptom: fast after recompile, slow on later calls",
      "fixes: OPTION (RECOMPILE), Query Store, plan guide",
    ],
    titleSize: 15.5,
    lineSize: 11,
    lineH: 22,
    titleY: 228,
    lineStartY: 256,
    align: "start",
  });
  card(s, 466, 198, 400, 176, {
    fill: P.blue,
    title: "Recompilation options",
    lines: [
      "WITH RECOMPILE on the proc: new plan on every EXEC",
      "OPTION (RECOMPILE) on a statement: re-optimize just that statement",
      "OPTION (RECOMPILE) also lets the optimizer sniff local variables",
      "avoid blanket recompiles — compilation burns CPU",
    ],
    titleSize: 15.5,
    lineSize: 11,
    lineH: 22,
    titleY: 228,
    lineStartY: 256,
    align: "start",
  });

  codePanel(s, 34, 388, 832, 156, "Sniffing and recompiling", [
    "EXEC dbo.usp_GetOrders @Status = 'New';    -- 1st call compiles and caches a plan",
    "EXEC dbo.usp_GetOrders @Status = 'Paid';   -- reuses the same cached plan (sniffing)",
    "",
    "SELECT * FROM dbo.Orders WHERE Status = @Status OPTION (RECOMPILE); -- re-optimize each run",
    "-- CREATE OR ALTER PROCEDURE dbo.usp_GetOrders @Status VARCHAR(20) WITH RECOMPILE AS ...",
  ], { size: 11.1, lineH: 20, startY: 46 });

  s.sticky(100, 556, 700, 68, {
    fill: P.yellow,
    rot: -0.2,
    lines: [
      "Use WITH RECOMPILE sparingly (whole proc every call); OPTION (RECOMPILE) on the one skewed statement.",
      "Parameter sniffing is usually a feature — only fix it where the cached plan is visibly bad.",
    ],
    size: 11.3,
    lineH: 21,
  });

  return s.render();
}

function m5ProcSecurity() {
  const s = new Sketch({
    w: 900,
    h: 650,
    title: "Stored procedure security and encryption",
    subtitle: "Grant EXECUTE, not table rights — procedures become your API boundary",
    seed: 5231,
  });

  const cards = [
    { x: 34, y: 92, fill: P.blue, title: "Permissions", lines: ["GRANT EXECUTE ON dbo.usp_X TO app_role", "DENY / REVOKE tune access", "callers need no direct table permissions", "sign modules for dynamic SQL permissions"] },
    { x: 466, y: 92, fill: P.yellow, title: "Ownership chaining", lines: ["proc + tables owned by the same principal", "SQL Server skips table permission checks", "broken by different owner / schema, or dynamic SQL", "dynamic SQL: EXECUTE AS or certificate signing"] },
    { x: 34, y: 260, fill: P.green, title: "EXECUTE AS", lines: ["EXECUTE AS OWNER / CALLER / user", "EXECUTE AS USER = 'app_user' switches context", "REVERT restores the original context", "use least privilege; test what the caller can see"] },
    { x: 466, y: 260, fill: P.pink, title: "Encryption & temp procs", lines: ["WITH ENCRYPTION hides source text (weak, not security)", "source not easily recoverable — keep it in source control", "temp procs: #usp_Local / ##usp_Global", "real protection: permissions + TDE, not just obfuscation"] },
  ];
  cards.forEach((c) => {
    card(s, c.x, c.y, 400, 152, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 15.5,
      lineSize: 10.9,
      lineH: 22,
      titleY: c.y + 30,
      lineStartY: c.y + 58,
      align: "start",
    });
  });

  codePanel(s, 34, 426, 832, 132, "Least-privilege pattern", [
    "GRANT EXECUTE ON dbo.usp_GetCustomerOrders TO app_role;",
    "DENY SELECT ON dbo.Customers TO app_role;   -- callers use the proc, not raw tables",
    "-- CREATE PROCEDURE dbo.usp_X WITH ENCRYPTION AS ...   (source text hidden)",
    "EXECUTE AS USER = 'app_user';  ...  REVERT;   -- context switch for tests",
  ], { size: 11.1, lineH: 20, startY: 46 });

  s.sticky(100, 570, 700, 62, {
    fill: P.slate,
    rot: -0.2,
    lines: [
      "Ownership chaining is automatic only when proc and tables share an owner; dynamic SQL breaks the chain.",
      "WITH ENCRYPTION only obfuscates source; real protection is permissions + encryption at rest (TDE).",
    ],
    size: 11.3,
    lineH: 20,
  });

  return s.render();
}

module.exports = {
  m5ProcAnatomy,
  m5ProcExec,
  m5PlanReuse,
  m5ProcSecurity,
};
