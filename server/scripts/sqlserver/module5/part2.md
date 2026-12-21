# Stored Procedures: Parameters, Execution, Plans & Security

**Module 5 · Part 2 of 7** · Next: User-Defined Functions: Scalar, iTVF, MSTVF & Performance

**Level:** Essential → Advanced · **Stack:** SQL Server, T-SQL · **Read after:** Part 1

**In one line:** A stored procedure is a named, precompiled T-SQL batch stored in the database — it accepts input / output parameters, returns a status code, caches a query plan and becomes the permission boundary for your data.

## Learning goal

Create, alter and drop stored procedures; use input, output and default parameters, validate inputs and capture return values; call procedures with `EXEC`; use nested and temporary procedures; reuse cached plans, control recompilation and handle parameter sniffing; secure and optionally encrypt procedures.

## 1. What is a stored procedure?

![Anatomy of a stored procedure](image:0)

- A **stored procedure** is a database object holding a T-SQL batch. It is parsed and optimized once, its plan is cached, and callers invoke it with `EXEC` / `EXECUTE`.
- `CREATE PROCEDURE` defines it, `ALTER PROCEDURE` changes it, `DROP PROCEDURE IF EXISTS` removes it; `CREATE OR ALTER PROCEDURE` (2016 SP1+) creates or redefines in one script.
- **Input parameters** pass values in; **defaults** make a parameter optional; **`OUTPUT` parameters** return scalar values to the caller; **`RETURN`** returns an integer status (0 = success by convention).
- **Parameter validation** belongs inside the body before any work: `IF @CustomerID IS NULL THROW 50001, ...` — `THROW` stops execution.
- `SET NOCOUNT ON;` suppresses the "n rows affected" messages so result grids and drivers stay clean.

```sql
CREATE OR ALTER PROCEDURE dbo.usp_GetCustomerOrders
  @CustomerID INT,
  @FromDate   DATE = '2026-01-01',   -- optional default
  @OrderCount INT OUTPUT
AS
BEGIN
  SET NOCOUNT ON;
  IF @CustomerID IS NULL THROW 50001, 'CustomerID is required.', 1;
  SELECT OrderID, OrderDate, Total FROM dbo.Orders
  WHERE CustomerID = @CustomerID AND OrderDate >= @FromDate;
  SELECT @OrderCount = COUNT(*) FROM dbo.Orders WHERE CustomerID = @CustomerID;
  RETURN 0;
END;
```

## 2. Calling procedures and parameter patterns

![Calling procedures: EXEC, parameters, defaults and return values](image:1)

```sql
-- positional (fragile) vs named (recommended, order-independent)
EXEC dbo.usp_GetCustomerOrders 42, '2026-01-01', @n OUTPUT;
EXEC dbo.usp_GetCustomerOrders @CustomerID = 42, @OrderCount = @n OUTPUT;

-- capture the RETURN status
DECLARE @rc INT, @n INT;
EXEC @rc = dbo.usp_GetCustomerOrders @CustomerID = 42, @OrderCount = @n OUTPUT;
SELECT @rc AS ReturnStatus, @n AS OrderCount;
```

| Feature | Behaviour |
|---|---|
| **Input parameters** | Typed, required unless they have a default; validate `NULL` / range in the body |
| **Default parameters** | Omit the argument or pass `DEFAULT` to use the declared default |
| **Output parameters** | Caller also passes `@var OUTPUT`; use for a single scalar, result sets for rows |
| **Return value** | Integer `RETURN` status captured with `EXEC @rc = proc ...`; `0` when no `RETURN` is written |
| **Nested procedures** | A proc calls another proc; `@@NESTLEVEL` reports the depth (SQL Server allows 32 levels) — nested calls do not commit / roll back independently |
| **Temporary procedures** | `#usp_Local` is private to the session; `##usp_Global` is visible to all sessions (rare) |
| **Dynamic SQL in procs** | Build and run SQL with `EXEC()` or `sp_executesql` (details in Part 6) |

