// Module 6 diagrams — Transaction Fundamentals (6.1) and ACID Properties (6.2).

const { Sketch, P, MUTED, card, label, codePanel, sketchTable } = require("../module3/shared.cjs");

function m6TxnLifecycle() {
  const s = new Sketch({
    w: 900,
    h: 590,
    title: "Transactions: all-or-nothing units of work",
    subtitle: "BEGIN TRANSACTION → statements → COMMIT (persist) or ROLLBACK (undo everything)",
    seed: 6101,
  });

  const steps = [
    { x: 34, fill: P.blue, label: "1. BEGIN TRAN", sub: "start an explicit transaction" },
    { x: 325, fill: P.yellow, label: "2. Statements", sub: "SELECT / INSERT / UPDATE / DELETE" },
    { x: 616, fill: P.green, label: "3. COMMIT", sub: "persist all changes" },
  ];
  steps.forEach((b, i) => {
    s.box(b.x, 96, 250, 66, {
      fill: b.fill,
      label: b.label,
      sub: b.sub,
      labelY: 125,
      subY: 146,
      size: 13.4,
      subSize: 9.8,
      r: 10,
      sw: 2,
      hatch: true,
    });
    if (i < steps.length - 1) s.arrow(b.x + 250, 129, steps[i + 1].x, 129, { sw: 2, curve: 0.04, color: P.orange });
  });
  s.arrow(450, 162, 450, 196, { sw: 2, curve: 0.04, color: P.redInk });
  s.box(325, 198, 250, 62, {
    fill: P.pink,
    label: "or ROLLBACK",
    sub: "undo every change since BEGIN",
    labelY: 225,
    subY: 246,
    size: 13.2,
    subSize: 9.8,
    r: 10,
    sw: 2,
    hatch: true,
  });
  s.put(592, 234, "on error / rule violation", { size: 10.4, anchor: "start", fill: P.redInk, weight: "700" });

  card(s, 34, 282, 400, 166, {
    fill: P.slate,
    title: "Why transactions?",
    lines: [
      "group many statements into one atomic unit",
      "either all changes persist or none do",
      "protect business invariants (e.g. total balance)",
      "locks / versions held until COMMIT or ROLLBACK",
    ],
    titleSize: 15.5,
    lineSize: 10.8,
    lineH: 22,
    titleY: 312,
    lineStartY: 340,
    align: "start",
  });
  card(s, 466, 282, 400, 166, {
    fill: P.blue,
    title: "Transaction boundaries",
    lines: [
      "start: BEGIN TRANSACTION (explicit)",
      "end: COMMIT or ROLLBACK",
      "never leave a transaction open across user think time",
      "keep it short — long transactions hold locks",
    ],
    titleSize: 15.5,
    lineSize: 10.8,
    lineH: 22,
    titleY: 312,
    lineStartY: 340,
    align: "start",
  });

  s.sticky(100, 472, 700, 78, {
    fill: P.yellow,
    rot: -0.2,
    lines: [
      "Autocommit is the default: each statement is its own transaction (implicitly committed).",
      "Explicit: BEGIN TRAN ... COMMIT / ROLLBACK. Implicit: SET IMPLICIT_TRANSACTIONS ON opens one for you.",
    ],
    size: 11.3,
    lineH: 21,
  });

  return s.render();
}

function m6TxnModes() {
  const s = new Sketch({
    w: 900,
    h: 595,
    title: "Autocommit, explicit and implicit transactions",
    subtitle: "Three ways SQL Server starts and ends a transaction",
    seed: 6111,
  });

  const cards = [
    {
      x: 34,
      fill: P.blue,
      title: "Autocommit",
      lines: ["default SQL Server mode", "each statement = one transaction", "auto COMMIT on success", "auto ROLLBACK on error"],
    },
    {
      x: 319,
      fill: P.green,
      title: "Explicit",
      lines: ["BEGIN TRAN ... COMMIT / ROLLBACK", "you choose the boundaries", "locks held until you end it", "best for multi-step logic"],
    },
    {
      x: 604,
      fill: P.yellow,
      title: "Implicit",
      lines: ["SET IMPLICIT_TRANSACTIONS ON", "statement starts a tran for you", "you must still COMMIT / ROLLBACK", "next statement starts a new one"],
    },
  ];
  cards.forEach((c) => {
    card(s, c.x, 92, 262, 196, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 15.6,
      lineSize: 10.9,
      lineH: 22,
      titleY: 124,
      lineStartY: 154,
    });
  });

  codePanel(s, 34, 304, 832, 158, "Autocommit vs explicit", [
    "UPDATE dbo.Accounts SET Balance -= 100 WHERE AccountID = 1;  -- autocommit: one statement",
    "BEGIN TRANSACTION;",
    "  UPDATE dbo.Accounts SET Balance -= 100 WHERE AccountID = 1;",
    "  UPDATE dbo.Accounts SET Balance += 100 WHERE AccountID = 2;",
    "COMMIT TRANSACTION;   -- both updates commit together or neither does",
  ], { size: 11, lineH: 20, startY: 46 });

  s.sticky(100, 480, 700, 78, {
    fill: P.slate,
    rot: -0.2,
    lines: [
      "Implicit mode (SET IMPLICIT_TRANSACTIONS ON) opens a transaction before many statements.",
      "You still must COMMIT / ROLLBACK; check @@TRANCOUNT and switch implicit mode back OFF.",
    ],
    size: 11.3,
    lineH: 21,
  });

  return s.render();
}

