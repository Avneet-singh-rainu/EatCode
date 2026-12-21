# Joins: INNER, OUTER, CROSS, SELF and APPLY

**Module 3 · Part 3 of 11** · Next: Subqueries

**Level:** Essential · **Stack:** SQL Server, T-SQL, SSMS · **Read after:** Part 2

**In one line:** Joins combine rows from two tables by matching conditions — the join type decides which unmatched rows survive, and `ON` vs `WHERE` decides whether an outer join stays outer.

## Learning goal

Use every join type correctly (INNER, LEFT, RIGHT, FULL OUTER, CROSS, SELF, CROSS APPLY, OUTER APPLY), write equi and non-equi joins, handle multi-table and composite-key joins, and explain the physical join operators.

## 1. Join types at a glance

![Join types: INNER, LEFT, RIGHT, FULL OUTER, CROSS and SELF](image:0)

| Join | Keeps | Example |
|---|---|---|
| `INNER JOIN` | Only rows matching in **both** tables | `Customers c JOIN Orders o ON o.CustomerID = c.CustomerID` |
| `LEFT JOIN` | **All** left rows + matching right rows (NULLs if none) | `Customers c LEFT JOIN Orders o ON ...` |
| `RIGHT JOIN` | All right rows + matching left rows | Same result as `B LEFT JOIN A` |
| `FULL OUTER JOIN` | All rows from both tables | Unmatched rows have NULLs on the other side |
| `CROSS JOIN` | Every left row × every right row | No `ON` clause — use for calendars/combinations |
| `SELF JOIN` | Joins a table to itself | Needs two aliases: `FROM Employees e JOIN Employees m` |

- `OUTER` is optional: `LEFT JOIN` = `LEFT OUTER JOIN`.
- `INNER` is the default: `JOIN` = `INNER JOIN`.
- In Venn diagrams: `INNER` is the overlap, `LEFT`/`RIGHT` keep one whole circle, `FULL` keeps both circles.

## 2. ON vs WHERE, multiple joins and composite keys

![ON vs WHERE on an outer join, multi-table joins and composite-key joins](image:1)

### ON vs WHERE — the classic trap

For an **outer join**, a condition on the right table in `ON` filters **matching pairs**, but the unmatched left rows still appear (with NULLs). The same condition in `WHERE` removes those NULL rows — turning the outer join into an inner join.

```sql
-- Keeps ALL customers; only 'Paid' orders are matched
SELECT c.FullName, o.OrderID
FROM dbo.Customers c
LEFT JOIN dbo.Orders o
  ON o.CustomerID = c.CustomerID
 AND o.Status = 'Paid';

-- If o.Status = 'Paid' moves to WHERE, customers with no paid orders disappear
-- (the NULL rows fail the predicate).
WHERE o.Status = 'Paid'
```

**Rule:** put the outer-join filter condition in `ON`, and put conditions on the preserved (left) table in `WHERE`:

```sql
WHERE c.Status = 'Active'   -- okay: filters left rows but preserves the LEFT side
```

### Equi, non-equi and composite-key joins

```sql
-- Equi join: equality between two columns
JOIN dbo.Orders o ON o.CustomerID = c.CustomerID

-- Non-equi join: range comparison (e.g. salary bands, date ranges)
JOIN dbo.SalaryBands b ON e.Salary BETWEEN b.MinSalary AND b.MaxSalary

-- Composite key: match on more than one column
JOIN dbo.Payments p ON p.OrderID = o.OrderID AND p.TryNo = o.TryNo

-- Multi-table join: chain joins, ON always matches the newest table
FROM dbo.Customers c
JOIN dbo.Orders    o ON o.CustomerID = c.CustomerID
JOIN dbo.Payments  p ON p.OrderID = o.OrderID
JOIN dbo.Shippers  s ON o.ShipperID = s.ShipperID
```

### JOIN vs subquery

- A join returns matched rows side by side; a subquery can compute a single value or test existence.
- `WHERE EXISTS (SELECT 1 FROM Orders o WHERE o.CustomerID = c.CustomerID)` is a semi-join — it returns each customer once, even with many orders. A `JOIN` would duplicate the customer per order.
- Use `JOIN` when you need columns from both tables; use `EXISTS`/`IN` for filtering.

## 3. CROSS APPLY and OUTER APPLY

![CROSS APPLY and OUTER APPLY for per-row table expressions](image:2)

- `APPLY` is SQL Server's **lateral join**: the right side can reference columns from the left row.
- `CROSS APPLY` = like `INNER JOIN` — drops left rows where the right expression returns nothing.
- `OUTER APPLY` = like `LEFT JOIN` — keeps left rows with NULLs.
- Perfect for **TOP N per group** and for inline table-valued functions.

```sql
-- Latest 2 orders per customer
SELECT c.CustomerID, c.FullName, o.OrderID, o.Total
FROM dbo.Customers c
CROSS APPLY (
    SELECT TOP (2) OrderID, Total
    FROM dbo.Orders
    WHERE CustomerID = c.CustomerID
    ORDER BY OrderDate DESC
) o;
```

## 4. Physical join operators and optimizer choices

![Nested Loops, Hash Join and Merge Join compared](image:3)

| Operator | Best for | Needs |
|---|---|---|
| **Nested Loops** | Small outer input + an index on the inner side | Index seek per outer row; low startup (fast for TOP N) |
| **Hash Join** | Large, unsorted inputs; equality joins | Memory (may spill to tempdb) |
| **Merge Join** | Large inputs already sorted by the join key | Indexed/sorted inputs; many-to-many needs a worktable |

- The optimizer chooses by **estimated cost**, using row estimates, statistics, available indexes and memory grant.
- INNER joins can be reordered; outer joins restrict reordering.
- Stale statistics can produce a bad join type — keep statistics updated and check the Actual Execution Plan.
- In an execution plan, arrow thickness = number of rows flowing between operators.

## Quick interview round

| Question | One-line answer |
|---|---|
| Difference between `LEFT JOIN` and `RIGHT JOIN`? | Same as `A LEFT JOIN B` vs `B LEFT JOIN A`. |
| LEFT JOIN with a right-table filter in WHERE? | It removes NULL rows and behaves like an INNER JOIN. |
| When does CROSS JOIN make sense? | Generating all combinations (calendar × product). |
| SELF JOIN for? | Comparing rows within one table (employee → manager). |
| CROSS APPLY vs OUTER APPLY? | INNER-like vs LEFT-like lateral join. |
| Nested Loops used when? | Small outer row count with an indexed inner side. |
| Hash join needs what? | Equality condition and memory. |
| Merge join needs what? | Both inputs sorted on the join key. |
