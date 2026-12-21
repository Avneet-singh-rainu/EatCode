# Concurrency Problems: Anomalies, Blocking, Deadlocks & Race Conditions

**Module 6 · Part 4 of 8** · Next: Locking Mechanisms: Modes, Granularity, Compatibility & Hints

**Level:** Essential → Advanced · **Stack:** SQL Server, T-SQL · **Read after:** Isolation Levels (Module 6, Part 3)

**In one line:** Concurrency bugs come from transactions interleaving — some are data anomalies prevented by isolation levels, while others are waiting, deadlocks or logic races you must design away.

## Learning goal

Identify dirty reads, non-repeatable reads, phantom reads, lost updates, read skew and write skew; explain blocking, deadlocks, lock escalation, latch contention and race conditions; and compare optimistic vs pessimistic concurrency.

## 1. Read anomalies: dirty, non-repeatable and phantom reads

![Dirty reads, non-repeatable reads and phantom reads](image:0)

| Anomaly | What happens | Prevented by (lock-based) |
|---|---|---|
| **Dirty read** | T2 reads a value T1 wrote but has not committed; T1 later rolls back | `READ COMMITTED` and above (or RCSI / SNAPSHOT) |
| **Non-repeatable read** | T1 reads a row, T2 updates or deletes and commits it, T1 re-reads and sees a different value/missing row | `REPEATABLE READ` and above |
| **Phantom read** | T1 runs a range query, T2 inserts a matching row and commits, T1 re-runs and gets an extra row | `SERIALIZABLE` (key-range locks) or `SNAPSHOT` |

```sql
-- Dirty read under READ UNCOMMITTED
-- T1: BEGIN TRAN; UPDATE Accounts SET Balance = 0 WHERE AccountID = 1;  (not committed)
-- T2: SET TRANSACTION ISOLATION LEVEL READ UNCOMMITTED;
--     SELECT Balance FROM Accounts WHERE AccountID = 1;   -- reads 0
-- T1: ROLLBACK;   → T2 saw a value that never existed

-- Non-repeatable read
-- T1: SELECT Balance ... -- 100
-- T2: UPDATE ... SET Balance = 200 WHERE AccountID = 1; COMMIT;
-- T1: SELECT Balance ... -- 200 (same row, different value)

-- Phantom read
-- T1: SELECT COUNT(*) FROM Orders WHERE Status = 'New'; -- 5
-- T2: INSERT INTO Orders (Status) VALUES ('New'); COMMIT;
-- T1: same SELECT -- 6
```

## 2. Lost updates, read skew and write skew

![Lost updates, read skew and write skew with fixes](image:1)

These bugs can happen even when every single statement is correct and even under `READ COMMITTED`.

- **Lost update (read-modify-write race):** T1 and T2 both read `Balance = 100`, then each writes a new absolute value. T1 writes 80, T2 writes 70 — T1's debit is lost.
  - **Fix:** make the update atomic: `UPDATE dbo.Accounts SET Balance = Balance - @amount WHERE AccountID = @id;` or read with `WITH (UPDLOCK, HOLDLOCK)`.
- **Read skew:** a transaction reads related data twice while another transaction commits a change in between, so it observes half old and half new data (for example, T1 sums A + B as 50 + 50, T2 moves 20 from A to B, T1 re-reads 30 + 70).
  - **Fix:** use a transaction-level consistent snapshot (`SNAPSHOT`) or hold locks (`REPEATABLE READ` / `SERIALIZABLE`).
- **Write skew:** two transactions read a shared condition, each writes a **different** row, and together they break an invariant. Example: an on-call rule requires at least one doctor on call; T1 and T2 each see two doctors on call and each sets a different doctor off — now zero are on call.
  - **Fix:** `SERIALIZABLE` (or `WITH (UPDLOCK, HOLDLOCK)` on the shared predicate rows) to serialize the check. `RCSI` and `SNAPSHOT` alone do **not** prevent write skew.

```sql
-- Lost update: both transactions overwrite each other
-- T1: UPDATE dbo.Accounts SET Balance = 100 - 20 WHERE AccountID = 1;
-- T2: UPDATE dbo.Accounts SET Balance = 100 - 30 WHERE AccountID = 1;
-- FIX: UPDATE dbo.Accounts SET Balance = Balance - @amt WHERE AccountID = 1;

-- Read-modify-write with an update lock
SELECT @balance = Balance FROM dbo.Accounts WITH (UPDLOCK, HOLDLOCK) WHERE AccountID = @id;
-- ... validate ...
UPDATE dbo.Accounts SET Balance = @balance - @amt WHERE AccountID = @id;
```

