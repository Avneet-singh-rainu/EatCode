# Views: Virtual Tables, Updatable Views & Indexed Views

**Module 5 · Part 1 of 7** · Next: Stored Procedures: Parameters, Execution, Plans & Security

**Level:** Essential → Advanced · **Stack:** SQL Server, T-SQL · **Read after:** Module 4

**In one line:** A view is a stored `SELECT` that behaves like a virtual table — it stores the query, not the rows, and can be updatable or materialized with an index under strict rules.

## Learning goal

Define a view, create / alter / drop views, write views with joins and aggregation, explain updatable views and `WITH CHECK OPTION`, use `SCHEMABINDING`, describe indexed views, and compare views with tables, stored procedures and CTEs.

## 1. What is a view?

![Views: a stored query that acts like a virtual table](image:0)

- A **view** is a named `SELECT` stored as metadata. It has no row storage of its own (unless indexed) — every query runs the underlying `SELECT` against the base tables.
- Use it to **hide complexity** (joins, business filters), expose only some columns / rows for security, and give applications a stable name even if tables change.
- `CREATE VIEW` creates it, `ALTER VIEW` redefines the query, `DROP VIEW [IF EXISTS]` removes it. `CREATE OR ALTER VIEW` (SQL Server 2016 SP1+) does create-or-update in one script.

```sql
CREATE VIEW dbo.vw_CustomerOrders AS
SELECT c.CustomerID, c.FullName, o.OrderID, o.Total
FROM dbo.Customers c
JOIN dbo.Orders o ON o.CustomerID = c.CustomerID;   -- view with a join
GO
ALTER VIEW dbo.vw_CustomerOrders AS ...;            -- redefine
DROP VIEW IF EXISTS dbo.vw_CustomerOrders;          -- remove (2016+)
```

**Views with aggregation** summarize data, e.g. `SELECT CustomerID, COUNT(*) AS Orders, SUM(Total) AS Revenue FROM dbo.Orders GROUP BY CustomerID`. Aggregated views are **read-only** through the view — you cannot `INSERT` / `UPDATE` / `DELETE` rows in them directly.

## 2. Updatable views and WITH CHECK OPTION

![Updatable views, WITH CHECK OPTION and read-only views](image:1)

| Updatable when… | Read-only when… |
|---|---|
| One base table, no `DISTINCT` / `GROUP BY` / `HAVING` | Aggregates, `DISTINCT`, `GROUP BY`, `UNION` |
| No window functions or computed / derived columns | Window functions, set operations |
| DML modifies the base table directly | Multiple tables — DML on only **one** base table per statement |

- **`WITH CHECK OPTION`** rejects any `INSERT` or `UPDATE` through the view that would not satisfy the view's `WHERE` filter. Example: a view with `WHERE Status = 'Paid'` blocks inserting a row with `Status = 'New'`, which would otherwise vanish from the view.
- **`WITH SCHEMABINDING`** binds the view to the referenced objects. Referenced columns / tables cannot be altered or dropped while the view exists, and it is required for indexed views and indexed computed columns.

```sql
CREATE OR ALTER VIEW dbo.vw_PaidOrders WITH SCHEMABINDING AS
SELECT OrderID, CustomerID, Status, Total
FROM dbo.Orders
WHERE Status = 'Paid'
WITH CHECK OPTION;   -- INSERT / UPDATE must satisfy Status = 'Paid'
```

## 3. Indexed views

![Indexed views: materialized results kept in sync](image:2)

An **indexed view** stores the view's result on disk. The first index must be a **unique clustered index**; SQL Server then maintains it automatically on every base-table change.

| Requirement | Note |
|---|---|
| `WITH SCHEMABINDING` on the view | and base tables referenced with two-part names |
| Unique clustered index first | then optional nonclustered indexes |
| No `OUTER JOIN`, `UNION`, `DISTINCT`, scalar subquery | some predicates and aggregates restricted |
| Deterministic functions only | use `COUNT_BIG(*)` for counts |

```sql
CREATE VIEW dbo.vw_SalesByCustomer WITH SCHEMABINDING AS
SELECT CustomerID, COUNT_BIG(*) AS Orders, SUM(Total) AS Revenue
FROM dbo.Orders GROUP BY CustomerID;
GO
CREATE UNIQUE CLUSTERED INDEX IX_vw_SalesByCustomer
  ON dbo.vw_SalesByCustomer(CustomerID);
```

- **Trade-off:** faster reads for stable, read-mostly aggregates — but every base-table `INSERT` / `UPDATE` / `DELETE` must maintain the index, slowing OLTP writes.
- On non-Enterprise editions use `NOEXPAND` in the query to make the optimizer use the index. In Enterprise, the optimizer can match the indexed view automatically.

## 4. View vs table vs stored procedure vs CTE

![View vs Table vs Stored Procedure vs CTE](image:3)

| Aspect | Table | View | Stored Procedure | CTE |
|---|---|---|---|---|
| Stores | Rows on disk | `SELECT` definition | T-SQL code + parameters | One statement only |
| Used from | `FROM` / `JOIN` | `FROM` / `JOIN` | `EXEC` / `EXECUTE` | `WITH cte AS (...) SELECT` |
| Parameters | No | No (use an inline TVF) | Yes — input, `OUTPUT`, defaults | No |
| DML | Full DML | Updatable if simple | Runs any SQL or process | `SELECT` only |
| Best for | Real storage | Reusable abstraction / security | Business logic, transactions | Readable complex query |

> **Interview:** "View vs stored procedure?" → A view is a reusable `SELECT` used like a table inside queries (no parameters, no control flow); a stored procedure is executable code called with `EXEC`, takes parameters, can run DML / transactions and return result sets.

## Quick interview round

| Question | One-line answer |
|---|---|
| Does a view store rows? | No — only the `SELECT` definition, unless it is an indexed view. |
| Which views are updatable? | Single-table, simple views without `DISTINCT`, `GROUP BY`, aggregates, `UNION` or window functions. |
| What does `WITH CHECK OPTION` do? | Blocks inserts / updates through the view that violate its `WHERE` filter. |
| What does `SCHEMABINDING` do? | Locks referenced objects so their columns cannot be altered or dropped. |
| First index on an indexed view? | A unique clustered index. |
| View vs CTE? | View = permanent database object; CTE = one-statement named query. |
| How do you redefine a view? | `ALTER VIEW` or `CREATE OR ALTER VIEW`. |
| Why is an indexed view a write trade-off? | Every base-table change must update its stored index. |
