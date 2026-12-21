// Module 6 diagrams — Locking Mechanisms (6.5) and Deadlocks (6.6).

const { Sketch, P, MUTED, card, label, codePanel, sketchTable } = require("../module3/shared.cjs");

function m6LockModes() {
  const s = new Sketch({
    w: 900,
    h: 675,
    title: "Lock modes and lock resources",
    subtitle: "What each lock allows and what it conflicts with",
    seed: 6501,
  });

  sketchTable(s, {
    x: 34,
    y: 92,
    widths: [120, 150, 290, 270],
    headH: 40,
    rowH: 44,
    headers: ["Lock", "Name", "What it does", "Conflicts with"],
    rows: [
      ["S", "Shared", "reads; other readers allowed", "X, U"],
      ["X", "Exclusive", "read + write, exclusive", "every other lock"],
      ["U", "Update", "read then possibly write", "S, U, X"],
      ["IS / IX", "Intent", "signals row/page locks below", "depends on mode"],
      ["SIX", "Shared + Intent X", "reads table; X on some rows", "X, U, IX"],
      ["Sch-S / Sch-M", "Schema", "Sch-S keeps schema stable; Sch-M blocks DDL", "Sch-S vs Sch-M"],
      ["Key-range", "Range", "SERIALIZABLE: locks key range (no phantoms)", "range conflicts"],
    ],
    rowFills: [P.white, P.slate],
    rowSize: 10.3,
    headSize: 11.2,
  });

  codePanel(s, 34, 452, 832, 132, "Observe locks and granularity", [
    "SELECT resource_type, request_mode, request_status, COUNT(*) AS locks",
    "FROM sys.dm_tran_locks GROUP BY resource_type, request_mode, request_status;",
    "-- SQL Server chooses lock granularity automatically (row / page / table)",
    "-- schema locks: Sch-S during query compile/run, Sch-M for DDL (ALTER TABLE)",
    "-- intent locks (IS/IX/SIX) sit at table/page level to mark locks held below",
  ], { size: 10.5, lineH: 18, startY: 40 });

  s.sticky(100, 594, 700, 62, {
    fill: P.slate,
    rot: -0.2,
    lines: [
      "S = shared read, X = exclusive write, U = update (read then write), intent = hierarchy marker.",
      "Compatibility is checked on the same resource; different rows usually do not block each other.",
    ],
    size: 11.2,
    lineH: 20,
  });

  return s.render();
}

function m6LockGranularity() {
  const s = new Sketch({
    w: 900,
    h: 630,
    title: "Lock granularity, escalation and schema locks",
    subtitle: "Fine locks = more concurrency but more overhead; coarse locks = less overhead but more blocking",
    seed: 6511,
  });

  const levels = [
    { x: 34, w: 180, fill: P.blue, label: "Database", sub: "coarsest" },
    { x: 248, w: 180, fill: P.yellow, label: "Table", sub: "object lock" },
    { x: 462, w: 180, fill: P.green, label: "Page", sub: "8 KB page" },
    { x: 676, w: 190, fill: P.pink, label: "Row / Key", sub: "finest" },
  ];
  levels.forEach((b, i) => {
    s.box(b.x, 96, b.w, 60, {
      fill: b.fill,
      label: b.label,
      sub: b.sub,
      labelY: 122,
      subY: 141,
      size: 13,
      subSize: 9.4,
      r: 10,
      sw: 2,
      hatch: true,
    });
    if (i < levels.length - 1) s.arrow(b.x + b.w, 126, levels[i + 1].x, 126, { sw: 2, curve: 0.04, color: P.orange });
  });
  label(s, 450, 188, "coarser ← fewer locks, more blocking  ·  finer → more concurrency, more overhead", { size: 11.4 });

  card(s, 34, 204, 400, 172, {
    fill: P.yellow,
    title: "Lock escalation",
    lines: [
      "row / page locks convert to a TABLE lock",
      "threshold ≈ 5000 locks per statement (approx.)",
      "less lock memory and CPU, but blocks more",
      "SET (LOCK_ESCALATION = TABLE | AUTO | DISABLE)",
    ],
    titleSize: 15.2,
    lineSize: 10.6,
    lineH: 21,
    titleY: 234,
    lineStartY: 262,
    align: "start",
  });
  card(s, 466, 204, 400, 172, {
    fill: P.blue,
    title: "Schema locks & intent locks",
    lines: [
      "Sch-S (stability): held while queries compile / run",
      "Sch-M (modification): DDL needs exclusive schema access",
      "DDL waits for running queries; queries wait for DDL",
      "intent locks mark what is locked below (IS / IX / SIX)",
    ],
    titleSize: 15.2,
    lineSize: 10.2,
    lineH: 21,
    titleY: 234,
    lineStartY: 262,
    align: "start",
  });

  codePanel(s, 34, 392, 832, 146, "Inspect lock granularity", [
    "SELECT resource_type, request_mode, COUNT(*) AS locks",
    "FROM sys.dm_tran_locks GROUP BY resource_type, request_mode;",
    "-- resources: DATABASE, OBJECT (table), PAGE, KEY (index row), RID (heap row)",
    "-- ALTER TABLE dbo.Orders SET (LOCK_ESCALATION = DISABLE);  -- only when justified",
    "-- avoid DDL in busy hours; online index rebuilds reduce Sch-M blocking",
  ], { size: 10.6, lineH: 18.2, startY: 40 });

  s.sticky(100, 550, 700, 62, {
    fill: P.slate,
    rot: -0.2,
    lines: [
      "Keep transactions short and queries indexed: fewer row locks, fewer escalations.",
      "TABLOCK is coarse — use it only for batch jobs or maintenance windows.",
    ],
    size: 11.2,
    lineH: 20,
  });

  return s.render();
}