## 3. Blocking, deadlocks and other contention

![Blocking, deadlocks, lock escalation, latch contention and race conditions](image:2)

| Term | What it means | Typical symptom / fix |
|---|---|---|
| **Blocking** | T2 waits for a lock held by T1; resolves when T1 commits or rolls back | Long waits, app timeouts; find blockers via `sys.dm_exec_requests.blocking_session_id` |
| **Deadlock** | Cycle: T1 holds A, wants B; T2 holds B, wants A | SQL Server kills a victim with **error 1205**; retry the victim |
| **Lock timeout** | A blocked session gives up after `LOCK_TIMEOUT` | **Error 1222**; different from deadlock |
| **Lock escalation** | Many row/page locks convert to a table lock (roughly 5,000 locks) | Less memory/CPU but blocks the whole table; batch work |
| **Latch contention** | Lightweight latches protect in-memory pages/structures; waits are short but can pile up | Hot page (usually last-page insert) → `PAGELATCH_EX/UP` waits; hash partition / use identity wisely / optimize hot spots |
| **Race condition** | Application/timing bug where interleaving changes the result | Fix with constraints, atomic statements, locks or a serializable transaction |

```sql
-- See current blocking chains
SELECT session_id, blocking_session_id, wait_type, wait_time_ms
FROM sys.dm_exec_requests
WHERE blocking_session_id <> 0;

-- Give up after 5 seconds instead of waiting forever (error 1222)
SET LOCK_TIMEOUT 5000;
```

> **Blocking is not a deadlock.** Blocking is normal waiting that ends when the holder finishes. A deadlock is a **cycle** that will never resolve on its own, so SQL Server chooses a victim and rolls it back. Most deadlocks are avoided by consistent access order, short transactions and proper indexes.

## 4. Optimistic vs pessimistic concurrency

![Optimistic vs pessimistic concurrency](image:3)

| Aspect | Pessimistic concurrency | Optimistic concurrency |
|---|---|---|
| Idea | Lock data before touching it; others wait | Read without long-held locks; detect conflict when saving |
| Examples | `UPDLOCK` / `HOLDLOCK`, `SERIALIZABLE`, row/table locks | `ROWVERSION` / `rowversion` check, compare old values in `WHERE`, SNAPSHOT update conflicts (3960) |
| Best when | Conflicts are frequent or very costly; short critical sections | Conflicts are rare; read-heavy apps; web/ORMs with reload-and-retry |
| Risks | Blocking, deadlocks, timeouts | Conflicts fail late; app needs retry/reload logic; snapshot conflicts |

- **Pessimistic** prevents the conflict up front by making others wait. It is simple to reason about but reduces concurrency.
- **Optimistic** lets both proceed, then checks at write time whether the data changed. The failed writer gets zero rows affected (or error 3960 under SNAPSHOT) and must handle it.
- In practice, combine them: short pessimistic locks for a critical counter/queue, optimistic checks for user-edited forms.

> **Interview:** "Lost update vs write skew?" → Lost update is two transactions overwriting the same row's value (fix with atomic update or `UPDLOCK`). Write skew is two transactions updating different rows after reading a shared invariant, together breaking it (fix with `SERIALIZABLE` or `UPDLOCK, HOLDLOCK` on the shared rows); snapshot isolation does not prevent write skew.

## Quick interview round

| Question | One-line answer |
|---|---|
| Which isolation prevents dirty reads? | `READ COMMITTED` and above (and RCSI / SNAPSHOT). |
| Which isolation prevents non-repeatable reads? | `REPEATABLE READ` and above. |
| Which isolation prevents phantoms? | `SERIALIZABLE` (key-range locks) or `SNAPSHOT`. |
| Blocking vs deadlock? | Blocking is waiting for a lock; deadlock is a cycle resolved by killing a victim with error 1205. |
| What error is a lock timeout? | Error 1222 (`LOCK_TIMEOUT`). |
| What causes lock escalation? | A statement accumulates many row/page locks (around 5,000), so SQL Server escalates to a table lock. |
| Latch vs lock? | Locks protect logical data in transactions (can be tuned by isolation/hints); latches are short internal in-memory page protection waits. |
| How do you prevent write skew? | Add `SERIALIZABLE` or `(UPDLOCK, HOLDLOCK)`; snapshot-based isolation alone does not prevent it. |
| How do you fix a lost update? | Atomic update (`Balance = Balance - @amt`) or lock read-modify-write with `UPDLOCK, HOLDLOCK` / `ROWVERSION` check. |
