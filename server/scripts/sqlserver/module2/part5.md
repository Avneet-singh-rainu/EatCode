# Basic SQL Commands

**Module 2 · Part 5 of 7** · Next: Operators & Expressions

**Level:** Essential + Important · **Stack:** SQL Server, T-SQL · **Read after:** Date/Time, Other Types & Conversions

**In one line:** Create objects with DDL, change rows with `INSERT`/`UPDATE`/`DELETE`, copy data with `SELECT INTO`/`INSERT ... SELECT`, generate keys with `IDENTITY` or `SEQUENCE`, and separate batches with `GO`.

## Learning goal

Write and explain the core SQL commands, know the differences between `DELETE`, `TRUNCATE` and `DROP`, handle `IDENTITY` and `SEQUENCE` correctly, use defaults, and know what `GO` does and does not do.

## 1. Core command map

![Basic SQL commands: CREATE, INSERT, SELECT, UPDATE, DELETE, TRUNCATE, ALTER, DROP](image:0)

| Command | Family | Purpose | Example |
|---|---|---|---|
| **`CREATE DATABASE`** | DDL | Create a new database | `CREATE DATABASE ShopDB;` |
| **`CREATE TABLE`** | DDL | Define columns, keys, defaults | `CREATE TABLE dbo.Orders (...)` |
| **`INSERT`** | DML | Add new rows | `INSERT INTO dbo.Orders (...) VALUES (...)` |
| **`SELECT`** | DQL | Read rows | `SELECT OrderID, Total FROM dbo.Orders` |
| **`UPDATE`** | DML | Change existing rows | `UPDATE dbo.Orders SET Total = 300 WHERE OrderID = 1;` |
| **`DELETE`** | DML | Remove selected rows | `DELETE FROM dbo.Orders WHERE OrderID = 1;` |
| **`TRUNCATE TABLE`** | DDL-like | Remove all rows, reset identity | `TRUNCATE TABLE dbo.Orders;` |
| **`DROP TABLE`** | DDL | Delete the table object | `DROP TABLE dbo.Orders;` |
| **`ALTER TABLE`** | DDL | Add/drop/alter columns or constraints | `ALTER TABLE dbo.Orders ADD Status VARCHAR(20);` |

```sql
CREATE DATABASE ShopDB;
GO
USE ShopDB;
GO

CREATE TABLE dbo.Customers (
    CustomerID INT IDENTITY(1,1) PRIMARY KEY,
    FullName   NVARCHAR(100) NOT NULL,
    Email      VARCHAR(320) NOT NULL UNIQUE,
    Status     VARCHAR(20) NOT NULL CONSTRAINT DF_Customers_Status DEFAULT 'New',
    CreatedAt  DATETIME2(0) NOT NULL CONSTRAINT DF_Customers_Created DEFAULT SYSUTCDATETIME()
);

CREATE TABLE dbo.Orders (
    OrderID    INT IDENTITY(1,1) PRIMARY KEY,
    CustomerID INT NOT NULL REFERENCES dbo.Customers(CustomerID),
    Total      DECIMAL(10,2) NOT NULL CHECK (Total >= 0)
);

INSERT INTO dbo.Customers (FullName, Email) VALUES (N'Asha Rao', 'asha@example.com');
INSERT INTO dbo.Orders (CustomerID, Total) VALUES (1, 249.00), (1, 89.50);

SELECT OrderID, CustomerID, Total FROM dbo.Orders WHERE Total >= 100 ORDER BY Total DESC;

UPDATE dbo.Orders SET Total = 259.00 WHERE OrderID = 1;

DELETE FROM dbo.Orders WHERE OrderID = 2;

ALTER TABLE dbo.Orders ADD Status VARCHAR(20) NOT NULL DEFAULT 'New';
```

> **Safety rule:** Every production `UPDATE` and `DELETE` gets a `WHERE` clause, a key filter and a test inside a transaction. Run the same `WHERE` with `SELECT COUNT(*)` first.

### `DELETE` vs `TRUNCATE TABLE` vs `DROP TABLE`

| | `DELETE` | `TRUNCATE TABLE` | `DROP TABLE` |
|---|---|---|---|
| Removes | Selected rows | All rows | The table definition + rows |
| `WHERE` allowed | Yes | No | No |
| Resets `IDENTITY` | No | Yes | Table gone |
| Rollback in explicit txn | Yes | Yes | Yes |
| Permission | `DELETE` | `ALTER` | `ALTER` / `CONTROL` |

> **Interview:** "Which command resets `IDENTITY` without dropping the table?" → `TRUNCATE TABLE`. To reset identity without removing rows, use `DBCC CHECKIDENT ('dbo.Orders', RESEED, 0)`.

## 2. IDENTITY columns

![IDENTITY(seed, increment), IDENTITY_INSERT, SCOPE_IDENTITY, @@IDENTITY and IDENT_CURRENT](image:1)

- `IDENTITY(seed, increment)` generates numbers automatically on `INSERT`; default `(1,1)`.
- You cannot `INSERT` an explicit value into an identity column unless `SET IDENTITY_INSERT dbo.Orders ON` — and only **one table per session** can have it ON.
- Use `OUTPUT inserted.OrderID` or `SCOPE_IDENTITY()` to get the generated key.

