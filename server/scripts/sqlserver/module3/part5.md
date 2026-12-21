# Set Operators: UNION, UNION ALL, INTERSECT and EXCEPT

**Module 3 · Part 5 of 11** · Next: Common Table Expressions (CTEs)

**Level:** Essential · **Stack:** SQL Server, T-SQL, SSMS · **Read after:** Part 4

**In one line:** Set operators combine rows from two queries vertically — same column count and compatible types, names from the first query, and duplicate handling that differs per operator.

## Learning goal

Choose between `UNION` and `UNION ALL`, use `INTERSECT` and `EXCEPT` correctly, and explain columns, naming, sorting and duplicate-elimination rules.

## 1. The four set operators

![UNION, UNION ALL, INTERSECT and EXCEPT with rules and costs](image:0)

| Operator | Result | Duplicates | Notes |
|---|---|---|---|
| `UNION` | Rows from both queries | Removed | Needs sort/hash — slower than `UNION ALL` |
| `UNION ALL` | Rows from both queries | Kept | Fastest — no dedupe; use when duplicates are impossible or wanted |
| `INTERSECT` | Rows present in **both** | Removed | Distinct result |
| `EXCEPT` | Rows in the first query but not the second | Removed | **Not commutative** — `A EXCEPT B` ≠ `B EXCEPT A` |

```sql
SELECT CustomerID FROM dbo.Customers
UNION
SELECT CustomerID FROM dbo.OrderArchive;   -- distinct customer IDs from both

SELECT CustomerID FROM dbo.Customers
UNION ALL
SELECT CustomerID FROM dbo.OrderArchive;   -- keeps duplicates, faster

SELECT Email FROM dbo.Customers
INTERSECT
SELECT Email FROM dbo.Leads;                -- emails in both

SELECT Email FROM dbo.Customers
EXCEPT
SELECT Email FROM dbo.Unsubscribed;         -- customers who did not unsubscribe
```

### Set operators vs joins

- Set operators combine **rows vertically**; joins combine **columns horizontally** via `ON`.
- `UNION` does not need a join key — it stacks rows; joins match rows.
- Use set operators for "same shape from two sources" (e.g. current vs archived orders); use joins for related data side by side.

## 2. Rules for set operators

![Rules for set operators: column count, type compatibility, naming, ORDER BY and parens](image:1)

| Rule | Meaning | Trap |
|---|---|---|
| Same column count | Every branch selects the same number of columns | Mismatch → error |
| Compatible data types | Types must be implicitly convertible | `INT` vs `VARCHAR` may fail or convert unexpectedly |
| Result names come from query 1 | Column names follow the first `SELECT` | `ORDER BY` must use the first query's names/aliases |
| One `ORDER BY` at the end | You cannot sort individual branches | `(SELECT ... ORDER BY ...) UNION ...` is invalid |
| Duplicates removed by default | `UNION`, `INTERSECT`, `EXCEPT` dedupe | Use `UNION ALL` when duplicates are fine |
| Precedence | `INTERSECT` binds before `UNION`/`EXCEPT` | Use parentheses to force evaluation order |

```sql
-- Per-branch TOP or ORDER BY? Wrap each branch in a CTE or derived table first:
WITH TopCurrent AS (
    SELECT TOP (5) CustomerID FROM dbo.Customers ORDER BY CustomerID DESC
),
TopArchive AS (
    SELECT TOP (5) CustomerID FROM dbo.CustomersArchive ORDER BY CustomerID DESC
)
SELECT CustomerID FROM TopCurrent
UNION ALL
SELECT CustomerID FROM TopArchive
ORDER BY CustomerID DESC;
```

> **Interview:** "What is the difference between `UNION` and `UNION ALL`?" → `UNION` removes duplicate rows (costing a sort/hash), while `UNION ALL` keeps all rows and is usually faster. Use `UNION ALL` unless deduplication is required.

## Quick interview round

| Question | One-line answer |
|---|---|
| Fastest set operator? | `UNION ALL` — no dedupe. |
| `A EXCEPT B` same as `B EXCEPT A`? | No — not commutative. |
| Which query names the result? | The first `SELECT`. |
| Where does `ORDER BY` go? | Once, at the end of the whole statement. |
| Do set operators need matching column names? | No — only count and compatible types. |
| `UNION` with mismatched column counts? | Error. |
| Difference between joining and unioning? | Joins add columns horizontally; set operators add rows vertically. |
