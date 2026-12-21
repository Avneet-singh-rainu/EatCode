# Grouping & Aggregation

**Module 3 · Part 8 of 11** · Next: Pivoting (PIVOT and UNPIVOT)

**Level:** Essential · **Stack:** SQL Server, T-SQL, SSMS · **Read after:** Part 7

**In one line:** `GROUP BY` collapses rows into one row per group, `HAVING` filters groups, and `ROLLUP`/`CUBE`/`GROUPING SETS` produce subtotals in one result set.

## Learning goal

Aggregate correctly with `GROUP BY` and `HAVING`, explain `COUNT(*)` vs `COUNT(column)`, write conditional aggregation, and use `GROUPING SETS`, `ROLLUP`, `CUBE`, `GROUPING()` and `GROUPING_ID()`.

## 1. GROUP BY, HAVING and conditional aggregation

![GROUP BY rules, COUNT(*) vs COUNT(column) and conditional aggregation](image:0)

```sql
SELECT CustomerID, Status,
       COUNT(*)          AS AllRows,
       COUNT(Email)      AS WithEmail,
       SUM(CASE WHEN Total >= 500 THEN 1 ELSE 0 END) AS BigOrders,
       AVG(CAST(Total AS DECIMAL(12,2))) AS AvgOrder
FROM dbo.Orders
WHERE OrderDate >= '2026-01-01'
GROUP BY CustomerID, Status
HAVING COUNT(*) > 1
ORDER BY BigOrders DESC;
```

| Rule | Detail |
|---|---|
| Non-aggregated columns | Every column in `SELECT` that is not aggregated must be in `GROUP BY` |
| NULLs | NULL values form **one group** (unlike `DISTINCT` on rows) |
| `COUNT(*)` | Counts every row including NULLs |
| `COUNT(col)` | Skips NULL values |
| `SUM` / `AVG` / `MIN` / `MAX` | Ignore NULLs (only `COUNT(*)` counts them) |
| `AVG` of integers | Uses integer division — `CAST` to `DECIMAL` first |

### WHERE vs HAVING recap

- `WHERE` filters **rows before grouping** (columns only, no aggregates).
- `HAVING` filters **groups after grouping** (aggregates allowed: `HAVING COUNT(*) > 1`).
- Use `WHERE` for row filters — filtering earlier reduces the work.

### Conditional aggregation

```sql
-- One row per customer, counts per status — a manual pivot
SELECT CustomerID,
       COUNT(*) AS TotalOrders,
       SUM(CASE WHEN Status = 'Paid'  THEN 1 ELSE 0 END) AS PaidOrders,
       SUM(CASE WHEN Status = 'New'   THEN 1 ELSE 0 END) AS NewOrders,
       SUM(CASE WHEN Status = 'Paid'  THEN Total ELSE 0 END) AS PaidRevenue
FROM dbo.Orders
GROUP BY CustomerID;
```

- `SUM(CASE WHEN ... THEN 1 ELSE 0 END)` works in every SQL Server version and is index-friendly.
- `COUNT(CASE WHEN cond THEN 1 END)` counts only rows where the condition is true (NULL otherwise).

## 2. GROUPING SETS, ROLLUP, CUBE and GROUPING()

![GROUPING SETS, ROLLUP, CUBE and GROUPING / GROUPING_ID](image:1)

```sql
SELECT Region, Product,
       GROUPING(Region)            AS IsRegionSubtotal,
       GROUPING_ID(Region, Product) AS Lvl,
       SUM(Amount)                 AS Total
FROM dbo.Sales
GROUP BY ROLLUP (Region, Product);
```

| Construct | Grouping sets produced | Notes |
|---|---|---|
| `GROUPING SETS ((a), (b), ())` | Exactly the listed sets | `()` = grand total row |
| `ROLLUP (a, b)` | `(a, b)`, `(a)`, `()` | Hierarchical subtotals; returns *n+1* sets for *n* columns |
| `CUBE (a, b)` | `(a, b)`, `(a)`, `(b)`, `()` | Every combination; `2ⁿ` sets — watch row explosion |
| `GROUPING(col)` | — | `1` when the column is rolled up into a subtotal, else `0` |
| `GROUPING_ID(a, b)` | — | Bitmask of rollup level — identifies the subtotal level |

- Subtotal rows contain **`NULL` in the grouped columns** — that's why `GROUPING()`/`GROUPING_ID()` exist: to tell a real `NULL` value from a generated subtotal.
- `ROLLUP (Year, Quarter, Month)` is the time-hierarchy go-to.
- `CUBE` on many columns bloats the result — limit it.

> **Interview:** "How do you produce subtotals and a grand total in one query?" → `GROUP BY ROLLUP (Region, Product)` (or `GROUPING SETS` for an arbitrary list), then label rows with `GROUPING(Region)` / `GROUPING_ID(...)` to distinguish subtotal rows from real NULL data.

## Quick interview round

| Question | One-line answer |
|---|---|
| WHERE vs HAVING? | Rows before grouping vs groups after grouping. |
| COUNT(*) vs COUNT(col)? | COUNT(*) counts all rows; COUNT(col) skips NULLs. |
| Why is AVG(INT) surprising? | Integer division — cast to DECIMAL. |
| Does GROUP BY keep NULLs? | Yes, as one group. |
| ROLLUP(a,b) sets? | `(a,b)`, `(a)`, `()` — hierarchical prefixes. |
| CUBE(a,b) sets? | Four: `(a,b)`, `(a)`, `(b)`, `()`. |
| Purpose of GROUPING(col)? | Returns 1 for a subtotal/rolled-up row. |
| Conditional aggregation? | `SUM(CASE WHEN ... THEN 1 ELSE 0 END)` per group. |