function m6SaveNested() {
  const s = new Sketch({
    w: 900,
    h: 590,
    title: "Nested transactions, SAVE TRANSACTION and @@TRANCOUNT",
    subtitle: "Nested BEGIN TRAN only increments @@TRANCOUNT — the real commit happens once, at @@TRANCOUNT = 0",
    seed: 6121,
  });

  codePanel(s, 34, 92, 832, 190, "Savepoints and nesting", [
    "BEGIN TRANSACTION;               -- @@TRANCOUNT = 1",
    "  INSERT INTO dbo.Orders ...;",
    "  SAVE TRANSACTION sp1;          -- create a savepoint named sp1",
    "  UPDATE dbo.Accounts ...;       -- suppose this step fails",
    "  ROLLBACK TRANSACTION sp1;      -- undo only work done after sp1",
    "COMMIT TRANSACTION;              -- persists what remains; @@TRANCOUNT = 0",
    "BEGIN TRAN outer; BEGIN TRAN inner;   -- @@TRANCOUNT = 2 (same transaction!)",
  ], { size: 10.9, lineH: 18.6, startY: 42 });

  card(s, 34, 296, 400, 150, {
    fill: P.blue,
    title: "Nested transactions",
    lines: [
      "each BEGIN TRAN increments @@TRANCOUNT",
      "inner COMMIT only decrements the counter",
      "only the outermost COMMIT persists work",
      "ROLLBACK without a savepoint undoes ALL",
    ],
    titleSize: 15.5,
    lineSize: 10.8,
    lineH: 22,
    titleY: 326,
    lineStartY: 354,
    align: "start",
  });
  card(s, 466, 296, 400, 150, {
    fill: P.green,
    title: "SAVE TRANSACTION and @@TRANCOUNT",
    lines: [
      "SAVE TRAN name creates a savepoint",
      "ROLLBACK TRAN name rolls back to it",
      "a savepoint does not change @@TRANCOUNT",
      "@@TRANCOUNT = count of open BEGIN TRAN",
    ],
    titleSize: 15.5,
    lineSize: 10.8,
    lineH: 22,
    titleY: 326,
    lineStartY: 354,
    align: "start",
  });

  s.sticky(100, 460, 700, 88, {
    fill: P.pink,
    rot: -0.2,
    lines: [
      "ROLLBACK without a savepoint undoes the whole transaction and resets @@TRANCOUNT to 0.",
      "ROLLBACK TRAN savepoint_name undoes only work after that savepoint.",
      "Check XACT_STATE(): -1 means a doomed transaction — only ROLLBACK succeeds.",
    ],
    size: 11.2,
    lineH: 20,
  });

  return s.render();
}

