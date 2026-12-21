# SQL Command Categories

**Module 2 · Part 1 of 7** · Next: Numeric Data Types

**Level:** Essential · **Stack:** SQL Server, T-SQL, SSMS · **Read after:** Module 1

**In one line:** Every T-SQL statement belongs to one of five families — DDL defines objects, DML changes rows, DQL reads rows, DCL controls access, and TCL controls transactions.

## Learning goal

Classify any statement into DDL, DML, DQL, DCL or TCL, and explain what each family changes, whether it is transactional, and how the families differ in an interview.

## 1. The five command families

![Five SQL command families: DDL, DML, DQL, DCL and TCL](image:0)

| Family | Full name | Main statements | Job |
|---|---|---|---|
| **DDL** | Data Definition Language | `CREATE`, `ALTER`, `DROP`, `TRUNCATE` | Define or change objects (schema, tables, indexes) |
| **DML** | Data Manipulation Language | `INSERT`, `UPDATE`, `DELETE`, `MERGE` | Change rows inside tables |
| **DQL** | Data Query Language | `SELECT` | Read rows without changing them |
| **DCL** | Data Control Language | `GRANT`, `REVOKE`, `DENY` | Control who can do what |
| **TCL** | Transaction Control Language | `BEGIN TRAN`, `COMMIT`, `ROLLBACK`, `SAVE TRAN` | Group work into an atomic unit |

**Memory hook:** **D**efine (DDL) · **M**odify rows (DML) · **Q**uery (DQL) · **C**ontrol access (DCL) · **C**ontrol transactions (TCL).

> **Interview:** "Which category does `SELECT` belong to?" → DQL. Some interviews fold DQL into DML because both work with data, but `SELECT` changes nothing. Say "DQL is a subset of data manipulation in some classifications; in SQL Server it is read-only."

## 2. Differences between DDL, DML, DQL, DCL and TCL

![Comparison table of purpose, statements, what changes and transaction behaviour](image:1)

| Family | Changes | Transaction behaviour in SQL Server |
|---|---|---|
| **DDL** | Object structure (table, index, schema) | Autocommits when run standalone; inside `BEGIN TRAN ... ROLLBACK` most DDL (including `CREATE`/`ALTER`/`DROP TABLE`) can be rolled back |
| **DML** | Rows | Fully transactional — `COMMIT` makes it permanent, `ROLLBACK` undoes it |
| **DQL** | Nothing | Read-only; still takes locks/snapshots according to isolation level |
| **DCL** | Permissions | Takes effect immediately (not undone by `ROLLBACK`) |
| **TCL** | Transaction state | Starts, saves, commits or rolls back a transaction |

> **Trap:** Many study guides say "DDL auto-commits and cannot be rolled back." In SQL Server that is **not** true inside an explicit transaction: `BEGIN TRAN; DROP TABLE dbo.T; ROLLBACK;` restores the table. SQL Server DDL is transactional. (Oracle and MySQL differ.)

## 3. One table, five families in action

![DDL alters the table, DML changes rows, DQL reads rows, DCL grants access](image:2)

```sql
-- DDL: shape the object
CREATE TABLE dbo.Orders (
    OrderID    INT IDENTITY(1,1) PRIMARY KEY,
    CustomerID INT NOT NULL,
    Total      DECIMAL(10,2) NOT NULL DEFAULT 0
);
ALTER TABLE dbo.Orders ADD Status VARCHAR(20) NOT NULL DEFAULT 'New';

-- DML: change rows
INSERT INTO dbo.Orders (CustomerID, Total) VALUES (1, 249.00);
UPDATE dbo.Orders SET Total = 300.00 WHERE OrderID = 1;
DELETE FROM dbo.Orders WHERE OrderID = 1;

-- DQL: read rows
SELECT OrderID, Total FROM dbo.Orders WHERE Total >= 100;

-- DCL: grant access
GRANT SELECT ON dbo.Orders TO app_reader;

-- TCL: control the transaction
BEGIN TRAN;
    UPDATE dbo.Orders SET Total = Total + 10 WHERE OrderID = 2;
ROLLBACK;
```

### The `TRUNCATE TABLE` bridge

| Question | `DELETE FROM dbo.Orders` | `TRUNCATE TABLE dbo.Orders` | `DROP TABLE dbo.Orders` |
|---|---|---|---|
| Removes rows? | Yes (filtered by `WHERE`) | Yes — all rows | Yes — removes the whole table |
| Object remains? | Yes | Yes | **No** |
| Resets `IDENTITY`? | No | **Yes** | Object is gone |
| Uses `WHERE`? | Yes | No | Not applicable |
| Logging | Row-by-row | Minimal (page deallocation) | Schema + metadata |
| Rollback in explicit txn? | Yes | Yes (SQL Server) | Yes (SQL Server) |
| Category | DML | Usually grouped with DDL | DDL |

> **Interview:** "Why is `TRUNCATE` considered DDL?" → It removes rows but operates on pages/metadata, needs `ALTER` permission on the table, cannot use `WHERE`, and resets `IDENTITY`. In SQL Server it is still rollbackable inside an explicit transaction.

## 4. Auto-commit vs explicit transactions

![Default autocommit behaviour compared with BEGIN TRAN, COMMIT and ROLLBACK](image:3)

- **Default (autocommit):** each statement is its own transaction. If it succeeds, it commits; if it fails, it rolls back.
- **Explicit transaction:** `BEGIN TRAN` opens a unit of work; `COMMIT` saves it; `ROLLBACK` undoes it.
- **`SAVE TRAN`** creates a savepoint. `ROLLBACK TRAN savepoint_name` undoes work after that point without ending the whole transaction.
- **`SET IMPLICIT_TRANSACTIONS ON`** makes statements open a transaction automatically — it stays open until you explicitly `COMMIT` or `ROLLBACK`.

```sql
BEGIN TRAN;
    UPDATE dbo.Orders SET Total = 500 WHERE OrderID = 1;
    SAVE TRAN before_second_update;
    UPDATE dbo.Orders SET Total = 999 WHERE OrderID = 1;
    ROLLBACK TRAN before_second_update;   -- first update stays, second is undone
COMMIT;
```

> **Key term: atomicity.** All statements inside one transaction either commit together or roll back together. That is the "A" in ACID.

## Quick interview round

| Question | One-line answer |
|---|---|
| Is `SELECT` DML? | It is DQL — reads only. |
| Does `GRANT` roll back? | No. DCL takes effect immediately. |
| Can `DROP TABLE` be rolled back? | Yes, inside an explicit SQL Server transaction. |
| Is `GO` part of TCL? | No — `GO` is a client batch separator, not T-SQL. |
| Which command removes all rows fastest and resets identity? | `TRUNCATE TABLE`. |
| What ends an explicit transaction? | `COMMIT` or `ROLLBACK`. |
