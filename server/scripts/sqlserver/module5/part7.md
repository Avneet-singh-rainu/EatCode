# Error Handling: TRY...CATCH, THROW, XACT_STATE & Propagation

**Module 5 · Part 7 of 7** · Next: Module 6 — Transactions and Concurrency

**Level:** Essential → Intermediate · **Stack:** SQL Server, T-SQL · **Read after:** Part 6

**In one line:** Wrap risky work in `TRY...CATCH`, decide whether the transaction is committable with `XACT_STATE()`, log the `ERROR_*()` details, and rethrow with `THROW;` so callers never mistake a failure for success.

## Learning goal

Write `TRY...CATCH` blocks, raise and rethrow errors with `THROW` / `RAISERROR`, read `ERROR_NUMBER()`, `ERROR_MESSAGE()`, `ERROR_LINE()` and `ERROR_PROCEDURE()`, handle transactions safely with `XACT_STATE()`, explain `@@ERROR`'s pitfalls, and trace error propagation through nested procedure calls.

## 1. TRY...CATCH, THROW and RAISERROR

![TRY...CATCH, THROW and RAISERROR](image:0)

- **`TRY...CATCH`** catches **execution errors** with severity 11–19 (and some 20+ that do not break the connection). It does **not** catch compile errors in the same batch, syntax errors, or client-side timeouts / aborts.
- Statements in `TRY` run until an error; control jumps to `CATCH`. After `CATCH` ends, execution continues with the next statement after `END CATCH` — **always rethrow** if the caller must know the operation failed.
- **`ERROR_NUMBER()`, `ERROR_MESSAGE()`, `ERROR_LINE()`, `ERROR_PROCEDURE()`, `ERROR_SEVERITY()`, `ERROR_STATE()`** are valid **only inside the `CATCH` block** — values are cleared once you leave it. Capture them into variables or a log table first.
- **`THROW 50001, 'message', 1;`** raises a new error (number ≥ 50000, message, state). **`THROW;`** with no parameters **rethrows** the original error with its original number, message and state.
- **`RAISERROR('message', 16, 1);`** is the legacy raiser; severity 11–19 is caught by `CATCH`, severity ≤ 10 is informational only. It supports `printf`-style formatting and is still seen in older code.
- **`XACT_ABORT ON`** makes most runtime errors doom the transaction automatically — useful with `TRY...CATCH`, but still check `XACT_STATE()`.

```sql
BEGIN TRY
  BEGIN TRANSACTION;
  UPDATE dbo.Accounts SET Balance -= 100 WHERE AccountID = 1;
  UPDATE dbo.Accounts SET Balance += 100 WHERE AccountID = 2;
  COMMIT TRANSACTION;
END TRY
BEGIN CATCH
  IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
  THROW;   -- rethrow the original error (number, message, state)
END CATCH;
```

## 2. XACT_STATE() and transaction-safe error handling

![XACT_STATE() and transaction-safe error handling](image:1)

| `XACT_STATE()` | Meaning | What you may do |
|---|---|---|
| **1** | Transaction active and **committable** | `COMMIT` or `ROLLBACK` |
| **-1** | Transaction active but **uncommittable** (doomed) | Only `ROLLBACK` is allowed; `COMMIT` fails |
| **0** | No active transaction | Nothing to roll back; log and rethrow / handle |

- **Transaction-safe pattern:** in `CATCH`, check `XACT_STATE()`. If it is `-1`, `ROLLBACK TRANSACTION;` and `THROW;`. If it is `1`, either `COMMIT` (if the partial work is valid) or roll back — **when in doubt, roll back**.
- `XACT_STATE()` is meaningful while a transaction is active, including inside `CATCH`. Do **not** test `@@TRANCOUNT` alone for doomed transactions — a doomed transaction still has `@@TRANCOUNT > 0`.
- Errors that typically make a transaction uncommittable: severe errors, deadlocks chosen as victim (error 1205), and some constraint / conversion errors depending on `XACT_ABORT`.
- **Always** `THROW` after cleanup so the caller's `TRY...CATCH` sees the failure and does not commit partial work.

```sql
BEGIN TRY
  BEGIN TRANSACTION;
  -- ... work ...
  COMMIT TRANSACTION;
END TRY
BEGIN CATCH
  IF XACT_STATE() = -1 ROLLBACK TRANSACTION;        -- must roll back
  ELSE IF XACT_STATE() = 1 COMMIT TRANSACTION;      -- or roll back if unsure
  THROW;
END CATCH;
```

## 3. @@ERROR, error propagation and nested error handling

![Error handling: propagation, nesting and @@ERROR pitfalls](image:2)

- **Error propagation:** an unhandled error in an inner procedure surfaces in the **caller's `CATCH`**; if no caller catches it, the batch fails and the client / app sees the error. An error in an inner proc with **no `CATCH`** bubbles straight up the call stack.
- **Nested `TRY...CATCH`:** if an inner procedure has its own `CATCH` and **does not rethrow**, the outer procedure sees success and continues — the error is silently swallowed. Always log and `THROW;` when the error must propagate.
- **`THROW;` vs `RAISERROR`:** `THROW;` inside `CATCH` preserves the original error number / message / state and line; `RAISERROR(...)` raises a **new** error and resets the details. `THROW` requires the statement before it to end with a semicolon.
- **`@@ERROR` pitfalls:** it holds the error number of the **last statement only**; the next successful statement resets it to 0. Saving it works, but it cannot tell you whether a transaction is doomed and is unreliable inside triggers and after `ROLLBACK`. Prefer `TRY...CATCH` with `ERROR_*()` functions.
- **Logging pattern:** in `CATCH`, do the rollback first (if needed), insert `ERROR_PROCEDURE()`, `ERROR_LINE()`, `ERROR_NUMBER()`, `ERROR_MESSAGE()` into an error log table, then `THROW;`.

```sql
BEGIN CATCH
  DECLARE @msg NVARCHAR(2048) = ERROR_MESSAGE();
  INSERT INTO dbo.ErrorLog (ProcName, ErrorLine, ErrorNumber, ErrorMessage, LoggedAt)
  VALUES (ERROR_PROCEDURE(), ERROR_LINE(), ERROR_NUMBER(), @msg, SYSUTCDATETIME());
  THROW;   -- rethrow original error; preserves number, message, state
END CATCH;
```

> **Interview:** "What does `XACT_STATE() = -1` mean?" → The transaction is active but uncommittable (doomed) — only `ROLLBACK` is allowed; `COMMIT` fails. Check for `-1` first inside `CATCH`, roll back, then rethrow.

## Quick interview round

| Question | One-line answer |
|---|---|
| What does `TRY...CATCH` catch? | Execution errors (severity 11–19 and some 20+), not compile / syntax errors or timeouts. |
| `THROW;` with no parameters? | Rethrows the original error inside `CATCH` with number, message and state preserved. |
| `THROW` vs `RAISERROR`? | `THROW` raises / rethrows cleanly (modern default); `RAISERROR` is legacy with formatting and custom severities. |
| Where are `ERROR_*()` functions valid? | Only inside the `CATCH` block; values are cleared afterwards. |
| Which `ERROR_*()` return line and procedure? | `ERROR_LINE()` and `ERROR_PROCEDURE()`. |
| `XACT_STATE()` values? | 1 = committable, -1 = doomed (rollback only), 0 = no active transaction. |
| Why is `@@ERROR` unreliable? | Reset by the next statement; doesn't cover all errors or transaction state. |
| Inner proc has `CATCH` without `THROW;`? | The error is swallowed and the caller continues as if it succeeded. |
