# Relationships, Cardinality & Referential Actions

**Module 4 · Part 2 of 6** · Next: Constraints: Types, Syntax, Enforcement & Trust

**Level:** Essential · **Stack:** SQL Server, T-SQL, SSMS · **Read after:** Part 1

**In one line:** Relationships are 1:1, 1:N or M:N; place the foreign key on the many side (or in a junction table), then choose deliberately what happens on delete and update.

## Learning goal

Model 1:1, 1:N, M:N and self-referencing relationships, use junction tables, enforce referential integrity, explain `ON DELETE` / `ON UPDATE` actions (`CASCADE`, `SET NULL`, `SET DEFAULT`, `NO ACTION`) and detect orphan records.

## 1. Cardinality: 1:1, 1:N and M:N

![Relationship cardinality: one-to-one, one-to-many and many-to-many](image:0)

| Relationship | Example | Physical implementation |
|---|---|---|
| **One-to-One (1:1)** | Customer ↔ CustomerProfile | FK on the dependent table **+ `UNIQUE`** (or share the PK) |
| **One-to-Many (1:N)** | Customer → Orders | FK on the **many** side (`Orders.CustomerID`) |
| **Many-to-Many (M:N)** | Students ↔ Courses | **Junction table** with two FKs |

- Read cardinality **both ways**: "one customer places many orders" and "each order belongs to exactly one customer".
- For 1:1 the FK must be unique; otherwise it silently becomes 1:N. Sharing the same PK in both tables (FK = PK) also enforces 1:1.

## 2. Resolving many-to-many with a junction table

![Resolving many-to-many with an Enrollments junction table](image:1)

```sql
CREATE TABLE dbo.Enrollments (
  StudentID  INT          NOT NULL,
  CourseID   INT          NOT NULL,
  EnrolledAt DATE         NOT NULL DEFAULT GETDATE(),
  Grade      CHAR(1)      NULL,
  CONSTRAINT PK_Enrollments PRIMARY KEY (StudentID, CourseID),
  CONSTRAINT FK_Enrollments_Students FOREIGN KEY (StudentID) REFERENCES dbo.Students(StudentID),
  CONSTRAINT FK_Enrollments_Courses  FOREIGN KEY (CourseID)  REFERENCES dbo.Courses(CourseID)
);
```

- **Junction / bridge / associative table** turns one M:N into **two 1:N** relationships.
- Composite PK `(StudentID, CourseID)` stops the same enrollment twice.
- Extra columns (`EnrolledAt`, `Grade`) describe the relationship itself — not either entity.

## 3. Self-referencing relationships

![Self-referencing employees table with ManagerID pointing to EmployeeID](image:2)

```sql
CREATE TABLE dbo.Employees (
  EmployeeID INT          NOT NULL PRIMARY KEY,
  FullName   VARCHAR(120) NOT NULL,
  ManagerID  INT          NULL,
  CONSTRAINT FK_Employees_Manager FOREIGN KEY (ManagerID)
    REFERENCES dbo.Employees(EmployeeID)
);
```

- A row whose FK points back to the same table's PK models a **tree / hierarchy** (employee → manager, category → parent category).
- The root row (`CEO`) has `ManagerID IS NULL`.
- Query it with **two aliases** — one for the employee, one for the manager:

```sql
SELECT e.FullName AS Employee, m.FullName AS Manager
FROM dbo.Employees e
LEFT JOIN dbo.Employees m ON e.ManagerID = m.EmployeeID;
```

## 4. Referential integrity and referential actions

![ON DELETE and ON UPDATE referential actions: NO ACTION, CASCADE, SET NULL, SET DEFAULT](image:3)

**Referential integrity** means every FK value is either `NULL` or matches a parent key. You choose what SQL Server does when the referenced parent key is deleted or changed:

| Action | On parent DELETE / UPDATE | Notes |
|---|---|---|
| `NO ACTION` (default) | Fails if referencing child rows exist | SQL Server's strict mode; there is **no `RESTRICT`** keyword |
| `CASCADE` | Deletes / updates matching child rows too | Can chain through several levels — one `DELETE` removes a subtree |
| `SET NULL` | Sets child FK to `NULL` | FK column must be nullable |
| `SET DEFAULT` | Sets child FK to its `DEFAULT` value | The default must exist as a parent key |

```sql
CONSTRAINT FK_Orders_Customers FOREIGN KEY (CustomerID)
  REFERENCES dbo.Customers(CustomerID)
  ON DELETE CASCADE        -- or NO ACTION / SET NULL / SET DEFAULT
  ON UPDATE NO ACTION;     -- default
```

- `ON DELETE` reacts when the **parent row is deleted**; `ON UPDATE` reacts when the **referenced key value changes**.
- **Cascading deletes** are convenient but dangerous — prefer soft delete or explicit transactions for important data.
- **Cascading updates** matter for natural keys that change; surrogate PKs rarely change, which is another reason to use them.
- SQL Server checks constraints immediately (no deferred constraints) and forbids multiple cascade paths to the same table.

## 5. Orphan records

![What an orphan is, how to detect it with an anti-join and how to prevent it](image:4)

An **orphan** is a child row whose FK value has no matching parent row — e.g. an order with `CustomerID = 999` when customer 999 does not exist.

**Causes:** FK disabled or dropped, bulk load with `NOCHECK`, legacy data, bugs or manual edits.

**Prevention:** keep FKs enabled and trusted, validate after bulk loads, never drop constraints just to make a load succeed, choose deliberate `ON DELETE` behavior.

```sql
-- Detect orphans with an anti-join
SELECT o.OrderID, o.CustomerID
FROM dbo.Orders o
LEFT JOIN dbo.Customers c ON c.CustomerID = o.CustomerID
WHERE c.CustomerID IS NULL;

-- Fix: reassign the FK, delete the orphan, or insert the missing parent,
-- then re-enable / validate the FK WITH CHECK.
```

> **Interview:** "Where does the FK go in 1:N, and in 1:1?" → 1:N: on the many side. 1:1: on the dependent side **with a `UNIQUE` constraint**. M:N: in a junction table as two FKs.

## Quick interview round

| Question | One-line answer |
|---|---|
| FK placement for 1:1? | Dependent table + `UNIQUE` (or shared PK). |
| FK placement for 1:N? | Child / many side. |
| How to resolve M:N? | Junction table with two FKs and composite PK. |
| Root of a self-referencing table? | Row whose manager / parent FK is `NULL`. |
| Default referential action? | `NO ACTION`. |
| Does SQL Server have `ON DELETE RESTRICT`? | No — use `NO ACTION`. |
| Risk of `ON DELETE CASCADE`? | Deletes chain across tables and can wipe a whole subtree. |
| What is an orphan? | Child row whose FK has no matching parent. |
