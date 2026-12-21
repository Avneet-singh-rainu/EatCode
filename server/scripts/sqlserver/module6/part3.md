# Isolation Levels: Lock-Based, Snapshot, RCSI & Choosing the Right One

**Module 6 · Part 3 of 8** · Next: Concurrency Problems: Anomalies, Blocking, Deadlocks & Race Conditions

**Level:** Essential → Intermediate · **Stack:** SQL Server, T-SQL · **Read after:** ACID Properties (Module 6, Part 2)

**In one line:** The isolation level decides how much concurrent transactions can see of each other — stricter levels prevent more anomalies but hold locks longer or require row versions.

## Learning goal

Explain `READ UNCOMMITTED`, `READ COMMITTED`, `REPEATABLE READ`, `SERIALIZABLE`, `SNAPSHOT` and `READ COMMITTED SNAPSHOT` (RCSI); compare lock-based and row-versioning isolation; read the isolation comparison table; and choose an appropriate isolation level for a workload.

## 1. The isolation level ladder

![Isolation levels: strictness vs concurrency](image:0)

SQL Server has four classic lock-based isolation levels plus two row-versioning options. Higher strictness prevents more anomalies but usually means more blocking or more version-store work.

| Isolation level | Dirty read | Non-repeatable read | Phantom read | Shared locks held | Key-range locks |
|---|---|---|---|---|---|
| `READ UNCOMMITTED` | Possible | Possible | Possible | No | No |
| `READ COMMITTED` (default) | No | Possible | Possible | Statement only (or none with RCSI) | No |
| `REPEATABLE READ` | No | No | Possible | Until `COMMIT` | No |
| `SERIALIZABLE` | No | No | No | Until `COMMIT` | Yes |
| `SNAPSHOT` | No | No | No (snapshot view) | No (reads versions) | No |
| `READ COMMITTED` + RCSI | No | Possible | Possible | No (reads versions) | No |

- **`READ UNCOMMITTED`** — reads uncommitted data (dirty reads). Equivalent to `WITH (NOLOCK)`. Useful only for rough dashboards or metadata checks where wrong data is acceptable.
- **`READ COMMITTED`** — default. Shared locks are held only for the current statement, so you never read uncommitted data, but a re-read can change and new rows can appear.
- **`REPEATABLE READ`** — shared locks are held until the transaction ends, so rows you read cannot change, but new rows matching the predicate (phantoms) can still appear.
- **`SERIALIZABLE`** — adds **key-range locks** on index ranges so no new rows can match your predicate until you commit. Strongest isolation, highest blocking.
- **`SNAPSHOT`** — transaction-level row-versioning isolation: every statement in the transaction sees the database as of transaction start.
- **`READ COMMITTED SNAPSHOT` (RCSI)** — makes the `READ COMMITTED` level itself read row versions instead of taking shared locks (statement-level snapshot).

```sql
-- Session-level isolation level (applies until changed)
SET TRANSACTION ISOLATION LEVEL READ COMMITTED;

-- Per-query table hint examples
SELECT * FROM dbo.Orders WITH (NOLOCK);           -- READ UNCOMMITTED for this query
SELECT * FROM dbo.Orders WITH (REPEATABLEREAD);   -- REPEATABLE READ locks
SELECT * FROM dbo.Orders WITH (HOLDLOCK);         -- SERIALIZABLE for this table

-- Check current session isolation level
SELECT transaction_isolation_level FROM sys.dm_exec_sessions WHERE session_id = @@SPID;
```

## 2. SNAPSHOT isolation and RCSI

![SNAPSHOT isolation and READ COMMITTED SNAPSHOT (RCSI) using row versions](image:1)

Both options use the **tempdb version store** and require database-level configuration.

- **`SNAPSHOT` isolation** requires `ALLOW_SNAPSHOT_ISOLATION ON`. Once enabled, a transaction started with `SET TRANSACTION ISOLATION LEVEL SNAPSHOT` reads a consistent snapshot for its entire lifetime.
  - Readers never block writers and writers never block readers.
  - If two concurrent snapshot transactions update the same row, the second one fails with **error 3960** (snapshot isolation transaction aborted due to update conflict) and must be retried.
- **RCSI** requires `READ_COMMITTED_SNAPSHOT ON`. It changes how the default `READ COMMITTED` level works: each **statement** reads the version of each row that was committed when the statement started.
  - Readers no longer block writers, and writers no longer block readers, for normal `READ COMMITTED` queries.
  - Because it is statement-level, a re-read in the same transaction can still see newer committed data (non-repeatable / phantom reads are still possible).
- **Check the current session level:** `SELECT transaction_isolation_level FROM sys.dm_exec_sessions WHERE session_id = @@SPID;`.

