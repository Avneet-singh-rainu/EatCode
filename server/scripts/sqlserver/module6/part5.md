# Locking Mechanisms: Modes, Granularity, Compatibility & Hints

**Module 6 · Part 5 of 8** · Next: Deadlocks: Detection, Diagnosis, Prevention & Retry

**Level:** Essential → Advanced · **Stack:** SQL Server, T-SQL · **Read after:** Concurrency Problems (Module 6, Part 4)

**In one line:** SQL Server protects data with locks at different granularities and modes; the compatibility matrix decides who waits, and hints let a single query override lock behavior.

## Learning goal

Describe shared, exclusive, update, intent, schema and key-range locks; explain row, page, table and database lock granularity plus lock escalation; read the lock compatibility matrix; and use `UPDLOCK`, `HOLDLOCK`, `ROWLOCK`, `TABLOCK`, `NOLOCK`, `READPAST` and `NOWAIT` correctly.

## 1. Lock modes

![Lock modes and lock resources](image:0)

| Lock | Name | Purpose | Conflicts with |
|---|---|---|---|
| **S** | Shared | Reading data; multiple readers can hold S together | X, U |
| **X** | Exclusive | Modifying data (or reading with intent to modify); one owner | All other locks |
| **U** | Update | Reading with the intention of updating later; only one U at a time | S, U, X (compatible with IS) |
| **IS** | Intent Shared | Marks that shared locks are held on lower-level resources (page/row) | X (and incompatible higher locks) |
| **IX** | Intent Exclusive | Marks that exclusive locks are held on lower-level resources | S, U, X, SIX |
| **SIX** | Shared + Intent Exclusive | Reads the whole resource and intends to update some rows below | Everything except IS |
| **Sch-S** | Schema Stability | Keeps schema stable while queries compile/run | Sch-M |
| **Sch-M** | Schema Modification | DDL (`ALTER TABLE`, `DROP TABLE`, …) needs exclusive schema access | All locks |
| **Key-range** | Range lock | Locks an index-key range so new rows cannot appear (`SERIALIZABLE`) | Conflicting range/row locks |

- **U (update) lock** solves the classic “read then maybe update” deadlock: two readers with S locks both try to upgrade to X — only one can convert, so use U from the start.
- **Intent locks (IS, IX, SIX)** live at table/page level and signal what is locked below. They let SQL Server check compatibility at the table level without inspecting every row lock.
- **Schema locks:** `Sch-S` is held while queries compile/execute; `Sch-M` is needed by DDL. A long-running query blocks DDL, and DDL in progress blocks new queries.
- **Key-range locks** exist only on indexes (not heaps) and are used by `SERIALIZABLE` to prevent phantom reads.

## 2. Lock granularity and escalation

![Lock granularity, escalation and schema locks](image:1)

SQL Server chooses the lock granularity automatically — fine locks give more concurrency, coarse locks give less overhead.

| Granularity | Resource | Notes |
|---|---|---|
| **Database** | Whole database | Used for database-wide operations and as the root of the intent-lock hierarchy |
| **Table** | Table / object | Coarse; blocks most other work; used for escalation, `TABLOCK`, DDL |
| **Page** | 8 KB data/index page | Holds multiple rows; typical in scans |
| **Row / Key** | Heap row (`RID`) or index row (`KEY`) | Finest; best concurrency, most lock overhead |

- **Lock escalation** converts many row/page locks held by a statement into a single **table lock** — roughly when a statement acquires around 5,000 locks (or lock-memory pressure hits a threshold). It saves memory/CPU but blocks others from the whole table.
- Control escalation per table: `ALTER TABLE dbo.Orders SET (LOCK_ESCALATION = AUTO | TABLE | DISABLE);`. Avoid large unbounded DML in one transaction; batch deletes/updates.
- **DDL and busy tables:** an `ALTER TABLE` or index rebuild needs `Sch-M`; it waits for running queries and then blocks new ones. Use online operations / maintenance windows where possible.

```sql
-- Find what is locking what
SELECT request_session_id, resource_type, request_mode, request_status, COUNT(*) AS locks
FROM sys.dm_tran_locks
GROUP BY request_session_id, resource_type, request_mode, request_status;

-- Ask for finer locks (hints are preferences, not guarantees against escalation)
SELECT * FROM dbo.Orders WITH (ROWLOCK) WHERE OrderID = 42;
```

## 3. Lock compatibility matrix

![Lock compatibility matrix](image:2)

| Held ↓ / Request → | S | U | X | IS | IX | SIX |
|---|---|---|---|---|---|---|
| **S** | Yes | No | No | Yes | No | No |
| **U** | No | No | No | Yes | No | No |
| **X** | No | No | No | No | No | No |
| **IS** | Yes | Yes | No | Yes | Yes | Yes |
| **IX** | No | No | No | Yes | Yes | No |
| **SIX** | No | No | No | Yes | No | No |

