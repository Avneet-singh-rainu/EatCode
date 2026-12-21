# Common Interview Query Patterns

**Module 3 · Part 11 of 11** · **End of Module 3**

**Level:** Essential · **Stack:** SQL Server, T-SQL, SSMS · **Read after:** Parts 1–10

**In one line:** The classic SQL interview questions are combinations of windows, joins, anti-joins and recursion — recognise the pattern, then write the simplest correct query.

## Learning goal

Solve the highest-frequency SQL Server interview problems: Nth-highest salary, duplicates and safe dedupe, anti-joins, Top N per group, gaps and islands, running totals, overlapping ranges, missing records and hierarchy queries.

## 1. Salary patterns: 2nd highest, Nth highest and Top N per department

![Salary patterns: 2nd highest, Nth highest and Top N per group](image:0)

```sql
-- 2nd highest salary (single value): OFFSET/FETCH (SQL Server 2012+)
SELECT DISTINCT Salary
FROM dbo.Employees
ORDER BY Salary DESC
OFFSET 1 ROW FETCH NEXT 1 ROW ONLY;

-- Nth highest with DENSE_RANK (keeps ties, works for any N)
WITH ranked AS (
    SELECT Salary, DENSE_RANK() OVER (ORDER BY Salary DESC) AS rnk
    FROM dbo.Employees
)
SELECT DISTINCT Salary FROM ranked WHERE rnk = 2;

-- Top 3 salaries per department (keep ties: RANK() = 1 for highest per dept)
WITH d AS (
    SELECT EmployeeID, DepartmentID, Salary,
           ROW_NUMBER() OVER (PARTITION BY DepartmentID ORDER BY Salary DESC) AS rn
    FROM dbo.Employees
)
SELECT * FROM d WHERE rn <= 3;
```

| Question | Pattern |
|---|---|
| 2nd / Nth highest salary | `OFFSET/FETCH` (one row) or `DENSE_RANK() = N` (ties, any N) |
| Highest salary per department | `GROUP BY DepartmentID` + `MAX(Salary)` joined back, or `RANK() = 1` per partition |
| Top N per group | `ROW_NUMBER() OVER (PARTITION BY ... ORDER BY ...)` in a CTE + `WHERE rn <= N` |
| 2nd highest without window functions | `SELECT MAX(Salary) FROM dbo.Employees WHERE Salary < (SELECT MAX(Salary) FROM dbo.Employees)` |

## 2. Duplicate records, safe duplicate delete and dedupe

![Finding duplicates with GROUP BY and deleting them safely with ROW_NUMBER](image:1)

```sql
-- Find duplicate emails
SELECT Email, COUNT(*) AS Copies
FROM dbo.Customers
GROUP BY Email
HAVING COUNT(*) > 1;

-- Delete duplicates safely (keep the lowest CustomerID)
WITH dups AS (
    SELECT CustomerID,
           ROW_NUMBER() OVER (PARTITION BY Email ORDER BY CustomerID) AS rn
    FROM dbo.Customers
)
DELETE FROM dups WHERE rn > 1;
```

- Test first: run the CTE as `SELECT COUNT(*)` to see how many rows `rn > 1` matches.
- Use a deterministic tiebreaker (`ORDER BY Email, CustomerID`) — otherwise `ROW_NUMBER` is nondeterministic.
- For **full-row duplicates**, put every duplicate column in `PARTITION BY`.
- Wrap the `DELETE` in `BEGIN TRAN ... ROLLBACK` (or `COMMIT` after verifying) to be safe.
- **Dedupe without deleting:** use the same CTE returning `rn = 1` in a `SELECT` (or `SELECT DISTINCT` for simple cases).

## 3. Gaps and islands, running totals, missing records and ranges

![Gaps and islands, running totals, moving averages, overlapping ranges and missing records](image:2)

