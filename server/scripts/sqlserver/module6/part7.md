# Row Versioning: Version Store, Cleanup & Optimistic Concurrency

**Module 6 · Part 7 of 8** · Next: Distributed Transactions: MSDTC, Two-Phase Commit & Coordination

**Level:** Intermediate → Advanced · **Stack:** SQL Server, T-SQL · **Read after:** Deadlocks (Module 6, Part 6)

**In one line:** Row versioning keeps old committed versions so readers never block writers — stored in tempdb for snapshot isolation / RCSI, and in the user database as the Persistent Version Store (PVS) for Accelerated Database Recovery.

## Learning goal

Explain the version store and tempdb version store, describe the Persistent Version Store (PVS) in ADR, use SNAPSHOT isolation and RCSI, explain row-version cleanup and the impact of long-running transactions and version-store growth, and implement optimistic concurrency with `rowversion` or snapshot conflict detection.

## 1. Where row versions live

![Row versions: where they live and who reads them](image:0)

When a row is updated (or deleted), SQL Server can copy the **old committed version** to a **version store** and link it to the current row.

- **What creates versions:** `SNAPSHOT` isolation and RCSI readers, `AFTER` triggers (they use `inserted` / `deleted` row images), online index rebuilds, MARS sessions and some `DBCC` operations.
- **tempdb version store:** the default version store for snapshot isolation and RCSI. It holds version records (old row data, transaction sequence number, pointer to the next version) plus a version-store index. It is **transient** — cleared on SQL Server restart.
- **PVS = Persistent Version Store:** part of **Accelerated Database Recovery (ADR)**. PVS stores row versions **in the user database**, not in tempdb, so they **survive a restart**. ADR uses PVS for fast rollback and fast recovery; it is **not** the store that serves SNAPSHOT / RCSI readers — those still use the tempdb version store.

```sql
-- Check how much tempdb version store each database is using (MB)
SELECT * FROM sys.dm_tran_version_store_space_usage;

-- Inspect version records and biggest generators
SELECT COUNT(*) AS version_rows,
       SUM(record_length_first_part_in_bytes) AS bytes
FROM sys.dm_tran_version_store;
SELECT * FROM sys.dm_tran_top_version_generators;

-- ADR / PVS stats (SQL Server 2019+)
SELECT * FROM sys.dm_tran_persistent_version_store_stats;
```

> Snapshot isolation / RCSI must be enabled at the database level: `ALTER DATABASE Sales SET ALLOW_SNAPSHOT_ISOLATION ON;` for `SNAPSHOT`, and `ALTER DATABASE Sales SET READ_COMMITTED_SNAPSHOT ON;` for RCSI.

## 2. Version store growth and cleanup

![Version store growth and cleanup](image:1)

Old versions are deleted only when **no open transaction can still need them** — the cleanup horizon is determined by the oldest relevant open transaction.

- **Version created → still needed? → cleanup thread removes old records → tempdb space is reused.** Cleanup is automatic and background; you never delete version records by hand.
- **What makes the version store grow:**
  - long-running `SNAPSHOT` / RCSI transactions and open explicit transactions that never commit,
  - heavy update workload with active readers,
  - triggers, online index rebuilds and MARS,
  - idle sessions holding an open transaction.
- **Why long-running transactions matter:** a single transaction opened hours ago can pin millions of versions, so tempdb (or PVS) keeps growing. This is the most common cause of unexpected version-store growth.
- **Keeping it healthy:** commit quickly, kill/fix idle open transactions, size tempdb with room for version store, monitor top version generators, and watch PVS when ADR is enabled.
- **PVS cleanup** is handled by the persistent version cleaner, but long-running transactions can hold back PVS cleanup too.

```sql
-- Find the oldest open transactions that may hold back cleanup
SELECT transaction_id, transaction_begin_time, session_id, transaction_type
FROM sys.dm_tran_active_transactions
ORDER BY transaction_begin_time;

-- Snapshot transactions that are still active
SELECT * FROM sys.dm_tran_active_snapshot_database_transactions;
```

