// Module 6 diagrams — Row Versioning (6.7) and Distributed Transactions (6.8).

const { Sketch, P, MUTED, card, label, codePanel, sketchTable } = require("../module3/shared.cjs");

function m6VersionStore() {
  const s = new Sketch({
    w: 900,
    h: 660,
    title: "Row versions: where they live and who reads them",
    subtitle: "When a row is updated, the old committed version is copied to the version store",
    seed: 6701,
  });

  // Top flow: current row -> old version copied to version store -> reader reads version.
  s.box(34, 92, 240, 92, {
    fill: P.blue,
    lines: ["Table row (current)", "OrderID 42 · Total 120", "RowVer = 0x…B2 (new)"],
    lineH: 20,
    size: 12.2,
  });
  s.box(330, 92, 250, 92, {
    fill: P.yellow,
    lines: ["Version record in tempdb", "OrderID 42 · Total 100", "TranSeq + pointer to RowVer"],
    lineH: 20,
    size: 12.2,
  });
  s.box(626, 92, 240, 92, {
    fill: P.green,
    lines: ["Snapshot / RCSI reader", "reads Total = 100", "never waits for the writer"],
    lineH: 20,
    size: 12.2,
  });
  s.arrow(274, 138, 330, 138, { sw: 2, curve: 0.04, color: P.orange });
  s.arrow(580, 138, 626, 138, { sw: 2, curve: 0.04, color: P.orange });
  label(s, 302, 122, "copy", { size: 10.4 });
  label(s, 603, 122, "read", { size: 10.4 });

  card(s, 34, 204, 400, 178, {
    fill: P.blue,
    title: "What creates row versions",
    lines: [
      "SNAPSHOT isolation and RCSI readers",
      "online index rebuild / create index",
      "AFTER triggers (inserted / deleted rows)",
      "MARS sessions and some DBCC operations",
    ],
    titleSize: 15,
    lineSize: 10.6,
    lineH: 22,
    titleY: 234,
    lineStartY: 262,
    align: "start",
  });
  card(s, 466, 204, 400, 178, {
    fill: P.yellow,
    title: "tempdb store vs PVS (ADR)",
    lines: [
      "tempdb version store: transient, cleared on restart",
      "PVS = Persistent Version Store in the user database",
      "PVS is part of Accelerated Database Recovery (ADR)",
      "PVS survives restart and speeds up rollback / recovery",
    ],
    titleSize: 15,
    lineSize: 10.4,
    lineH: 22,
    titleY: 234,
    lineStartY: 262,
    align: "start",
  });

  codePanel(s, 34, 398, 832, 166, "Check version store usage", [
    "SELECT * FROM sys.dm_tran_version_store_space_usage;   -- tempdb MB by database",
    "SELECT COUNT(*) AS version_rows, SUM(record_length_first_part_in_bytes) AS bytes",
    "FROM sys.dm_tran_version_store;                        -- detail (can be large)",
    "SELECT * FROM sys.dm_tran_top_version_generators;      -- biggest version generators",
    "-- ADR / PVS: SELECT * FROM sys.dm_tran_persistent_version_store_stats;  (2019+)",
    "-- enable versioning: ALTER DATABASE Sales SET READ_COMMITTED_SNAPSHOT ON;",
  ], { size: 10.3, lineH: 18, startY: 40 });

  s.sticky(100, 580, 700, 66, {
    fill: P.slate,
    rot: -0.2,
    lines: [
      "Version records live in tempdb by default — not in the user table or its indexes.",
      "PVS (ADR) keeps versions in the user database so recovery / rollback is faster.",
    ],
    size: 11.2,
    lineH: 20,
  });

  return s.render();
}