function m6LockCompat() {
  const s = new Sketch({
    w: 900,
    h: 615,
    title: "Lock compatibility matrix",
    subtitle: "Yes = both locks can be held together; No = the request waits",
    seed: 6521,
  });

  sketchTable(s, {
    x: 70,
    y: 92,
    widths: [130, 105, 105, 105, 105, 105, 105],
    headH: 42,
    rowH: 42,
    headers: ["Held ↓ / Req →", "S", "U", "X", "IS", "IX", "SIX"],
    rows: [
      ["S", "Yes", "No", "No", "Yes", "No", "No"],
      ["U", "No", "No", "No", "Yes", "No", "No"],
      ["X", "No", "No", "No", "No", "No", "No"],
      ["IS", "Yes", "Yes", "No", "Yes", "Yes", "Yes"],
      ["IX", "No", "No", "No", "Yes", "Yes", "No"],
      ["SIX", "No", "No", "No", "Yes", "No", "No"],
    ],
    rowFills: [P.white, P.slate],
    rowSize: 11,
    headSize: 11.4,
  });

  card(s, 34, 388, 400, 112, {
    fill: P.blue,
    title: "How to read it",
    lines: [
      "row = lock already held; column = new request",
      "Yes = granted; No = request waits (or fails)",
      "X conflicts with everything; Sch-S only with Sch-M",
    ],
    titleSize: 14.4,
    lineSize: 10.4,
    lineH: 21,
    titleY: 416,
    lineStartY: 444,
    align: "start",
  });
  card(s, 466, 388, 400, 112, {
    fill: P.yellow,
    title: "Practical notes",
    lines: [
      "U lock: one updater at a time, converts to X later",
      "IS / IX are table/page intent markers",
      "NOLOCK skips shared locks entirely (dirty reads!)",
    ],
    titleSize: 14.4,
    lineSize: 10.4,
    lineH: 21,
    titleY: 416,
    lineStartY: 444,
    align: "start",
  });

  s.sticky(100, 510, 700, 70, {
    fill: P.slate,
    rot: -0.2,
    lines: [
      "Compatibility is evaluated on the same resource — different rows usually don't conflict.",
      "Schema locks: Sch-S is compatible with everything except Sch-M; Sch-M blocks all access.",
    ],
    size: 11.2,
    lineH: 20,
  });

  return s.render();
}

