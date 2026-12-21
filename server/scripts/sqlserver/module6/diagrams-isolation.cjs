// Module 6 diagrams — Isolation Levels (6.3) and Concurrency Problems (6.4).

const { Sketch, P, MUTED, card, label, codePanel, sketchTable } = require("../module3/shared.cjs");

function m6IsolationLadder() {
  const s = new Sketch({
    w: 900,
    h: 630,
    title: "Isolation levels: strictness vs concurrency",
    subtitle: "Higher isolation prevents more anomalies — but holds locks longer or uses row versions",
    seed: 6301,
  });

  sketchTable(s, {
    x: 34,
    y: 92,
    widths: [140, 170, 170, 170, 170],
    headH: 46,
    rowH: 42,
    headers: ["Anomaly", "READ UNCOMMITTED", "READ COMMITTED", "REPEATABLE READ", "SERIALIZABLE"],
    rows: [
      ["Dirty read", "Possible", "No", "No", "No"],
      ["Non-repeatable", "Possible", "Possible", "No", "No"],
      ["Phantom read", "Possible", "Possible", "Possible", "No"],
      ["Shared locks held", "No", "Statement only", "Until COMMIT", "Until COMMIT"],
      ["Key-range locks", "No", "No", "No", "Yes"],
      ["Concurrency", "Highest", "High", "Medium", "Lowest"],
    ],
    rowFills: [P.white, P.slate],
    rowSize: 10.4,
    headSize: 10.8,
  });

  codePanel(s, 34, 396, 832, 126, "Set and inspect isolation level", [
    "SET TRANSACTION ISOLATION LEVEL READ COMMITTED;   -- session-level",
    "-- table hint: SELECT ... FROM dbo.Orders WITH (REPEATABLEREAD);",
    "-- check the current session level",
    "SELECT transaction_isolation_level FROM sys.dm_exec_sessions WHERE session_id = @@SPID;",
  ], { size: 10.7, lineH: 18.4, startY: 40 });

  s.sticky(100, 534, 700, 76, {
    fill: P.yellow,
    rot: -0.2,
    lines: [
      "SQL Server default is READ COMMITTED. READ UNCOMMITTED ≈ NOLOCK: dirty reads possible.",
      "SERIALIZABLE is strictest (range locks) and blocks the most; many shops use RCSI instead.",
    ],
    size: 11.2,
    lineH: 20,
  });

  return s.render();
}

function m6SnapshotRcsi() {
  const s = new Sketch({
    w: 900,
    h: 620,
    title: "SNAPSHOT isolation and READ COMMITTED SNAPSHOT (RCSI)",
    subtitle: "Readers don't block writers: each query reads the row version valid when it started",
    seed: 6311,
  });

  const boxes = [
    { x: 34, w: 236, fill: P.blue, label: "Writer updates row", sub: "committed v1 becomes v2" },
    { x: 306, w: 246, fill: P.green, label: "tempdb version store", sub: "keeps old version v1 + link" },
    { x: 588, w: 278, fill: P.yellow, label: "Reader under RCSI", sub: "reads v1 — never blocks" },
  ];
  boxes.forEach((b, i) => {
    s.box(b.x, 96, b.w, 68, {
      fill: b.fill,
      label: b.label,
      sub: b.sub,
      labelY: 126,
      subY: 147,
      size: 12.6,
      subSize: 9.8,
      r: 10,
      sw: 2,
      hatch: true,
    });
    if (i < boxes.length - 1) s.arrow(b.x + b.w, 130, boxes[i + 1].x, 130, { sw: 2, curve: 0.04, color: P.orange });
  });

  card(s, 34, 190, 400, 176, {
    fill: P.blue,
    title: "SNAPSHOT isolation",
    lines: [
      "transaction sees the database as of its start",
      "only committed data — no dirty reads",
      "write conflict: second writer gets error 3960",
      "requires ALLOW_SNAPSHOT_ISOLATION ON",
    ],
    titleSize: 15.5,
    lineSize: 10.9,
    lineH: 22,
    titleY: 220,
    lineStartY: 248,
    align: "start",
  });
  card(s, 466, 190, 400, 176, {
    fill: P.green,
    title: "RCSI (READ_COMMITTED_SNAPSHOT)",
    lines: [
      "READ COMMITTED reads row versions",
      "statement-level snapshot, not per transaction",
      "readers never block writers (and vice versa)",
      "ALTER DATABASE ... SET READ_COMMITTED_SNAPSHOT ON",
    ],
    titleSize: 15.5,
    lineSize: 10.5,
    lineH: 22,
    titleY: 220,
    lineStartY: 248,
    align: "start",
  });

  codePanel(s, 34, 382, 832, 126, "Enabling and using row versioning", [
    "ALTER DATABASE Sales SET ALLOW_SNAPSHOT_ISOLATION ON;   -- SNAPSHOT isolation",
    "ALTER DATABASE Sales SET READ_COMMITTED_SNAPSHOT ON;     -- RCSI",
    "SET TRANSACTION ISOLATION LEVEL SNAPSHOT;   -- transaction-level view",
    "SELECT OrderID, Total FROM dbo.Orders;      -- reads a consistent snapshot",
  ], { size: 10.8, lineH: 18.4, startY: 40 });

  s.sticky(100, 520, 700, 78, {
    fill: P.slate,
    rot: -0.2,
    lines: [
      "RCSI: each statement sees a snapshot — no dirty reads, far less blocking.",
      "SNAPSHOT: one snapshot for the whole transaction; concurrent update conflicts raise 3960.",
    ],
    size: 11.2,
    lineH: 20,
  });

  return s.render();
}

