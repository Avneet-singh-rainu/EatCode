# Deadlocks: Detection, Diagnosis, Prevention & Retry

**Module 6 · Part 6 of 8** · Next: Row Versioning: Version Store, Cleanup & Optimistic Concurrency

**Level:** Essential → Advanced · **Stack:** SQL Server, T-SQL · **Read after:** Locking Mechanisms (Module 6, Part 5)

**In one line:** A deadlock is a cycle of transactions waiting for each other's locks; SQL Server detects the cycle, rolls back a victim with error 1205, and your job is to prevent cycles and safely retry the victim.

## Learning goal

Explain deadlock fundamentals and the wait-for graph, identify the deadlock victim and priority, capture and read deadlock graphs and Extended Events reports, prevent deadlocks with consistent access order / short transactions / proper indexes, and implement an application-level retry strategy for error 1205.

## 1. Deadlock cycle and victim

![Deadlock cycle: T1 waits for row B, T2 waits for row A](image:0)

- A **deadlock** requires a **cycle**: T1 holds lock on A and waits for B, while T2 holds lock on B and waits for A. Neither can proceed until the other releases — so SQL Server must intervene.
- **Wait-for graph:** nodes are transactions; an edge `T1 → T2` means “T1 is waiting for a lock held by T2”. A cycle in this graph is a deadlock.
- **Deadlock detection:** when a wait would close a cycle, SQL Server's lock monitor detects it (and also runs periodic checks).
- **Victim and resolution:** SQL Server chooses one transaction as the **deadlock victim**, rolls it back and returns **error 1205** to that session. The other transaction continues.
- **Deadlock priority:** `SET DEADLOCK_PRIORITY LOW | NORMAL | HIGH | -10 … 10`. The session with the lower priority is chosen as victim; if priorities are equal, SQL Server usually picks the transaction with the lowest rollback cost.

```sql
-- Typical two-transaction deadlock
-- T1: UPDATE dbo.Accounts SET Balance -= 10 WHERE AccountID = 1;  -- locks row 1
-- T2: UPDATE dbo.Accounts SET Balance -= 10 WHERE AccountID = 2;  -- locks row 2
-- T1: UPDATE dbo.Accounts SET Balance += 10 WHERE AccountID = 2;  -- waits for T2
-- T2: UPDATE dbo.Accounts SET Balance += 10 WHERE AccountID = 1;  -- cycle → error 1205

SET DEADLOCK_PRIORITY LOW;     -- lower priority = first deadlock victim
SET DEADLOCK_PRIORITY NORMAL;  -- default
SET DEADLOCK_PRIORITY HIGH;    -- prefer others to be victims
```

**Deadlock vs lock timeout:** a deadlock raises **error 1205** after SQL Server resolves the cycle; a lock timeout raises **error 1222** when `LOCK_TIMEOUT` expires while waiting for a lock. SNAPSHOT update conflicts raise **error 3960**.

## 2. Deadlock graphs and Extended Events

![Deadlock detection, graphs and Extended Events](image:1)

- A **deadlock graph** is XML describing the deadlock:
  - **`process-list`** — the sessions/transactions involved, their SQL text, isolation level, lock mode and **victim** marker.
  - **`resource-list`** — the locks/resources (OBJECT, KEY, PAGE, RID, etc.) and which process owns or requests each one.
  - **`victim-list`** — which process was chosen as victim.
- **Extended Events (XE)** already capture deadlocks in the default **`system_health`** session via the `xml_deadlock_report` event. You can inspect it in SSMS (Management → Extended Events → Sessions → system_health → ring_buffer / event_file), or create a dedicated session with an event file target.
- **Read the graph** to find the two conflicting queries, their object/index, lock modes (`S`, `X`, `U`, range) and the access order. That tells you which index or code path to fix.

```sql
-- Capture deadlocks in a dedicated XE session
CREATE EVENT SESSION Deadlocks ON SERVER
  ADD EVENT sqlserver.xml_deadlock_report
  ADD TARGET package0.event_file (SET filename = N'Deadlocks.xel')
  WITH (MAX_DISPATCH_LATENCY = 5 SECONDS);

ALTER EVENT SESSION Deadlocks ON SERVER STATE = START;

-- Read the deadlock graph XML from the session file
SELECT CAST(event_data AS XML) AS DeadlockGraph
FROM sys.fn_xe_file_target_read_file('Deadlocks*.xel', NULL, NULL, NULL);
```

## 3. Deadlock prevention

![Deadlock prevention: consistent access order, short transactions, indexes, lower lock footprint](image:2)

