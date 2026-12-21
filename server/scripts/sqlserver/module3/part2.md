# Filtering & Sorting

**Module 3 · Part 2 of 11** · Next: Joins (INNER, OUTER, CROSS, SELF, APPLY)

**Level:** Essential · **Stack:** SQL Server, T-SQL, SSMS · **Read after:** Part 1

**In one line:** Filter rows with `WHERE` before grouping, sort with `ORDER BY`, and watch the NULL traps in `NOT IN`, `BETWEEN` and date ranges.

## Learning goal

Build accurate `WHERE` predicates with `AND`/`OR`, `BETWEEN`, `IN`, `LIKE` and NULL checks, sort by multiple columns or expressions, and know why row filters belong in `WHERE` while group filters belong in `HAVING`.

## 1. Predicates: AND/OR, BETWEEN, IN, LIKE and NULL

![Filtering with AND/OR, BETWEEN, IN, LIKE and NULL checks](image:0)

| Predicate | Syntax | Notes |
|---|---|---|
| `AND` / `OR` | `A AND B`, `A OR B` | `AND` binds tighter than `OR` — parenthesize mixed logic |
| `BETWEEN` | `x BETWEEN a AND b` | Inclusive on both ends (`>= a AND <= b`) |
| `IN` | `x IN (a, b, c)` | Shorthand for `x = a OR x = b OR x = c` |
| `LIKE` | `x LIKE 'A%'` | `%` any string, `_` one char, `[A-Z]` range, `[^0-9]` not a digit |
| `IS NULL` | `x IS NULL` / `IS NOT NULL` | Never use `= NULL` or `<> NULL` |

### NULL filtering rules

- `NULL = NULL` evaluates to `UNKNOWN`, and `WHERE` keeps only rows where the predicate is `TRUE`.
- `Email = ''` is not `IS NULL`; `Email <> 'x'` does not return NULL rows either.
- **`NOT IN ('New', NULL)` returns no rows at all**, because `x <> NULL` is `UNKNOWN`. Use `NOT EXISTS`, or add `IS NOT NULL` inside the subquery.

### LIKE details

```sql
WHERE FullName LIKE 'A%'            -- starts with A
WHERE Email  LIKE '%@_mail.com'      -- _ matches exactly one character
WHERE Code   LIKE 'A[0-9][0-9]'      -- A then two digits
WHERE Code   LIKE '10\%' ESCAPE '\'  -- literal percent sign
```

### BETWEEN with dates

`OrderDate BETWEEN '2026-01-01' AND '2026-01-31'` **misses orders on Jan 31 after midnight** if `OrderDate` has a time component. Use a half-open range:

```sql
WHERE OrderDate >= '2026-01-01' AND OrderDate < '2026-02-01'
```

## 2. Sorting with ORDER BY

![Multiple-column sorting, sorting by expressions and NULL placement](image:1)

```sql
-- 1) multiple columns: left to right, first column is primary
SELECT CustomerID, OrderDate, Total
FROM dbo.Orders
ORDER BY CustomerID ASC, OrderDate DESC;

-- 2) sort by an expression (or column alias)
SELECT FullName, LEN(FullName) AS NameLen
FROM dbo.Customers
ORDER BY LEN(FullName), FullName;

-- 3) custom order with CASE
SELECT OrderID, Status
FROM dbo.Orders
ORDER BY CASE Status WHEN 'New' THEN 0 WHEN 'Paid' THEN 1 ELSE 2 END;

-- 4) NULLs: SQL Server treats NULL as lowest
--    ASC  -> NULLs first
--    DESC -> NULLs last
```

- `ORDER BY` can use column aliases and expressions; `WHERE` cannot.
- `ORDER BY` is the **only** clause that guarantees result order.
- Prefer `CASE` or `ISNULL`/`COALESCE` to control NULL placement explicitly.

## 3. Filter before aggregation: WHERE vs HAVING

![WHERE vs HAVING and the order of operations](image:2)

| Aspect | `WHERE` | `HAVING` |
|---|---|---|
| Filters | Individual rows | Groups |
| Runs | Before `GROUP BY` | After `GROUP BY` |
| Aggregates allowed? | No | Yes (`HAVING SUM(Total) > 1000`) |
| Alias allowed? | No | Yes (SQL Server allows SELECT aliases) |
| Performance | Filters early — less data to group | Works on already grouped rows |

```sql
SELECT CustomerID, COUNT(*) AS Orders, SUM(Total) AS Revenue
FROM dbo.Orders
WHERE OrderDate >= '2026-01-01'      -- row filter
  AND Status = 'Paid'
GROUP BY CustomerID
HAVING COUNT(*) > 1;                  -- group filter
```

**Rule of thumb:** a condition on a non-aggregated column belongs in `WHERE`; a condition on an aggregate belongs in `HAVING`. Filter early with `WHERE` for performance.

```sql
-- Without WHERE, paid/unpaid rows both count; with WHERE, only paid orders count.
-- A WHERE predicate cannot reference SUM(Total), COUNT(*), AVG(...) etc.
```

## Quick interview round

| Question | One-line answer |
|---|---|
| `BETWEEN '2026-01-01' AND '2026-01-31'` safe for datetimes? | No — misses Jan 31 times; use `>=` and `<` next month. |
| Why does `NOT IN (subquery with NULL)` return 0 rows? | Comparison with NULL is UNKNOWN — use `NOT EXISTS`. |
| `WHERE 1 = 1` usage? | Dynamic SQL pattern to append filters. |
| Does `LIKE '%x%'` use an index seek? | Usually no — leading wildcard causes a scan. |
| ORDER BY after DISTINCT? | ORDER BY columns must be in the select list. |
| Filter aggregate? | Use `HAVING`, not `WHERE`. |
| In SQL Server, where do NULLs sort ascending? | First (NULL is considered lowest). |
