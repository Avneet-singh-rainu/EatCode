// Module 5 — Error Handling (5.7).

const { Sketch, P, MUTED, card, label, codePanel, sketchTable } = require("../module3/shared.cjs");

function m5TryCatch() {
  const s = new Sketch({
    w: 900,
    h: 600,
    title: "TRY...CATCH, THROW and RAISERROR",
    subtitle: "Wrap risky statements, inspect ERROR_*() inside CATCH, and rethrow with THROW",
    seed: 5701,
  });

  codePanel(s, 34, 92, 832, 250, "Transaction-safe TRY...CATCH with THROW", [
    "BEGIN TRY",
    "  BEGIN TRANSACTION;",
    "  UPDATE dbo.Accounts SET Balance -= 100 WHERE AccountID = 1;",
    "  UPDATE dbo.Accounts SET Balance += 100 WHERE AccountID = 2;",
    "  COMMIT TRANSACTION;",
    "END TRY",
    "BEGIN CATCH",
    "  IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;",
    "  THROW;   -- rethrow the original error (number, message, state)",
    "END CATCH;",
  ], { size: 11.1, lineH: 19.5, startY: 44 });

  card(s, 34, 358, 400, 130, {
    fill: P.blue,
    title: "THROW vs RAISERROR",
    lines: [
      "THROW 50001, 'message', 1; — raises a new error",
      "THROW; — rethrows inside CATCH (no params)",
      "RAISERROR('msg', 16, 1); — legacy, supports formatting",
      "THROW is the modern default (SQL Server 2012+)",
    ],
    titleSize: 15.2,
    lineSize: 10.8,
    lineH: 20,
    titleY: 386,
    lineStartY: 412,
    align: "start",
  });
  card(s, 466, 358, 400, 130, {
    fill: P.yellow,
    title: "ERROR_*() — valid only inside CATCH",
    lines: [
      "ERROR_NUMBER(), ERROR_MESSAGE()",
      "ERROR_LINE(), ERROR_PROCEDURE()",
      "ERROR_SEVERITY(), ERROR_STATE()",
      "values are cleared once you leave the CATCH block",
    ],
    titleSize: 15.2,
    lineSize: 10.8,
    lineH: 20,
    titleY: 386,
    lineStartY: 412,
    align: "start",
  });

  s.sticky(100, 502, 700, 74, {
    fill: P.pink,
    rot: -0.2,
    lines: [
      "TRY...CATCH catches execution errors (severity 11-19, some 20+); not compile errors or client timeouts.",
      "In CATCH: rollback if needed, log ERROR_NUMBER() / ERROR_LINE() / ERROR_PROCEDURE(), then THROW.",
    ],
    size: 11.2,
    lineH: 21,
  });

  return s.render();
}

function m5XactState() {
  const s = new Sketch({
    w: 900,
    h: 660,
    title: "XACT_STATE() and transaction-safe error handling",
    subtitle: "Inside CATCH, XACT_STATE() tells you whether you can still commit or must roll back",
    seed: 5711,
  });

  s.box(330, 94, 240, 48, {
    fill: P.yellow,
    hatch: true,
    r: 10,
    sw: 2,
    label: "BEGIN CATCH → check XACT_STATE()",
    labelY: 124,
    size: 11.8,
  });

  const cards = [
    { x: 34, fill: P.green, title: "XACT_STATE() = 1", lines: ["transaction active and committable", "you may COMMIT or ROLLBACK", "commit if partial work is valid", "otherwise rollback + THROW"], dot: 164 },
    { x: 319, fill: P.pink, title: "XACT_STATE() = -1", lines: ["active but uncommittable", "only ROLLBACK is allowed", "COMMIT fails; rollback then THROW", "typical after severe / deadlock errors"], dot: 449 },
    { x: 604, fill: P.slate, title: "XACT_STATE() = 0", lines: ["no active transaction", "nothing to roll back", "log and THROW (or handle it)", "e.g. error before BEGIN TRAN"], dot: 734 },
  ];
  cards.forEach((c) => {
    s.arrow(c.dot, 142, c.dot, 190, { sw: 2, curve: 0.04, color: P.orange });
    card(s, c.x, 194, 262, 152, {
      fill: c.fill,
      title: c.title,
      lines: c.lines,
      titleSize: 14.6,
      lineSize: 10.6,
      lineH: 21,
      titleY: 222,
      lineStartY: 250,
    });
  });

  codePanel(s, 34, 366, 832, 198, "Transaction-safe CATCH pattern", [
    "BEGIN TRY",
    "  BEGIN TRANSACTION;  ... work ...;  COMMIT TRANSACTION;",
    "END TRY",
    "BEGIN CATCH",
    "  IF XACT_STATE() = -1 ROLLBACK TRANSACTION;        -- must roll back",
    "  ELSE IF XACT_STATE() = 1 COMMIT TRANSACTION;      -- or roll back if unsure",
    "  THROW;",
    "END CATCH;",
  ], { size: 11.2, lineH: 19.5, startY: 44 });

  s.sticky(100, 576, 700, 62, {
    fill: P.blue,
    rot: -0.2,
    lines: [
      "XACT_STATE() is meaningful while a transaction is active (including inside CATCH).",
      "Test -1 first; when in doubt ROLLBACK — committing a doomed transaction corrupts data.",
    ],
    size: 11.2,
    lineH: 20,
  });

  return s.render();
}