| Function | Scope | Safe under triggers? | Use |
|---|---|---|---|
| **`SCOPE_IDENTITY()`** | Current scope + current session | **Yes** | Preferred after `INSERT` |
| **`@@IDENTITY`** | Current session, any scope | No — a trigger changes it | Legacy code |
| **`IDENT_CURRENT('Orders')`** | Any session, any scope | No — race conditions | Diagnostics only |

```sql
INSERT INTO dbo.Orders (CustomerID, Total) VALUES (1, 99.00);
SELECT SCOPE_IDENTITY() AS NewOrderID;

SET IDENTITY_INSERT dbo.Orders ON;
INSERT INTO dbo.Orders (OrderID, CustomerID, Total) VALUES (1000, 1, 50.00);
SET IDENTITY_INSERT dbo.Orders OFF;
```

> **Trap:** A trigger that inserts into an audit table advances `@@IDENTITY` to the audit row's identity, not your order's. `SCOPE_IDENTITY()` stays in your scope and returns the order ID.

## 3. SEQUENCE objects

![SEQUENCE vs IDENTITY and CREATE SEQUENCE / NEXT VALUE FOR syntax](image:2)

- A **SEQUENCE** is a standalone database object; `IDENTITY` is a column property.
- One sequence can serve many tables, be read **before** the `INSERT`, and support negative increments, `CYCLE`, `MINVALUE`/`MAXVALUE` and `CACHE`.
- Get the next number with `NEXT VALUE FOR dbo.OrderSeq`.

```sql
CREATE SEQUENCE dbo.OrderSeq
    AS BIGINT
    START WITH 1000
    INCREMENT BY 10
    CACHE 50;

SELECT NEXT VALUE FOR dbo.OrderSeq AS FirstNumber;  -- 1000

CREATE TABLE dbo.Invoices (
    InvoiceID BIGINT NOT NULL CONSTRAINT DF_Invoices_ID DEFAULT (NEXT VALUE FOR dbo.OrderSeq),
    Amount    DECIMAL(12,2) NOT NULL
);
```

> **Interview:** "Why use a SEQUENCE instead of IDENTITY?" → You need numbers before inserting, want to share one counter across tables, or need cache/cycle/negative increment control. Use `IDENTITY` for simple per-table keys.

## 4. Copying rows and defaults

![SELECT INTO vs INSERT ... SELECT, DEFAULT values and GO batch separator](image:3)

| Command | Creates table? | Requires target table? | Copies constraints/indexes? |
|---|---|---|---|
| **`SELECT ... INTO`** | Yes — new table | Target must **not** exist | No (rows, columns, identity yes; indexes/constraints/triggers no) |
| **`INSERT INTO ... SELECT`** | No | Target must already exist | Target keeps its own constraints/indexes |

```sql
-- New empty-copy of structure + rows
SELECT OrderID, CustomerID, Total
INTO dbo.OrdersBackup
FROM dbo.Orders
WHERE Total >= 100;

-- Append selected rows into an existing table
INSERT INTO dbo.OrdersArchive (OrderID, CustomerID, Total)
SELECT OrderID, CustomerID, Total
FROM dbo.Orders
WHERE OrderDate < '2026-01-01';
```

### DEFAULT values

- A `DEFAULT` constraint supplies a value when a column is omitted on `INSERT`.
- Use the `DEFAULT` keyword to apply it explicitly: `INSERT INTO dbo.Orders (CustomerID, Total, Status) VALUES (1, 50, DEFAULT);`
- `NULL` is not the same as default: inserting an explicit `NULL` fails on a `NOT NULL` column.

### GO batch separator

- `GO` is **not** a T-SQL statement. SSMS, `sqlcmd` and Azure Data Studio split the script at `GO` and send each batch separately.
- Batch-local variables (`DECLARE @x`) and temp tables (`#t`) do **not** survive across `GO`.
- Statements in the same batch compile together — that is why `CREATE VIEW`, `CREATE PROCEDURE`, `CREATE FUNCTION` and `CREATE TRIGGER` must be the first statement in a batch.
- `GO` cannot be used inside a stored procedure, function or trigger; `GO` is not allowed in dynamic SQL.

```sql
CREATE VIEW dbo.vOrders AS SELECT OrderID, Total FROM dbo.Orders;
GO
-- Because of GO, the CREATE VIEW batch contains only that statement.
SELECT * FROM dbo.vOrders;
```

> **Trap:** `GO 5` repeats the batch five times in SSMS/sqlcmd — handy for test data, dangerous in production scripts. Isolate repeated scripts explicitly.

## Quick interview round

| Question | One-line answer |
|---|---|
| Difference between `DELETE` and `TRUNCATE`? | `DELETE` can filter, logs per row and keeps identity; `TRUNCATE` removes all rows, uses minimal logging and resets identity. |
| Difference between `TRUNCATE` and `DROP`? | `TRUNCATE` empties the table; `DROP` removes the table object. |
| Which identity function should you use after `INSERT`? | `SCOPE_IDENTITY()` (or `OUTPUT inserted.ID`). |
| How to insert an explicit value into an identity column? | `SET IDENTITY_INSERT dbo.Table ON`, then `INSERT`, then `OFF`. |
| `SELECT INTO` vs `INSERT ... SELECT`? | `SELECT INTO` creates a new table; `INSERT ... SELECT` appends to an existing table. |
| Is `GO` T-SQL? | No — it is a client batch separator. |
| Does `SELECT INTO` copy indexes? | No, only columns and rows (plus identity property). |
| How to get the next sequence value? | `SELECT NEXT VALUE FOR dbo.OrderSeq;` |