function m6VersionGrowth() {
  const s = new Sketch({
    w: 900,
    h: 650,
    title: "Version store growth and cleanup",
    subtitle: "Old versions are deleted only when no open transaction can still need them",
    seed: 6711,
  });

  // Timeline boxes.
  s.box(34, 92, 240, 78, {
    fill: P.pink,
    label: "Long-running transaction",
    sub: "opened at 09:00, still open",
    labelY: 120,
    subY: 142,
    size: 13.2,
    subSize: 9.8,
    align: "center",
  });
  s.box(330, 92, 250, 78, {
    fill: P.yellow,
    label: "Old versions kept alive",
    sub: "needed by that 09:00 snapshot",
    labelY: 120,
    subY: 142,
    size: 13.2,
    subSize: 9.8,
    align: "center",
  });
  s.box(626, 92, 240, 78, {
    fill: P.red,
    label: "tempdb keeps growing",
    sub: "cleanup thread cannot reclaim",
    labelY: 120,
    subY: 142,
    size: 13.2,
    subSize: 9.8,
    align: "center",
  });
  s.arrow(274, 132, 330, 132, { sw: 2, curve: 0.04, color: P.orange });
  s.arrow(580, 132, 626, 132, { sw: 2, curve: 0.04, color: P.orange });

  // Cleanup flow strip.
  const steps = [
    { x: 34, fill: P.green, label: "1. Version created", sub: "on UPDATE / DELETE" },
    { x: 248, fill: P.blue, label: "2. Still needed?", sub: "any tran can see it" },
    { x: 462, fill: P.yellow, label: "3. Cleanup thread", sub: "removes old records" },
    { x: 676, fill: P.slate, label: "4. Space reused", sub: "tempdb free space" },
  ];
  steps.forEach((b, i) => {
    s.box(b.x, 190, 190, 64, {
      fill: b.fill,
      label: b.label,
      sub: b.sub,
      labelY: 217,
      subY: 238,
      size: 11.6,
      subSize: 9.2,
      align: "center",
      r: 10,
      sw: 2,
    });
    if (i < steps.length - 1) s.arrow(b.x + 190, 222, steps[i + 1].x, 222, { sw: 2, curve: 0.04, color: P.orange });
  });

  card(s, 34, 274, 400, 168, {
    fill: P.pink,
    title: "What makes it grow",
    lines: [
      "long-running SNAPSHOT / RCSI transactions",
      "open explicit transactions that never commit",
      "heavy update workload + active readers",
      "triggers, online index rebuilds, MARS",
      "forgotten transactions from idle sessions",
    ],
    titleSize: 15,
    lineSize: 10.5,
    lineH: 21,
    titleY: 304,
    lineStartY: 332,
    align: "start",
  });
  card(s, 466, 274, 400, 168, {
    fill: P.green,
    title: "How to keep it healthy",
    lines: [
      "keep transactions short — commit quickly",
      "kill / fix idle open transactions",
      "size tempdb with room for version store",
      "check dm_tran_top_version_generators",
      "watch PVS too when ADR is enabled",
    ],
    titleSize: 15,
    lineSize: 10.5,
    lineH: 21,
    titleY: 304,
    lineStartY: 332,
    align: "start",
  });

  codePanel(s, 34, 458, 832, 112, "Find the transaction holding cleanup back", [
    "SELECT transaction_id, transaction_begin_time, session_id, transaction_type",
    "FROM sys.dm_tran_active_transactions ORDER BY transaction_begin_time;",
    "SELECT * FROM sys.dm_tran_active_snapshot_database_transactions;  -- snapshot holders",
    "SELECT * FROM sys.dm_tran_version_store_space_usage;             -- MB per DB",
  ], { size: 10.4, lineH: 18, startY: 40 });

  s.sticky(100, 582, 700, 62, {
    fill: P.yellow,
    rot: -0.2,
    lines: [
      "A single long-open transaction can pin millions of versions — tempdb growth is usually a symptom.",
      "Version cleanup is automatic; you never delete version records by hand.",
    ],
    size: 11.2,
    lineH: 20,
  });

  return s.render();
}

