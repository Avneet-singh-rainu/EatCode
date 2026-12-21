# Normalization, Anomalies & Functional Dependencies

**Module 4 · Part 4 of 6** · Next: ER Modeling, Star & Snowflake, SCD & Hierarchies

**Level:** Essential → Advanced · **Stack:** SQL Server, T-SQL · **Read after:** Part 3

**In one line:** Normalization splits redundant facts into separate tables so every fact lives in one place — driven by functional dependencies, through 1NF → 2NF → 3NF → BCNF → 4NF → 5NF.

## Learning goal

Define normalization and data redundancy, explain update / insert / delete anomalies, find functional and partial / transitive dependencies, normalize to 3NF/BCNF, describe 4NF / 5NF, and justify denormalization deliberately.

## 1. Redundancy and the three anomalies

![Data redundancy and the three anomalies on one flat order table](image:0)

| Anomaly | What goes wrong |
|---|---|
| **Update anomaly** | Changing Asha's email means editing every row — miss one and the data disagrees with itself |
| **Insert anomaly** | Cannot add a customer with no order, or a product nobody has ordered yet |
| **Delete anomaly** | Deleting Asha's last order also erases the only record of her email |

**Data redundancy** = the same fact stored in more than one place. Normalization removes redundancy by giving each fact its own table.

## 2. Functional dependencies and normal forms

![Normal forms 1NF, 2NF, 3NF, BCNF, 4NF, 5NF and what each removes](image:1)

- **Functional dependency** `X → Y`: each value of `X` determines exactly one value of `Y`. The left side is a **determinant**.
- Minimal determinants that identify the whole row are candidate keys.

| Form | Rule | Removes |
|---|---|---|
| **1NF** | Atomic values, no repeating groups, each row identifiable | Multi-valued cells / lists |
| **2NF** | In 1NF + **no partial dependency** | Non-key column depending on only part of a composite key |
| **3NF** | In 2NF + **no transitive dependency** | Non-key → non-key (e.g. `DeptID → DeptName`) |
| **BCNF** | Every determinant is a candidate key | Overlapping candidate keys (stricter than 3NF) |
| **4NF** | In BCNF + no multi-valued dependency | Independent multi-valued facts in one table |
| **5NF (PJNF)** | In 4NF + no join dependency | Lossy-combination dependencies |

**Memory hook:** 1NF = atomic cells · 2NF = no partial dependency · 3NF = no transitive dependency · BCNF = every determinant is a key.

## 3. Dependency types in practice

![Full functional dependency, partial dependency and transitive dependency](image:2)

| Dependency | Example | Violates |
|---|---|---|
| **Full** | `(OrderID, LineNo) → Qty` | Nothing — required for 2NF |
| **Partial** | `OrderDate` depends only on `OrderID` inside `(OrderID, LineNo)` | 2NF |
| **Transitive** | `EmployeeID → DeptID → DeptName` | 3NF |

- **2NF fix:** move columns that depend on part of a composite key into a table keyed by that part.
- **3NF fix:** move columns that depend on another non-key column into their own table and keep an FK.
- 3NF and BCNF are usually the target for OLTP schemas; 4NF and 5NF are rare advanced cases.
- BCNF classic case: a table with overlapping candidate keys where a non-superkey determinant decides part of a key.

## 4. Normalizing a flat order table step by step

![Normalizing a flat order table from UNF to 1NF, 2NF and 3NF](image:3)

```text
UNF:  OrderID | Customer | City | Items: 'Pen; Book'
1NF:  OrderID | LineNo | Product | Qty | Customer | City
2NF:  split Products (ProductID → ProductName, UnitPrice)
3NF:  split Customers (CustomerID → Name, City, Email)
      Orders keeps OrderID + CustomerID + OrderDate
      OrderLines keeps (OrderID, LineNo) + ProductID + Qty + UnitPrice
```

- 1NF: one row per order **line**; cells become atomic.
- 2NF: `ProductName` / `UnitPrice` depend only on `ProductID` → move to `Products`.
- 3NF: `Email` / `City` depend on `CustomerID`, which depends on `OrderID` → move to `Customers`.

## 5. Normalization vs denormalization

![Normalize for integrity vs denormalize deliberately for read performance](image:4)

| Normalize (default OLTP) | Denormalize (deliberate) |
|---|---|
| One fact in one place | Duplicate or precompute data for reads |
| Eliminates update/insert/delete anomalies | Fewer joins → faster reporting |
| Simpler writes, more tables and joins | Risk: stale copies, update anomalies |
| Goal: integrity | Goal: measured read performance |

**Common denormalizations:** stored totals (`Orders.Total`), reporting snapshots (`CustomerName` on `Order`), precomputed aggregates / materialized summary tables, star-schema dimensions.

**Rule of thumb:** normalize first; denormalize only with a measured reason, and give every duplicated fact an owner and a sync strategy (trigger, ETL or job).

> **Interview:** "What is the difference between 2NF and 3NF?" → 2NF removes **partial** dependencies on part of a composite key; 3NF removes **transitive** dependencies where a non-key column determines another non-key column.

## Quick interview round

| Question | One-line answer |
|---|---|
| Why normalize? | Remove redundancy and update/insert/delete anomalies. |
| 1NF? | Atomic values, no repeating groups. |
| 2NF? | In 1NF and no partial dependency on part of a key. |
| 3NF? | In 2NF and no transitive dependency (non-key → non-key). |
| BCNF? | Every determinant is a candidate key. |
| 4NF / 5NF? | No multi-valued dependency / no join dependency. |
| Partial vs transitive? | Depends on part of a composite key vs non-key determines non-key. |
| When denormalize? | Only with a measured read-performance or reporting reason + sync plan. |
