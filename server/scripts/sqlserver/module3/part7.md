# Derived Tables & Table Expressions

**Module 3 · Part 7 of 11** · Next: Grouping & Aggregation

**Level:** Essential · **Stack:** SQL Server, T-SQL, SSMS · **Read after:** Part 6

**In one line:** A derived table is a subquery used as a table in `FROM` — it must have an alias; `VALUES` builds a small inline table, and `APPLY` brings lateral joins to SQL Server.

## Learning goal

Use derived tables and other table value expressions (`VALUES`, inline TVFs, `APPLY`), understand the lateral join concept, and know why a derived table cannot reference other `FROM` items.

## 1. Derived tables, inline TVFs and APPLY

![Derived tables, inline table-valued functions and APPLY / lateral joins](image:0)

```sql
-- Derived table in FROM: must have an alias
SELECT c.CustomerID, d.LastTotal
FROM dbo.Customers c
LEFT JOIN (
    SELECT CustomerID, MAX(Total) AS LastTotal
    FROM dbo.Orders
    GROUP BY CustomerID
) AS d ON d.CustomerID = c.CustomerID;

-- Inline table-valued function (parameterized derived table)
-- CREATE FUNCTION dbo.TopOrders(@CustomerID INT, @N INT) RETURNS TABLE AS ...
SELECT c.FullName, t.*
FROM dbo.Customers c
CROSS APPLY dbo.TopOrders(c.CustomerID, 3) t;
```

| Table value expression | What it is | Can see the left row? |
|---|---|---|
| **Derived table** | Subquery in `FROM (...)` with an alias | No — not lateral |
| **CTE** | Named query with `WITH` | No |
| **`VALUES` constructor** | Inline literal rows | No |
| **Inline TVF** | Parameterized function returning a table | Yes, when invoked via `APPLY` |
| **`CROSS` / `OUTER APPLY`** | Lateral join operator | Yes — right side references left row |

### Lateral join concept

- A **lateral join** lets the right-hand table expression reference columns from rows on the left-hand side.
- SQL Server expresses this with `CROSS APPLY` (INNER-like) and `OUTER APPLY` (LEFT-like).
- A derived table itself is **not lateral** — it cannot reference other `FROM` items. Wrap it in an `APPLY` or an inline TVF when you need per-row context.

> **Interview:** "What is the difference between a derived table and a CTE?" → Both are statement-scoped, but a CTE has a name up front, can be referenced multiple times by name, and supports recursion; a derived table is an inline subquery in `FROM` with an alias and cannot recurse.

## 2. VALUES table constructor and table value expressions

![VALUES table constructor and table value expressions](image:1)

```sql
-- VALUES as a derived table (column aliases from the alias list)
SELECT v.ID, v.Name
FROM (VALUES
    (1, 'New'),
    (2, 'Paid'),
    (3, 'Shipped')
) AS v(ID, Name)
WHERE v.ID >= 2;

-- Multi-row INSERT
INSERT INTO dbo.Lookup (ID, Name)
VALUES (4, 'Cancelled'), (5, 'Refunded');

-- Date series with a recursive CTE
WITH days(d) AS (
    SELECT CAST('2026-01-01' AS DATE)
    UNION ALL
    SELECT DATEADD(day, 1, d) FROM days WHERE d < '2026-01-05'
)
SELECT d FROM days;
```

- The `VALUES` constructor builds a small inline table — no `SELECT ... UNION ALL` needed.
- Column names come from the alias list `(ID, Name)`; without it SQL Server names columns `col1`, `col2`, …
- A **table value expression** is anything usable in `FROM`: derived table, CTE, inline TVF, `VALUES`, view.
- `VALUES` is also the `MERGE` source and works with `INSERT ... VALUES`.

## Quick interview round

| Question | One-line answer |
|---|---|
| Does a derived table need an alias? | Yes — every derived table in `FROM` must have one. |
| Is a derived table lateral? | No — use `APPLY` or an inline TVF for per-row references. |
| `CROSS APPLY` vs `OUTER APPLY`? | CROSS drops left rows with no match; OUTER keeps them with NULLs. |
| Can a derived table be indexed? | No. |
| How to generate rows without a table? | `VALUES (...)` or a recursive date/number CTE. |
| `VALUES` without column alias? | Columns are named `col1`, `col2`, … |
| What is an inline TVF? | A parameterized table-returning function, called with `APPLY`. |