## 3. Optimistic concurrency with ROWVERSION

![Optimistic concurrency: ROWVERSION + snapshot checks](image:2)

**`ROWVERSION` (a.k.a. `rowversion`)** is an 8-byte binary column that SQL Server updates automatically on every `INSERT` / `UPDATE` of the row. It is the standard optimistic concurrency token.

| Fact about `ROWVERSION` | Detail |
|---|---|
| Size / type | `binary(8)` / `rowversion` (`timestamp` is a deprecated alias) |
| Automatic | SQL Server generates it; you cannot set it explicitly |
| One per table | A table can have only one `rowversion` column |
| Uniqueness | Unique within the database; changes on every update, so it is a poor primary key |
| Not a date/time | Just an incrementing binary value — don't use it as a timestamp or business key |
| Role | Optimistic concurrency token (ORMs / ETags / `WHERE RowVer = @rv`) |

```sql
CREATE TABLE dbo.Orders (
  OrderID INT PRIMARY KEY,
  Total   DECIMAL(12,2),
  Notes   NVARCHAR(200),
  RowVer  ROWVERSION NOT NULL        -- auto-updated on every change
);

-- 1) Read the row and keep the rowversion in the app (@rv)
SELECT OrderID, Total, Notes, RowVer FROM dbo.Orders WHERE OrderID = @id;

-- 2) Save only if nobody else changed the row since we read it
UPDATE dbo.Orders
SET Total = @newTotal, Notes = @notes
WHERE OrderID = @id AND RowVer = @rv;

-- 3) 0 rows affected = conflict: reload, show the user, or retry
IF @@ROWCOUNT = 0
  THROW 50020, 'Row changed by another user — reload and retry.', 1;
```

**Other optimistic concurrency checks:**

- **SNAPSHOT isolation:** if two snapshot transactions update the same row, the second gets **error 3960**; catch it and retry/reload.
- **Compare old values** in the `WHERE` clause (all original columns) — simple but brittle if the schema changes.
- **Business version / `UpdatedAt` column:** compare an application-managed version number.
- `rowversion` is cheap (8 bytes) and works without holding locks between read and write; readers are never blocked.

**Optimistic vs pessimistic:** optimistic concurrency is best for low-conflict, read-heavy web apps (detect conflict at save time, retry/reload). Pessimistic concurrency (`UPDLOCK`, `HOLDLOCK`, `SERIALIZABLE`) is better when conflicts are frequent or very costly, because it makes the second writer wait up front.

> **Interview:** "Tempdb version store vs PVS?" → Tempdb version store is the transient store used by SNAPSHOT / RCSI readers and cleared on restart. PVS is the Persistent Version Store in the user database used by Accelerated Database Recovery (ADR); it survives restart and speeds up rollback/recovery, but it is not a replacement for tempdb snapshot versioning.

## Quick interview round

| Question | One-line answer |
|---|---|
| What is a version store? | Storage for old committed row versions so snapshot/trigger/online-index readers can see a consistent view without blocking. |
| Where does the snapshot version store live? | In `tempdb`; cleared on restart. |
| What is PVS? | Persistent Version Store in the user database, part of ADR; survives restart and accelerates rollback/recovery. |
| What makes the version store grow? | Long-running/open transactions, heavy updates with active readers, triggers, online index rebuilds. |
| How is the version store cleaned up? | Automatically by a background cleanup thread once no open transaction needs the versions. |
| RCSI vs SNAPSHOT? | RCSI = statement-level versions for `READ COMMITTED`; SNAPSHOT = transaction-level snapshot and can raise 3960 update conflicts. |
| What is `rowversion`? | An 8-byte binary column auto-updated on every row change, used as an optimistic concurrency token. |
| What error does SNAPSHOT update conflict raise? | Error 3960. |
| Why not use `rowversion` as a primary key? | It changes on every update and is only a concurrency token, not a stable key. |