- **Read the matrix** as: row = lock already held, column = new request. **Yes** means the request is granted; **No** means it waits (or fails if `NOWAIT` / lock timeout).
- `X` conflicts with everything. `IS` is compatible with almost everything; `S` and `U` are compatible with `IS`, and `S` with `S`.
- Compatibility is evaluated on the **same resource**. Locks on different rows (or different keys) usually do not conflict at all.
- Schema locks follow their own rule: `Sch-S` is compatible with all locks except `Sch-M`; `Sch-M` conflicts with everything.

## 4. Lock hints in practice

![Lock hints in practice: UPDLOCK, HOLDLOCK, ROWLOCK, TABLOCK, NOLOCK, READPAST, NOWAIT](image:3)

| Hint | What it does | Use / caution |
|---|---|---|
| **`UPDLOCK`** | Takes update locks on read rows and holds them until `COMMIT`/`ROLLBACK` | Read-then-update patterns; prevents lost updates and S→X conversion deadlocks |
| **`HOLDLOCK`** | Holds shared locks until end of transaction and uses serializable semantics for the table | With `UPDLOCK` to serialize a range; blocks writers while held |
| **`ROWLOCK`** | Prefers row-level locks over page/table locks | Narrow queries; not a hard guarantee — escalation or scans can still lock more |
| **`TABLOCK`** | Takes a table-level lock for the statement | Batch jobs / maintenance windows; blocks concurrent writers |
| **`NOLOCK`** | Same as `READ UNCOMMITTED`: no shared locks, reads uncommitted data | Dirty, missing and duplicate reads possible — avoid for money or decisions |
| **`READPAST`** | Skips rows/pages that are locked by other sessions instead of waiting | Queue consumers (`READPAST, ROWLOCK, UPDLOCK`); not a correctness lock for arbitrary reads |
| **`NOWAIT`** | Returns immediately with error **1222** if a required lock cannot be granted | Interactive apps that prefer a fast failure and retry |

```sql
-- Safe read-modify-write: lock the row until the transaction ends
SELECT @balance = Balance
FROM dbo.Accounts WITH (UPDLOCK, HOLDLOCK)
WHERE AccountID = @id;

-- Queue pattern: take the next unlocked row and lock it for this transaction
SELECT TOP (1) OrderID
FROM dbo.Queue WITH (READPAST, ROWLOCK, UPDLOCK)
WHERE Status = 'New'
ORDER BY OrderID;

-- Fail immediately instead of waiting for a lock
SELECT * FROM dbo.Orders WITH (NOWAIT) WHERE OrderID = 42;   -- error 1222 if blocked
```

- **Hints only affect the statement they are on**; session isolation level still applies otherwise.
- Prefer **`UPDLOCK, HOLDLOCK`** for read-modify-write or an **atomic single-statement `UPDATE`** (`SET Balance = Balance - @amt`). A plain `SELECT` followed by `UPDATE` without locks is a lost-update bug waiting to happen.
- `NOLOCK` is **not** a performance switch — it trades correctness for ignoring locks and can corrupt flash reports and validation logic.

> **Interview:** "Why use `UPDLOCK` instead of a plain `SELECT` before an `UPDATE`?" → `UPDLOCK` takes an update lock on the read and holds it until the transaction ends, so no other session can read the row with intent to update or convert to an exclusive lock first. This prevents lost updates and the deadlock that happens when two shared locks both try to upgrade to exclusive.

## Quick interview round

| Question | One-line answer |
|---|---|
| Which lock mode conflicts with every other lock? | Exclusive (`X`). |
| Shared vs update lock? | Shared allows multiple readers; update is for read-then-write and is compatible only with IS, holding until commit in `UPDLOCK` usage. |
| What is an intent lock? | A table/page-level marker (IS/IX/SIX) showing that lower-level locks are held. |
| Sch-S vs Sch-M? | Sch-S is schema stability for running queries; Sch-M is schema modification for DDL and conflicts with everything. |
| What are key-range locks? | Locks on index key ranges used by `SERIALIZABLE` to block phantom inserts. |
| How many locks trigger escalation? | Roughly 5,000 locks on one statement (or memory pressure), converting to a table lock. |
| What is the difference between `NOLOCK` and `READPAST`? | `NOLOCK` reads uncommitted data without checking locks; `READPAST` skips locked rows instead of waiting but still reads committed/safe data. |
| What does `NOWAIT` return? | Error 1222 immediately if a lock cannot be granted. |
| What does `HOLDLOCK` do? | Keeps shared locks until transaction end and applies serializable range semantics for the table. |