function m6IsolationCompare() {
  const s = new Sketch({
    w: 900,
    h: 635,
    title: "Lock-based vs row-versioning isolation",
    subtitle: "Two engines for the same promise — but they behave very differently under contention",
    seed: 6321,
  });

  sketchTable(s, {
    x: 34,
    y: 92,
    widths: [155, 335, 342],
    headH: 42,
    rowH: 54,
    headers: ["Aspect", "Lock-based (READ UNCOMMITTED…SERIALIZABLE)", "Row-versioning (RCSI, SNAPSHOT)"],
    rows: [
      ["Mechanism", ["locks: S, X, U, intent, range", "wait until the lock is granted"], ["row versions in tempdb", "read the version needed for the snapshot"]],
      ["Readers vs writers", ["block each other", "S conflicts with X"], ["don't block each other", "readers never wait for writers"]],
      ["When enabled", ["always available", "default = READ COMMITTED"], ["SNAPSHOT / RCSI DB options ON", "SET TRANSACTION ISOLATION LEVEL"]],
      ["Costs", ["blocking, deadlocks, timeouts", "lock memory"], ["tempdb version store grows", "SNAPSHOT update conflicts (3960)"]],
      ["Anomalies blocked", ["dirty reads appear at READ UNCOMMITTED", "phantoms blocked only at SERIALIZABLE"], ["no dirty / non-repeatable / phantom reads", "write skew still possible (needs logic)"]],
    ],
    rowFills: [P.white, P.slate],
    rowSize: 10.4,
    headSize: 10.9,
  });

  card(s, 34, 430, 400, 108, {
    fill: P.yellow,
    title: "Pick lock-based when",
    lines: [
      "low-contention OLTP on default READ COMMITTED",
      "SERIALIZABLE only when correctness demands it",
    ],
    titleSize: 14.6,
    lineSize: 10.8,
    lineH: 22,
    titleY: 458,
    lineStartY: 486,
    align: "start",
  });
  card(s, 466, 430, 400, 108, {
    fill: P.green,
    title: "Pick row-versioning when",
    lines: [
      "read-heavy workload with writer contention",
      "monitor tempdb version store + retry conflicts",
    ],
    titleSize: 14.6,
    lineSize: 10.8,
    lineH: 22,
    titleY: 458,
    lineStartY: 486,
    align: "start",
  });

  s.sticky(100, 550, 700, 66, {
    fill: P.blue,
    rot: -0.2,
    lines: [
      "RCSI is the common quick win: READ COMMITTED readers stop blocking writers.",
      "SNAPSHOT gives transaction-level consistency; retry error 3960 update conflicts.",
    ],
    size: 11.2,
    lineH: 20,
  });

  return s.render();
}