| Technique | Why it works |
|---|---|
| **Consistent access order** | If every transaction touches tables/rows in the same order (e.g., lower AccountID first), a wait cycle cannot form |
| **Reduce transaction duration** | Commit as soon as the work is done; never wait for user input, HTTP calls or `WAITFOR` inside a transaction |
| **Fix indexes** | Missing indexes cause scans that lock many rows/pages; key-lookup deadlocks are fixed with covering indexes |
| **Lower lock footprint** | Keep transactions small, avoid lock escalation, use RCSI / SNAPSHOT to remove reader-writer conflicts, use `READPAST` + `UPDLOCK` for queues |
| **Batch large DML** | Deleting or updating millions of rows in one transaction escalates locks; split into batches |
| **Consistent isolation/hints** | Don't mix lock-based and version-based access patterns on the same hot rows unless intentional |

```sql
-- Same order in every procedure: debit/credit by AccountID order
BEGIN TRAN;
  UPDATE dbo.Accounts SET Balance -= 100 WHERE AccountID = 1;
  UPDATE dbo.Accounts SET Balance += 100 WHERE AccountID = 2;
COMMIT;
-- If (fromID > toID), swap the IDs before running the two UPDATEs.
```

**Index-related deadlocks** deserve special attention:

- A nonclustered index update plus a key lookup on the clustered index can acquire locks in different orders for two sessions → covering index or different plan breaks the cycle.
- A scan (missing index) takes many row/page locks and often escalates; the fix may be a seekable index rather than a lock hint.
- Statistics / parameter sniffing can produce a scan plan for one parameter value and a seek plan for another; check the deadlock graph's SQL and plan.

## 4. Application-level retry strategy

![Application-level deadlock retry strategy: retry only error 1205 with backoff and idempotency](image:3)

Deadlocks can be reduced but never guaranteed to zero — so applications must handle error 1205.

- **Retry only the deadlock victim error (1205).** The victim transaction was already rolled back by SQL Server; other errors (constraint violations, 1222 lock timeouts, 3960 snapshot conflicts) need their own handling.
- **Backoff with jitter:** wait a short random time (for example 50–500 ms), then increase exponentially; a random component avoids both sessions retrying in lockstep.
- **Cap attempts:** retry 3–5 times, log the final failure and alert if it persists. Unlimited retries can amplify contention.
- **Make the transaction idempotent:** a retry must not double-insert or double-charge. Use a unique key / client request ID / `MERGE`, or check committed state before recreating work.
- **Don't swallow the error:** rethrow if it is not 1205 or attempts are exhausted.

```sql
DECLARE @attempt INT = 0, @maxAttempts INT = 5;

WHILE 1 = 1
BEGIN
  BEGIN TRY
    EXEC dbo.usp_Transfer @From = 1, @To = 2, @Amt = 100;   -- idempotent unit of work
    BREAK;
  END TRY
  BEGIN CATCH
    IF ERROR_NUMBER() <> 1205 OR @attempt >= @maxAttempts THROW;  -- not 1205 or out of tries
    SET @attempt += 1;
    WAITFOR DELAY '00:00:00.100';   -- use randomized exponential backoff in real code
  END CATCH
END;
```

> **Interview:** "How do you handle deadlocks?" → Prevent them with consistent access order, short transactions and covering indexes; capture graphs via Extended Events (`xml_deadlock_report`) to find the real cause; and retry error 1205 with jittered exponential backoff and idempotent logic. Never retry all errors blindly.

## Quick interview round

| Question | One-line answer |
|---|---|
| What is a deadlock? | A cycle of transactions each waiting for a lock held by another. |
| What error does the deadlock victim get? | Error 1205. |
| What is a wait-for graph? | A graph of transactions and waits; a cycle means deadlock. |
| How does SQL Server choose the victim? | Lowest `DEADLOCK_PRIORITY`; if equal, usually the transaction with the lowest rollback cost. |
| How do you see deadlock details? | Extended Events `xml_deadlock_report` (system_health by default or a custom XE session) — process-list, resource-list, victim-list. |
| Difference between 1205 and 1222? | 1205 = deadlock victim; 1222 = lock timeout (`LOCK_TIMEOUT`). |
| Best prevention? | Consistent access order, short transactions, proper indexes, lower lock footprint. |
| What is a key-lookup deadlock? | Two sessions update a nonclustered index and clustered key lookup in opposite order; fix with a covering index. |
| What must a retry loop guarantee? | Only retry 1205, use jittered backoff + cap, and make the operation idempotent. |
