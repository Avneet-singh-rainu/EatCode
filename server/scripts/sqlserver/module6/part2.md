# ACID Properties: Atomicity, Consistency, Isolation & Durability

**Module 6 · Part 2 of 8** · Next: Isolation Levels: Lock-Based, Snapshot, RCSI & Choosing the Right One

**Level:** Essential → Intermediate · **Stack:** SQL Server, T-SQL · **Read after:** Transaction Fundamentals (Module 6, Part 1)

**In one line:** ACID is the guarantee that a committed transaction is all-or-nothing, preserves the rules, does not corrupt other transactions, and survives a crash.

## Learning goal

Define Atomicity, Consistency, Isolation and Durability, explain how SQL Server enforces each one (transaction log, constraints, isolation levels, locking/row versioning and recovery), and apply ACID reasoning to real-world examples and interview scenarios.

## 1. The four ACID properties

![ACID properties of a transaction: Atomicity, Consistency, Isolation, Durability](image:0)

| Property | Guarantee | How SQL Server enforces it |
|---|---|---|
| **Atomicity** | All statements commit, or none do | Transaction log records every change; `ROLLBACK` undoes uncommitted work |
| **Consistency** | The database moves from one valid state to another | Constraints (`PK`, `FK`, `CHECK`, `UNIQUE`, `NOT NULL`), triggers, application validation |
| **Isolation** | Concurrent transactions do not corrupt each other | Isolation levels using locks (S/X/U/intent) or row versions (RCSI / SNAPSHOT) |
| **Durability** | Once `COMMIT` returns, changes survive a crash | Write-ahead transaction log (WAL) flushed to stable storage on commit; redo on restart |

- **Atomicity** is not “one statement” — it is “one logical unit”. A transfer that debits account A and credits account B is atomic even when it contains two `UPDATE` statements and an `INSERT`.
- **Consistency** is mostly the job of **constraints and business rules**, not the isolation level. Isolation levels control what concurrent transactions can see; they never replace `CHECK` / `FOREIGN KEY` constraints.
- **Isolation** is tunable — this is where the other parts of Module 6 (isolation levels, locking, versioning, deadlocks) live. Stronger isolation prevents more anomalies but usually costs concurrency.
- **Durability** depends on the **transaction log**: SQL Server writes log records to the `.ldf` file before committing and flushes them to disk. After a power failure, recovery redoes committed transactions and undoes uncommitted ones.

## 2. ACID in a real-world example

![Real-world ACID: bank transfer, crash and concurrency](image:1)

**Scenario: transfer 100 from Asha to Ravi.**

```sql
BEGIN TRANSACTION;
  UPDATE dbo.Accounts SET Balance -= 100 WHERE AccountID = 1;  -- Asha
  UPDATE dbo.Accounts SET Balance += 100 WHERE AccountID = 2;  -- Ravi
  INSERT INTO dbo.Transfers (FromID, ToID, Amount) VALUES (1, 2, 100);
COMMIT TRANSACTION;   -- all three persist together, or none do
```

- **Atomicity:** if the credit statement fails, the debit must not remain; the total money in the system stays unchanged.
- **Consistency:** a rule such as “balance must never go negative” or “`Amount > 0`” must still hold after the transaction. If a rule is violated, the transaction rolls back.
- **Isolation:** another transfer running at the same time must not read half-updated balances or overwrite this transfer’s update. Controlled by locks or row versions.
- **Durability:** once the bank app sees `COMMIT` succeed, a crash one second later must not lose the transfer; recovery redoes it from the log.

**Failure drill — what breaks when a property is missing:**

| Failure | Property violated | Symptom |
|---|---|---|
| Debit commits, credit fails | Atomicity | Money disappears |
| Negative balance allowed | Consistency | Invalid business state |
| Two concurrent transfers read stale balance | Isolation | Lost update / wrong final balance |
| Power fails after `COMMIT` | Durability | Committed transfer is lost |

## 3. How SQL Server implements ACID

![How SQL Server implements ACID: log, constraints, locking/versioning and recovery](image:2)

- **Atomicity via the log + undo:** every modification writes log records with enough information to undo it (before-image / compensating log records). `ROLLBACK` writes compensating log records and reverses uncommitted changes. `XACT_STATE() = -1` marks a doomed transaction that must be rolled back.
- **Consistency via validation:** `PRIMARY KEY`, `FOREIGN KEY`, `CHECK`, `UNIQUE`, `NOT NULL`, triggers and application validation reject bad data. `SAVE TRANSACTION` can provide partial rollback inside a larger transaction.
- **Isolation via locks and row versions:** lock-based isolation (`READ UNCOMMITTED` … `SERIALIZABLE`) blocks conflicting access; row-versioning isolation (`RCSI`, `SNAPSHOT`) serves committed versions from the version store so readers do not block writers.
- **Durability via write-ahead logging:** log records are written and flushed to stable storage before the commit is acknowledged. Recovery uses the log chain to **redo** committed transactions and **undo** uncommitted ones. Backups + log chain protect against media failure, not just process crashes.

```sql
-- Every modification is logged; COMMIT flushes the log record
BEGIN TRAN;
  UPDATE dbo.Accounts SET Balance -= 100 WHERE AccountID = 1;
  -- ROLLBACK writes compensating log records and undoes this update
COMMIT;
```

> **Interview:** "How does SQL Server guarantee durability if the server loses power right after `COMMIT`?" → `COMMIT` waits for the transaction log records to be flushed to stable storage (write-ahead logging). On restart, recovery reads the log and redoes committed transactions; uncommitted ones are undone.

## Quick interview round

| Question | One-line answer |
|---|---|
| What does Atomicity mean? | All statements in the transaction commit or none do. |
| Which component gives Atomicity and Durability? | The transaction log (WAL) plus recovery. |
| How does SQL Server enforce Consistency? | Constraints (PK/FK/CHECK/UNIQUE), triggers and application rules — not isolation levels. |
| How is Isolation controlled? | By isolation level: locks or row versions (RCSI/SNAPSHOT). |
| What is write-ahead logging? | Log records are flushed to disk before the corresponding data pages/commit. |
| What does `XACT_STATE() = -1` indicate in ACID terms? | The transaction is active but uncommittable (doomed) and must roll back. |
| Does an isolation level enforce business consistency rules? | No — it controls concurrency visibility; constraints enforce rules. |
| Why is durability not the same as “never lose data”? | Durability covers committed transactions through crashes; backups/high availability cover media failure and disasters. |