function m6IsolationChoose() {
  const s = new Sketch({
    w: 900,
    h: 630,
    title: "Choosing an isolation level (and when to change it)",
    subtitle: "Default READ COMMITTED fits most OLTP — raise, lower or version only with a reason",
    seed: 6331,
  });

  const cards = [
    { x: 34, fill: P.green, title: "Start here: READ COMMITTED", lines: ["the SQL Server default", "no dirty reads", "blocks on writers — usually fine", "for most OLTP transactions"] },
    { x: 319, fill: P.blue, title: "Need more consistency", lines: ["REPEATABLE READ: stable re-reads", "SERIALIZABLE: no phantoms, range locks", "SNAPSHOT: one transaction snapshot", "expect more blocking or 3960"] },
    { x: 604, fill: P.yellow, title: "Need more concurrency", lines: ["RCSI: readers don't block writers", "READ UNCOMMITTED / NOLOCK only", "for rough dashboards — risky", "never for money or decisions"] },
  ];
  cards.forEach((c) => {
    card(s, c.x, 92, 262, 170, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 13.8,
      lineSize: 10.4,
      lineH: 21,
      titleY: 122,
      lineStartY: 150,
    });
  });

  sketchTable(s, {
    x: 34,
    y: 280,
    widths: [230, 290, 312],
    headH: 38,
    rowH: 42,
    headers: ["Symptom", "Try first", "Note"],
    rows: [
      ["Dirty reads are acceptable", "READ UNCOMMITTED / NOLOCK", "dashboards only — dirty reads"],
      ["Reports block writers", "RCSI (Read Committed Snapshot)", "row versions in tempdb"],
      ["Report needs one snapshot", "SNAPSHOT isolation", "watch version store + 3960"],
      ["Re-read must be stable", "REPEATABLE READ", "holds shared locks until COMMIT"],
      ["No phantoms in a range", "SERIALIZABLE", "range locks; most blocking"],
    ],
    rowFills: [P.white, P.slate],
    rowSize: 10.4,
    headSize: 11.4,
  });

  s.sticky(100, 538, 700, 68, {
    fill: P.pink,
    rot: -0.2,
    lines: [
      "Never jump to NOLOCK to 'fix' blocking — prefer RCSI or an index / tuning fix.",
      "Isolation is a session setting; table / query hints override it for one statement.",
    ],
    size: 11.2,
    lineH: 20,
  });

  return s.render();
}

function m6DirtyReads() {
  const s = new Sketch({
    w: 900,
    h: 675,
    title: "Dirty reads, non-repeatable reads and phantom reads",
    subtitle: "Three read anomalies — what the second transaction sees while the first is still working",
    seed: 6401,
  });

  const cards = [
    { x: 34, fill: P.pink, title: "Dirty read", lines: ["T1 updates a row, not yet committed", "T2 reads that uncommitted value", "T1 rolls back → T2 read data that never existed"] },
    { x: 319, fill: P.yellow, title: "Non-repeatable read", lines: ["T1 reads a row → T2 updates & commits", "T1 reads the same row again", "the value changed between reads"] },
    { x: 604, fill: P.blue, title: "Phantom read", lines: ["T1 reads rows WHERE Status = 'New'", "T2 inserts a matching row & commits", "T1 re-runs the query → extra row"] },
  ];
  cards.forEach((c) => {
    card(s, c.x, 92, 262, 130, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 14.2,
      lineSize: 10,
      lineH: 20,
      titleY: 120,
      lineStartY: 146,
    });
  });

  codePanel(s, 34, 238, 832, 196, "Timelines (READ COMMITTED blocks dirty reads; allows the other two)", [
    "T1: BEGIN TRAN; UPDATE Accounts SET Balance = 0 WHERE AccountID = 1;   -- not committed",
    "T2 READ COMMITTED: SELECT Balance ... → waits for T1",
    "T2 READ UNCOMMITTED / NOLOCK: reads 0 → T1 ROLLBACK → value never existed",
    "-- non-repeatable read --",
    "T1: SELECT Balance -- 100;   T2: UPDATE Balance = 200; COMMIT;",
    "T1: SELECT Balance again -- 200 (same row, different value)",
    "-- phantom read --",
    "T1: SELECT COUNT(*) FROM Orders WHERE Status = 'New'; -- 5",
    "T2: INSERT INTO Orders (Status) VALUES ('New'); COMMIT;",
    "T1: same SELECT -- 6 (new row matched the WHERE)",
  ], { size: 10.3, lineH: 15.4, startY: 40 });

  card(s, 34, 446, 400, 122, {
    fill: P.green,
    title: "Prevented by isolation level",
    lines: [
      "Dirty read: READ COMMITTED and above",
      "Non-repeatable: REPEATABLE READ and above",
      "Phantom: SERIALIZABLE (range locks)",
    ],
    titleSize: 14.6,
    lineSize: 10.6,
    lineH: 21,
    titleY: 474,
    lineStartY: 500,
    align: "start",
  });
  card(s, 466, 446, 400, 122, {
    fill: P.slate,
    title: "Row-versioning view",
    lines: [
      "RCSI / SNAPSHOT never see uncommitted data",
      "SNAPSHOT keeps one snapshot per transaction",
      "so re-reads and range queries stay stable",
    ],
    titleSize: 14.6,
    lineSize: 10.6,
    lineH: 21,
    titleY: 474,
    lineStartY: 500,
    align: "start",
  });

  s.sticky(100, 580, 700, 72, {
    fill: P.yellow,
    rot: -0.2,
    lines: [
      "READ COMMITTED prevents dirty reads only; REPEATABLE READ stabilizes rows;",
      "SERIALIZABLE stabilizes ranges by locking the gaps between keys.",
    ],
    size: 11.2,
    lineH: 20,
  });

  return s.render();
}

