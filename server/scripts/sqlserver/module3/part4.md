# Subqueries: Scalar, Correlated, EXISTS and ANY/ALL

**Module 3 · Part 4 of 11** · Next: Set Operators (UNION, INTERSECT, EXCEPT)

**Level:** Essential · **Stack:** SQL Server, T-SQL, SSMS · **Read after:** Part 3

**In one line:** A subquery is a `SELECT` nested inside another statement — classify it by what it returns (scalar, row, table) and whether it depends on the outer row (correlated or not).

## Learning goal

Recognise and write every subquery type, use `EXISTS`/`NOT EXISTS`, `IN`, `ANY`/`ALL` safely, compare joins with subqueries, and explain how SQL Server optimizes them.

## 1. Subquery types

![Subquery types: scalar, single-row, multi-row and table subqueries](image:0)

| Type | Returns | Used in | Example |
|---|---|---|---|
| **Scalar** | 1 row × 1 column | Anywhere a value is allowed | `SELECT Total - (SELECT AVG(Total) FROM dbo.Orders) FROM dbo.Orders` |
| **Single-row** | At most one row | `=`, `>`, `<`, `>=`, `<=` | `WHERE Total = (SELECT MAX(Total) FROM dbo.Orders)` |
| **Multi-row** | Many rows | `IN`, `ANY`, `ALL`, `EXISTS` | `WHERE CustomerID IN (SELECT CustomerID FROM dbo.Orders)` |
| **Table** | A result set | `FROM`, `WITH`, `APPLY` | `FROM (SELECT CustomerID, SUM(Total) AS S FROM ... GROUP BY CustomerID) d` |

- A subquery is always enclosed in **parentheses**.
- A scalar/single-row subquery returning **more than one row is a runtime error** (Msg 512).
- A subquery returning **no rows** yields `NULL` as a scalar.
- Nested subqueries are allowed up to 32 levels in SQL Server, but deep nesting hurts readability.

## 2. Non-correlated vs correlated subqueries

![Non-correlated vs correlated subqueries](image:1)

- **Non-correlated:** independent of the outer query. It can run on its own and is evaluated once (its result can be reused).
- **Correlated:** references a column from the outer query (e.g. `x.CustomerID = o.CustomerID`), so logically it runs per outer row.
- Correlated does **not** automatically mean slow: the optimizer may rewrite it into a join or apply operator.
- Without an index on the correlation column, cost grows with the outer row count.

```sql
-- Correlated subquery: orders above their own customer's average
SELECT o.OrderID, o.CustomerID, o.Total
FROM dbo.Orders o
WHERE o.Total > (SELECT AVG(x.Total)
                 FROM dbo.Orders x
                 WHERE x.CustomerID = o.CustomerID);

-- Nested: a subquery inside another subquery
SELECT FullName
FROM dbo.Customers
WHERE CustomerID IN (
    SELECT CustomerID FROM dbo.Orders
    WHERE Total > (SELECT AVG(Total) FROM dbo.Orders)
);
```

## 3. EXISTS, NOT EXISTS, IN and ANY/ALL

![EXISTS, NOT EXISTS, IN, ANY and ALL compared](image:2)

### EXISTS / NOT EXISTS

```sql
SELECT c.CustomerID
FROM dbo.Customers c
WHERE EXISTS (SELECT 1 FROM dbo.Orders o WHERE o.CustomerID = c.CustomerID);

SELECT c.CustomerID
FROM dbo.Customers c
WHERE NOT EXISTS (SELECT 1 FROM dbo.Orders o WHERE o.CustomerID = c.CustomerID);
```

- `EXISTS` asks "does the subquery return at least one row?" — it stops at the first match.
- `NOT EXISTS` is the **NULL-safe** anti-join; prefer it over `NOT IN` when the subquery can return NULLs.
- The `SELECT` list inside `EXISTS` is ignored — `SELECT 1` is conventional.

### IN vs EXISTS

| Aspect | `IN` | `EXISTS` |
|---|---|---|
| NULL safe for negation? | `NOT IN` breaks with NULL | Yes — `NOT EXISTS` is safe |
| Semantics | Value membership | Row existence (semi-join) |
| Performance | Often same plan as EXISTS when uncorrelated | Usually same plan; can stop early |
| Correlated? | Can be | Usually |

### ANY / ALL (SOME)

```sql
WHERE Total > ANY (SELECT Total FROM dbo.Orders WHERE CustomerID = 5)  -- > minimum
WHERE Total >= ALL (SELECT Total FROM dbo.Orders)                       -- >= maximum
WHERE Total < ALL (SELECT Total FROM dbo.Orders)                        -- < minimum
```

- `> ANY` means greater than at least one → greater than the minimum; `> ALL` means greater than every value → greater than the maximum.
- `SOME` is a synonym for `ANY`.
- Empty input: `> ALL (empty)` is TRUE; `> ANY (empty)` is FALSE. NULLs can produce `UNKNOWN`.

## 4. JOIN vs subquery and optimization

- A **scalar subquery** in `SELECT` is handy for one value; for many lookup columns a `LEFT JOIN` is usually cleaner and easier to index.
- A **semi-join** (`EXISTS` / `IN`) returns each outer row at most once; a plain `JOIN` can multiply rows — add `DISTINCT` or use `EXISTS` when you only need the filter.
- SQL Server often transforms `IN`/`EXISTS` to the same semi-join operator — look at the actual plan rather than guessing.
- Correlated subqueries in the `SELECT` list can run per row if not decorrelated — test with real data volumes.

## Quick interview round

| Question | One-line answer |
|---|---|
| Subquery returns 2 rows where a scalar is expected? | Runtime error — use `IN`/`EXISTS` or add `TOP 1`. |
| EXISTS vs IN with NULLs? | `NOT IN` breaks with NULLs; `NOT EXISTS` is safe. |
| What is a correlated subquery? | One that references the outer query's columns. |
| `> ANY` equivalent? | Greater than the minimum value returned. |
| `> ALL` equivalent? | Greater than the maximum value returned. |
| Returns no rows? | `IN`/`EXISTS` simply false; scalar subquery yields NULL. |
| Is a correlated subquery always slow? | No — the optimizer can rewrite it as a join/apply. |
