# SELECT Fundamentals

**Module 3 · Part 1 of 11** · Next: Filtering & Sorting

**Level:** Essential · **Stack:** SQL Server, T-SQL, SSMS · **Read after:** Module 2

**In one line:** A `SELECT` query is a pipeline — you write it in one order, but SQL Server evaluates it in another, and every clause has a precise job.

## Learning goal

Write a complete `SELECT` query, use `DISTINCT`, `ORDER BY`, `TOP`, `OFFSET/FETCH` and aliases correctly, and explain logical query processing versus physical execution.

## 1. Anatomy of a SELECT statement

![Anatomy of a SELECT statement: SELECT, FROM, JOIN, WHERE, GROUP BY, HAVING, ORDER BY and TOP](image:0)

| Clause | Job | Runs logically |
|---|---|---|
| `SELECT` | Choose columns, expressions and aliases | 6th |
| `FROM` / `JOIN` | Build the row source and match tables | 1st–2nd |
| `WHERE` | Filter individual rows | 3rd |
| `GROUP BY` | Collapse rows into groups | 4th |
| `HAVING` | Filter groups | 5th |
| `DISTINCT` | Remove duplicate result rows | 7th |
| `ORDER BY` | Sort the final result | 8th |
| `TOP` / `OFFSET…FETCH` | Limit rows returned | 9th |

**Only `SELECT` and `FROM` are required.** Everything else is optional and must appear in the fixed order above.

## 2. Logical query processing order

![Logical query processing order: FROM, ON, WHERE, GROUP BY, HAVING, SELECT, DISTINCT, ORDER BY, TOP](image:1)

**Logical order (what the query means):**

| Step | Stage | What happens |
|---|---|---|
| 1 | `FROM` | Choose tables and derived sources |
| 2 | `ON` / `JOIN` | Match rows between tables |
| 3 | `WHERE` | Keep rows that pass predicates |
| 4 | `GROUP BY` | Collapse rows into groups |
| 5 | `HAVING` | Keep groups that pass predicates |
| 6 | `SELECT` | Compute expressions and column aliases |
| 7 | `DISTINCT` | Remove duplicate result rows |
| 8 | `ORDER BY` | Sort the final result |
| 9 | `TOP` / `OFFSET-FETCH` | Limit the rows returned |

**Logical vs physical execution:**

- Logical order defines **meaning** — what the result must be.
- Physical execution (the execution plan) is chosen by the optimizer: joins can be reordered, predicates pushed down, steps skipped, and operators run in parallel.
- `SELECT` aliases therefore cannot be used in `WHERE` (step 6 runs after step 3), but they **can** be used in `ORDER BY` (step 8).
- To filter on an alias, wrap the query in a CTE or derived table.

> **Interview:** "Can you use a column alias in `WHERE`? In `ORDER BY`?" → Not in `WHERE` because `SELECT` is evaluated after `WHERE`. Yes in `ORDER BY` (and in `HAVING`), because `ORDER BY` runs after `SELECT`.

## 3. TOP, OFFSET/FETCH, DISTINCT and aliases

![TOP, OFFSET/FETCH, DISTINCT and column and table aliases](image:2)

### TOP

```sql
SELECT TOP (10) OrderID, Total
FROM dbo.Orders
ORDER BY Total DESC;            -- TOP (n) PERCENT / TOP (n) WITH TIES also exist
```

- `TOP (10) PERCENT` returns the top percentage of rows.
- `TOP (10) WITH TIES` also returns rows tied with the last row — it requires `ORDER BY`.
- **Without `ORDER BY`, `TOP` returns an arbitrary set of rows.**

### OFFSET / FETCH

```sql
SELECT OrderID, Total
FROM dbo.Orders
ORDER BY OrderDate DESC, OrderID DESC
OFFSET 20 ROWS FETCH NEXT 10 ROWS ONLY;   -- SQL Server 2012+
```

- **Requires `ORDER BY`.** `OFFSET 0 ROWS` lets you use `FETCH` for paging.
- For stable paging, make the `ORDER BY` deterministic (add a unique key like `OrderID`).

### DISTINCT

- `SELECT DISTINCT City, State` removes duplicate **rows across the whole selected row**, not just `City`.
- `DISTINCT City, State` ≠ `DISTINCT City`.
- `ORDER BY` items must appear in the select list when `DISTINCT` is used.

### Column and table aliases

```sql
SELECT o.Total * 1.18 AS TotalWithTax,     -- column alias
       o.OrderID
FROM dbo.Orders AS o;                       -- table alias (AS is optional)
```

- Table aliases keep multi-table queries readable (`o.Total` instead of `dbo.Orders.Total`).
- Aliases declared in `SELECT` are visible to `ORDER BY` but not to `WHERE`.

## Quick interview round

| Question | One-line answer |
|---|---|
| Minimum clauses in a SELECT? | `SELECT` and `FROM`. |
| Why can't WHERE use a SELECT alias? | `WHERE` is evaluated before `SELECT`. |
| What guarantees result order? | Only an outer `ORDER BY`. |
| TOP without ORDER BY? | Returns an arbitrary set of rows. |
| OFFSET/FETCH without ORDER BY? | Invalid — `ORDER BY` is mandatory. |
| Does logical order equal execution plan order? | No — the optimizer chooses the physical plan. |
| DISTINCT on two columns? | Dedupes on the whole pair, not each column separately. |
