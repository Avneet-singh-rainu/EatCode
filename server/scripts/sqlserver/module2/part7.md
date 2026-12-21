# Built-in Functions

**Module 2 · Part 7 of 7** · **Level:** Essential → Advanced · **Stack:** SQL Server 2025 (17.x), T-SQL · **Read after:** Operators & Expressions

**In one line:** SQL Server ships with ready-made functions for aggregates, strings, dates, maths, system metadata and JSON — learn the common ones and the traps (`AVG` integer division, `LEN` trailing spaces, `DATEDIFF` boundaries).

## Learning goal

Write queries with aggregate, string, date/time, mathematical, system and JSON functions, state their input/output and edge cases, and answer common interview questions about them.

## 1. Aggregate functions

![COUNT, SUM, AVG, MIN and MAX with NULL handling and GROUP BY / HAVING rules](image:0)

| Function | Returns | NULL handling | Example |
|---|---|---|---|
| **`COUNT(*)`** | Number of rows | Counts all rows | `SELECT COUNT(*) FROM dbo.Orders;` |
| **`COUNT(col)`** | Count of non-NULL values | Skips NULL | `COUNT(Email)` |
| **`COUNT(DISTINCT col)`** | Count of distinct non-NULL values | Skips NULL | `COUNT(DISTINCT CustomerID)` |
| **`SUM(col)`** | Total of non-NULL values | Skips NULL; all-NULL → NULL | `SUM(Total)` |
| **`AVG(col)`** | Mean of non-NULL values | Skips NULL; INT division! | `AVG(CAST(Total AS DECIMAL(10,2)))` |
| **`MIN(col)`** | Smallest non-NULL value | Skips NULL | `MIN(OrderDate)` |
| **`MAX(col)`** | Largest non-NULL value | Skips NULL | `MAX(OrderDate)` |

```sql
SELECT CustomerID,
       COUNT(*)                     AS OrderCount,
       SUM(Total)                   AS TotalSpend,
       AVG(CAST(Total AS DECIMAL(12,2))) AS AvgOrder,
       MIN(OrderDate)               AS FirstOrder,
       MAX(OrderDate)               AS LastOrder
FROM dbo.Orders
WHERE Status IN ('Paid', 'Shipped')
GROUP BY CustomerID
HAVING SUM(Total) > 1000
ORDER BY TotalSpend DESC;
```

- **`WHERE`** filters rows **before** grouping; **`HAVING`** filters groups **after** aggregation.
- `AVG` of an `INT` column uses integer arithmetic in SQL Server — cast to `DECIMAL` first for a fractional average.
- Aggregates ignore NULL, except `COUNT(*)`.

## 2. String functions

![String functions cheat sheet: LEN, LEFT, RIGHT, SUBSTRING, CHARINDEX, PATINDEX, REPLACE, STUFF, CONCAT, TRIM, STRING_AGG, STRING_SPLIT](image:1)

| Function | Returns |
|---|---|
| **`LEN(s)`** | Character count, ignoring trailing spaces (use `DATALENGTH(s)` for bytes) |
| **`LEFT(s, n)`** | First `n` characters |
| **`RIGHT(s, n)`** | Last `n` characters |
| **`SUBSTRING(s, start, length)`** | Characters from 1-based `start` for `length` |
| **`CHARINDEX(find, s [, start])`** | 1-based position of `find`, or `0` if not found |
| **`PATINDEX(pattern, s)`** | 1-based position using LIKE-style wildcards, or `0` |
| **`REPLACE(s, old, new)`** | All occurrences of `old` replaced with `new` |
| **`STUFF(s, start, length, new)`** | Deletes `length` characters at `start`, inserts `new` |
| **`CONCAT(a, b, ...)`** | Joins arguments; treats `NULL` as `''` |
| **`TRIM([chars FROM] s)`** | Removes leading/trailing spaces (or `chars`); SQL Server 2017+ |
| **`STRING_AGG(expr, sep) WITHIN GROUP (...)`** | Joins row values into one string; SQL Server 2017+ |
| **`STRING_SPLIT(s, sep [, enable_ordinal])`** | Splits a string into rows; SQL Server 2016+ |

