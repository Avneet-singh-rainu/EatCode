# Instances, Files, Editions & Versions

**Module 1 · Part 2 of 4** · Next: System Databases Deep Dive

**Level:** Essential · **Stack:** SQL Server 2025 (17.x), Configuration Manager · **Read after:** Databases, RDBMS & SQL Server

**In one line:** An instance is one running engine on a machine; every database is data files (MDF/NDF) plus a log file (LDF); editions set limits; compatibility levels set behaviour per database.

## Learning goal

Describe an instance and connect to default and named instances, list the three database file types and explain why the log is written first, compare editions and licensing, and read the version and compatibility level of a database.

## 1. Instances

An **instance** is one running copy of the SQL Server Database Engine, with its own:

- service and service account
- databases and logins
- memory, CPU scheduling and tempdb
- network listener (port or named pipe)

One machine can run up to **50** instances on Standard/Enterprise (Express also allows multiple). A database belongs to exactly one instance (unless part of an Availability Group, Module 12).

![Default instance on port 1433 and named instance resolved by SQL Browser](image:0)

| | Default instance | Named instance |
|---|---|---|
| Instance name | `MSSQLSERVER` | Anything else, e.g. `SQLEXPRESS` |
| How many per machine | One | Many |
| Connect as | `SERVER` or `SERVER,1433` | `SERVER\SQLEXPRESS` |
| Port | 1433 by default | Dynamic by default, or a fixed port you set |
| Name resolution | Port 1433 directly | SQL Browser service on **UDP 1434** |
| Service name | `MSSQLSERVER` | `MSSQL$SQLEXPRESS` |

> **Trap:** A dynamic port changes after a restart unless you pin it. Production named instances should get a fixed port in Configuration Manager, then a firewall rule for that port.

```text
Default instance   →  localhost,1433          (default port)
Named instance     →  localhost\SQLEXPRESS    (SQL Browser finds the port)
Explicit port      →  tcp:10.0.0.12,52143     (skip SQL Browser)
```

## 2. Data files and log files

![MDF and NDF data files and the LDF log file inside a database](image:1)

| File | Extension | What it stores | Notes |
|---|---|---|---|
| **Primary data file** | `.mdf` | Startup info, system catalogs and data pages | Exactly one per database; first file in `PRIMARY` filegroup |
| **Secondary data file** | `.ndf` | More data pages | Optional; can live in another filegroup or on another disk |
| **Transaction log** | `.ldf` | Sequential log records of every change | At least one per database; **not** part of a filegroup |

Definitions that matter:

- **Page:** the smallest unit of SQL Server I/O — **8 KB**. A table's rows live on pages.
- **Extent:** **8 pages = 64 KB**. Space is allocated to tables in extents.
- **Filegroup:** a logical container for data files. `PRIMARY` holds the MDF; you can add user filegroups for placement or partial backup.
- **Max data files per database:** 32,767. Log files are managed as one logical logstream.

`.mdf`, `.ndf` and `.ldf` are **naming conventions**, not technical requirements — SQL Server accepts any extension, but every tool expects these.

### Why the log exists: write-ahead logging

![WAL write path from UPDATE to buffer cache to data file and log file](image:2)

1. `UPDATE` changes an 8 KB page in the **buffer cache** (memory) and marks it dirty.
2. The change is also written as a **log record** to the log buffer.
3. At `COMMIT`, SQL Server **flushes the log** to the `.ldf` on disk.
4. The dirty page is written to the `.mdf`/`.ndf` **later** by a checkpoint or lazy writer.

That ordering is **Write-Ahead Logging (WAL)**: the log record reaches disk before the data page. After a crash, recovery replays committed records and undoes uncommitted ones.

> **Key term: checkpoint.** A background operation that writes dirty pages from memory to the data files and records how far the log has been applied. It keeps recovery fast.

| Concern | Data file (.mdf/.ndf) | Log file (.ldf) |
|---|---|---|
| Access pattern | Random, 8 KB pages | Sequential records |
| Grows in | Extents | Virtual log files (VLFs) |
| Can be backed up alone? | With full/differential backup | Yes — log backup (full recovery model) |
| Survives crash for committed data? | Not immediately (pages lag behind) | Yes — flushed at commit |
| Shrink? | Rare, after big deletes | Rare, only after log backup; never a fix for growth |

**Practical example:** A single `UPDATE Orders SET Total = 300 WHERE OrderID = 1001` changes one page in memory. The log record is ~hundreds of bytes and is flushed at commit; the page is written later. If power fails right after commit, the log is on disk and the change survives.

## 3. System databases and user databases

| Group | Databases | Created by |
|---|---|---|
| **System** | `master`, `model`, `msdb`, `tempdb`, `Resource` (hidden) | SQL Server setup |
| **User** | Anything you create, e.g. `ShopDB`, `HRDB` | You (`CREATE DATABASE`) |

Every instance has all five system databases (and the hidden Resource database). User databases are optional and many. Part 3 covers each system database in detail.

## 4. Editions and licensing

![Express, Standard and Enterprise scale limits in SQL Server 2025](image:3)

| Edition (SQL Server 2025) | Who it is for | Key limits / notes |
|---|---|---|
| **Express** | Learning, small desktop or server apps | Free; **50 GB per database**, 1 socket / 4 cores, ~1.41 GB buffer pool; no Agent, no TDE, no log shipping |
| **Standard** | Growing production workloads | 524 PB per database, 4 sockets / 32 cores, 256 GB buffer pool; basic availability groups (2 replicas, 1 database) |
| **Enterprise** | Mission-critical scale and HA | OS maximum compute and memory; full Always On, online index rebuild, partitioning features, resource governor |
| **Enterprise / Standard Developer** | Development and test | Full feature set of the matching edition, **not licensed for production** |
| **Evaluation** | 180-day trial | Enterprise features for evaluation only |
| **Azure SQL** (Database / Managed Instance) | Managed cloud | Same engine, PaaS billing and limits; not an on-prem edition |