```sql
ALTER DATABASE Sales SET ALLOW_SNAPSHOT_ISOLATION ON;   -- enables SNAPSHOT isolation
ALTER DATABASE Sales SET READ_COMMITTED_SNAPSHOT ON;   -- enables RCSI

SET TRANSACTION ISOLATION LEVEL SNAPSHOT;
BEGIN TRAN;
  SELECT OrderID, Total FROM dbo.Orders WHERE OrderID = 42;   -- sees the start-of-tran snapshot
COMMIT;
```

> Enabling RCSI changes the behavior of **all** `READ COMMITTED` queries in that database. Test applications that rely on blocking semantics or `WITH (READCOMMITTEDLOCK)` (which forces locking even when RCSI is on).

## 3. Lock-based vs row-versioning isolation

![Lock-based vs row-versioning isolation comparison](image:2)

| Aspect | Lock-based (`READ UNCOMMITTED` … `SERIALIZABLE`) | Row-versioning (`RCSI`, `SNAPSHOT`) |
|---|---|---|
| Mechanism | Shared / exclusive / update / intent / range locks | Row versions in the version store (tempdb) |
| Reader vs writer | Block each other (`S` conflicts with `X`) | Do not block each other |
| When enabled | Always available | Requires database option `ON` + `SNAPSHOT` session setting for SNAPSHOT |
| Main cost | Blocking, deadlocks, lock timeouts, lock memory | Version-store growth in tempdb; update conflicts (error 3960) for SNAPSHOT |
| Anomalies | Dirty reads at `READ UNCOMMITTED`; phantoms until `SERIALIZABLE` | No dirty / non-repeatable / phantom reads; **write skew still possible** |

- **Lock-based isolation** gives precise control at the cost of waiting. It is the default behavior for most OLTP systems.
- **Row-versioning isolation** avoids reader/writer blocking, which is why **RCSI is a common quick win** for read-heavy workloads with writer contention.
- Row versioning does **not** make every business rule safe: write skew can still happen under `SNAPSHOT` unless you serialize the conflicting logic (for example with `UPDLOCK` / `HOLDLOCK` or `SERIALIZABLE`).

## 4. Choosing the appropriate isolation level

![Choosing an isolation level and when to change it](image:3)

| Situation | Try first | Notes |
|---|---|---|
| Normal OLTP transaction | `READ COMMITTED` (default) | Usually enough; keep transactions short |
| Reports block writers / readers block writers | RCSI (`READ_COMMITTED_SNAPSHOT ON`) | Statement-level versions; watch tempdb version store |
| Report needs one consistent snapshot | `SNAPSHOT` isolation | Handle error 3960 update conflicts with retry |
| A value must not change while re-read | `REPEATABLE READ` | Shared locks held until `COMMIT` |
| No new matching rows in a range | `SERIALIZABLE` | Key-range locks; most blocking |
| Rough dashboard, wrong data acceptable | `READ UNCOMMITTED` / `NOLOCK` | Never use for money, decisions or validation |
| Need `READ COMMITTED` to ignore versions in a RCSI DB | `WITH (READCOMMITTEDLOCK)` | Forces lock-based read for that query |

**Rules of thumb:**

- Start with the default `READ COMMITTED`; raise isolation only for a proven anomaly.
- Do **not** jump to `NOLOCK` just to “fix” blocking — prefer fixing indexes / queries, then consider RCSI.
- Isolation is a **session setting**; table hints override it for one statement. Mixed isolation levels in one app are common, so document them.
- Row versioning is not free: monitor tempdb version-store growth and retry snapshot conflicts.

> **Interview:** "What is the difference between RCSI and SNAPSHOT isolation?" → RCSI makes `READ COMMITTED` use a statement-level row version; SNAPSHOT gives a transaction-level snapshot and can raise update-conflict error 3960 when two snapshot transactions modify the same row. RCSI never raises 3960.

## Quick interview round

| Question | One-line answer |
|---|---|
| Default isolation level in SQL Server? | `READ COMMITTED`. |
| Which level allows dirty reads? | `READ UNCOMMITTED` (same as `NOLOCK`). |
| Which level prevents phantom reads with locks? | `SERIALIZABLE`, using key-range locks. |
| Difference between `READ COMMITTED` and `REPEATABLE READ`? | `READ COMMITTED` releases shared locks at statement end; `REPEATABLE READ` holds them until transaction end. |
| Which DB option enables RCSI? | `READ_COMMITTED_SNAPSHOT ON`. |
| Which DB option is required for SNAPSHOT isolation? | `ALLOW_SNAPSHOT_ISOLATION ON`. |
| What error does a SNAPSHOT update conflict raise? | Error 3960. |
| How do you inspect the current session isolation level? | `sys.dm_exec_sessions.transaction_isolation_level` for `@@SPID`. |
| Does SNAPSHOT prevent write skew? | No — it prevents dirty/non-repeatable/phantom reads but not write skew. |