```sql
SELECT LEN('SQL  ')                              AS LenValue,      -- 3
       LEFT('SQL Server', 3)                     AS First3,        -- SQL
       RIGHT('SQL Server', 6)                    AS Last6,         -- Server
       SUBSTRING('SQL Server', 5, 3)             AS Mid,           -- Ser
       CHARINDEX('SQL', 'SQL Server')            AS Pos,           -- 1
       PATINDEX('%[0-9]%', 'a1b')                AS DigitPos,      -- 2
       REPLACE('a-b', '-', ' ')                  AS Replaced,      -- a b
       STUFF('SQL Server', 4, 6, '2026')         AS Stuffed,       -- SQL 2026
       CONCAT('A', NULL, 'B')                    AS Joined,        -- AB
       TRIM('  hi  ')                            AS Trimmed;       -- hi
```

```sql
SELECT STRING_AGG(FullName, ', ') WITHIN GROUP (ORDER BY FullName) AS Customers
FROM dbo.Customers;

SELECT value AS Skill
FROM STRING_SPLIT('SQL,T-SQL,SSMS', ',');
```

- `CHARINDEX` and `PATINDEX` are **1-based** and return `0` when not found.
- `STRING_AGG` output order needs `WITHIN GROUP (ORDER BY ...)`; cast to `NVARCHAR(MAX)` if the result may exceed 8,000 bytes.
- `STRING_SPLIT` returns a single column named `value`; row order is not guaranteed unless you use `enable_ordinal` (SQL Server 2022+) and `ORDER BY ordinal`.

## 3. Date and time functions

![Date and time functions: GETDATE, SYSDATETIME, DATEADD, DATEDIFF, DATEDIFF_BIG, DATEPART, DATENAME, EOMONTH](image:2)

| Function | Returns / example |
|---|---|
| **`GETDATE()`** | Current server local time as `DATETIME` |
| **`SYSDATETIME()`** | Current server local time as `DATETIME2` (higher precision) |
| **`SYSUTCDATETIME()`** | Current UTC time as `DATETIME2` (not on the checklist, but use it for UTC storage) |
| **`DATEADD(part, n, d)`** | Adds `n` units of `part` to `d`; e.g. `DATEADD(day, 7, d)` |
| **`DATEDIFF(part, start, end)`** | Counts `part` boundaries crossed — returns `INT` |
| **`DATEDIFF_BIG(part, start, end)`** | Same as `DATEDIFF` but returns `BIGINT` (SQL Server 2016+) |
| **`DATEPART(part, d)`** | Integer part: `DATEPART(month, '2026-12-17') → 12` |
| **`DATENAME(part, d)`** | Part name as string: `DATENAME(month, '2026-12-17') → 'December'` |
| **`EOMONTH(d [, months])`** | Last day of the month (optionally shifted) |

```sql
SELECT GETDATE()                                        AS NowDateTime,
       SYSDATETIME()                                    AS NowDateTime2,
       DATEADD(day, 7, '2026-12-17')                    AS Plus7Days,     -- 2026-12-24
       DATEDIFF(day, '2026-12-01', '2026-12-17')        AS DaysDiff,      -- 16
       DATEDIFF_BIG(second, '2020-01-01', '2026-12-17') AS SecondsDiff,   -- bigint
       DATEPART(month, '2026-12-17')                    AS MonthNumber,   -- 12
       DATENAME(month, '2026-12-17')                    AS MonthName,     -- December
       EOMONTH('2026-12-17')                            AS EndOfMonth;    -- 2026-12-31
```

**Date parts:** `year`/`yy`/`yyyy`, `quarter`/`qq`/`q`, `month`/`mm`/`m`, `day`/`dd`/`d`, `dayofyear`/`dy`/`y`, `week`/`wk`/`ww`, `weekday`/`dw`, `hour`/`hh`, `minute`/`mi`/`n`, `second`/`ss`/`s`, `millisecond`/`ms`, `microsecond`/`mcs`, `nanosecond`/`ns`.