function m6LockHints() {
  const s = new Sketch({
    w: 900,
    h: 670,
    title: "Lock hints in practice",
    subtitle: "Per-query overrides — know exactly what each hint changes before shipping it",
    seed: 6531,
  });

  sketchTable(s, {
    x: 34,
    y: 92,
    widths: [140, 330, 362],
    headH: 40,
    rowH: 46,
    headers: ["Hint", "What it does", "Use / caution"],
    rows: [
      ["UPDLOCK", "update lock on read; held until COMMIT", "read-then-update; blocks other writers"],
      ["HOLDLOCK", "holds shared locks until end of transaction", "with UPDLOCK: serialize the range"],
      ["ROWLOCK", "prefer row-level locks over page/table", "with UPDLOCK/HOLDLOCK: lock rows"],
      ["TABLOCK", "table-level lock for the statement", "batch loads/jobs; blocks other writers"],
      ["NOLOCK", "no shared locks; reads uncommitted data", "dirty / missing / duplicate rows — risky"],
      ["READPAST", "skip rows locked by other sessions", "queue consumers: take the next free row"],
      ["NOWAIT", "fail immediately instead of waiting", "error 1222; app handles and retries"],
    ],
    rowFills: [P.white, P.slate],
    rowSize: 10.4,
    headSize: 11.4,
  });

  codePanel(s, 34, 458, 832, 118, "Examples", [
    "SELECT @bal = Balance FROM dbo.Accounts WITH (UPDLOCK, HOLDLOCK) WHERE AccountID = 1;",
    "SELECT OrderID FROM dbo.Queue WITH (READPAST, ROWLOCK, UPDLOCK) WHERE Status = 'New';",
    "SELECT * FROM dbo.Orders WITH (NOLOCK) WHERE ...;   -- dirty reads possible — avoid for decisions",
    "SELECT * FROM dbo.Orders WITH (NOWAIT);   -- fails immediately with error 1222 if blocked",
  ], { size: 10.6, lineH: 18, startY: 40 });

  s.sticky(100, 588, 700, 66, {
    fill: P.green,
    rot: -0.2,
    lines: [
      "Read-modify-write needs WITH (UPDLOCK, HOLDLOCK) or an atomic UPDATE — not a plain SELECT.",
      "NOLOCK is not a performance switch: it trades correctness for ignoring locks.",
    ],
    size: 11.2,
    lineH: 20,
  });

  return s.render();
}

function m6DeadlockCycle() {
  const s = new Sketch({
    w: 900,
    h: 640,
    title: "Deadlocks: cycle, wait-for graph and victim",
    subtitle: "A deadlock is a cycle of transactions each waiting for a lock held by the next",
    seed: 6601,
  });

  s.box(60, 96, 250, 96, {
    fill: P.blue,
    label: "Transaction T1",
    sub: "holds lock on row A",
    labelY: 134,
    subY: 156,
    size: 13.4,
    subSize: 10.2,
    r: 12,
    sw: 2.2,
    hatch: true,
  });
  s.box(590, 96, 250, 96, {
    fill: P.pink,
    label: "Transaction T2",
    sub: "holds lock on row B",
    labelY: 134,
    subY: 156,
    size: 13.4,
    subSize: 10.2,
    r: 12,
    sw: 2.2,
    hatch: true,
  });
  s.arrow(310, 126, 590, 126, { sw: 2.2, curve: 0.06, color: P.orange, label: "waits for row B (held by T2)", labelX: 450, labelY: 116, labelSize: 11.4 });
  s.arrow(590, 172, 310, 172, { sw: 2.2, curve: 0.06, color: P.orange, label: "waits for row A (held by T1)", labelX: 450, labelY: 206, labelSize: 11.4 });

  card(s, 34, 226, 400, 164, {
    fill: P.blue,
    title: "Wait-for graph",
    lines: [
      "nodes = transactions; edge T1 → T2 if T1 waits on T2",
      "a cycle in the graph = deadlock",
      "SQL Server checks for cycles when a wait starts",
      "the lock monitor also runs periodic checks",
    ],
    titleSize: 15.2,
    lineSize: 10.3,
    lineH: 21,
    titleY: 256,
    lineStartY: 284,
    align: "start",
  });
  card(s, 466, 226, 400, 164, {
    fill: P.yellow,
    title: "Victim & deadlock priority",
    lines: [
      "one transaction is picked as the deadlock victim",
      "the victim is rolled back with error 1205",
      "default: lowest rollback cost (often the lighter tran)",
      "SET DEADLOCK_PRIORITY LOW | NORMAL | HIGH | -10..10",
    ],
    titleSize: 15.2,
    lineSize: 10.3,
    lineH: 21,
    titleY: 256,
    lineStartY: 284,
    align: "start",
  });

  codePanel(s, 34, 404, 832, 122, "Typical two-transaction deadlock", [
    "T1: UPDATE dbo.Accounts SET Balance -= 10 WHERE AccountID = 1;   -- locks row 1",
    "T2: UPDATE dbo.Accounts SET Balance -= 10 WHERE AccountID = 2;   -- locks row 2",
    "T1: UPDATE dbo.Accounts SET Balance += 10 WHERE AccountID = 2;   -- waits for T2",
    "T2: UPDATE dbo.Accounts SET Balance += 10 WHERE AccountID = 1;   -- cycle → 1205",
  ], { size: 10.6, lineH: 18.4, startY: 40 });

  s.sticky(100, 538, 700, 72, {
    fill: P.slate,
    rot: -0.2,
    lines: [
      "Error 1205: 'Transaction was deadlocked ... and has been chosen as the deadlock victim.'",
      "Retry the victim; prevent with consistent row order and short transactions.",
    ],
    size: 11.2,
    lineH: 20,
  });

  return s.render();
}