function m5ErrorPropagation() {
  const s = new Sketch({
    w: 900,
    h: 690,
    title: "Error handling: propagation, nesting and @@ERROR pitfalls",
    subtitle: "How errors travel across nested procedure calls — and why @@ERROR is not enough",
    seed: 5721,
  });

  const boxes = [
    { x: 34, w: 180, fill: P.blue, label: "Outer proc", sub: "TRY...CATCH" },
    { x: 240, w: 200, fill: P.yellow, label: "Inner proc A", sub: "no CATCH here" },
    { x: 466, w: 190, fill: P.green, label: "Deep proc B", sub: "error occurs" },
    { x: 682, w: 180, fill: P.pink, label: "Caller / app", sub: "sees the error" },
  ];
  boxes.forEach((b, i) => {
    s.box(b.x, 96, b.w, 74, {
      fill: b.fill,
      label: b.label,
      sub: b.sub,
      labelY: 126,
      subY: 148,
      size: 12.8,
      subSize: 10,
      r: 10,
      sw: 2,
      hatch: true,
    });
    if (i < boxes.length - 1) {
      s.arrow(b.x + b.w, 133, boxes[i + 1].x, 133, { sw: 2, curve: 0.04, color: P.orange });
    }
  });

  label(s, 450, 194, "Error propagates up the call stack until a CATCH handles it — or it reaches the caller as a failed batch.", { size: 11.4 });

  card(s, 34, 212, 400, 164, {
    fill: P.blue,
    title: "Nested TRY...CATCH behaviour",
    lines: [
      "error in Inner with no CATCH → surfaces in Outer CATCH",
      "if Inner has a CATCH and does not rethrow, Outer sees success",
      "THROW; rethrows to the next caller level",
      "RAISERROR with severity >= 11 raises a new error",
    ],
    titleSize: 15.2,
    lineSize: 10.8,
    lineH: 22,
    titleY: 242,
    lineStartY: 270,
    align: "start",
  });
  card(s, 466, 212, 400, 164, {
    fill: P.pink,
    title: "@@ERROR pitfalls",
    lines: [
      "@@ERROR holds the error number of the LAST statement only",
      "the next successful statement resets it to 0",
      "check it immediately — or use TRY...CATCH instead",
      "inside triggers, @@ERROR is unreliable; prefer TRY...CATCH",
    ],
    titleSize: 15.2,
    lineSize: 10.8,
    lineH: 22,
    titleY: 242,
    lineStartY: 270,
    align: "start",
  });

  codePanel(s, 34, 392, 832, 180, "Re-throwing preserves the original error", [
    "BEGIN CATCH",
    "  DECLARE @msg NVARCHAR(2048) = ERROR_MESSAGE();",
    "  -- THROW without parameters rethrows the original error",
    "  THROW;",
    "END CATCH;",
    "-- RAISERROR('Custom message', 16, 1);   -- new error, severity >= 11",
    "-- RAISERROR('Warning only', 10, 1);     -- severity <= 10 is informational",
  ], { size: 11.1, lineH: 19.5, startY: 44 });

  s.sticky(100, 580, 700, 96, {
    fill: P.slate,
    rot: -0.2,
    lines: [
      "Unhandled error in an inner proc surfaces in the caller's CATCH — the transaction may be -1.",
      "Rollback first, log ERROR_PROCEDURE() / ERROR_LINE() / ERROR_NUMBER(), then THROW;.",
      "Inner CATCH without rethrow hides the error from Outer — choose deliberately.",
    ],
    size: 11.2,
    lineH: 20,
  });

  return s.render();
}

module.exports = {
  m5TryCatch,
  m5XactState,
  m5ErrorPropagation,
};
