# Databases, RDBMS & SQL Server

**Module 1 · Part 1 of 4** · Next: Instances, Files, Editions & Versions

**Level:** Essential · **Stack:** SQL Server, T-SQL, SSMS · **Read after:** nothing, start here

**In one line:** A database stores related data, a DBMS manages it, an RDBMS adds tables, keys and transactions, and SQL Server is Microsoft's RDBMS that speaks T-SQL.

## Learning goal

Tell a database from a DBMS and an RDBMS, place SQL Server in that stack, explain database vs schema vs table, name the parts of a table, and sketch how the SQL Server engine runs a query.

## 1. Data, database, DBMS, RDBMS

**Data** is a raw fact — `42`, `"Asha"`, `2026-12-17`. On its own, it has no meaning.

![Data, DBMS, RDBMS and SQL Server as four layers, each adding guarantees](image:0)

| Term | One-line definition | Examples |
|---|---|---|
| **Data** | Raw facts before context | `42`, `"Asha"`, `2026-12-17` |
| **Database** | Organised collection of related data | `ShopDB` with `Orders`, `Customers` |
| **DBMS** | Software that stores, secures, queries, backs up and controls access to databases | SQL Server, Oracle, MySQL, PostgreSQL, MongoDB (NoSQL) |
| **RDBMS** | A DBMS built on the relational model: data in tables, rows linked by keys, SQL as the language, ACID transactions | SQL Server, Oracle, PostgreSQL, MySQL (InnoDB) |
| **Microsoft SQL Server** | Microsoft's RDBMS for Windows and Linux, programmed with T-SQL, with tools like SSMS and Agent | SQL Server 2025, Azure SQL |

> **Key term: RDBMS.** An RDBMS is a *type* of DBMS. Every RDBMS is a DBMS; not every DBMS is an RDBMS. Saying "SQL Server is an RDBMS" is more precise than "SQL Server is a DBMS".

**Why we need a DBMS instead of files:**

| Advantage | What it means in practice |
|---|---|
| **Concurrency** | Two users can update the same table without corrupting it |
| **Transactions** | A transfer either fully completes or fully rolls back |
| **Security** | Logins, roles and permissions instead of OS file rights |
| **Backup & recovery** | Point-in-time restore from data + log files |
| **Query language** | Ask questions with SQL instead of writing file parsers |
| **Integrity** | Keys and constraints reject bad data |

**Alternatives:** A flat file or spreadsheet (fine for one user, no concurrency, no transactions); a NoSQL document store (fine for flexible schemas, weaker multi-row joins); a managed cloud database (fine when you do not want to patch and back up servers yourself).

**Practical example:** A shop stores **++orange:50,000++** orders. A spreadsheet cannot let two cashiers sell the last item safely. An RDBMS puts orders in a table, enforces a primary key, wraps each sale in a transaction and lets the app query with SQL.

## 2. Database vs schema vs table

![Instance, database, schema and table as nested containers](image:1)

- **Instance (server):** one running SQL Server engine. One machine can host many instances.
- **Database:** a collection of objects (tables, views, procedures) with its own files, permissions and recovery settings. Example: `ShopDB`.
- **Schema:** a namespace *inside* a database that groups objects and owns them. Examples: `dbo` (default), `sales`, `hr`.
- **Table:** the object that stores rows in columns. Example: `sales.Orders`.

**Full object name:** `server.database.schema.table` → `SERVER.ShopDB.sales.Orders`. SQL Server also accepts shorter forms: `sales.Orders`, `ShopDB.sales.Orders`.

| Question | Answer |
|---|---|
| Can two tables share a name in one database? | **Yes** — if they are in different schemas: `sales.Orders` and `archive.Orders` |
| What is the default schema? | `dbo` |
| Is a schema the same as a user? | No. In Oracle a schema ≈ user; in SQL Server a schema is a separate container owned by a principal |
| Is a database the same as an instance? | No. One instance hosts many databases |

> **Trap:** In SQL Server, `dbo` is a schema, not a user account. A login maps to a database user, which owns or uses schemas. Module 10 covers the security side.

## 3. Rows, columns, records and fields

![Anatomy of a table showing columns, rows, keys and types](image:4)

| Relational term | Everyday term | What it is |
|---|---|---|
| Relation | Table | A set of rows with the same columns |
| Tuple | Row / record | One entity instance |
| Attribute | Column / field | One property with a name, data type and constraints |
| Degree | — | Number of columns in a table |
| Cardinality | — | Number of rows in a table |

`Orders` above has degree **4** and cardinality **3**. A **primary key** (`OrderID`) uniquely identifies each row; a **foreign key** (`CustomerID`) points to a row in another table.

> **Key term: NULL.** A missing or unknown value. It is **not** zero and **not** an empty string. Module 2 covers three-valued logic.

## 4. SQL vs T-SQL

![SQL standard on the left, T-SQL extensions on the right](image:2)

