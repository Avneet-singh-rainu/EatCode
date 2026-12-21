# Relational Model, Keys & Referential Integrity

**Module 4 · Part 1 of 6** · Next: Relationships, Cardinality & Referential Actions

**Level:** Essential · **Stack:** SQL Server, T-SQL, SSMS · **Read after:** Module 3

**In one line:** The relational model stores data as relations (tables) of tuples (rows) and attributes (columns) — keys identify each row and foreign keys connect rows across tables.

## Learning goal

Explain the relational model, tell super / candidate / primary / alternate / composite / natural / surrogate keys apart, pick good unique identifiers, and write a foreign key that enforces referential integrity.

## 1. The relational model

![The relational model: relations, tuples, attributes and domains](image:0)

| Term | Everyday name | Meaning |
|---|---|---|
| Relation | Table | A **set** of tuples — no duplicates, no order |
| Tuple | Row / record | One occurrence of an entity |
| Attribute | Column / field | One named property with a data type |
| Domain | — | The set of legal values for an attribute (type + `CHECK`) |
| Degree | — | Number of attributes (columns) |
| Cardinality | — | Number of tuples (rows) |

- **Entities and attributes:** an entity is a thing we store (Customer, Order); its attributes are the properties we record (Name, Email, OrderDate).
- A relation is a **set**, so duplicate tuples are impossible and rows have no position — use `ORDER BY` whenever order matters.
- **1NF atomicity:** each cell holds one value — no lists or repeating groups inside a cell.

## 2. Super, candidate and primary keys

![Keys hierarchy: super key, candidate key, primary key and alternate key](image:1)

- **Super key:** any column set that uniquely identifies a row. It may contain redundant columns — `(EmployeeID, Email)` and `(EmployeeID, FullName)` are both super keys when `EmployeeID` alone is unique.
- **Candidate key:** a **minimal** super key — drop any column and uniqueness breaks. `(EmployeeID, FullName)` is not minimal because `EmployeeID` alone works.
- **Primary key (PK):** the candidate key chosen as the table's main identifier. It is `UNIQUE` and `NOT NULL`, and there is only **one** per table.
- **Alternate key:** any other candidate key kept unique with a `UNIQUE` constraint (e.g. `Email`).

**How to find them:** list every determinant (left side of a functional dependency); minimal ones that identify the whole row are candidate keys. Choose one as PK; the rest become alternate keys.

## 3. All key types compared

![Key types compared with definitions and examples](image:2)

| Key | What it is | Interview trap |
|---|---|---|
| Super key | Unique column set, may be redundant | Not necessarily minimal |
| Candidate key | Minimal super key | A table can have several |
| Primary key | Chosen candidate key | Exactly one; never `NULL` |
| Alternate key | Unchosen candidate key | Enforced with `UNIQUE` |
| Foreign key | Column(s) referencing a PK/`UNIQUE` key | May be `NULL` and may repeat |
| Composite key | Key of 2+ columns | Uniqueness applies to the combination |
| Natural key | Real-world meaningful value (Email, NationalID, ISBN) | Can change — then the key changes |
| Surrogate key | System-generated meaningless number (`IDENTITY`, `SEQUENCE`, GUID) | Stable and narrow, but not the business identifier |

**Unique identifiers in practice:** a good key is unique, `NOT NULL`, stable, minimal and never reused. Best practice is a **surrogate PK plus a `UNIQUE` constraint on the natural key** — joins stay fast and small while the business rule is still enforced.

## 4. Keys on real tables

![Primary, alternate, natural, surrogate and composite keys on Employees and OrderLines](image:3)

```sql
CREATE TABLE dbo.Employees (
  EmployeeID INT IDENTITY(1,1) NOT NULL,
  Email      VARCHAR(200)      NOT NULL,
  NationalID VARCHAR(40)       NOT NULL,
  FullName   VARCHAR(120)      NOT NULL,
  CONSTRAINT PK_Employees PRIMARY KEY (EmployeeID),          -- surrogate PK
  CONSTRAINT UQ_Employees_Email UNIQUE (Email),              -- alternate key
  CONSTRAINT UQ_Employees_NationalID UNIQUE (NationalID)     -- alternate key
);

CREATE TABLE dbo.OrderLines (
  OrderID   INT NOT NULL,
  LineNo    INT NOT NULL,
  Product   VARCHAR(100) NOT NULL,
  Qty       INT NOT NULL,
  CONSTRAINT PK_OrderLines PRIMARY KEY (OrderID, LineNo)     -- composite key
);
```

- `OrderLines` shows why **composite keys** exist: `OrderID` repeats and `LineNo` repeats (`1, 2` in every order), but the **pair** is unique.
- `Employees.Email` is a candidate key that was not chosen as PK → alternate key.

## 5. Foreign keys and referential integrity

![Primary key and foreign key link with referential integrity](image:4)

- A **foreign key (FK)** is a column (or combination) in a child table whose values must match a PK or `UNIQUE` key in a parent table, or be `NULL` when the relationship is optional.
- **Referential integrity** means the database never allows an orphan child: every non-`NULL` FK value points to a real parent row.
- The FK goes on the **many** side: `Orders.CustomerID → Customers.CustomerID`.
- An FK does **not** create an index automatically — index FK columns on large tables to speed joins and parent deletes.

```sql
ALTER TABLE dbo.Orders
  ADD CONSTRAINT FK_Orders_Customers
  FOREIGN KEY (CustomerID) REFERENCES dbo.Customers(CustomerID);
```

> **Interview:** "Difference between PK, UNIQUE and FK?" → PK = unique + `NOT NULL`, one per table; `UNIQUE` = allows one `NULL` (single-column) and many per table; FK = references another key and may repeat / be `NULL`.

## Quick interview round

| Question | One-line answer |
|---|---|
| Relation, tuple, attribute, domain? | Table, row, column, set of legal values. |
| Super key vs candidate key? | Candidate key is a minimal super key. |
| Primary key vs alternate key? | Chosen candidate key vs the other candidate keys. |
| Natural vs surrogate key? | Business value vs system-generated number. |
| Can a PK be composite? | Yes — e.g. `(OrderID, LineNo)` on order lines. |
| Can an FK be `NULL`? | Yes, for optional relationships. |
| Does an FK create an index? | No — create it explicitly if needed. |
| Best key design? | Surrogate PK + `UNIQUE` natural key. |
