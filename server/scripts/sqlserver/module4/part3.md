# Constraints: Types, Syntax, Enforcement & Trust

**Module 4 · Part 3 of 6** · Next: Normalization, Anomalies & Functional Dependencies

**Level:** Essential → Advanced · **Stack:** SQL Server, T-SQL, SSMS · **Read after:** Part 2

**In one line:** Constraints are declarative rules enforced by SQL Server on every write: PK, FK, UNIQUE, NOT NULL, CHECK and DEFAULT — and advanced interviews care whether they are enabled and **trusted**.

## Learning goal

Use all six constraint types correctly, name constraints, enable / disable them, explain `WITH CHECK` vs `WITH NOCHECK`, and reason about trusted vs untrusted constraints and the optimizer.

## 1. The six constraint types

![Six constraints that protect data: PK, FK, UNIQUE, NOT NULL, CHECK, DEFAULT](image:0)

| Constraint | Rule it enforces | Notes |
|---|---|---|
| **PRIMARY KEY** | Unique row identifier, `NOT NULL` | One per table; creates a clustered index by default |
| **FOREIGN KEY** | Referential integrity to a parent PK / `UNIQUE` key | Allows `NULL`; may repeat; no automatic index |
| **UNIQUE** | No duplicate values | Allows one `NULL` (single-column index); many per table |
| **NOT NULL** | Value must be supplied | Column property, not a named constraint object |
| **CHECK** | Row-level boolean predicate must not be `FALSE` | `UNKNOWN` (from `NULL`) **passes** the check; no subqueries or other rows |
| **DEFAULT** | Value used when the column is omitted | Stored as a separate default constraint; does not block explicit `NULL` |

- `CHECK (Total >= 0)` rejects `-5` but **accepts `NULL`** unless the column is also `NOT NULL`.
- `CHECK` cannot reference other rows or use subqueries — use a trigger or FK for cross-row rules.
- `DEFAULT` does not make a column `NOT NULL`.

## 2. Naming and declaring constraints

![Declaring named constraints in CREATE TABLE](image:1)

```sql
CREATE TABLE dbo.Orders (
  OrderID    INT IDENTITY(1,1)
             CONSTRAINT PK_Orders PRIMARY KEY,
  CustomerID INT NOT NULL
             CONSTRAINT FK_Orders_Customers
               FOREIGN KEY REFERENCES dbo.Customers(CustomerID),
  OrderNo    VARCHAR(40) NOT NULL
             CONSTRAINT UQ_Orders_OrderNo UNIQUE,
  Total      DECIMAL(10,2) NOT NULL
             CONSTRAINT DF_Orders_Total DEFAULT (0),
  Status     VARCHAR(20) NOT NULL
             CONSTRAINT CK_Orders_Status
               CHECK (Status IN ('New','Paid','Shipped')),
  CreatedAt  DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
```

- **Constraint naming** (`PK_`, `FK_`, `UQ_`, `CK_`, `DF_`) makes errors readable, scripts predictable and migrations safe — unnamed constraints get random system names.
- Column-level syntax works for single-column rules; **table-level syntax is required** for composite keys and multi-column checks: `PRIMARY KEY (OrderID, LineNo)`.
- Adding a FK to a large table? Index the FK column; SQL Server does not do it for you.

## 3. Enabling and disabling constraints

![Disabling and enabling constraints with NOCHECK and WITH CHECK CHECK](image:2)

```sql
-- Disable: new AND existing rows are not checked
ALTER TABLE dbo.Orders NOCHECK CONSTRAINT CK_Orders_Status;

-- Re-enable and validate existing rows, then enforce going forward
ALTER TABLE dbo.Orders WITH CHECK CHECK CONSTRAINT CK_Orders_Status;

-- Add a constraint WITHOUT validating existing rows
ALTER TABLE dbo.Orders WITH NOCHECK
  ADD CONSTRAINT CK_Orders_Total CHECK (Total >= 0);
```

- Disabling is common during bulk loads or migrations — re-enable **with validation** as soon as possible.
- Query constraint state with catalog views:

```sql
SELECT name, is_disabled, is_not_trusted,
       OBJECT_NAME(parent_object_id) AS TableName
FROM sys.check_constraints;      -- also sys.foreign_keys, sys.default_constraints

SELECT name FROM sys.foreign_keys WHERE is_not_trusted = 1;
```

## 4. WITH CHECK vs WITH NOCHECK — trusted vs untrusted

![Trusted vs untrusted constraints and how to restore trust](image:3)

| State | Meaning | Optimizer |
|---|---|---|
| `is_not_trusted = 0` (**trusted**) | Every existing row is known to satisfy the rule | Can rely on the constraint to simplify plans |
| `is_not_trusted = 1` (**untrusted**) | Existing rows were never validated (created `WITH NOCHECK`, or re-enabled without validation) | Cannot rely on it for rewrites |
| `is_disabled = 1` | No enforcement at all — not even for new rows | Ignored |

- **`WITH CHECK`** (default when adding a constraint): validate existing rows, then keep checking new ones.
- **`WITH NOCHECK`**: skip validating existing rows — the constraint becomes **untrusted** immediately (new rows are still checked unless disabled).
- `WITH CHECK CHECK CONSTRAINT` validates old data and flips `is_not_trusted` back to `0`.
- Untrusted constraints can make plans **worse**: the optimizer may keep a join or scan that a trusted constraint would eliminate.
- Validation fails if any old row violates the rule — fix the data first.

```sql
-- Restore trust after cleaning the data
ALTER TABLE dbo.Orders WITH CHECK CHECK CONSTRAINT FK_Orders_Customers;
```

## 5. Nuances that interviewers probe

![PRIMARY KEY vs UNIQUE vs CHECK vs DEFAULT comparison](image:4)

- `PRIMARY KEY` = `UNIQUE` + `NOT NULL` logically, but `UNIQUE` still permits `NULL` (one `NULL` per single-column unique index in SQL Server).
- `CHECK` is row-level and tri-valued: `NULL` / `UNKNOWN` passes. Add `IS NOT NULL` if the value is mandatory.
- Adding `DEFAULT` to an existing nullable column does not backfill old rows: they keep `NULL` unless you update them (or add a new `NOT NULL DEFAULT ...` column `WITH VALUES`).
- Disabled/untrusted constraints are a favorite advanced question: always mention both enforcement (`is_disabled`) and trust (`is_not_trusted`).

> **Interview:** "What is the difference between disabling a constraint and untrusting it?" → Disabled = no checks at all (`is_disabled = 1`). Untrusted = new rows are checked but old rows were never validated (`is_not_trusted = 1`). Re-enable with `WITH CHECK CHECK` to make it trusted again.

## Quick interview round

| Question | One-line answer |
|---|---|
| Which constraint allows NULL? | `UNIQUE` (one NULL), `FK`, `CHECK` (UNKNOWN passes); PK never. |
| Can CHECK reference another table? | No — row-level only, no subqueries. |
| How many PKs per table? | One. Many UNIQUE constraints allowed. |
| What creates a clustered index by default? | Primary key (unless `NONCLUSTERED` specified). |
| WITH CHECK vs WITH NOCHECK? | Validate existing rows vs skip validation (untrusted). |
| How to make an untrusted constraint trusted? | Fix bad data, then `WITH CHECK CHECK CONSTRAINT`. |
| Why care about trust? | The optimizer can only simplify plans using trusted constraints. |
| Disabled vs untrusted? | Disabled = no enforcement at all; untrusted = old rows unverified. |