function m6DeadlockDetect() {
  const s = new Sketch({
    w: 900,
    h: 600,
    title: "Deadlock detection, graphs and Extended Events",
    subtitle: "How to find which queries deadlocked and why",
    seed: 6611,
  });

  const cards = [
    { x: 34, fill: P.blue, title: "Detection", lines: ["cycle in the wait-for graph", "victim chosen → error 1205", "lock timeout 1222 is different", "priority: LOW / NORMAL / HIGH"] },
    { x: 319, fill: P.yellow, title: "Deadlock graph", lines: ["XML with two main lists:", "process-list = who & what SQL", "resource-list = lock + owners", "shows mode S/X/U + object"] },
    { x: 604, fill: P.green, title: "Extended Events", lines: ["system_health already captures", "event: xml_deadlock_report", "custom XE session → .xel file", "query .xel in SSMS or T-SQL"] },
  ];
  cards.forEach((c) => {
    card(s, c.x, 92, 262, 188, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 14.2,
      lineSize: 10.2,
      lineH: 21,
      titleY: 120,
      lineStartY: 148,
    });
  });

  codePanel(s, 34, 296, 832, 186, "Capture deadlocks with an XE session", [
    "CREATE EVENT SESSION Deadlocks ON SERVER",
    "  ADD EVENT sqlserver.xml_deadlock_report",
    "  ADD TARGET package0.event_file (SET filename = N'Deadlocks.xel')",
    "  WITH (MAX_DISPATCH_LATENCY = 5 SECONDS);",
    "ALTER EVENT SESSION Deadlocks ON SERVER STATE = START;",
    "-- read the graph",
    "SELECT CAST(event_data AS XML) AS DeadlockGraph",
    "FROM sys.fn_xe_file_target_read_file('Deadlocks*.xel', NULL, NULL, NULL);",
  ], { size: 10.5, lineH: 18, startY: 40 });

  s.sticky(100, 496, 700, 82, {
    fill: P.yellow,
    rot: -0.2,
    lines: [
      "system_health already collects xml_deadlock_report — inspect it before building a session.",
      "The deadlock graph shows both processes, their SQL, locks held / requested and the victim.",
      "Pair it with app retry logic (error 1205) and an index review for the hot queries.",
    ],
    size: 11.2,
    lineH: 20,
  });

  return s.render();
}

function m6DeadlockPrevent() {
  const s = new Sketch({
    w: 900,
    h: 632,
    title: "Deadlock prevention: order, duration and indexes",
    subtitle: "Break the hold-and-wait cycle — prevention beats retrying",
    seed: 6621,
  });

  const cards = [
    { x: 34, y: 92, fill: P.blue, title: "Consistent access order", lines: ["always touch tables / rows in the same order", "e.g. Accounts: lower AccountID first", "no cycle possible if the order is global", "apply in procs, batches and ORM code"] },
    { x: 466, y: 92, fill: P.green, title: "Reduce transaction duration", lines: ["commit as soon as the work is done", "don't wait for user input inside a tran", "no app / network calls while holding locks", "smaller transactions = smaller collision window"] },
    { x: 34, y: 240, fill: P.yellow, title: "Index-related deadlocks", lines: ["missing index → scans lock more rows/pages", "two scans + updates can deadlock on keys", "fix indexes and keep statistics fresh", "key lookup deadlocks → add a covering index"] },
    { x: 466, y: 240, fill: P.pink, title: "Lower lock footprint", lines: ["avoid escalating to table locks (batch size)", "keep isolation as low as correctness allows", "RCSI/SNAPSHOT removes reader-writer conflicts", "READPAST + UPDLOCK for queue patterns"] },
  ];
  cards.forEach((c) => {
    card(s, c.x, c.y, 400, 136, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 15,
      lineSize: 10.4,
      lineH: 21,
      titleY: c.y + 30,
      lineStartY: c.y + 58,
      align: "start",
    });
  });

  codePanel(s, 34, 392, 832, 140, "Consistent order example (same order in every proc)", [
    "-- debit / credit in AccountID order — no cycle possible",
    "BEGIN TRAN;",
    "  UPDATE dbo.Accounts SET Balance -= 100 WHERE AccountID = 1;",
    "  UPDATE dbo.Accounts SET Balance += 100 WHERE AccountID = 2;",
    "COMMIT;",
    "-- if (fromID > toID) swap the IDs before running the two UPDATEs",
  ], { size: 10.7, lineH: 18, startY: 40 });

  s.sticky(100, 544, 700, 66, {
    fill: P.slate,
    rot: -0.2,
    lines: [
      "Prevention checklist: same order, short transactions, right indexes, low isolation, small batches.",
      "Retry logic is still required — deadlocks can never be reduced to zero.",
    ],
    size: 11.2,
    lineH: 20,
  });

  return s.render();
}

