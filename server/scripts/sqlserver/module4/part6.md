# Temporal, Audit, Soft Delete, Multi-Tenancy & Partitioning

**Module 4 · Part 6 of 6** · Next: Module 5

**Level:** Intermediate → Advanced · **Stack:** SQL Server, T-SQL · **Read after:** Part 5

**In one line:** Production schemas need more than normalized tables: track history with temporal tables, record who changed what, keep deletes recoverable, isolate tenants, and partition huge tables by a query-aligned key.

## Learning goal

Explain temporal data modeling and system-versioned tables, add audit columns, choose soft delete vs hard delete, compare multi-tenant database patterns, and describe SQL Server table partitioning (partition function, scheme, elimination, switching).

## 1. Temporal data modeling

![Temporal data modeling and system-versioned temporal tables](image:0)

- **Temporal data modeling** tracks facts over time. Distinguish **business time** (when something was true, e.g. `ValidFrom` / `ValidTo` in SCD Type 2) from **system time** (when the database recorded it).
- **System-versioned temporal tables** keep a current table plus an automatic **history table**: SQL Server writes the old row on `UPDATE` / `DELETE` — no triggers.
- Period columns are `GENERATED ALWAYS` and queries use `FOR SYSTEM_TIME` (`AS OF`, `BETWEEN`, `ALL`, `FROM ... TO`).

```sql
CREATE TABLE dbo.Employees (
  EmployeeID INT PRIMARY KEY,
  FullName   VARCHAR(100),
  Salary     DECIMAL(12,2),
  ValidFrom  DATETIME2 GENERATED ALWAYS AS ROW START NOT NULL,
  ValidTo    DATETIME2 GENERATED ALWAYS AS ROW END   NOT NULL,
  PERIOD FOR SYSTEM_TIME (ValidFrom, ValidTo)
) WITH (SYSTEM_VERSIONING = ON (HISTORY_TABLE = dbo.EmployeeHistory));

SELECT EmployeeID, Salary, ValidFrom, ValidTo
FROM dbo.Employees FOR SYSTEM_TIME AS OF '2026-01-01';
```

- Temporal tables = automatic **system-time** history; SCD Type 2 = **business-time** history maintained by ETL. They can be combined.

## 2. Audit columns, soft delete vs hard delete

![Audit columns, soft delete and hard delete with a filtered unique index](image:1)

| Pattern | Columns / behavior | Watch out |
|---|---|---|
| **Audit columns** | `CreatedAt`, `CreatedBy`, `UpdatedAt`, `UpdatedBy` (or `ROWVERSION`) | Write them on every INSERT/UPDATE; never edit by hand |
| **Soft delete** | `IsDeleted BIT`, `DeletedAt`, `DeletedBy` — row stays | Every query or view must exclude `IsDeleted = 1`; use filtered indexes / RLS |
| **Hard delete** | Physical `DELETE` — row gone | Irrecoverable without backup; cascades may delete children too |

```sql
CREATE TABLE dbo.Customers (
  CustomerID INT PRIMARY KEY,
  Email      VARCHAR(200) NOT NULL,
  IsDeleted  BIT NOT NULL DEFAULT (0),
  DeletedAt  DATETIME2 NULL,
  CreatedAt  DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
  UpdatedAt  DATETIME2 NULL,
  RowVer     ROWVERSION
);

-- live emails stay unique, while a deleted email can be re-used
CREATE UNIQUE INDEX UX_Customers_Email
  ON dbo.Customers(Email) WHERE IsDeleted = 0;
```

- Soft delete preserves history, referential integrity and easy undo — pay the cost of filtering every read (centralize in a view or RLS).
- Hard delete suits junk data or legal erasure requirements.

## 3. Multi-tenant database design

![Multi-tenant patterns: shared schema, schema per tenant, database per tenant](image:2)

| Pattern | Isolation | Cost / ops | Best for |
|---|---|---|---|
| **Shared DB, shared schema** (`TenantID` column) | Low — enforce with RLS + composite indexes | Lowest | SMB SaaS |
| **Schema per tenant** | Medium — one schema per tenant in one DB | Medium | Mid-market |
| **Database per tenant** | High — separate database, per-tenant restore | Highest | Regulated / enterprise |

- Shared schema needs **Row-Level Security (RLS)** and a `TenantID` in composite indexes / keys; one missing `WHERE TenantID = @tenant` leaks data.
- Schema-per-tenant: migrations loop over many schemas; database-per-tenant: many databases to patch, monitor and back up.
- Start shared-schema; split when isolation or compliance demands it.

## 4. Database partitioning considerations

![Database partitioning: partition function, scheme, elimination and switching](image:3)

- **Partition function** defines boundaries (e.g. `RANGE RIGHT (OrderDate)`); **partition scheme** maps partitions to filegroups; a table is aligned to the scheme by the partitioning column.
- **Partition elimination** only helps when queries filter on the partitioning column (`WHERE OrderDate >= '2025-01-01'` reads only newer partitions). Check **Actual Partition Count** in the execution plan.
- Partitioning is **not sharding**: partitioning splits one table inside one database; sharding splits data across databases/servers.
- Pick a key most queries filter on (usually a date); unique indexes must include the partition column.
- **Sliding window:** add a new future partition, **switch** it in/out as metadata-only operations; load staging tables, then `SWITCH` partitions for fast archive/load.

> **Interview:** "Partitioning vs sharding?" → Partitioning splits one table across storage units inside a single database and relies on partition elimination; sharding distributes data across multiple databases/servers. "How do you undo a soft delete?" → set `IsDeleted = 0` / `DeletedAt = NULL`; the filtered unique index also lets a deleted email be reused.

## Quick interview round

| Question | One-line answer |
|---|---|
| Temporal table = ? | Current table + automatic history table, queried with `FOR SYSTEM_TIME`. |
| Business time vs system time? | When a fact was true vs when the DB recorded it. |
| Audit columns? | `CreatedAt/By`, `UpdatedAt/By` (plus `ROWVERSION`). |
| Soft delete risk? | Queries that forget `IsDeleted = 0`; use views/RLS + filtered index. |
| Soft vs hard delete? | Keep row with flag vs physically `DELETE`. |
| Multi-tenant default? | Shared schema + `TenantID` + Row-Level Security, composite indexes. |
| When partition a table? | Huge tables with date-range queries and archive/load needs. |
| What makes partitioning pay off? | Partition elimination (queries filter on the partition key). |