> **Trap:** `DATEDIFF(year, '2026-12-31', '2027-01-01')` returns **1** — it counts year boundaries, not 365-day periods. Use `DATEDIFF(day, ...)` or `DATEDIFF_BIG` for large millisecond/second spans.

## 4. Mathematical functions

![ROUND, CEILING, FLOOR, ABS, POWER, SQRT and RAND](image:3)

| Function | Result |
|---|---|
| **`ROUND(x, length [, function])`** | Rounds to `length` decimal places; negative `length` rounds left of decimal; non-zero `function` truncates |
| **`CEILING(x)`** | Smallest integer ≥ `x` (`CEILING(-4.2) → -4`) |
| **`FLOOR(x)`** | Largest integer ≤ `x` (`FLOOR(-4.2) → -5`) |
| **`ABS(x)`** | Absolute value (`ABS(-7) → 7`) |
| **`POWER(base, exp)`** | `base` raised to `exp` (`POWER(2,10) → 1024`) |
| **`SQRT(x)`** | Square root (`SQRT(144) → 12`) |
| **`RAND([seed])`** | Float in `[0, 1)`; with seed gives a repeatable sequence |

```sql
SELECT ROUND(12.345, 2)    AS Rounded,      -- 12.35
       ROUND(12.345, 2, 1) AS Truncated,    -- 12.34
       CEILING(4.2)        AS Ceil,         -- 5
       FLOOR(4.8)          AS Floor,        -- 4
       ABS(-7)             AS AbsValue,     -- 7
       POWER(2, 10)        AS PowerValue,   -- 1024
       SQRT(144)           AS Root,         -- 12
       RAND(123)           AS SeededRandom; -- repeatable for the same seed/connection
```

- `ROUND` keeps the input type — `ROUND` on an `INT` has no decimal effect; cast to `DECIMAL`/`FLOAT` first.
- `RAND()` is not cryptographic; use it for sampling/test data, not security.

## 5. NULL helpers, system and metadata functions

![ISNULL, COALESCE, NULLIF, CHOOSE, GREATEST/LEAST, @@VERSION, DB_NAME, SUSER_NAME, SYSTEM_USER, OBJECT_ID, OBJECT_NAME, COL_LENGTH](image:4)

| Function | Returns / example |
|---|---|
| **`ISNULL(x, fallback)`** | `fallback` if `x` is NULL; 2 args; type of first arg |
| **`COALESCE(a, b, c, ...)`** | First non-NULL argument; ANSI standard |
| **`NULLIF(a, b)`** | `NULL` if `a = b`, else `a`; useful before division |
| **`CHOOSE(index, v1, v2, ...)`** | Value at 1-based `index`; out of range → `NULL` |
| **`GREATEST(a, b, ...)`** | Largest value in the list (SQL Server 2022+) |
| **`LEAST(a, b, ...)`** | Smallest value in the list (SQL Server 2022+) |
| **`@@VERSION`** | Version, edition, OS and architecture string |
| **`DB_NAME([id])`** | Current database name (or name of `id`) |
| **`SUSER_NAME([login_id])`** | Current login name (or login for `login_id`) |
| **`SYSTEM_USER`** | Current login name, no parentheses |
| **`OBJECT_ID('schema.object')`** | Object id, or `NULL` if it does not exist |
| **`OBJECT_NAME(object_id)`** | Object name for an id |
| **`COL_LENGTH('schema.table', 'column')`** | Column length in bytes, or `NULL` |

```sql
SELECT ISNULL(Email, 'none')                         AS EmailSafe,
       COALESCE(Email, AltEmail, 'none')             AS FirstEmail,
       NULLIF(Total, 0)                              AS SafeDivisor,
       CHOOSE(2, 'New', 'Paid', 'Shipped')           AS StatusName,   -- Paid
       GREATEST(3, 7, 5)                             AS MaxOfList,    -- 7
       LEAST(3, 7, 5)                                AS MinOfList,    -- 3
       @@VERSION                                     AS SqlVersion,
       DB_NAME()                                     AS CurrentDb,
       SUSER_NAME()                                  AS CurrentLogin,
       SYSTEM_USER                                   AS LoginNoParens,
       OBJECT_ID('dbo.Orders')                       AS OrdersObjectId,
       OBJECT_NAME(OBJECT_ID('dbo.Orders'))          AS OrdersName,
       COL_LENGTH('dbo.Orders', 'Total')             AS TotalColumnBytes;
```

