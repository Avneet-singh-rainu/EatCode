# Operators & Expressions

**Module 2 · Part 6 of 7** · Next: Built-in Functions

**Level:** Essential + Important · **Stack:** SQL Server, T-SQL · **Read after:** Basic SQL Commands

**In one line:** Combine values with arithmetic, comparison and logical operators, respect precedence, and always remember that `NULL` produces `UNKNOWN` in three-valued logic.

## Learning goal

Use arithmetic, comparison and logical operators, write readable predicates with `BETWEEN`, `IN`, `LIKE`, `IS NULL`, `EXISTS`, `ANY` and `ALL`, understand operator precedence, and handle `NULL` correctly with `CASE`, `IIF`, `COALESCE`, `ISNULL` and `NULLIF`.

## 1. Arithmetic, comparison and logical operators

| Category | Operators | Examples / notes |
|---|---|---|
| **Arithmetic** | `+` `-` `*` `/` `%` | `5 + 2 = 7`, `10 / 3 = 3` (integer division!), `10 % 3 = 1` |
| **Comparison** | `=` `<>` `!=` `>` `<` `>=` `<=` `!>` `!<` | `Total >= 100`; `Status <> 'Deleted'` |
| **Logical** | `AND` `OR` `NOT` | `Total > 100 AND Status = 'Paid'`; `NOT (Status = 'New')` |
| **String concatenation** | `+` (and `CONCAT()`) | `'SQL' + ' ' + 'Server'` → `'SQL Server'` |
| **Pattern / range / set** | `LIKE` `BETWEEN` `IN` | See section 4 |
| **NULL / existence** | `IS NULL` `IS NOT NULL` `EXISTS` `ANY` `ALL` | See sections 3–5 |

```sql
SELECT 10 / 3          AS IntegerDivision,  -- 3   (both operands INT)
       10.0 / 3       AS DecimalDivision,  -- 3.333333
       10 % 3         AS Remainder,        -- 1
       'SQL' + ' ' + 'Server' AS Concat;   -- 'SQL Server'

SELECT 'A' + NULL AS WithNull;             -- NULL (default CONCAT_NULL_YIELDS_NULL ON)
SELECT CONCAT('A', NULL, 'B') AS SafeConcat; -- 'AB'
```

> **Trap:** Adding a number to a string can become arithmetic, not concatenation: `'5' + 2 = 7`, while `'5' + '2' = '52'`. Cast explicitly to make intent clear.

## 2. Operator precedence

![Operator precedence ladder from bitwise NOT down to OR, with parentheses reminder](image:0)

| Priority (high → low) | Operators |
|---|---|
| 1 | `~` bitwise NOT |
| 2 | `*` `/` `%` |
| 3 | `+` `-` (add/subtract, string concatenation) |
| 4 | `&` `^` `\|` (bitwise) |
| 5 | Comparison: `=` `>` `<` `>=` `<=` `<>` `!=` `!>` `!<` |
| 6 | `NOT` |
| 7 | `AND` |
| 8 | `ALL` `ANY` `BETWEEN` `IN` `LIKE` `OR` |

```sql
SELECT 1 + 2 * 3      AS A,   -- 7   (* before +)
       (1 + 2) * 3    AS B,   -- 9   (parentheses win)
       NOT 1 = 2      AS C;   -- TRUE (comparison before NOT)
```

**Rule:** Use parentheses whenever `AND` and `OR` are mixed. `A OR B AND C` means `A OR (B AND C)`.

## 3. NULL semantics and three-valued logic

![NULL and three-valued logic truth tables plus ISNULL, COALESCE and NULLIF](image:1)

SQL Server logic has **three values**: `TRUE`, `FALSE` and `UNKNOWN`.

| Expression | Result | Why |
|---|---|---|
| `NULL = NULL` | `UNKNOWN` | Unknown compared with unknown |
| `NULL <> NULL` | `UNKNOWN` | Same |
| `NULL + 1` | `NULL` | Arithmetic with NULL yields NULL |
| `WHERE NULL = NULL` | Row filtered | `WHERE` keeps only `TRUE` |
| `TRUE AND UNKNOWN` | `UNKNOWN` | Need both to be true |
| `FALSE AND UNKNOWN` | `FALSE` | One false is enough |
| `TRUE OR UNKNOWN` | `TRUE` | One true is enough |
| `FALSE OR UNKNOWN` | `UNKNOWN` | Still unknown |

- Test for NULL with **`IS NULL` / `IS NOT NULL`** — never `= NULL` or `<> NULL`.
- **`ISNULL(expr, replacement)`** — T-SQL, 2 arguments, returns the type of the **first** argument.
- **`COALESCE(expr1, expr2, ...)`** — ANSI, returns the first non-NULL, accepts many arguments.
- **`NULLIF(expr1, expr2)`** — returns `NULL` when the two values are equal; otherwise returns `expr1`.
- **`CASE` and `IIF`** turn conditions into values; `CASE` short-circuits and is clearer for complex logic.

```sql
SELECT ISNULL(Email, 'none') AS EmailOrNone,
       COALESCE(Email, AltEmail, 'none') AS FirstAvailable,
       NULLIF(Total, 0) AS TotalForDivision,
       IIF(Total > 0, 'Yes', 'No') AS HasTotal
FROM dbo.Customers c
JOIN dbo.Orders o ON o.CustomerID = c.CustomerID;

SELECT * FROM dbo.Customers WHERE Email IS NULL;      -- correct
-- SELECT * FROM dbo.Customers WHERE Email = NULL;    -- returns no rows
```