function m6DeadlockRetry() {
  const s = new Sketch({
    w: 900,
    h: 712,
    title: "Application-level deadlock retry strategy",
    subtitle: "Error 1205 rolls the victim back — make the operation safe to retry",
    seed: 6631,
  });

  const steps = [
    { x: 34, fill: P.blue, label: "1. Begin tran work", sub: "idempotent unit of work" },
    { x: 248, fill: P.yellow, label: "2. Error 1205?", sub: "deadlock victim?" },
    { x: 462, fill: P.green, label: "3. Roll back + wait", sub: "backoff with jitter" },
    { x: 676, fill: P.pink, label: "4. Retry limit", sub: "log / alert and stop" },
  ];
  steps.forEach((b, i) => {
    s.box(b.x, 92, 190, 66, {
      fill: b.fill,
      label: b.label,
      sub: b.sub,
      labelY: 120,
      subY: 141,
      size: 11.8,
      subSize: 9.3,
      r: 10,
      sw: 2,
      hatch: true,
    });
    if (i < steps.length - 1) s.arrow(b.x + 190, 125, steps[i + 1].x, 125, { sw: 2, curve: 0.04, color: P.orange });
  });
  s.arrow(557, 160, 129, 160, {
    sw: 2,
    curve: -0.14,
    color: P.orange,
    dashed: true,
    label: "retry (max N) - jittered backoff",
    labelX: 343,
    labelY: 240,
    labelSize: 11,
  });

  card(s, 34, 250, 400, 132, {
    fill: P.green,
    title: "Retry rules",
    lines: [
      "retry only error 1205 (deadlock victim)",
      "the victim's transaction already rolled back",
      "wait random 50–500 ms + exponential backoff",
      "cap attempts (3–5) and log the final failure",
    ],
    titleSize: 14.8,
    lineSize: 10.3,
    lineH: 20,
    titleY: 278,
    lineStartY: 304,
    align: "start",
  });
  card(s, 466, 250, 400, 132, {
    fill: P.yellow,
    title: "Make it idempotent",
    lines: [
      "guard against double insert: unique key / MERGE",
      "use a client request ID or natural key",
      "check committed state before recreating work",
      "don't retry work inside a CATCH that consumed it",
    ],
    titleSize: 14.8,
    lineSize: 10.3,
    lineH: 20,
    titleY: 278,
    lineStartY: 304,
    align: "start",
  });

  codePanel(s, 34, 394, 832, 222, "Retry loop sketch (T-SQL; apps use a retry policy)", [
    "DECLARE @try INT = 0, @max INT = 5;",
    "WHILE 1 = 1",
    "BEGIN",
    "  BEGIN TRY",
    "    EXEC dbo.usp_Transfer @From = 1, @To = 2, @Amt = 100;   -- idempotent",
    "    BREAK;",
    "  END TRY",
    "  BEGIN CATCH",
    "    IF ERROR_NUMBER() <> 1205 OR @try >= @max THROW;",
    "    SET @try += 1;",
    "    WAITFOR DELAY '00:00:00.100';   -- use random backoff in real code",
    "  END CATCH",
    "END;",
  ], { size: 10.3, lineH: 14.4, startY: 40 });

  s.sticky(100, 628, 700, 64, {
    fill: P.slate,
    rot: -0.2,
    lines: [
      "Only 1205 is safe to retry — the transaction was rolled back for you.",
      "Everything else (constraint errors, timeouts) needs its own handling.",
    ],
    size: 11.2,
    lineH: 20,
  });

  return s.render();
}

module.exports = {
  m6LockModes,
  m6LockGranularity,
  m6LockCompat,
  m6LockHints,
  m6DeadlockCycle,
  m6DeadlockDetect,
  m6DeadlockPrevent,
  m6DeadlockRetry,
};