function m6OptimisticRowVer() {
  const s = new Sketch({
    w: 900,
    h: 690,
    title: "Optimistic concurrency: ROWVERSION + snapshot checks",
    subtitle: "No locks held between read and write — detect the conflict when saving",
    seed: 6721,
  });

  const steps = [
    { x: 34, fill: P.blue, label: "1. User A reads row", sub: "RowVer = 0x…A1, Total 100" },
    { x: 248, fill: P.yellow, label: "2. User B updates", sub: "commits Total 150, RowVer 0x…B2" },
    { x: 462, fill: P.pink, label: "3. User A saves", sub: "WHERE RowVer = 0x…A1 → 0 rows" },
    { x: 676, fill: P.green, label: "4. Reload / retry", sub: "show latest, let user decide" },
  ];
  steps.forEach((b, i) => {
    s.box(b.x, 92, 190, 72, {
      fill: b.fill,
      label: b.label,
      sub: b.sub,
      labelY: 121,
      subY: 143,
      size: 11.7,
      subSize: 9.1,
      align: "center",
      r: 10,
      sw: 2,
    });
    if (i < steps.length - 1) s.arrow(b.x + 190, 128, steps[i + 1].x, 128, { sw: 2, curve: 0.04, color: P.orange });
  });

  codePanel(s, 34, 182, 832, 182, "Optimistic update with ROWVERSION", [
    "CREATE TABLE dbo.Orders (",
    "  OrderID INT PRIMARY KEY, Total DECIMAL(12,2), Notes NVARCHAR(200),",
    "  RowVer ROWVERSION NOT NULL          -- 8-byte binary, auto-updated on every change",
    ");",
    "-- 1) app reads and keeps @rv = RowVer",
    "UPDATE dbo.Orders SET Total = @newTotal, Notes = @notes",
    "WHERE OrderID = @id AND RowVer = @rv;   -- 2) only succeeds if nobody changed it",
    "IF @@ROWCOUNT = 0 THROW 50020, 'Row changed by another user — reload and retry.', 1;",
    "SELECT OrderID, Total, Notes, RowVer FROM dbo.Orders WHERE OrderID = @id;  -- reload",
  ], { size: 10.1, lineH: 16.2, startY: 40 });

  card(s, 34, 378, 400, 168, {
    fill: P.blue,
    title: "ROWVERSION facts",
    lines: [
      "8 bytes, binary(8); changes on every UPDATE",
      "cannot be set explicitly; auto-generated",
      "unique within the database, not a good PK",
      "timestamp is a deprecated alias for rowversion",
      "cheap concurrency token for ORMs / ETags",
    ],
    titleSize: 15,
    lineSize: 10.4,
    lineH: 21,
    titleY: 408,
    lineStartY: 436,
    align: "start",
  });
  card(s, 466, 378, 400, 168, {
    fill: P.yellow,
    title: "Other optimistic checks",
    lines: [
      "SNAPSHOT isolation: conflict raises error 3960",
      "compare old values in WHERE (all columns)",
      "compare a business version / UpdatedAt column",
      "application-level CheckConcurrency + retry",
      "better than locking when conflicts are rare",
    ],
    titleSize: 15,
    lineSize: 10.4,
    lineH: 21,
    titleY: 408,
    lineStartY: 436,
    align: "start",
  });

  s.sticky(100, 560, 700, 90, {
    fill: P.green,
    rot: -0.2,
    lines: [
      "ROWVERSION detects the conflict at write time; the app reloads or merges instead of blocking readers.",
      "SNAPSHOT gives a consistent read view and fails a conflicting write with error 3960 — also retryable.",
      "Optimistic is great for low-conflict web apps; use pessimistic locks when conflicts are frequent.",
    ],
    size: 11.2,
    lineH: 20,
  });

  return s.render();
}