**Licensing in one line:**

- **Server + CAL:** license the server, then buy a CAL per user or device (Standard and Enterprise; less common for new agreements).
- **Per-core:** license every core of the server (the common cloud/virtualised model). Enterprise is per-core.
- **Free:** Express and Developer cost nothing but have usage limits (Express) or scope limits (Developer = dev/test only).

> **Trap:** Feature availability changes by edition **and** version. In SQL Server 2025, Express now supports columnstore, in-memory OLTP, partitioning and compression; in 2022 many of those were also in Standard SP1+. Always check the "Editions and supported features" page for the exact version you are asked about.

## 5. Versions and compatibility levels

![Timeline of SQL Server versions and their compatibility levels](image:4)

| SQL Server | Engine version | Default compatibility level |
|---|---|---|
| 2016 | 13.x | 130 |
| 2017 | 14.x | 140 |
| 2019 | 15.x | 150 |
| 2022 | 16.x | 160 |
| **2025** | **17.x** | **170** |

- **Engine version** = the installed product (`SERVERPROPERTY('ProductVersion')`, `@@VERSION`).
- **Compatibility level** = a **per-database** switch (130–170) that controls T-SQL behaviour and optimizer features (for example the cardinality estimator, scalar UDF inlining, PSP optimization, regex functions in 170).
- Setting it: `ALTER DATABASE ShopDB SET COMPATIBILITY_LEVEL = 170;`
- Reading it: `SELECT name, compatibility_level FROM sys.databases;`
- A new database inherits the level of `model`. A restored/attached database keeps its own level if still supported.
- Changing the level clears the plan cache for that database and recompiles its procedures.

```sql
SELECT @@VERSION;                                  -- full banner
SELECT SERVERPROPERTY('ProductVersion') AS ver,
       SERVERPROPERTY('Edition')        AS edition,
       SERVERPROPERTY('ProductLevel')   AS level;  -- RTM / CU / SP
SELECT name, compatibility_level FROM sys.databases;
```

**Why we need compatibility levels:** you can upgrade the engine (and keep security patches) while keeping one database on its old optimizer behaviour until regressions are tested. Upgrade it deliberately, then test with Query Store (Module 8).

**Alternatives:** Azure SQL Database always runs the newest engine bits but still exposes compatibility levels; Azure SQL Managed Instance offers update policies (SQL Server 2022 or 2025).

## 6. Interview corner

**1. What is the difference between an instance and a database?**

**Answer:** An instance is a running engine (service, memory, ports, logins). A database is a container of data and objects hosted by an instance. One instance hosts many databases; a machine can host several instances.

**2. How do you connect to a named instance?**

**Answer:** `SERVER\INSTANCENAME`. SQL Server Browser (UDP 1434) resolves the instance's dynamic port, or you can connect with `tcp:SERVER,PORT` after fixing the port.

**3. What are MDF, NDF and LDF?**

**Answer:** `.mdf` is the primary data file (one per database), `.ndf` are secondary data files, and `.ldf` is the transaction log (at least one). Data files live in filegroups; the log does not.

**4. Why is the transaction log needed if the data file has the data?**

**Answer:** Write-ahead logging guarantees durability and atomicity. Changes are logged and flushed at commit before the data pages are written, so a crash can replay committed work and undo uncommitted work.

**5. What is a checkpoint?**

**Answer:** It writes dirty pages from memory to the data files and advances the log's recovery point, keeping crash recovery short.

**6. What is the difference between the SQL Server version and the compatibility level?**

**Answer:** Version is the installed engine (2025 = 17.x). Compatibility level is a per-database setting (e.g. 160 or 170) that controls T-SQL and optimizer behaviour for that database.

**7. How do you find the version and edition from T-SQL?**

**Answer:** `SELECT @@VERSION`, or `SERVERPROPERTY('ProductVersion')`, `SERVERPROPERTY('Edition')`, `SERVERPROPERTY('ProductLevel')`.

**8. Which edition would you pick for a small free production app?**

**Answer:** Express if it fits the limits (50 GB per database, 4 cores, no Agent), otherwise Standard. Developer is free but only for development and test.

## 7. Rapid recall

| Checklist item | Answer in one breath |
|---|---|
| Instance | One running engine with its own service, databases, memory and listener |
| Default vs named instance | `MSSQLSERVER` on 1433 vs `NAME` on a dynamic/fixed port via SQL Browser UDP 1434 |
| System vs user databases | Five system DBs created by setup vs databases created by you |
| MDF / NDF / LDF | Primary data / secondary data / transaction log |
| Data vs log file | Random 8 KB pages in filegroups vs sequential log records, not in a filegroup |
| WAL | Log record flushed at commit before the data page is written |
| Editions | Express (free, 50 GB) → Standard (256 GB buffer, basic AG) → Enterprise (OS max, full HA) |
| Licensing | Server+CAL or per-core; Developer is free but dev/test only |
| Versions & compat levels | 2016→130, 2017→140, 2019→150, 2022→160, 2025→170; per-database switch |

**Next up:** System databases — what `master`, `model`, `msdb`, `tempdb` and `Resource` hold, and what breaks when each one is lost.