- `GREATEST` / `LEAST` require SQL Server 2022 (16.x) or later.
- `OBJECT_ID` is the standard existence check: `IF OBJECT_ID('dbo.Orders', 'U') IS NOT NULL ...`.
- `CHOOSE` is handy for small lookup lists, but a `CASE` is usually clearer and avoids evaluating all branches.

## 6. JSON functions

![ISJSON, JSON_VALUE, JSON_QUERY and JSON_MODIFY with an example](image:5)

| Function | Purpose |
|---|---|
| **`ISJSON(json)`** | Returns `1` if valid JSON, `0` if invalid, `NULL` if input is `NULL` |
| **`JSON_VALUE(json, '$.path')`** | Extracts a **scalar** value as `NVARCHAR(4000)` |
| **`JSON_QUERY(json, '$.path')`** | Extracts a JSON **object or array** as JSON text |
| **`JSON_MODIFY(json, '$.path', value)`** | Returns updated JSON text (does not update the table by itself) |

```sql
DECLARE @json NVARCHAR(MAX) = N'{
    "customer": { "name": "Asha", "city": "Pune" },
    "items": [ { "sku": "A1", "qty": 2 } ],
    "status": "New"
}';

SELECT ISJSON(@json)                               AS IsValid,     -- 1
       JSON_VALUE(@json, '$.customer.name')        AS Name,        -- Asha
       JSON_QUERY(@json, '$.items')                AS ItemsJson,   -- [{"sku":"A1","qty":2}]
       JSON_MODIFY(@json, '$.status', 'Paid')      AS UpdatedJson;

UPDATE dbo.Orders
SET Payload = JSON_MODIFY(Payload, '$.status', 'Paid')
WHERE OrderID = 1001;
```

- `JSON_VALUE` returns text — cast it (`CAST(JSON_VALUE(...) AS INT)`) when you need a number or date.
- Use `JSON_QUERY` when the value is an array or object; `JSON_VALUE` is for scalars only.
- Default path mode is **lax** (missing paths return NULL); use **`strict $.path`** to raise an error on missing paths.
- `JSON_MODIFY` returns a new string; persist it with `UPDATE` (or inside `INSERT`).
- SQL Server 2016+ also has `OPENJSON` for shredding JSON into rows; use it when you need multiple values.

## Quick interview round

| Question | One-line answer |
|---|---|
| Which aggregates ignore NULL? | `SUM`, `AVG`, `MIN`, `MAX`, `COUNT(column)` — only `COUNT(*)` counts NULL rows. |
| Why is `AVG(int_column)` surprising? | It uses integer division; cast to `DECIMAL` for fractional results. |
| Why does `LEN('abc  ')` return 3? | `LEN` ignores trailing spaces; use `DATALENGTH` for stored bytes. |
| `CHARINDEX` vs `PATINDEX`? | Substring position vs wildcard pattern position; both 1-based, return 0 if not found. |
| `CHARINDEX` vs `STRING_SPLIT`? | One finds a substring position; the other turns a delimited string into rows. |
| `GETDATE()` vs `SYSDATETIME()`? | `GETDATE` returns `DATETIME`; `SYSDATETIME` returns higher-precision `DATETIME2`. |
| Why does `DATEDIFF(year, '2026-12-31', '2027-01-01')` return 1? | It counts boundary crossings, not complete years. |
| `ROUND(12.345, 2, 1)`? | Truncates to `12.34` (non-zero third argument means truncate). |
| `RAND(123)` repeated? | Same sequence for the same seed and connection. |
| What does `JSON_VALUE` return? | A scalar as `NVARCHAR(4000)`; cast for numbers/dates. |
| `JSON_VALUE` vs `JSON_QUERY`? | Scalar vs object/array (JSON fragment). |
| How to persist `JSON_MODIFY`? | Assign it back with `UPDATE ... SET col = JSON_MODIFY(...)` or `INSERT`. |
