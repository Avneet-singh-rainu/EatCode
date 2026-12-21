# Transaction Fundamentals: Lifecycle, Modes, Savepoints & XACT_STATE

**Module 6 · Part 1 of 8** · Next: ACID Properties: Atomicity, Consistency, Isolation & Durability

**Level:** Essential → Intermediate · **Stack:** SQL Server, T-SQL · **Read after:** Module 5

**In one line:** A transaction is one all-or-nothing unit of work — `BEGIN TRANSACTION` starts it, `COMMIT` persists it, `ROLLBACK` undoes it, and `@@TRANCOUNT` / `XACT_STATE()` tell you where you are.

## Learning goal

Explain what a transaction is and why it is required, write explicit transactions with `BEGIN TRANSACTION` / `COMMIT` / `ROLLBACK`, use `SAVE TRANSACTION` and nested transactions, track `@@TRANCOUNT`, interpret `XACT_STATE()`, and distinguish autocommit, explicit and implicit transaction modes.

## 1. What is a transaction?

![Transaction lifecycle: BEGIN TRAN, statements, COMMIT or ROLLBACK](image:0)

A **transaction** is a logical unit of work made of one or more statements that must succeed or fail **together**.

- **Why transactions are required:** real business operations span multiple changes — debit one account and credit another, insert an order and decrement stock, update a parent and its detail rows. Without a transaction, a failure halfway through leaves the database in a **partial, inconsistent state**.
- A transaction has a clear **beginning** (`BEGIN TRANSACTION`) and **end** (`COMMIT` or `ROLLBACK`).
- **`COMMIT`** makes all changes permanent and visible to other sessions.
- **`ROLLBACK`** undoes every change made since the transaction began (or since a savepoint).
- **`BEGIN TRANSACTION`** does not “lock the database” — it simply starts a transaction scope; the first statement acquires the needed locks.

| Keyword | What it does |
|---|---|
| `BEGIN TRANSACTION` | Starts an explicit transaction; increments `@@TRANCOUNT` |
| `COMMIT [TRANSACTION]` | Persists all changes; decrements `@@TRANCOUNT` (persists when it reaches 0) |
| `ROLLBACK [TRANSACTION]` | Undoes all changes since `BEGIN` (or a savepoint); resets `@@TRANCOUNT` to 0 |
| `SAVE TRANSACTION name` | Creates a savepoint inside the current transaction; does **not** change `@@TRANCOUNT` |

**Transaction boundaries** are where the unit starts and ends:

- Start with `BEGIN TRANSACTION` (explicitly) or let the session mode start it.
- End with `COMMIT` on success or `ROLLBACK` on failure.
- **Never leave a transaction open across user think time** (waiting for a form post, an HTTP call or a prompt). The connection holds locks or version-store pins the entire time.
- Keep transactions **short** — do validation and expensive reads before opening the transaction when possible.

```sql
BEGIN TRANSACTION;
  UPDATE dbo.Accounts SET Balance -= 100 WHERE AccountID = 1;
  UPDATE dbo.Accounts SET Balance += 100 WHERE AccountID = 2;
COMMIT TRANSACTION;   -- both updates become permanent together

-- If a rule fails, undo everything since BEGIN:
ROLLBACK TRANSACTION;
```

## 2. Autocommit, explicit and implicit transactions

![Autocommit, explicit and implicit transaction modes in SQL Server](image:1)

| Mode | How a transaction starts | How it ends |
|---|---|---|
| **Autocommit** (default) | Every individual statement is its own transaction | Committed or rolled back automatically by the statement |
| **Explicit** | You run `BEGIN TRANSACTION` | You run `COMMIT` or `ROLLBACK` |
| **Implicit** | `SET IMPLICIT_TRANSACTIONS ON` starts a transaction before many statements | You must still `COMMIT` or `ROLLBACK` explicitly |

- **Autocommit:** `UPDATE dbo.Accounts SET Balance -= 100 WHERE AccountID = 1;` commits immediately if it succeeds and rolls back if it fails. This is the default SQL Server mode.
- **Explicit:** you choose the boundaries so multiple statements commit together or not at all. Best for multi-step business logic.
- **Implicit:** with `SET IMPLICIT_TRANSACTIONS ON`, statements such as `SELECT`, `INSERT`, `UPDATE`, `DELETE` open a transaction that stays open until you `COMMIT` or `ROLLBACK`. Easy to forget — a session can sit with an open transaction holding locks. Check `@@TRANCOUNT` and switch the setting back OFF when finished.

```sql
SET IMPLICIT_TRANSACTIONS ON;
SELECT @@TRANCOUNT;          -- 0 before the first statement
SELECT TOP (1) * FROM dbo.Orders;
SELECT @@TRANCOUNT;          -- 1: the SELECT started a transaction
ROLLBACK TRANSACTION;        -- must close it explicitly
SET IMPLICIT_TRANSACTIONS OFF;
```

## 3. SAVE TRANSACTION and nested transactions

![Nested transactions, SAVE TRANSACTION and @@TRANCOUNT](image:2)

