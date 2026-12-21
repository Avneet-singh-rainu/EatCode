# Temporary & Intermediate Objects: #temp, ##temp, Table Variables, TVPs & CTEs

**Module 5 · Part 5 of 7** · Next: Dynamic SQL: EXEC, sp_executesql, Injection & Patterns

**Level:** Essential → Intermediate · **Stack:** SQL Server, T-SQL · **Read after:** Part 4

**In one line:** Temporary objects hold intermediate results — `#temp` tables for real statistics and joins, table variables for tiny sets, CTEs for one-statement readability, and TVPs to pass a table into a procedure.

## Learning goal

Use local (`#temp`) and global (`##temp`) temporary tables, table variables and CTEs; explain their scope, lifecycle, statistics, indexing and `tempdb` usage; choose between a temp table, a table variable and a CTE; and pass rows with table-valued parameters (including memory-optimized table variables).

## 1. Scope and lifecycle of temporary objects

![Temporary objects: scope and lifecycle](image:0)

| Object | Scope | Lifetime | Stored in |
|---|---|---|---|
| **`#LocalTemp`** | Current session (and nested procs) | Dropped at end of procedure / batch / session, or `DROP TABLE #t` | `tempdb` |
| **`##GlobalTemp`** | Visible to all sessions | Dropped when the creating session ends **and** no other session references it | `tempdb` |
| **Table variable** `DECLARE @t TABLE (...)` | Current batch / procedure | Automatically when the batch / proc ends | `tempdb` (usually) |
| **CTE** `WITH cte AS (...)` | One statement | End of that statement | No storage of its own |

- `#temp` tables allow **indexes**, are fully transactional, and carry **statistics** — the optimizer estimates their row counts.
- Table variables have **no real statistics** (optimizer estimates 1 row), allow only `PRIMARY KEY` / `UNIQUE` constraints for indexing, and their rows are **not rolled back** by `ROLLBACK`.
- A CTE is a named result set for the next statement only; it has no statistics and no indexes, but it can be recursive (`WITH cte AS (...) UNION ALL ...`).
- `SELECT ... INTO #t FROM ...` creates a temp table in one step; its columns inherit names / types from the query.
- **Cleanup:** explicitly `DROP TABLE #t` in long loops so tempdb doesn't hold pages longer than needed.

```sql
SELECT OrderID, Total INTO #BigOrders FROM dbo.Orders WHERE Total > 500;
CREATE INDEX IX_BigOrders ON #BigOrders(OrderID);   -- indexes allowed on #temp, not on table variables

DECLARE @Big TABLE (OrderID INT PRIMARY KEY, Total DECIMAL(12,2));
INSERT INTO @Big SELECT OrderID, Total FROM dbo.Orders WHERE Total > 500;

WITH Big AS (SELECT OrderID, Total FROM dbo.Orders WHERE Total > 500)
SELECT * FROM Big;   -- CTE is visible only to the next statement
```

## 2. Temp table vs table variable vs CTE

![Temporary table vs table variable vs CTE](image:1)

| Aspect | `#temp` table | `@table` variable | CTE |
|---|---|---|---|
| Scope | Session / proc + nested procs | Current batch / proc | Single statement |
| Lifetime | End of scope or `DROP TABLE` | Automatic at end of scope | End of statement |
| Statistics | Yes — full stats, good estimates | No real stats → estimate 1 row | Inlined into the query |
| Indexes | Any (clustered / nonclustered) | `PK` / `UNIQUE` constraints only | None |
| Transactions | Participates; `ROLLBACK` undoes changes | **Not** rolled back by `ROLLBACK` | Read-only query definition |
| Parameters | No — created inside the proc | No — unless passed as a TVP | No |
| Best for | Large / unknown row counts, joins | Small fixed row counts | Readability inside one query |

**Choosing quickly:** default to **`#temp`** when the set is joined further, filtered on selective columns, or has large / unknown row counts — the optimizer has real statistics. Use a **table variable** for small known sets (a few to a few dozen rows) where you want no rollback side effects. Use a **CTE** to simplify one query, not to store a reusable intermediate result.

## 3. Table-valued parameters (TVPs) and memory-optimized table variables

![Table-valued parameters (TVPs): pass a table into a procedure](image:2)

- A **TVP** passes a set of rows to a procedure in one round trip: define a **table type** once (`CREATE TYPE dbo.OrderItemType AS TABLE (...)`), declare a procedure parameter `@Items dbo.OrderItemType READONLY`, and pass a table variable of that type.
- The parameter is **`READONLY`**: the procedure can `SELECT` from `@Items` but cannot `INSERT` / `UPDATE` / `DELETE` it.
- Table types are **schema-scoped** and cannot be altered — drop and recreate them to change the definition, and add `GO` between `CREATE TYPE` and its first use.
- TVPs have **no statistics** (1-row estimate) — for large sets, load into a `#temp` table or use a **memory-optimized TVP**.
- **Memory-optimized table variables** (and memory-optimized TVPs) live in memory, avoid tempdb contention and are much faster for high-volume loads; they are still `READONLY` when passed as a TVP.

```sql
CREATE TYPE dbo.OrderItemType AS TABLE (
  ProductID INT NOT NULL, Qty INT NOT NULL, UnitPrice DECIMAL(12,2) NOT NULL
);
GO
CREATE OR ALTER PROCEDURE dbo.usp_InsertOrderItems
  @OrderID INT, @Items dbo.OrderItemType READONLY
AS
BEGIN
  SET NOCOUNT ON;
  INSERT INTO dbo.OrderLines (OrderID, ProductID, Qty, UnitPrice)
  SELECT @OrderID, ProductID, Qty, UnitPrice FROM @Items;
END;
GO
DECLARE @items dbo.OrderItemType;
INSERT INTO @items VALUES (1, 2, 19.99), (2, 1, 9.50);
EXEC dbo.usp_InsertOrderItems @OrderID = 100, @Items = @items;
```

> **Interview:** "Temp table vs table variable — when do you pick which?" → `#temp` for larger or unknown sets and joins (statistics, indexes, transaction participation); table variable for small sets (fewer compilations, no rollback) — and remember table variables get a 1-row estimate and are not rolled back.

## Quick interview round

| Question | One-line answer |
|---|---|
| Where are `#temp` tables stored? | `tempdb`. |
| Difference between `#temp` and `##temp`? | Local: session-scoped. Global: visible to all sessions; dropped when creating session ends and no one references it. |
| Do table variables have statistics? | No real statistics — optimizer estimates 1 row. |
| Are table variable changes rolled back? | No, `ROLLBACK` does not undo them. |
| What is a CTE? | A one-statement named query, optionally recursive; no stored rows. |
| Can you index a table variable? | Only `PRIMARY KEY` / `UNIQUE` constraints; `#temp` supports full indexes. |
| What is a TVP and its restriction? | Table-valued parameter; always `READONLY` in the procedure. |
| What are memory-optimized table variables for? | High-volume temp loads with less tempdb contention and faster access. |