function m6XactScope() {
  const s = new Sketch({
    w: 900,
    h: 675,
    title: "XACT_STATE(), transaction scope and safe commit/rollback",
    subtitle: "Inside CATCH, XACT_STATE() tells you whether the transaction can still be committed",
    seed: 6131,
  });

  s.box(330, 94, 240, 48, {
    fill: P.yellow,
    hatch: true,
    r: 10,
    sw: 2,
    label: "CATCH block → read XACT_STATE()",
    labelY: 124,
    size: 11.6,
  });

  const cards = [
    { x: 34, fill: P.green, title: "XACT_STATE() = 1", lines: ["transaction active, committable", "COMMIT or ROLLBACK both allowed", "commit only if work is complete", "otherwise rollback + THROW"], dot: 164 },
    { x: 319, fill: P.pink, title: "XACT_STATE() = -1", lines: ["active but uncommittable (doomed)", "only ROLLBACK is permitted", "COMMIT raises error 3930", "rollback + log + THROW"], dot: 449 },
    { x: 604, fill: P.slate, title: "XACT_STATE() = 0", lines: ["no active transaction", "nothing to roll back", "log the error", "THROW if the caller must know"], dot: 734 },
  ];
  cards.forEach((c) => {
    s.arrow(c.dot, 142, c.dot, 190, { sw: 2, curve: 0.04, color: P.orange });
    card(s, c.x, 194, 262, 152, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 14.4,
      lineSize: 10.5,
      lineH: 21,
      titleY: 222,
      lineStartY: 250,
    });
  });

  codePanel(s, 34, 362, 832, 212, "Transaction-safe pattern (explicit transaction)", [
    "BEGIN TRY",
    "  BEGIN TRANSACTION;",
    "  UPDATE dbo.Accounts SET Balance -= 100 WHERE AccountID = 1;",
    "  UPDATE dbo.Accounts SET Balance += 100 WHERE AccountID = 2;",
    "  COMMIT TRANSACTION;",
    "END TRY",
    "BEGIN CATCH",
    "  IF XACT_STATE() = -1 ROLLBACK TRANSACTION;         -- doomed: must roll back",
    "  ELSE IF XACT_STATE() = 1 ROLLBACK TRANSACTION;     -- roll back unless sure",
    "  THROW;",
    "END CATCH;",
  ], { size: 10.7, lineH: 16, startY: 40 });

  s.sticky(100, 584, 700, 72, {
    fill: P.blue,
    rot: -0.2,
    lines: [
      "XACT_STATE() is only meaningful while a transaction is active (including inside CATCH).",
      "Test -1 first: a doomed transaction must roll back; when in doubt, roll back and THROW.",
    ],
    size: 11.2,
    lineH: 20,
  });

  return s.render();
}

function m6AcidCore() {
  const s = new Sketch({
    w: 900,
    h: 640,
    title: "ACID properties of a transaction",
    subtitle: "Four guarantees every committed transaction keeps — even across a crash",
    seed: 6201,
  });

  const props = [
    { x: 34, y: 92, fill: P.blue, title: "A — Atomicity", lines: ["all statements commit, or none do", "no partial transfer: debit + credit together", "enforced by the transaction log + undo"] },
    { x: 466, y: 92, fill: P.green, title: "C — Consistency", lines: ["moves the DB from one valid state to another", "constraints, keys and checks must hold", "DB constraints + application validation"] },
    { x: 34, y: 246, fill: P.yellow, title: "I — Isolation", lines: ["concurrent transactions don't corrupt each other", "controlled by isolation levels and locks/versions", "trade-off: strictness vs concurrency"] },
    { x: 466, y: 246, fill: P.pink, title: "D — Durability", lines: ["once COMMIT returns, changes survive a crash", "write-ahead log is flushed to disk on COMMIT", "recovery redoes committed work on restart"] },
  ];
  props.forEach((p) => {
    card(s, p.x, p.y, 400, 140, {
      fill: p.fill,
      title: p.title,
      lines: p.lines,
      titleSize: 16,
      lineSize: 10.9,
      lineH: 22,
      titleY: p.y + 30,
      lineStartY: p.y + 58,
      align: "start",
    });
  });

  codePanel(s, 34, 400, 832, 134, "Bank transfer — ACID in action", [
    "BEGIN TRANSACTION;",
    "  UPDATE dbo.Accounts SET Balance -= 100 WHERE AccountID = 1;  -- debit",
    "  UPDATE dbo.Accounts SET Balance += 100 WHERE AccountID = 2;  -- credit",
    "  INSERT INTO dbo.Transfers (FromID, ToID, Amount) VALUES (1, 2, 100);",
    "COMMIT TRANSACTION;   -- all three persist together, or none do",
  ], { size: 10.9, lineH: 19, startY: 44 });

  s.sticky(100, 546, 700, 64, {
    fill: P.slate,
    rot: -0.2,
    lines: [
      "ACID is the contract; the isolation level decides how strictly Isolation is enforced.",
      "Durability comes from the write-ahead transaction log flushed on COMMIT.",
    ],
    size: 11.2,
    lineH: 20,
  });

  return s.render();
}