- **Nested `BEGIN TRANSACTION`** does **not** create an independent transaction. Each `BEGIN TRAN` only increments `@@TRANCOUNT`.
- An inner `COMMIT` only decrements `@@TRANCOUNT`; the work is not durable until the **outermost** `COMMIT` (when `@@TRANCOUNT` returns to 0).
- `ROLLBACK` without a savepoint undoes **the whole transaction** and resets `@@TRANCOUNT` to 0 — even if it was issued inside a “nested” block.
- **`SAVE TRANSACTION name`** creates a **savepoint**. `ROLLBACK TRANSACTION name` undoes only the work done after that savepoint, and the transaction stays open.
- **`SAVE TRANSACTION` does not decrement or increment `@@TRANCOUNT`.** A savepoint can be reused later in the same transaction.

```sql
BEGIN TRANSACTION;                    -- @@TRANCOUNT = 1
  INSERT INTO dbo.Orders (...) VALUES (...);
  SAVE TRANSACTION sp_after_order;    -- savepoint; @@TRANCOUNT stays 1
  UPDATE dbo.Accounts SET Balance -= 100 WHERE AccountID = 1;
  -- something fails here → undo only the update
  ROLLBACK TRANSACTION sp_after_order;
COMMIT TRANSACTION;                   -- the insert persists, @@TRANCOUNT = 0
```

**Nested nesting rule:** if a stored procedure does `BEGIN TRAN` … `COMMIT` inside a caller’s transaction, the inner `COMMIT` just decrements `@@TRANCOUNT`; if the caller later rolls back, the procedure’s work is undone too. Use `SAVE TRANSACTION` when you truly need partial rollback inside one transaction.

## 4. XACT_STATE(), transaction scope and safe commit/rollback

![XACT_STATE(), transaction scope and safe commit/rollback pattern](image:3)

**`XACT_STATE()`** reports the state of the current transaction and is intended for use inside `CATCH`:

| Value | Meaning | What you can do |
|---|---|---|
| `1` | Active transaction, **committable** | `COMMIT` or `ROLLBACK` are both allowed |
| `-1` | Active but **doomed / uncommittable** | Only `ROLLBACK` is allowed; `COMMIT` raises error **3930** |
| `0` | No active transaction | Nothing to commit or roll back |

- A transaction can become **doomed** at `XACT_STATE() = -1` when certain errors occur inside a `TRY` block (for example, a constraint violation under `XACT_ABORT ON` or a trigger rollback). The transaction is still active until you roll it back.
- **Test `-1` first** in your `CATCH` block: a doomed transaction must be rolled back. When in doubt, roll back and rethrow.
- **`THROW`** must be preceded by a statement terminated with a semicolon (for example `THROW;` or `;THROW 50000, 'msg', 1;`).

```sql
BEGIN TRY
  BEGIN TRANSACTION;
    UPDATE dbo.Accounts SET Balance -= 100 WHERE AccountID = 1;
    UPDATE dbo.Accounts SET Balance += 100 WHERE AccountID = 2;
  COMMIT TRANSACTION;
END TRY
BEGIN CATCH
  IF XACT_STATE() = -1 ROLLBACK TRANSACTION;        -- doomed: must roll back
  ELSE IF XACT_STATE() = 1 ROLLBACK TRANSACTION;    -- still active: roll back safely
  THROW;                                            -- propagate the original error
END CATCH;
```

**Transaction scope** is the batch, stored procedure, trigger or dynamic SQL executing while the transaction is open. A transaction lives on the **session/connection** that started it — it does not span separate connections. Use `SET XACT_ABORT ON` when you want many runtime errors to doom/roll back the transaction automatically; combine it with `TRY...CATCH` and `XACT_STATE()` for a predictable pattern.

> **Interview:** "What does nested `BEGIN TRAN` do?" → It only increments `@@TRANCOUNT`; the inner `COMMIT` decrements the counter without persisting anything. Only the outermost `COMMIT` (when `@@TRANCOUNT` reaches 0) persists the work, while a full `ROLLBACK` undoes everything.

## Quick interview round

| Question | One-line answer |
|---|---|
| Difference between `COMMIT` and `ROLLBACK`? | `COMMIT` persists all changes of the transaction; `ROLLBACK` undoes them. |
| What is the default transaction mode in SQL Server? | Autocommit — each statement is its own transaction. |
| What does `@@TRANCOUNT` return? | Number of open `BEGIN TRANSACTION` levels on the session. |
| Does `SAVE TRANSACTION` change `@@TRANCOUNT`? | No — it only creates a savepoint inside the current transaction. |
| What does `XACT_STATE() = -1` mean? | The transaction is active but uncommittable/doomed — only `ROLLBACK` is allowed. |
| What error do you get committing a doomed transaction? | Error 3930: the current transaction cannot be committed. |
| What is an implicit transaction? | A transaction started automatically by a statement when `SET IMPLICIT_TRANSACTIONS ON`; you must still commit/roll it back. |
| Why keep transactions short? | Locks/version-store pins are held until the transaction ends; long transactions block others and grow the version store. |