## 3. Plan reuse, recompilation and parameter sniffing

![Plan reuse, recompilation and parameter sniffing](image:2)

- **Plan reuse:** the first `EXEC` compiles a plan, SQL Server caches it keyed by the procedure / batch hash, and later calls reuse it — saving compilation CPU.
- **Parameter sniffing:** the optimizer compiles the plan using the **first call's parameter values**. That is great for typical values and terrible for outliers — symptom: fast right after recompile, slow on later calls.
- **`WITH RECOMPILE`** on the procedure compiles a fresh plan on **every** execution of the whole proc — expensive; use sparingly.
- **`OPTION (RECOMPILE)`** on one statement re-optimizes just that statement and lets the optimizer sniff local variables. **Query Store** and plan guides are other tools for bad cached plans.

```sql
-- 1st call compiles using @Status = 'New'; 2nd call reuses that plan
EXEC dbo.usp_GetOrders @Status = 'New';
EXEC dbo.usp_GetOrders @Status = 'Paid';

-- re-optimize just the skewed statement each run
SELECT * FROM dbo.Orders WHERE Status = @Status OPTION (RECOMPILE);
```

**Rule of thumb:** parameter sniffing is usually a feature. Fix only the query where the cached plan is visibly wrong, prefer statement-level `OPTION (RECOMPILE)`, and avoid blanket `WITH RECOMPILE`.

## 4. Stored procedure security and encryption

![Stored procedure security and encryption](image:3)

| Mechanism | What it does | Watch out |
|---|---|---|
| **`GRANT EXECUTE`** | Lets a role run the proc without direct table rights | Callers then depend on the proc's API, not base tables |
| **Ownership chaining** | Proc and tables with the same owner → table permission checks skipped | Broken by a different owner / schema, or by dynamic SQL |
| **`EXECUTE AS`** | Runs the proc (or a block) as OWNER / CALLER / a named user | Use least privilege; `REVERT` restores the original context |
| **Module signing** | Certificate-signed proc grants permissions for dynamic SQL inside | Alternative to `EXECUTE AS` |
| **`WITH ENCRYPTION`** | Hides the stored source text from `sys.sql_modules` | Weak obfuscation, not real security — keep the real script in source control |

```sql
GRANT EXECUTE ON dbo.usp_GetCustomerOrders TO app_role;
DENY SELECT ON dbo.Customers TO app_role;   -- callers use the proc, not raw tables
```

**Least-privilege pattern:** grant `EXECUTE` on the API procedures, deny direct table access, avoid dynamic SQL when ownership chaining matters (or sign the module), and protect data with permissions plus encryption at rest (TDE) — not `WITH ENCRYPTION` alone.

> **Interview:** "Why is a stored procedure faster than ad-hoc SQL?" → Its plan is cached and reused, and network traffic is a single `EXEC` call rather than the full batch text. Modern SQL Server caches ad-hoc plans too, so the bigger wins are plan reuse for parameterized calls, reduced round trips and a controlled permission boundary.

## Quick interview round

| Question | One-line answer |
|---|---|
| How do you call a proc? | `EXEC dbo.usp_Name @Param = value;` |
| Input vs output parameter? | Input passes a value in; `OUTPUT` passes a value back to the caller's variable. |
| What does `RETURN` give? | An integer status (0 = success); not a result set or output value. |
| How do you make a parameter optional? | Give it a default value (`@FromDate DATE = '2026-01-01'`). |
| What is parameter sniffing? | The plan is compiled for the first call's parameter values and reused for others. |
| `WITH RECOMPILE` vs `OPTION (RECOMPILE)`? | Whole proc recompiled every call vs one statement re-optimized each run. |
| What is ownership chaining? | Same owner on proc and tables → SQL Server skips table permission checks. |
| Is `WITH ENCRYPTION` secure? | No — it obfuscates source; use permissions + TDE for real protection. |
