# Pivoting: PIVOT and UNPIVOT

**Module 3 · Part 9 of 11** · Next: Window Functions

**Level:** Essential · **Stack:** SQL Server, T-SQL, SSMS · **Read after:** Part 8

**In one line:** `PIVOT` turns row values into columns, `UNPIVOT` turns columns back into rows, and conditional aggregation is the flexible alternative when column names are fixed.

## Learning goal

Transform rows to columns with `PIVOT`, do the reverse with `UNPIVOT`, write a safe dynamic `PIVOT` when the column list is unknown, and choose between `PIVOT` and conditional aggregation.

## 1. PIVOT and UNPIVOT

![PIVOT turns rows into columns and UNPIVOT turns columns back into rows](image:0)

```sql
-- Source: Customer | Month | Amount  ->  Pivoted: Customer | Jan | Feb
SELECT Customer, [Jan], [Feb]
FROM (SELECT Customer, Month, Amount FROM dbo.Sales) AS src
PIVOT (SUM(Amount) FOR Month IN ([Jan], [Feb])) AS p;

-- UNPIVOT: columns Jan/Feb become rows again
SELECT Customer, Month, Amount
FROM dbo.Pivoted
UNPIVOT (Amount FOR Month IN ([Jan], [Feb])) AS u;
```

| Aspect | `PIVOT` | `UNPIVOT` |
|---|---|---|
| Direction | Rows → columns | Columns → rows |
| Aggregate | **Must** specify one (`SUM`, `COUNT`, `MAX`, …) | No aggregate; drops NULLs by default |
| Grouping | Implicitly groups by every column **not** listed in `FOR` | One row per column/value pair |
| Column list | Must be known and fixed (bracket identifiers) | Must be known and fixed |
| Requires | A derived table/CTE source for pre-filtering | Typed columns of the same type |

**Key points:**

- `PIVOT` needs a known, fixed list of values — unknown months/categories require **dynamic SQL**.
- `PIVOT` implicitly groups by all columns from the source that are not the pivoted column or the aggregate.
- Pre-aggregate or pre-filter in a derived table (`src`) before pivoting so only needed columns flow in.
- `UNPIVOT` skips NULL values by default and requires the columns to be compatible types.

## 2. Dynamic PIVOT vs conditional aggregation

![Dynamic PIVOT with STRING_AGG versus conditional aggregation](image:1)

```sql
DECLARE @cols NVARCHAR(MAX), @sql NVARCHAR(MAX);

SELECT @cols = STRING_AGG(QUOTENAME(Month), ',')
FROM (SELECT DISTINCT Month FROM dbo.Sales) m;

SET @sql = N'SELECT Customer, ' + @cols + N'
  FROM (SELECT Customer, Month, Amount FROM dbo.Sales) s
  PIVOT (SUM(Amount) FOR Month IN (' + @cols + N')) p;';

EXEC sp_executesql @sql;
```

| Approach | When to use | Notes |
|---|---|---|
| **Static `PIVOT`** | Fixed set of columns | Cleanest; planner understands it |
| **Dynamic `PIVOT`** | Column values come from data (months, categories, tenants) | Build with `QUOTENAME()` + `STRING_AGG`, execute with `sp_executesql`; never concatenate raw values |
| **Conditional aggregation** | Fixed columns, one scan | `SUM(CASE WHEN Month = 'Jan' THEN Amount END) AS Jan`; easiest to index and tune |

- Static `PIVOT` and conditional aggregation usually compile to similar plans.
- Dynamic `PIVOT` pays for string building and creates a separate plan-cache entry per distinct column list.
- For a fixed column set, prefer conditional aggregation or static `PIVOT`.
- Dynamic `PIVOT` is still the right tool when the columns are truly data-driven (months, product categories, tenants).
- Always quote identifiers with `QUOTENAME()` and validate/shorten the generated string to avoid SQL injection.

> **Interview:** "How do you pivot a table without knowing the column values in advance?" → Build the column list with `STRING_AGG(QUOTENAME(col), ',')`, assemble the `PIVOT` SQL string, and execute it with `sp_executesql` (parameterize any values). With fixed columns, use `SUM(CASE WHEN ... END)` or static `PIVOT`.

## Quick interview round

| Question | One-line answer |
|---|---|
| Does PIVOT need an aggregate? | Yes — `SUM`, `COUNT`, `MAX`, etc. |
| What does PIVOT group by? | All source columns not used in `FOR` or the aggregate. |
| UNPIVOT and NULLs? | NULL values are dropped. |
| Unknown column list? | Dynamic SQL with `QUOTENAME` + `sp_executesql`. |
| Static PIVOT vs conditional aggregation? | Similar plans; aggregation is often simpler and easier to tune. |
| How to avoid SQL injection in dynamic PIVOT? | `QUOTENAME()` identifiers and parameterize values. |
| Can PIVOT use `TOP` or `WHERE` inside? | No — filter in the source derived table first. |