function m6LocalDistributed() {
  const s = new Sketch({
    w: 900,
    h: 650,
    title: "Local vs distributed transactions",
    subtitle: "One resource manager is simple; multiple resource managers need a coordinator",
    seed: 6801,
  });

  // Left local panel.
  s.dashedBox(34, 92, 400, 222, { fill: P.green, label: "LOCAL TRANSACTION" , labelSize: 13, labelX: 56, labelY: 122, hatch: true });
  s.box(58, 140, 150, 60, { fill: P.white, label: "App", sub: "one session", labelY: 166, subY: 185, size: 12.4, subSize: 9.4 });
  s.box(260, 140, 150, 60, { fill: P.blue, label: "SQL Server", sub: "one database", labelY: 166, subY: 185, size: 12.4, subSize: 9.4 });
  s.arrow(208, 170, 260, 170, { sw: 2, curve: 0.03, color: P.orange });
  card(s, 52, 222, 364, 76, {
    fill: P.white,
    title: "BEGIN TRAN … COMMIT / ROLLBACK",
    lines: ["single resource manager · one atomic unit", "no DTC, no prepared state, fast"],
    titleSize: 12.4,
    lineSize: 9.8,
    lineH: 20,
    titleY: 246,
    lineStartY: 268,
    align: "start",
  });

  // Right distributed panel.
  s.dashedBox(466, 92, 400, 222, { fill: P.yellow, label: "DISTRIBUTED TRANSACTION", labelSize: 13, labelX: 488, labelY: 122, hatch: true });
  s.box(484, 142, 118, 64, { fill: P.pink, label: "MSDTC", sub: "coordinator", labelY: 168, subY: 188, size: 12.6, subSize: 9.4 });
  s.box(690, 130, 156, 42, { fill: P.blue, label: "SQL A · RM 1", labelY: 156, size: 12.2 });
  s.box(690, 180, 156, 42, { fill: P.blue, label: "SQL B · RM 2", labelY: 206, size: 12.2 });
  s.box(690, 230, 156, 42, { fill: P.green, label: "other RMs (queue, …)", labelY: 256, size: 10.6 });
  s.arrow(602, 162, 690, 151, { sw: 1.9, curve: 0.03, color: P.orange });
  s.arrow(602, 174, 690, 201, { sw: 1.9, curve: -0.03, color: P.orange });
  s.arrow(602, 188, 690, 251, { sw: 1.9, curve: -0.05, color: P.orange });
  label(s, 543, 226, "prepare · vote · commit", { size: 9.4 });
  label(s, 688, 298, "two-phase commit keeps all RMs consistent", { size: 9.6 });

  card(s, 34, 332, 400, 160, {
    fill: P.blue,
    title: "Cross-database: same instance",
    lines: [
      "one SQL Server instance, several databases",
      "still ONE resource manager → local transaction",
      "BEGIN TRAN; INSERT db1…; INSERT db2…; COMMIT;",
      "no MSDTC needed; rollback covers both DBs",
    ],
    titleSize: 14.8,
    lineSize: 10.4,
    lineH: 21,
    titleY: 362,
    lineStartY: 390,
    align: "start",
  });
  card(s, 466, 332, 400, 160, {
    fill: P.pink,
    title: "Cross-instance / cross-platform",
    lines: [
      "linked servers, remote procs, multiple instances",
      "multiple resource managers → need MSDTC",
      "BEGIN DISTRIBUTED TRANSACTION (or auto-promote)",
      "PaaS limits: check platform support for DTC",
    ],
    titleSize: 14.8,
    lineSize: 10.4,
    lineH: 21,
    titleY: 362,
    lineStartY: 390,
    align: "start",
  });

  s.sticky(100, 512, 700, 96, {
    fill: P.slate,
    rot: -0.2,
    lines: [
      "Same SQL Server instance across databases = local transaction; still one transaction log and one commit.",
      "Different instances / resource managers = distributed transaction coordinated by MSDTC with two-phase commit.",
      "Distributed transactions add latency, locking and failure modes — prefer redesigning into smaller local units when you can.",
    ],
    size: 11.2,
    lineH: 20,
  });

  return s.render();
}