```sql
-- Islands: consecutive dates group together (date - ROW_NUMBER stays constant)
WITH d AS (
    SELECT DISTINCT OrderDate,
           DATEADD(day, -ROW_NUMBER() OVER (ORDER BY OrderDate), OrderDate) AS grp
    FROM dbo.Orders
)
SELECT MIN(OrderDate) AS IslandStart, MAX(OrderDate) AS IslandEnd, COUNT(*) AS Days
FROM d GROUP BY grp;

-- Gaps: compare current and previous dates with LAG
SELECT OrderDate,
       LAG(OrderDate) OVER (ORDER BY OrderDate) AS PrevDate,
       DATEDIFF(day, LAG(OrderDate) OVER (ORDER BY OrderDate), OrderDate) AS GapDays
FROM (SELECT DISTINCT OrderDate FROM dbo.Orders) d;
```

```sql
-- Running total
SUM(Total) OVER (ORDER BY OrderDate, OrderID ROWS UNBOUNDED PRECEDING)

-- Moving average (7 rows)
AVG(Total) OVER (ORDER BY OrderDate ROWS BETWEEN 6 PRECEDING AND CURRENT ROW)
```

| Pattern | Query shape |
|---|---|
| **Consecutive dates / gaps and islands** | `date − ROW_NUMBER()` → constant within a run; group by that constant |
| **Missing records** | `LEFT JOIN ... WHERE right.key IS NULL` (anti-join) or `NOT EXISTS`; `EXCEPT` to compare two sets |
| **Fill missing dates** | Date series via recursive CTE, then `LEFT JOIN` to data |
| **Current vs previous row** | `LAG()` / `LEAD()` over the ordering column |
| **Overlapping date ranges** | Self join: `a.Start < b.End AND b.Start < a.End` (hotel bookings, shifts) |

## 4. Employees, departments and hierarchy queries

![Employees and departments patterns: higher than manager, missing departments, recursive hierarchy](image:3)

```sql
-- Employees earning more than their manager
SELECT e.EmployeeID, e.Salary, m.Salary AS ManagerSalary
FROM dbo.Employees e
JOIN dbo.Employees m ON e.ManagerID = m.EmployeeID
WHERE e.Salary > m.Salary;

-- Employees without a department
SELECT e.EmployeeID
FROM dbo.Employees e
LEFT JOIN dbo.Departments d ON d.DepartmentID = e.DepartmentID
WHERE d.DepartmentID IS NULL;

-- Departments without employees
SELECT d.DepartmentID
FROM dbo.Departments d
WHERE NOT EXISTS (SELECT 1 FROM dbo.Employees e WHERE e.DepartmentID = d.DepartmentID);

-- Hierarchy from the CEO down all levels
WITH org AS (
    SELECT EmployeeID, ManagerID, 0 AS Lvl
    FROM dbo.Employees WHERE ManagerID IS NULL
    UNION ALL
    SELECT e.EmployeeID, e.ManagerID, o.Lvl + 1
    FROM dbo.Employees e
    JOIN org o ON e.ManagerID = o.EmployeeID
)
SELECT * FROM org ORDER BY Lvl;
```

- An **INNER self-join** drops employees with no manager (`ManagerID IS NULL`) — use `LEFT JOIN` if the boss must stay.
- Anti-joins (`LEFT JOIN ... IS NULL` / `NOT EXISTS`) are the standard way to find missing relationships.
- Recursive CTE from the root (`ManagerID IS NULL`) is the standard hierarchy query.

## Quick interview round

| Question | One-line answer |
|---|---|
| 2nd highest salary with ties? | `DENSE_RANK() = 2` (or `OFFSET 1 ROW FETCH` for one row). |
| Top N per department? | `ROW_NUMBER()` partition + `WHERE rn <= N` in a CTE. |
| Delete duplicate rows? | `ROW_NUMBER()` partition, `DELETE ... WHERE rn > 1` in a CTE, tested first. |
| Consecutive dates trick? | `date - ROW_NUMBER()` gives a constant group per island. |
| Missing dates? | Date series + `LEFT JOIN ... IS NULL`. |
| Previous row value? | `LAG(col) OVER (ORDER BY key)`. |
| Overlapping ranges? | `a.Start < b.End AND b.Start < a.End`. |
| Employees without a department? | Anti-join (`LEFT JOIN ... IS NULL`) or `NOT EXISTS`. |
| Hierarchy traversal? | Recursive CTE: anchor `ManagerID IS NULL` + recursive member. |
