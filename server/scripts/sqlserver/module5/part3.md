# User-Defined Functions: Scalar, iTVF, MSTVF & Performance

**Module 5 · Part 3 of 7** · Next: Triggers: DML, DDL, LOGON & Multi-Row Patterns

**Level:** Essential → Advanced · **Stack:** SQL Server, T-SQL · **Read after:** Part 2

**In one line:** A user-defined function is a sandboxed routine that returns one value or one table and is called inline inside `SELECT` / `WHERE` / `JOIN` — prefer inline TVFs for tables and avoid row-by-row scalar UDFs on large sets.

## Learning goal

Define UDFs, write scalar functions, inline TVFs and multi-statement TVFs, explain determinism and `SCHEMABINDING`, list UDF limitations, describe scalar UDF inlining, and compare functions with stored procedures including performance.

## 1. What are UDFs? Three shapes

![User-defined functions: scalar, inline TVF and multi-statement TVF](image:0)

| Type | Returns | Call syntax | Performance note |
|---|---|---|---|
| **Scalar-valued** | One value | `dbo.fn_X(col)` in `SELECT` / `WHERE` | Runs per row; SQL Server 2019+ can inline eligible ones |
| **Inline TVF (iTVF)** | A table via one `SELECT` | `FROM dbo.fn_X(@id)` | Inlined like a parameterized view — optimizer sees the base query |
| **Multi-statement TVF (MSTVF)** | A table variable `RETURNS @t TABLE (...)` | `FROM dbo.fn_X(@id)` | Not inlined; estimated at 1 row — use sparingly |

```sql
-- Scalar: returns one value
CREATE FUNCTION dbo.fn_CustomerLevel (@Total DECIMAL(12,2))
RETURNS VARCHAR(10) AS
BEGIN
  RETURN CASE WHEN @Total >= 10000 THEN 'Gold'
              WHEN @Total >= 2000  THEN 'Silver' ELSE 'Bronze' END;
END;

-- Inline TVF: a parameterized view — one SELECT
CREATE FUNCTION dbo.fn_OrdersByCustomer (@CustomerID INT)
RETURNS TABLE AS RETURN
  SELECT OrderID, OrderDate, Total FROM dbo.Orders WHERE CustomerID = @CustomerID;

-- Multi-statement TVF: table variable + body
CREATE FUNCTION dbo.fn_RecentOrders (@Days INT)
RETURNS @t TABLE (OrderID INT) AS
BEGIN
  INSERT INTO @t SELECT OrderID FROM dbo.Orders
  WHERE OrderDate >= DATEADD(day, -@Days, CAST(GETDATE() AS date));
  RETURN;
END;
```

UDF parameters are **input-only**: no defaults and no `OUTPUT`. Functions can be used in `SELECT`, `WHERE`, `JOIN`, `ORDER BY` and computed columns, which is why they are popular for reusable expressions.

## 2. Rules, determinism and schema binding

![UDF rules, determinism and schema binding](image:1)

- **No side effects:** a function cannot `INSERT`, `UPDATE` or `DELETE` base tables, cannot change database state, and cannot return multiple result sets.
- **Restricted T-SQL:** no temp tables, no dynamic SQL, no `TRY...CATCH`, no transactions / DDL, no calls to side-effecting procedures.
- **Deterministic** = same inputs always give the same output (`UPPER`, `ABS`). **Nondeterministic** = result can change (`GETDATE()`, `NEWID()`, `RAND()`).
- **Determinism matters:** indexed computed columns and indexed views can only use deterministic functions; nondeterministic ones are rejected.
- **`WITH SCHEMABINDING`** locks the function to the objects it references — referenced columns / tables cannot be altered or dropped until the binding is removed. It is required for schemabound computed columns and indexed views.

```sql
CREATE FUNCTION dbo.fn_OrderTax (@Total DECIMAL(12,2))
RETURNS DECIMAL(12,2)
WITH SCHEMABINDING
AS
BEGIN
  RETURN @Total * 0.18;   -- deterministic: same input -> same output
END;
```

## 3. Function vs stored procedure and performance

![Function vs stored procedure + performance](image:2)

| Aspect | User-defined function | Stored procedure |
|---|---|---|
| Return | One value or one table | Zero or more result sets + `RETURN` int |
| Called from | `SELECT` / `WHERE` / `JOIN` | `EXEC` / `EXECUTE` (own batch) |
| Parameters | Input only; no defaults, no `OUTPUT` | Input, `OUTPUT`, defaults |
| Side effects | None — state-changing SQL forbidden | Any DML, DDL, transactions, temp tables |
| Transactions | Cannot start / commit transactions | Can manage transactions |
| Error handling | No `TRY...CATCH` inside the function | `TRY...CATCH`, `THROW`, `RAISERROR` |
| Typical use | Reusable expression or parameterized table | Business process / API / multi-step logic |

- **iTVF is the fast table function:** the optimizer inlines its `SELECT` into the outer query, so predicates and joins can use indexes on the base tables.
- **MSTVF is the slow one:** it fills a table variable and the optimizer estimates **1 row**, often choosing bad joins and scans.
- **Scalar UDFs run per row:** fine for small result sets, costly for millions of rows. **Scalar UDF inlining** (SQL Server 2019+) folds eligible scalar UDFs into the query as a set-based expression; complex ones remain row-by-row.
- **Prefer joins** over per-row UDFs, prefer **iTVF over MSTVF**, and avoid UDFs in predicates on huge tables (they can block index seeks).

> **Interview:** "Why can a multi-statement TVF hurt performance?" → It is not inlined; it populates a table variable and the optimizer assumes 1 row, so join order, memory grant and index choices can be badly wrong.

## Quick interview round

| Question | One-line answer |
|---|---|
| Main UDF types? | Scalar, inline table-valued, multi-statement table-valued. |
| Which UDF is inlined by the optimizer? | Inline TVF (and eligible scalar UDFs with SQL Server 2019+ inlining). |
| Can a UDF modify a table? | No — no `INSERT` / `UPDATE` / `DELETE` on base tables. |
| Can a UDF take `OUTPUT` parameters? | No, input-only and no defaults. |
| Deterministic vs nondeterministic? | Same input → same output vs result can vary (`GETDATE()`, `NEWID()`). |
| Why `WITH SCHEMABINDING`? | Prevents altering or dropping referenced objects; required for indexed computed columns. |
| Why is an MSTVF slow? | Table variable, not inlined, 1-row cardinality estimate. |
| Function vs procedure in one line? | Function computes a value / table inside a query; procedure runs a process. |
