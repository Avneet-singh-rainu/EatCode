# ER Modeling, OLTP vs OLAP, Star & Snowflake, SCD & Hierarchies

**Module 4 · Part 5 of 6** · Next: Temporal, Audit, Soft Delete, Multi-Tenancy & Partitioning

**Level:** Intermediate → Advanced · **Stack:** SQL Server, T-SQL · **Read after:** Part 4

**In one line:** Design the model at three levels — conceptual ER, logical rules and physical implementation — then pick the shape that fits the workload: normalized OLTP or star/snowflake OLAP, with plans for history and hierarchies.

## Learning goal

Read and draw ER diagrams, separate logical from physical design, contrast OLTP and OLAP modeling, design star / snowflake schemas with fact and dimension tables, explain SCD types 0–3, and model hierarchical data with adjacency lists, nested sets and closure tables.

## 1. ER diagrams

![ER diagram: entities, attributes, relationships and cardinality](image:0)

- **ER diagram** building blocks: **entities** (boxes → tables), **attributes** (columns, with PK underlined), **relationships** (lines labelled 1 / N / M).
- A **1:N** relationship puts the FK on the N-side box; an **M:N** relationship becomes a junction entity; an optional relationship allows `NULL`.
- ER modeling is **conceptual / logical** — no SQL types, indexes or storage details yet.

## 2. Logical vs physical database design

![Logical vs physical database design and a logical-to-physical implementation](image:1)

| Logical design | Physical design |
|---|---|
| Entities, attributes, relationships, business rules | Tables, exact data types, constraints |
| Candidate keys, normalization (ER diagram) | Primary / foreign keys, `UNIQUE`, `CHECK`, `DEFAULT` |
| DBMS-independent | Indexes, filegroups, partitioning, compression, growth settings |

- Same logical model can have many physical implementations — tune physical design for the workload.
- Logical → Physical example: "Customer has many Orders" becomes `Orders.CustomerID INT NOT NULL` + `FK_Orders_Customers` + supporting index.

## 3. OLTP vs OLAP modeling

![OLTP modeling vs OLAP modeling comparison](image:2)

| Aspect | OLTP (application DB) | OLAP / warehouse |
|---|---|---|
| Workload | Many small reads/writes per second | Few large analytical reads |
| Data | Current, detailed, constantly changing | Historical, aggregated, read-mostly |
| Schema | Normalized (3NF / BCNF) | Star or snowflake, denormalized dimensions |
| Transactions | Short, ACID, single-row operations | Long scans, bulk loads, ETL |
| Indexing | Narrow B-tree, covering indexes | Columnstore, aggregates, partitions |
| Goal | Fast, consistent transactions | Fast aggregation over millions of rows |

- Don't run heavy analytics on the OLTP primary — feed a warehouse or readable replica.
- OLTP = write-optimized; OLAP = read-optimized.

## 4. Fact tables, dimension tables, star and snowflake schemas

![Star schema vs snowflake schema with fact and dimension tables](image:3)

- **Fact tables** store business events / measures (`Qty`, `Amount`) plus foreign keys to dimensions. One row per event, huge, narrow.
- **Dimension tables** store descriptive context (`DimCustomer`, `DimProduct`, `DimDate`, `DimStore`) with a surrogate key.
- **Star schema:** dimensions are denormalized — one join away from the fact table. Simple, fast queries.
- **Snowflake schema:** dimensions normalize further into sub-tables (e.g. `Product → Category`) — less redundancy, more joins.
- Date dimension usually has one row per day with `DateKey`; fact rows reference it.

```sql
CREATE TABLE dbo.FactSales (
  SalesKey    INT IDENTITY(1,1) PRIMARY KEY,
  DateKey     INT NOT NULL REFERENCES dbo.DimDate(DateKey),
  CustomerKey INT NOT NULL REFERENCES dbo.DimCustomer(CustomerKey),
  ProductKey  INT NOT NULL REFERENCES dbo.DimProduct(ProductKey),
  StoreKey    INT NOT NULL REFERENCES dbo.DimStore(StoreKey),
  Qty         INT NOT NULL,
  Amount      DECIMAL(12,2) NOT NULL
);
```

## 5. Slowly Changing Dimensions (SCD)

![Slowly Changing Dimensions: Type 0, 1, 2, 3](image:4)

| Type | Behavior | Example |
|---|---|---|
| **Type 0** — Retain original | Keep the first captured value, never update | Birth date, signup date |
| **Type 1** — Overwrite | Replace old value, no history | Fixing a typo in a name |
| **Type 2** — Add new row | New row per change with `ValidFrom` / `ValidTo` / `IsCurrent` | Full history — most common in warehouses |
| **Type 3** — Previous value column | Add a `PreviousCity` column — one prior version only | Rare, limited history |

```sql
-- Type 2: expire old row, insert new current row
UPDATE dbo.DimCustomer
SET ValidTo = '2026-03-14', IsCurrent = 0
WHERE CustomerID = 42 AND IsCurrent = 1;

INSERT INTO dbo.DimCustomer (CustomerSK, CustomerID, City, ValidFrom, ValidTo, IsCurrent)
VALUES (1047, 42, 'Mumbai', '2026-03-15', NULL, 1);
```

- Type 2 uses a **surrogate key** so the same business `CustomerID` can appear in several history rows.
- Fact rows keep pointing at the surrogate key that was current when the event happened.

## 6. Hierarchical data: adjacency list, nested sets, closure table

![Modeling hierarchies: adjacency list, nested sets and closure table](image:5)

| Model | Shape | Strength / cost |
|---|---|---|
| **Adjacency list** | `parent_id` on each row | Easiest writes; traverse with a recursive CTE |
| **Nested sets** | `lft` / `rgt` numbers per node | Fast subtree reads (`lft BETWEEN`); costly moves, fragile numbering |
| **Closure table** | `(ancestor, descendant, depth)` rows | Fast ancestor / descendant queries; more rows to maintain |

```sql
-- Adjacency list traversal with a recursive CTE
WITH org AS (
  SELECT EmployeeID, ManagerID, 0 AS Lvl
  FROM dbo.Employees WHERE ManagerID IS NULL
  UNION ALL
  SELECT e.EmployeeID, e.ManagerID, o.Lvl + 1
  FROM dbo.Employees e JOIN org o ON e.ManagerID = o.EmployeeID
)
SELECT * FROM org ORDER BY Lvl;
```

- Adjacency list is the default in OLTP; closure table is great for deep, read-heavy trees; nested sets only when reads dominate and writes are rare.

> **Interview:** "Star vs snowflake schema?" → Star = denormalized dimensions, fewer joins, simpler and faster. Snowflake = normalized dimension sub-tables, less redundancy, more joins. "SCD Type 2?" → add a new row with validity dates and `IsCurrent` instead of overwriting.

## Quick interview round

| Question | One-line answer |
|---|---|
| ER diagram symbols? | Entities (boxes), attributes (columns), relationships (lines with 1/N). |
| Logical vs physical design? | What data and rules vs how it is stored, indexed and accessed. |
| OLTP vs OLAP schema? | Normalized 3NF vs star / snowflake, denormalized dimensions. |
| Fact vs dimension table? | Measures + FKs vs descriptive context with surrogate key. |
| Star vs snowflake? | Denormalized dimensions (fewer joins) vs normalized dimensions (more joins). |
| SCD Type 2 columns? | Surrogate key + `ValidFrom` / `ValidTo` / `IsCurrent`. |
| SCD Type 1 vs 2? | Overwrite (no history) vs new row per change (full history). |
| Hierarchy models? | Adjacency list (recursive CTE), nested sets, closure table. |