function m6AcidBank() {
  const s = new Sketch({
    w: 900,
    h: 625,
    title: "Real-world ACID: bank transfer, crash and concurrency",
    subtitle: "What breaks without each property — and how SQL Server prevents it",
    seed: 6211,
  });

  sketchTable(s, {
    x: 34,
    y: 94,
    widths: [150, 300, 382],
    headH: 40,
    rowH: 58,
    headers: ["Property", "Failure without it", "How SQL Server prevents it"],
    rows: [
      ["Atomicity", ["Debit posts, credit fails", "money disappears"], "Transaction log records everything; ROLLBACK undoes the debit"],
      ["Consistency", ["Transfer breaks a rule or", "leaves negative balances"], "Constraints, keys, checks; invalid data rolls back"],
      ["Isolation", ["Two transfers read stale data", "→ lost update / wrong balance"], "Locks or row versions per isolation level"],
      ["Durability", ["Power fails after COMMIT", "→ committed data is lost"], "Write-ahead log flushed to disk; redo on restart"],
    ],
    rowFills: [P.white, P.slate],
    rowSize: 10.6,
    headSize: 11.8,
  });

  card(s, 34, 374, 400, 128, {
    fill: P.blue,
    title: "Classic example: transfer 100",
    lines: [
      "Asha → Ravi: debit 100 + credit 100",
      "both updates inside one transaction",
      "business rule: total balance is unchanged",
    ],
    titleSize: 15,
    lineSize: 10.8,
    lineH: 22,
    titleY: 402,
    lineStartY: 430,
    align: "start",
  });
  card(s, 466, 374, 400, 128, {
    fill: P.yellow,
    title: "Failure drill",
    lines: [
      "crash before COMMIT → log undo (atomicity)",
      "crash after COMMIT → redo (durability)",
      "concurrent transfer sees old or new state (isolation)",
    ],
    titleSize: 15,
    lineSize: 10.3,
    lineH: 22,
    titleY: 402,
    lineStartY: 430,
    align: "start",
  });

  s.sticky(100, 516, 700, 74, {
    fill: P.green,
    rot: -0.2,
    lines: [
      "ACID protects the business invariant: the sum of both balances never changes.",
      "Atomicity + Durability come from the transaction log; Isolation is tuned by isolation level.",
    ],
    size: 11.2,
    lineH: 20,
  });

  return s.render();
}

function m6AcidSql() {
  const s = new Sketch({
    w: 900,
    h: 640,
    title: "How SQL Server implements ACID",
    subtitle: "Transaction log, constraints, locking/versioning and recovery working together",
    seed: 6221,
  });

  const cards = [
    { x: 34, y: 92, fill: P.blue, title: "Atomicity", lines: ["every change logged with before/after image", "ROLLBACK undoes all uncommitted changes", "XACT_STATE() = -1 marks a doomed transaction", "SAVE TRANSACTION enables partial rollback"] },
    { x: 466, y: 92, fill: P.green, title: "Consistency", lines: ["constraints, FKs, CHECK, UNIQUE, NOT NULL", "triggers / application validation roll back bad data", "a transaction moves between valid states", "isolation levels never replace constraints"] },
    { x: 34, y: 250, fill: P.yellow, title: "Isolation", lines: ["locks (S / X / U / intent) or row versions", "isolation levels decide what others see", "RCSI / SNAPSHOT read committed versions", "trade-off: strictness vs concurrency"] },
    { x: 466, y: 250, fill: P.pink, title: "Durability", lines: ["write-ahead transaction log (WAL)", "COMMIT flushes log records to stable storage", "crash recovery: redo committed, undo uncommitted", "backups + log chain protect media failure"] },
  ];
  cards.forEach((c) => {
    card(s, c.x, c.y, 400, 142, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 15.5,
      lineSize: 10.6,
      lineH: 21,
      titleY: c.y + 30,
      lineStartY: c.y + 58,
      align: "start",
    });
  });

  codePanel(s, 34, 406, 832, 132, "See it in the log", [
    "-- every modification writes log records to the transaction log (.ldf)",
    "BEGIN TRAN; UPDATE dbo.Accounts SET Balance -= 100 WHERE AccountID = 1;",
    "-- COMMIT writes a commit log record and flushes it (durability)",
    "-- ROLLBACK writes compensating log records and undoes the changes",
    "-- log records are chained by LSN; recovery replays committed work (redo)",
  ], { size: 10.6, lineH: 18.4, startY: 40 });

  s.sticky(100, 550, 700, 72, {
    fill: P.slate,
    rot: -0.2,
    lines: [
      "The transaction log is the source of truth for rollback and crash recovery.",
      "Locks and row versions are the runtime machinery behind Isolation.",
    ],
    size: 11.2,
    lineH: 20,
  });

  return s.render();
}

module.exports = {
  m6TxnLifecycle,
  m6TxnModes,
  m6SaveNested,
  m6XactScope,
  m6AcidCore,
  m6AcidBank,
  m6AcidSql,
};
