# Dynamic SQL: EXEC, sp_executesql, Injection & Patterns

**Module 5 · Part 6 of 7** · Next: Error Handling: TRY...CATCH, THROW, XACT_STATE & Propagation

**Level:** Essential → Advanced · **Stack:** SQL Server, T-SQL · **Read after:** Part 5

**In one line:** Dynamic SQL builds a SQL string at runtime — prefer `sp_executesql` with typed parameters, never concatenate values, and allow-list every object name you have to splice in.

## Learning goal

Explain dynamic SQL, compare `EXEC()` with `sp_executesql`, write parameterized dynamic SQL, safely handle dynamic table / column names with `QUOTENAME()` and allow-lists, prevent SQL injection, and apply dynamic SQL to optional search conditions, pivoting and plan caching.

## 1. What is dynamic SQL? EXEC() vs sp_executesql

![Dynamic SQL: EXEC() vs sp_executesql](image:0)

- **Dynamic SQL** is a SQL string built and executed at runtime — needed when the statement shape depends on parameters (optional filters, chosen columns, pivot lists).
- **`EXEC(@sql)`** runs the string as-is. It has **no parameters**, so values must be concatenated in (SQL injection risk), and every distinct literal text gets its own cached plan.
- **`sp_executesql`** executes a SQL string plus a **parameter definition** and parameter values. Parameters are typed and bound separately — no injection, and the same plan is reused for the same statement shape. It also supports **`OUTPUT`** parameters.
- Dynamic SQL executes in its own batch scope: it can see temp tables and variables of the caller, but **cannot** see local variables declared in the caller's batch unless passed as parameters, and it runs with the **caller's permissions** unless you use `EXECUTE AS` / module signing.

```sql
-- EXEC(): string built by concatenation (avoid)
DECLARE @sql NVARCHAR(MAX);
SET @sql = 'SELECT * FROM dbo.Orders WHERE CustomerID = ' + CAST(@id AS NVARCHAR(10));
EXEC (@sql);

-- sp_executesql: parameterized, plan reused, no injection
DECLARE @sql2 NVARCHAR(MAX) = N'SELECT * FROM dbo.Orders WHERE CustomerID = @cid';
EXEC sp_executesql @sql2, N'@cid INT', @cid = @id;

-- OUTPUT parameter from dynamic SQL
DECLARE @cnt INT;
DECLARE @sql3 NVARCHAR(MAX) = N'SELECT @cnt = COUNT(*) FROM dbo.Orders WHERE CustomerID = @cid';
EXEC sp_executesql @sql3, N'@cid INT, @cnt INT OUTPUT', @cid = @id, @cnt = @cnt OUTPUT;
```

## 2. Dynamic table / column names and SQL injection

![SQL injection: how it happens and how to stop it](image:1)

- **SQL injection** happens when untrusted input is concatenated into SQL and parsed as code: `'; DROP TABLE dbo.Orders; --` turns a value into a second statement.
- **Parameterize all values** (search strings, dates, IDs) — a parameter is never parsed as SQL.
- **Identifiers cannot be parameters:** table names and column names must be quoted with **`QUOTENAME()`** and validated against an **allow-list** (reject anything not explicitly allowed). `QUOTENAME()` wraps the name in `[ ]` and escapes closing brackets, so `[OrderID]` is safe as an identifier token.
- **Never quote values** with `QUOTENAME()` — that does not stop injection; bind them as parameters.
- Defense in depth: least-privilege login, avoid dynamic SQL in hot paths, avoid returning raw error details to users, and alert on injection-shaped errors.

```sql
-- Safe identifier: allow-list + QUOTENAME
DECLARE @col SYSNAME = N'OrderID';
IF @col NOT IN (N'OrderID', N'CustomerID', N'Total')
  THROW 50010, 'Invalid column.', 1;
DECLARE @sql NVARCHAR(MAX) = N'SELECT ' + QUOTENAME(@col) + N' FROM dbo.Orders';
EXEC sp_executesql @sql;

-- Safe value: bound parameter
DECLARE @sql2 NVARCHAR(MAX) = N'SELECT * FROM dbo.Customers WHERE FullName = @n';
EXEC sp_executesql @sql2, N'@n NVARCHAR(100)', @n = @name;
```

## 3. Dynamic search conditions, pivoting and plan caching

![Dynamic SQL patterns: search conditions, pivoting and plan caching](image:2)

**Optional-filter search procedure** — one procedure for any combination of filters, with every value bound as a parameter:

```sql
CREATE OR ALTER PROCEDURE dbo.usp_SearchOrders
  @CustomerID INT = NULL, @Status VARCHAR(20) = NULL, @FromDate DATE = NULL
AS
BEGIN
  DECLARE @sql NVARCHAR(MAX) =
    N'SELECT OrderID, CustomerID, Status, Total FROM dbo.Orders WHERE 1=1';
  IF @CustomerID IS NOT NULL SET @sql += N' AND CustomerID = @cid';
  IF @Status     IS NOT NULL SET @sql += N' AND Status = @st';
  IF @FromDate   IS NOT NULL SET @sql += N' AND OrderDate >= @fd';
  EXEC sp_executesql @sql, N'@cid INT, @st VARCHAR(20), @fd DATE',
       @cid = @CustomerID, @st = @Status, @fd = @FromDate;
END;
```

| Pattern | How to do it safely |
|---|---|
| **Dynamic search conditions** | Append only the needed predicates with parameter placeholders, then call `sp_executesql` once with all parameters |
| **Dynamic pivoting** | The `PIVOT` column list must be fixed in SQL text — build the list with `STRING_AGG` + `QUOTENAME`, concatenate the validated column list, run with `sp_executesql` |
| **Fixed pivot columns** | Prefer conditional aggregation (`SUM(CASE WHEN ... THEN ... END)`) — no dynamic SQL needed |
| **Plan caching** | `sp_executesql` reuses one plan per statement shape; `EXEC()` with different literals creates many single-use plans |

**Rule:** if the SQL text is fully static (no user input), `EXEC()` is unnecessary — just run the statement. Always prefer parameters for values, validated `QUOTENAME()` identifiers only where the shape must change, and test with hostile input.

> **Interview:** "EXEC() vs sp_executesql?" → `sp_executesql` accepts parameter definitions and values: typed parameters, no SQL injection from values, plan reuse and `OUTPUT` support. `EXEC()` only runs a concatenated string — no parameters, a new plan per literal and injection-prone.

## Quick interview round

| Question | One-line answer |
|---|---|
| When do you need dynamic SQL? | When the statement shape (predicates, columns, table, pivot list) is only known at runtime. |
| Which is safer: `EXEC()` or `sp_executesql`? | `sp_executesql` with parameters — values are bound, not parsed. |
| Can parameters be used for table / column names? | No — use `QUOTENAME()` plus an allow-list. |
| What does `QUOTENAME()` do? | Wraps an identifier in `[ ]` and escapes `]` inside it. |
| Should you `QUOTENAME()` values? | Never; parameterize values instead. |
| How do you prevent SQL injection? | Parameterized queries, allow-listed identifiers, least-privilege login, no raw concatenation. |
| How do you reuse plans with dynamic SQL? | Use `sp_executesql` with a stable statement shape and bound parameters. |
| Dynamic pivot: how? | Build the column list with `STRING_AGG` + `QUOTENAME`, embed it, execute with `sp_executesql`. |