function m6LostReadSkew() {
  const s = new Sketch({
    w: 900,
    h: 640,
    title: "Lost updates, read skew and write skew",
    subtitle: "Concurrency bugs that happen even when every individual statement is correct",
    seed: 6411,
  });

  const bugs = [
    { x: 34, fill: P.pink, title: "Lost update", lines: ["two transactions read the same value", "both update and commit", "one update overwrites the other", "fix: atomic UPDATE / UPDLOCK / version check"] },
    { x: 319, fill: P.yellow, title: "Read skew", lines: ["a transaction reads related data twice", "another commits changes in between", "T1 sees half old, half new data", "fix: SNAPSHOT / REPEATABLE READ"] },
    { x: 604, fill: P.blue, title: "Write skew", lines: ["two transactions read a shared condition", "each updates a different row", "together they break the invariant", "fix: SERIALIZABLE / UPDLOCK, HOLDLOCK"] },
  ];
  bugs.forEach((b) => {
    card(s, b.x, 92, 262, 188, {
      fill: b.fill,
      title: b.title,
      lines: b.lines,
      titleSize: 14.6,
      lineSize: 10.2,
      lineH: 21,
      titleY: 122,
      lineStartY: 150,
    });
  });

  codePanel(s, 34, 300, 832, 202, "Patterns and fixes", [
    "-- Lost update (read-modify-write race)",
    "T1: SELECT Balance ... -- 100      T2: SELECT Balance ... -- 100",
    "T1: UPDATE ... SET Balance = 100 - 20; COMMIT;",
    "T2: UPDATE ... SET Balance = 100 - 30; COMMIT;   -- ends at 70, not 50!",
    "FIX: UPDATE Accounts SET Balance = Balance - 20 WHERE AccountID = 1;",
    "-- Read skew: T1 sums A + B (50 + 50); T2 moves 20 and commits; T1 re-reads 30 + 70",
    "-- Write skew: two rows on-call; each tran sets one OFF → both end OFF (rule needs >= 1)",
    "FIX: SERIALIZABLE, or SELECT ... WITH (UPDLOCK, HOLDLOCK) on the shared rows",
  ], { size: 10.5, lineH: 18, startY: 42 });

  s.sticky(100, 516, 700, 88, {
    fill: P.slate,
    rot: -0.2,
    lines: [
      "Atomic single-statement updates avoid lost updates: SET Balance = Balance - @amt.",
      "For multi-row invariants, lock the shared rows / predicate (UPDLOCK, HOLDLOCK) or use SERIALIZABLE.",
      "RCSI/SNAPSHOT give consistent reads but do not prevent write skew by themselves.",
    ],
    size: 11.2,
    lineH: 20,
  });

  return s.render();
}

