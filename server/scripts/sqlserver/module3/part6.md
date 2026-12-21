# Common Table Expressions (CTEs)

**Module 3 · Part 6 of 11** · Next: Derived Tables & Table Expressions

**Level:** Essential · **Stack:** SQL Server, T-SQL, SSMS · **Read after:** Part 5

**In one line:** A CTE is a named temporary result set defined with `WITH` that exists for a single statement — great for readable multi-step queries and recursive hierarchies.

## Learning goal

Write basic and multiple CTEs, build recursive CTEs with anchor and recursive members, control recursion with `MAXRECURSION`, and compare CTEs with derived tables and temp tables.

## 1. Basic CTEs and multiple CTEs

![Basic CTE and multiple CTE syntax with readability tips](image:0)

```sql
WITH ActiveCustomers AS (
    SELECT CustomerID, FullName, City
    FROM dbo.Customers
    WHERE Status = 'Active'
),
RecentOrders AS (
    SELECT CustomerID, COUNT(*) AS Orders
    FROM dbo.Orders
    GROUP BY CustomerID
)
SELECT c.FullName, COALESCE(r.Orders, 0) AS Orders
FROM ActiveCustomers c
LEFT JOIN RecentOrders r ON r.CustomerID = c.CustomerID;
```

- Syntax: `WITH name AS (query), name2 AS (query) SELECT ...`
- The CTE exists only for the **statement that follows it**; it cannot be reused by the next statement.
- A later CTE can reference earlier CTEs; write `WITH` only once.
- A CTE is not stored anywhere — no indexes, no statistics, no disk footprint (usually).

## 2. Recursive CTEs

![Recursive CTE: anchor member, recursive member, UNION ALL and MAXRECURSION](image:1)

A recursive CTE has **three required parts**:

1. **Anchor member** — the starting rows (runs once).
2. **`UNION ALL`** between anchor and recursive member.
3. **Recursive member** — references the CTE itself and repeats until it returns **zero rows**.

```sql
WITH nums (n) AS (
    SELECT 1                      -- anchor
    UNION ALL
    SELECT n + 1                  -- recursive member
    FROM nums
    WHERE n < 5                   -- stop condition
)
SELECT n FROM nums
OPTION (MAXRECURSION 100);

-- Employee hierarchy starting from top-level managers
WITH org AS (
    SELECT EmployeeID, ManagerID, 0 AS Lvl
    FROM dbo.Employees
    WHERE ManagerID IS NULL       -- anchor: the CEO
    UNION ALL
    SELECT e.EmployeeID, e.ManagerID, o.Lvl + 1
    FROM dbo.Employees e
    JOIN org o ON e.ManagerID = o.EmployeeID
)
SELECT * FROM org ORDER BY Lvl;
```

### Recursion rules

| Rule | Detail |
|---|---|
| `MAXRECURSION` | Default **100**; `OPTION (MAXRECURSION 0)` = unlimited (risky) |
| Error 530 | Exceeded max recursion — infinite loop / missing stop condition |
| Restrictions | No `GROUP BY`, `HAVING`, `TOP`, `DISTINCT` or aggregates in the recursive member |
| Use cases | Hierarchies (org chart), date series, graph traversal, bill of materials |

> **Interview:** "Why does a recursive CTE need `UNION ALL`?" → SQL Server requires `UNION ALL` to connect the anchor and recursive members; it keeps returning rows from the recursive member until it produces none. Without a stop condition it hits the `MAXRECURSION` limit (error 530).

## 3. CTE vs derived table vs temporary table

![CTE vs derived table vs temp table comparison and materialization myth](image:2)

| Feature | CTE | Derived table | Temp table (`#t`) |
|---|---|---|---|
| Scope | One statement | One statement | Session / procedure / batch |
| Can be indexed? | No | No | Yes — indexes + statistics |
| Multiple references | May re-evaluate each time | Duplicate or nest | Reused cheaply |
| Readability | Best for chained steps | Inline subquery in `FROM` | Needs `CREATE TABLE #t` |
| Recursion | Yes | No | Emulated in a procedure |
| Best when | Readable steps or recursion | Quick one-off subquery | Heavy reuse + tuning |

### Materialization misconceptions

- **Myth 1:** "A CTE is always inlined." / **Myth 2:** "A CTE is always materialized."
- Neither is guaranteed. A CTE referenced twice **may execute twice**; the optimizer decides whether to inline, spool or materialize.
- A CTE carries no indexes or statistics — the optimizer judges the underlying tables.
- If you need to reuse a large result multiple times and tune it, use a `#temp` table with indexes.

> **Trap:** Referencing a CTE twice does not mean it runs only once. If the CTE is expensive and referenced multiple times, consider a temp table or test the execution plan.