> **Trap:** `NOT IN (1, 2, NULL)` returns **no rows** for any value because `x <> NULL` is `UNKNOWN`. If the list may contain NULL, use `NOT EXISTS` or filter `NULL`s explicitly.

## 4. BETWEEN, IN and LIKE

![BETWEEN, IN / NOT IN and LIKE wildcard rules with examples](image:2)

| Predicate | Meaning | Example |
|---|---|---|
| **`BETWEEN a AND b`** | Inclusive range: `>= a AND <= b` | `Total BETWEEN 100 AND 500` |
| **`IN (list)`** | Matches any value in the list/subquery | `Status IN ('New', 'Paid')` |
| **`NOT IN (list)`** | Matches none — watch NULLs | `Status NOT IN ('New', 'Paid')` |
| **`LIKE 'pattern'`** | Pattern match | `Email LIKE '%@example.com'` |
| **`IS NULL` / `IS NOT NULL`** | Tests for missing/unknown | `Email IS NULL` |

**LIKE wildcards**

| Wildcard | Matches |
|---|---|
| `%` | Zero or more characters |
| `_` | Exactly one character |
| `[A-Z]` | One character in the range |
| `[^0-9]` | One character not in the range |
| `ESCAPE '\'` | Treats `%`, `_`, `[` as literals |

```sql
SELECT * FROM dbo.Orders
WHERE OrderDate >= '2026-01-01' AND OrderDate < '2026-02-01'
  AND Status IN ('New', 'Paid')
  AND Total BETWEEN 100 AND 500;

SELECT * FROM dbo.Customers
WHERE Email LIKE '%@example.com'
  AND Phone LIKE '91[0-9]%';
```

> **Trap:** `BETWEEN` is inclusive on both ends. For date-time ranges, prefer `>= start AND < next_day_start` — `BETWEEN '2026-01-01' AND '2026-01-31'` misses most of January 31 when the column has a time.

## 5. EXISTS, ANY and ALL

![EXISTS / NOT EXISTS and ANY / ALL with correlated subquery examples](image:3)

| Predicate | Tests | Notes |
|---|---|---|
| **`EXISTS (subquery)`** | Does the subquery return **any row**? | Correlated; stops at first match; NULL-safe |
| **`NOT EXISTS (subquery)`** | Does it return **no rows**? | Safer than `NOT IN` with nullable data |
| **`expr > ANY (subquery)`** | Is `expr` greater than at least one value? | `ANY` = minimum comparison; `SOME` is a synonym |
| **`expr > ALL (subquery)`** | Is `expr` greater than every value? | `ALL` = maximum comparison |

```sql
-- Customers who have at least one order over 500
SELECT c.CustomerID, c.FullName
FROM dbo.Customers c
WHERE EXISTS (
    SELECT 1 FROM dbo.Orders o
    WHERE o.CustomerID = c.CustomerID AND o.Total > 500
);

-- Orders whose total beats every order from customer 1
SELECT OrderID, Total
FROM dbo.Orders
WHERE Total > ALL (SELECT Total FROM dbo.Orders WHERE CustomerID = 1);
```

- Empty subquery: `ALL` is `TRUE` (vacuously), `ANY` is `FALSE`.
- A `NULL` inside the subquery can make `ALL` / `ANY` conditions `UNKNOWN`; `EXISTS` is not affected.

## 6. CASE and expression helpers

![CASE searched and simple forms, IIF, COALESCE, ISNULL and NULLIF](image:4)

```sql
-- Searched CASE (checks conditions in order)
SELECT OrderID,
       CASE WHEN Total >= 1000 THEN 'VIP'
            WHEN Total >= 500  THEN 'Gold'
            ELSE 'Standard'
       END AS Tier
FROM dbo.Orders;

-- Simple CASE (compares one expression to values)
SELECT Status,
       CASE Status WHEN 'N' THEN 'New'
                   WHEN 'P' THEN 'Paid'
                   ELSE 'Unknown'
       END AS StatusLabel
FROM dbo.Orders;
```

| Expression | Use |
|---|---|
| **`CASE`** | Multiple conditions or value mapping; searched or simple |
| **`IIF(cond, a, b)`** | Short two-branch condition (SQL Server 2012+) |
| **`COALESCE(a, b, c)`** | First non-NULL; ANSI standard |
| **`ISNULL(a, fallback)`** | Two-argument NULL replacement; T-SQL only |
| **`NULLIF(a, b)`** | `NULL` if `a = b`, otherwise `a` |

> **Trap:** Simple `CASE Status WHEN NULL THEN ...` never matches a NULL status — use searched `CASE WHEN Status IS NULL THEN ...`. `COALESCE` returns the data type with the highest precedence among its arguments; `ISNULL` returns the type of its first argument.

## Quick interview round

| Question | One-line answer |
|---|---|
| `10 / 3` in T-SQL with INTs? | `3` — integer division. |
| Does `NULL = NULL` return TRUE? | No — `UNKNOWN`. Use `IS NULL`. |
| `TRUE OR UNKNOWN`? | `TRUE`. |
| `FALSE AND UNKNOWN`? | `FALSE`. |
| `NOT IN` trap? | A NULL in the list makes the predicate `UNKNOWN` → no rows; use `NOT EXISTS`. |
| `EXISTS` vs `IN`? | `EXISTS` is a row-existence test and handles NULLs safely; `IN` compares values. |
| `COALESCE` vs `ISNULL`? | `COALESCE` is ANSI, multi-arg and uses highest-precedence type; `ISNULL` is 2-arg, T-SQL only, uses first arg's type. |
| `NULLIF(10, 10)`? | Returns `NULL`. |
| `5 + '2'` vs `'5' + '2'`? | `7` (arithmetic) vs `'52'` (concatenation). |