function m6BlockDeadlock() {
  const s = new Sketch({
    w: 900,
    h: 640,
    title: "Blocking, deadlocks and other contention",
    subtitle: "When transactions wait for each other — and when SQL Server has to break the tie",
    seed: 6421,
  });

  const top = [
    {
      x: 34,
      fill: P.blue,
      title: "Blocking (normal waiting)",
      lines: ["T2 waits for T1's lock to be released", "resolves when T1 commits / rolls back", "long waits → timeouts and latency", "inspect: dm_exec_requests, wait stats"],
    },
    {
      x: 466,
      fill: P.pink,
      title: "Deadlock (a cycle)",
      lines: ["T1 holds A wants B; T2 holds B wants A", "SQL Server detects the cycle", "a victim is rolled back with error 1205", "not a bug — retry the victim"],
    },
  ];
  top.forEach((c) => {
    card(s, c.x, 92, 400, 132, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 15.2,
      lineSize: 10.6,
      lineH: 21,
      titleY: 120,
      lineStartY: 147,
      align: "start",
    });
  });

  const mid = [
    {
      x: 34,
      fill: P.yellow,
      title: "Lock escalation",
      lines: ["row / page locks escalate to a table lock", "roughly 5000 locks per statement", "less overhead but blocks more work", "trace with lock escalation events"],
    },
    {
      x: 466,
      fill: P.green,
      title: "Latch contention & race conditions",
      lines: ["latches protect in-memory pages (short waits)", "hot page (last-page insert) → PAGELATCH waits", "race condition: timing-dependent logic bug", "fix logic with locks / constraints / atomics"],
    },
  ];
  mid.forEach((c) => {
    card(s, c.x, 236, 400, 132, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 14.4,
      lineSize: 10.3,
      lineH: 21,
      titleY: 264,
      lineStartY: 291,
      align: "start",
    });
  });

  codePanel(s, 34, 382, 832, 152, "See and handle waits", [
    "SELECT session_id, blocking_session_id, wait_type, wait_time_ms FROM sys.dm_exec_requests",
    "WHERE blocking_session_id <> 0;   -- current blocking chains",
    "SET LOCK_TIMEOUT 5000;             -- error 1222 after 5 seconds instead of waiting forever",
    "SET DEADLOCK_PRIORITY LOW | NORMAL | HIGH;   -- lower priority = first deadlock victim",
    "-- prevent: consistent object order, short transactions, proper indexes",
  ], { size: 10.5, lineH: 18.4, startY: 42 });

  s.sticky(100, 546, 700, 74, {
    fill: P.slate,
    rot: -0.2,
    lines: [
      "Blocking is normal waiting; a deadlock is a cycle that SQL Server resolves by killing a victim.",
      "Most deadlocks are fixed by consistent access order, shorter transactions and better indexes.",
    ],
    size: 11.2,
    lineH: 20,
  });

  return s.render();
}

function m6OptimisticPessimistic() {
  const s = new Sketch({
    w: 900,
    h: 600,
    title: "Optimistic vs pessimistic concurrency",
    subtitle: "Lock first or check at write time — pick based on conflict rate and contention",
    seed: 6431,
  });

  card(s, 34, 92, 400, 196, {
    fill: P.blue,
    title: "Pessimistic (lock first)",
    lines: [
      "acquire locks before touching the data",
      "others wait — conflicts are prevented",
      "examples: UPDLOCK / HOLDLOCK, SERIALIZABLE",
      "best when conflicts are frequent or costly",
      "risks: blocking, deadlocks, timeouts",
    ],
    titleSize: 15.6,
    lineSize: 10.8,
    lineH: 21,
    titleY: 122,
    lineStartY: 150,
    align: "start",
  });
  card(s, 466, 92, 400, 196, {
    fill: P.green,
    title: "Optimistic (check at write)",
    lines: [
      "read without holding long locks",
      "at UPDATE / DELETE check 'has it changed?'",
      "compare a ROWVERSION (rowversion) value",
      "or SNAPSHOT and detect 3960 conflicts",
      "best for low-conflict, read-heavy work; retry",
    ],
    titleSize: 15.6,
    lineSize: 10.8,
    lineH: 21,
    titleY: 122,
    lineStartY: 150,
    align: "start",
  });

  codePanel(s, 34, 302, 832, 176, "Optimistic check with ROWVERSION", [
    "-- table has RowVer ROWVERSION (auto-updated on every change)",
    "SELECT OrderID, Total, RowVer FROM dbo.Orders WHERE OrderID = 42;  -- app keeps @rv",
    "UPDATE dbo.Orders SET Total = @newTotal",
    "WHERE OrderID = 42 AND RowVer = @rv;     -- 0 rows affected = someone changed it!",
    "IF @@ROWCOUNT = 0 THROW 50020, 'Order changed by another user — reload.', 1;",
    "-- SNAPSHOT alternative: transaction conflict surfaces as error 3960",
    "-- pessimistic: SELECT ... FROM dbo.Orders WITH (UPDLOCK, ROWLOCK) WHERE OrderID = 42",
  ], { size: 10.5, lineH: 18.2, startY: 42 });

  s.sticky(100, 492, 700, 74, {
    fill: P.pink,
    rot: -0.2,
    lines: [
      "Pessimistic = lock early; optimistic = detect the conflict late and retry.",
      "ROWVERSION is only 8 bytes and changes on every update — a cheap concurrency token.",
    ],
    size: 11.2,
    lineH: 20,
  });

  return s.render();
}

module.exports = {
  m6IsolationLadder,
  m6SnapshotRcsi,
  m6IsolationCompare,
  m6IsolationChoose,
  m6DirtyReads,
  m6LostReadSkew,
  m6BlockDeadlock,
  m6OptimisticPessimistic,
};
