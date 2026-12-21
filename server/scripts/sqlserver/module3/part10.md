# Window Functions

**Module 3 · Part 10 of 11** · Next: Common Interview Query Patterns

**Level:** Essential · **Stack:** SQL Server, T-SQL, SSMS · **Read after:** Part 9

**In one line:** Window functions compute values across related rows **without collapsing them** — every row stays, and `OVER()` defines the partition, order and frame.

## Learning goal

Write window functions with `OVER`, `PARTITION BY`, `ORDER BY` and frame clauses, distinguish `ROWS` from `RANGE`, use ranking and offset functions, and build running totals, moving averages and Top N per group.

## 1. Window functions and the OVER clause

![Window functions and the OVER clause: PARTITION BY, ORDER BY, frames vs GROUP BY](image:0)

```sql
SELECT CustomerID, OrderID, Total,
       SUM(Total) OVER (PARTITION BY CustomerID) AS CustomerTotal,
       SUM(Total) OVER (PARTITION BY CustomerID ORDER BY OrderDate
                        ROWS UNBOUNDED PRECEDING) AS RunningTotal,
       ROW_NUMBER() OVER (PARTITION BY CustomerID ORDER BY Total DESC) AS rn
FROM dbo.Orders;
```

| Piece | Meaning |
|---|---|
| `OVER ()` | Window over the whole result set |
| `PARTITION BY` | Restart the window per group; rows stay separate |
| `ORDER BY` inside `OVER` | Defines row order within the window (needed for ranking/running) |
| `ROWS` / `RANGE` | Frame boundaries (which rows belong to the current row's window) |
| Evaluation | Window functions run after `WHERE` / `GROUP BY` / `HAVING`, before outer `ORDER BY` |

- To filter on a window result (`WHERE rn <= 3`), wrap the query in a CTE or derived table — you cannot use window functions in `WHERE` directly.
- `GROUP BY` collapses to one row per group; window functions keep **every row**.

### GROUP BY vs window functions

| Question | `GROUP BY` | Window function |
|---|---|---|
| Rows in output | One per group | One per input row |
| `SUM(Total)` | Per group | Per window (e.g. per customer) |
| Filtering | `HAVING` | Outer query / CTE |
| Best for | Totals per category | Row + group comparison |

## 2. Window frames: ROWS vs RANGE

![ROWS vs RANGE window frames with tied dates](image:1)

| Frame | Counts | Default |
|---|---|---|
| `ROWS` | Physical rows | No default |
| `RANGE` | Peer rows with the same `ORDER BY` value | With `ORDER BY`: `RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`; without `ORDER BY`: whole partition |

```sql
-- Running total: unambiguous even with tied dates
SUM(Total) OVER (ORDER BY OrderDate, OrderID
                 ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW)

-- Moving average over the last 7 rows
AVG(Total) OVER (ORDER BY OrderDate
                 ROWS BETWEEN 6 PRECEDING AND CURRENT ROW)
```

- With ties, `RANGE` includes **all** rows sharing the current `ORDER BY` value, so a running total can jump.
- `ROWS` counts physical rows — deterministic for date ties when you add a tiebreaker (`OrderDate, OrderID`).
- Frames: `UNBOUNDED PRECEDING`, `n PRECEDING`, `CURRENT ROW`, `n FOLLOWING`, `UNBOUNDED FOLLOWING`.

## 3. Ranking functions: ROW_NUMBER, RANK, DENSE_RANK, NTILE

![Ranking functions: ROW_NUMBER, RANK, DENSE_RANK and NTILE on tied salaries](image:2)

| Function | Result for `100, 100, 90, 80` | Rule |
|---|---|---|
| `ROW_NUMBER()` | `1, 2, 3, 4` | Unique sequential number; needs a tiebreaker for deterministic ties |
| `RANK()` | `1, 1, 3, 4` | Ties share a rank, then **gaps** |
| `DENSE_RANK()` | `1, 1, 2, 3` | Ties share a rank, **no gaps** |
| `NTILE(n)` | splits rows into `n` buckets as evenly as possible | Row order must be specified |

- `ROW_NUMBER()` is the go-to for deduplication and Top N per group.
- `RANK()` is the go-to for "keep ties at the cutoff".
- `DENSE_RANK()` answers "Nth distinct value" questions.

## 4. LAG/LEAD, FIRST_VALUE/LAST_VALUE and running calculations

![LAG/LEAD, FIRST_VALUE/LAST_VALUE, running totals and moving averages](image:3)

```sql
SELECT OrderDate, Total,
       SUM(Total) OVER (ORDER BY OrderDate, OrderID
                        ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS RunningTotal,
       AVG(Total) OVER (ORDER BY OrderDate
                        ROWS BETWEEN 6 PRECEDING AND CURRENT ROW) AS MovingAvg7,
       Total - LAG(Total) OVER (ORDER BY OrderDate, OrderID) AS ChangeVsPrev,
       FIRST_VALUE(Total) OVER (PARTITION BY CustomerID ORDER BY OrderDate) AS FirstOrder
FROM dbo.Orders;
```

| Function | Returns |
|---|---|
| `LAG(col, n, default)` | Value from `n` rows before (default NULL) |
| `LEAD(col, n, default)` | Value from `n` rows after |
| `FIRST_VALUE(col)` | First value in the frame |
| `LAST_VALUE(col)` | Last value in the frame — **defaults to `CURRENT ROW`**, so extend the frame to `UNBOUNDED FOLLOWING` |

- `LAG`/`LEAD` require `ORDER BY` inside `OVER` and are perfect for "current vs previous row" comparisons.
- `FIRST_VALUE` / `LAST_VALUE` / window aggregates work with any frame.
- `LAST_VALUE(...) OVER (ORDER BY d)` gives the current row's value unless you write `ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING`.

> **Interview:** "Top 3 salaries per department?" → `ROW_NUMBER() OVER (PARTITION BY DepartmentID ORDER BY Salary DESC)` in a CTE, then `WHERE rn <= 3`. Use `RANK()` if ties at the cutoff should be kept.

## Quick interview round

| Question | One-line answer |
|---|---|
| Window function vs GROUP BY? | Window keeps every row; GROUP BY collapses groups. |
| Why can't window functions be in WHERE? | They run after WHERE; filter in a CTE instead. |
| ROW_NUMBER vs RANK? | ROW_NUMBER unique, no ties; RANK ties share and leave gaps. |
| RANK vs DENSE_RANK? | DENSE_RANK has no gaps after ties. |
| Default frame with ORDER BY? | `RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`. |
| LAST_VALUE gotcha? | Default frame ends at CURRENT ROW — add `UNBOUNDED FOLLOWING`. |
| Running total syntax? | `SUM(x) OVER (ORDER BY d ROWS UNBOUNDED PRECEDING)`. |
| NTILE(4) returns? | Quartile bucket number 1–4. |