function m6Msdtc() {
  const s = new Sketch({
    w: 900,
    h: 660,
    title: "MSDTC and transaction coordination",
    subtitle: "One coordinator collects votes and makes the all-or-nothing decision",
    seed: 6811,
  });

  // Architecture diagram.
  s.box(34, 92, 190, 92, {
    fill: P.blue,
    lines: ["Application", "enlists in transaction", "calls SQL A and SQL B"],
    lineH: 20,
    size: 12,
  });
  s.box(280, 86, 200, 104, {
    fill: P.yellow,
    lines: ["MSDTC coordinator", "assigns transaction ID", "drives prepare/commit", "keeps durable log"],
    lineH: 20,
    size: 12,
  });
  s.box(600, 92, 128, 92, { fill: P.green, label: "SQL A", sub: "RM 1", labelY: 127, subY: 151, size: 13.5, subSize: 10 });
  s.box(748, 92, 128, 92, { fill: P.pink, label: "SQL B", sub: "RM 2", labelY: 127, subY: 151, size: 13.5, subSize: 10 });

  s.arrow(224, 124, 280, 124, { sw: 2, curve: 0.02, color: P.orange, label: "begin", labelX: 252, labelY: 114, labelSize: 10 });
  s.arrow(480, 116, 600, 116, { sw: 2, curve: 0.04, color: P.orange, both: true, label: "prepare / commit", labelX: 540, labelY: 104, labelSize: 9.4 });
  s.arrow(480, 158, 748, 158, { sw: 2, curve: 0.03, color: P.orange, both: true });
  label(s, 688, 206, "prepare / commit ↔ each RM", { size: 10 });

  card(s, 34, 222, 400, 152, {
    fill: P.blue,
    title: "How SQL Server joins a DTC transaction",
    lines: [
      "BEGIN DISTRIBUTED TRANSACTION on an instance",
      "or remote proc / linked-server call auto-promotes",
      "enable 'remote proc transaction promotion' if needed",
      "each RM enlists and obeys the coordinator",
    ],
    titleSize: 14.4,
    lineSize: 10.1,
    lineH: 20,
    titleY: 250,
    lineStartY: 276,
    align: "start",
  });
  card(s, 466, 222, 400, 152, {
    fill: P.yellow,
    title: "Operational checklist",
    lines: [
      "MSDTC service running (Windows / cluster)",
      "firewall + RPC ports open between hosts",
      "linked-server security & RPC settings correct",
      "monitor MSDTC logs, long-running / in-doubt trans",
    ],
    titleSize: 14.4,
    lineSize: 10.1,
    lineH: 20,
    titleY: 250,
    lineStartY: 276,
    align: "start",
  });

  codePanel(s, 34, 388, 832, 174, "Distributed transaction sketch", [
    "BEGIN DISTRIBUTED TRANSACTION;",
    "  UPDATE dbo.Accounts SET Balance -= 100 WHERE AccountID = 1;        -- local instance",
    "  UPDATE [LINKED_SRV].Sales.dbo.Accounts                              -- remote instance",
    "    SET Balance += 100 WHERE AccountID = 2;",
    "COMMIT TRANSACTION;    -- MSDTC coordinates prepare + commit across both RMs",
    "-- If the remote call is inside a normal BEGIN TRAN and promotion is ON,",
    "-- SQL Server escalates the local transaction to a DTC transaction automatically.",
  ], { size: 10.2, lineH: 17.4, startY: 40 });

  s.sticky(100, 580, 700, 66, {
    fill: P.slate,
    rot: -0.2,
    lines: [
      "MSDTC is the transaction manager; SQL Server is a resource manager that enlists with it.",
      "If the coordinator or network fails mid-commit, RMs can be left in-doubt until recovery resolves them.",
    ],
    size: 11.2,
    lineH: 20,
  });

  return s.render();
}