| | SQL | T-SQL |
|---|---|---|
| What it is | ANSI/ISO standard query language | Microsoft's procedural dialect used by SQL Server |
| Portable? | Mostly across databases | SQL Server only (minor Azure SQL differences) |
| Includes | `SELECT`, `INSERT`, `UPDATE`, `DELETE`, joins, DDL, DCL | Everything in SQL plus extensions |
| Extensions | — | `TOP`, `GETDATE()`, `ISNULL()`, `TRY...CATCH`, `IF/WHILE`, variables, `@@IDENTITY`, stored procedures, triggers |
| Batch separator | none | `GO` — **client-side** tool command |

`GO` is not sent to the engine. SSMS, `sqlcmd` and `sqlcmd` mode in VS Code split a script on `GO` and send each batch separately.

```sql
-- T-SQL: procedural IF + TOP + ISNULL
IF EXISTS (SELECT 1 FROM sys.databases WHERE name = 'ShopDB')
    SELECT TOP (5) OrderID, ISNULL(Customer, 'walk-in') AS Customer
    FROM sales.Orders
    ORDER BY OrderID DESC;
GO
```

## 5. SQL Server architecture overview

![Client, protocol layer, relational engine, storage engine and files](image:3)

| Layer | What it does | Interview keywords |
|---|---|---|
| **Client** | Sends requests and shows results | SSMS, app, `pyodbc`, `Microsoft.Data.SqlClient` |
| **Protocol layer (SNI)** | Moves TDS packets over TCP/IP, shared memory or named pipes | TDS, SNI, ports |
| **Relational engine** (query processor) | Parses, binds names, optimizes, executes plans | Parser, algebrizer, optimizer, execution engine |
| **Storage engine** | Reads/writes 8 KB pages, manages locks, transactions and the log | Buffer manager, access methods, lock manager, transaction log |
| **SQLOS** | Hosts both engines: CPU scheduling, memory, I/O, synchronisation | Scheduler, wait types, memory clerks |
| **Files** | Persist data and log on disk | `.mdf`, `.ndf`, `.ldf` |

In one sentence: a query arrives as TDS, the relational engine turns it into a plan, and the storage engine fetches pages and writes the log.

**Why we need it:** The separation explains real problems. A slow query can be a bad plan in the relational engine or an I/O wait in the storage engine — and the same fix will not solve both.

**Alternatives (engines with a similar split):** PostgreSQL (process-per-connection, WAL), MySQL (pluggable storage engines), Oracle (SGA + background processes). The ideas transfer; names change.

## 6. Interview corner

**1. Is SQL Server a DBMS or an RDBMS?**

**Answer:** Both. RDBMS is a subset of DBMS. SQL Server stores data in relational tables, enforces keys and constraints, speaks SQL and supports ACID transactions.

> **Interview:** Lead with "RDBMS is a type of DBMS" — it shows precision.

**2. What is the difference between SQL and T-SQL?**

**Answer:** SQL is the standard language; T-SQL is Microsoft's superset used by SQL Server. T-SQL adds procedural blocks, variables, error handling, system functions and objects like stored procedures and triggers.

**3. What is the difference between a database and a schema in SQL Server?**

**Answer:** A database is the top-level container with files, users and recovery settings. A schema is a namespace inside a database that groups objects. Two schemas in one database can both have an `Orders` table.

**4. What is a row, a column, a record and a field?**

**Answer:** Row = record = tuple = one entity. Column = field = attribute = one property shared by all rows, with a type.

**5. Name the main SQL Server engine layers.**

**Answer:** Client → protocol layer (SNI/TDS) → relational engine (parser, optimizer, executor) → storage engine (buffer manager, access methods, transaction/log manager) → data and log files, with SQLOS underneath.

**6. Is `GO` a T-SQL statement?**

**Answer:** No. `GO` is a batch separator understood by client tools such as SSMS and `sqlcmd`. The engine never receives it.

**7. Can a table exist without a primary key?**

**Answer:** Yes, but then duplicate rows cannot be prevented declaratively. Every table should still have a way to identify rows, usually a primary key.

## 7. Rapid recall

| Checklist item | Answer in one breath |
|---|---|
| Database | Organised collection of related data |
| DBMS | Software that manages databases |
| RDBMS | DBMS with tables, keys, SQL and ACID |
| SQL Server | Microsoft RDBMS, T-SQL, Windows/Linux |
| SQL vs T-SQL | Standard vs Microsoft superset with procedural extensions |
| Database vs schema vs table | Server → database → schema → table |
| Row / column / record / field | Entity / attribute; record = row, field = column |
| Architecture | Client → SNI/TDS → relational engine → storage engine → files, SQLOS underneath |
| `GO` | Client-side batch separator, not T-SQL |

**Next up:** Instances, files, editions and versions — how SQL Server is installed on a machine and how its storage works on disk.