function m6TwoPhaseCommit() {
  const s = new Sketch({
    w: 900,
    h: 655,
    title: "Two-phase commit: prepare, then commit",
    subtitle: "Why every resource manager must vote before ANY of them commits",
    seed: 6821,
  });

  // Phase 1 band.
  s.dashedBox(34, 92, 832, 116, { fill: P.yellow, label: "PHASE 1 · PREPARE (vote)", labelSize: 12.4, labelX: 56, labelY: 120, hatch: true });
  s.box(58, 132, 150, 58, { fill: P.blue, label: "Coordinator", sub: "MSDTC", labelY: 156, subY: 175, size: 12.2, subSize: 9.4 });
  s.box(300, 132, 230, 58, { fill: P.green, label: "SQL A · SQL B RMs", sub: "flush log + hold locks · vote READY", labelY: 156, subY: 175, size: 12.2, subSize: 9 });
  s.box(628, 132, 220, 58, { fill: P.pink, label: "If anyone votes NO / fails", sub: "coordinator decides ROLLBACK", labelY: 156, subY: 175, size: 12.2, subSize: 9 });
  s.arrow(208, 161, 300, 161, { sw: 2, curve: 0.03, color: P.orange, label: "prepare", labelX: 254, labelY: 151, labelSize: 9.6 });
  s.arrow(530, 161, 628, 161, { sw: 2, curve: 0.03, color: P.orange, label: "vote", labelX: 579, labelY: 151, labelSize: 9.6 });

  // Phase 2 band.
  s.dashedBox(34, 220, 832, 116, { fill: P.green, label: "PHASE 2 · COMMIT (decision)", labelSize: 12.4, labelX: 56, labelY: 248, hatch: true });
  s.box(58, 260, 150, 58, { fill: P.blue, label: "All voted READY", sub: "log COMMIT decision", labelY: 284, subY: 303, size: 12.2, subSize: 9.4 });
  s.box(300, 260, 230, 58, { fill: P.yellow, label: "Send COMMIT to every RM", sub: "each RM commits its local tran", labelY: 284, subY: 303, size: 12.2, subSize: 9 });
  s.box(628, 260, 220, 58, { fill: P.blue, label: "Ack → done", sub: "release locks, forget transaction", labelY: 284, subY: 303, size: 12.2, subSize: 9 });
  s.arrow(208, 289, 300, 289, { sw: 2, curve: 0.03, color: P.orange });
  s.arrow(530, 289, 628, 289, { sw: 2, curve: 0.03, color: P.orange });

  card(s, 34, 350, 400, 148, {
    fill: P.blue,
    title: "Why two phases?",
    lines: [
      "one RM cannot commit alone — others might fail",
      "prepared state = committed if coordinator says so",
      "locks stay held while prepared (blocking!)",
      "decision must be durable before replying",
    ],
    titleSize: 14.6,
    lineSize: 10.3,
    lineH: 21,
    titleY: 378,
    lineStartY: 404,
    align: "start",
  });
  card(s, 466, 350, 400, 148, {
    fill: P.pink,
    title: "Failure modes & costs",
    lines: [
      "coordinator crash after prepare → in-doubt RMs",
      "RM crash → recovers from its log and asks MSDTC",
      "network partition → waits / blocks until resolved",
      "extra round trips and latencies for every write",
    ],
    titleSize: 14.6,
    lineSize: 10.3,
    lineH: 21,
    titleY: 378,
    lineStartY: 404,
    align: "start",
  });

  codePanel(s, 34, 510, 832, 84, "Remember", [
    "Local transaction: one RM, one commit — fast and simple.",
    "Two-phase commit: every RM is prepared before any commits; recovery reads the coordinator log.",
  ], { size: 11, lineH: 20, startY: 46 });

  s.sticky(100, 604, 700, 42, {
    fill: P.yellow,
    rot: -0.2,
    lines: ["Keep distributed transactions short and rare; each prepared RM holds locks until phase 2 finishes."],
    size: 11,
    lineH: 19,
  });

  return s.render();
}

module.exports = {
  m6VersionStore,
  m6VersionGrowth,
  m6OptimisticRowVer,
  m6LocalDistributed,
  m6Msdtc,
  m6TwoPhaseCommit,
};
