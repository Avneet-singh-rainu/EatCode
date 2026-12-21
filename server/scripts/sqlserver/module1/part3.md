# System Databases Deep Dive

**Module 1 · Part 3 of 4** · Next: Tools, Services, Authentication & Connectivity

**Level:** Essential + Advanced · **Stack:** SQL Server 2025 (17.x) · **Read after:** Instances, Files, Editions & Versions

**In one line:** Five system databases keep SQL Server alive: `master` knows the server, `model` is the template, `msdb` runs Agent and history, `tempdb` is shared scratch space, and `Resource` holds hidden system objects.

## Learning goal

Name the five system databases, state what each stores, say what happens if each is lost, and explain how `tempdb` and `model` are recreated and configured.

## 1. The map

![Five system databases and their responsibilities](image:0)

| Database | One-line job | Recovery model | Back it up? |
|---|---|---|---|
| **master** | Server-level metadata: logins, databases and their files, endpoints, linked servers, server configuration | Simple | **Yes** — after any change |
| **model** | Template copied for every new database (and for `tempdb` at each start) | Simple (default) | Once, after you tune it |
| **msdb** | SQL Server Agent jobs, schedules, alerts, backup/restore history, mail, log shipping | Simple | **Yes** — regularly |
| **tempdb** | Shared scratch space: temp tables, sorts, version store, cursors | Simple | **Never** — rebuilt at start |
| **Resource** | Hidden, read-only database of system objects | — | No — managed by setup/upgrade |

> **Key term: system database.** A database created by SQL Server setup that the engine itself needs. You do not drop or detach them (except `tempdb`, which the engine recreates).

## 2. master — the server's brain

**What it holds:**

- The list of databases and the physical files (`.mdf`, `.ndf`, `.ldf`) and options for each
- **Logins** and their passwords (server-level principals), server roles, credentials
- Linked servers, remote servers, endpoints
- Server configuration, startup options, resource governor configuration
- System catalog views used at startup

**What happens if it is lost or corrupt:** the instance may not start at all, or starts without knowing its databases and logins. You rebuild it with `setup.exe /ACTION=REBUILDCATALOG` (or `/m`), then restore `master` from backup and re-attach/recover user databases.

**Rules:**

- Do **not** create user objects in `master`.
- Back up `master` after creating databases, logins or changing server configuration.
- `master` uses the simple recovery model and has no transaction log backups.

```sql
USE master;
GO
SELECT name, physical_name, state_desc FROM sys.master_files;
SELECT name, type_desc, is_disabled FROM sys.server_principals WHERE type IN ('S','U','G');
```

> **Interview:** "Which system database must you restore first?" → `master`. The instance needs it to know the other databases exist.

## 3. model — the template

![model as a template for new databases and how its defaults propagate](image:3)

**What it holds:** the defaults copied into every newly created database:

- Database size, file growth, file placement (number of files)
- Recovery model, compatibility level, database options (e.g. `READ_COMMITTED_SNAPSHOT`)
- Any objects you add — so keep it clean

**What happens if it is corrupt or wrong:** every new database inherits the wrong defaults (for example autogrow with tiny increments), and `tempdb` is rebuilt from it at each start.

> **Trap:** Putting user tables or a small autogrow file size in `model` leaks into **every** future database. Pre-size `model` only on purpose, then back it up.

## 4. msdb — Agent and history

**What it holds:**

- SQL Server Agent: jobs, job steps, schedules, operators, alerts, proxies
- Backup and restore history (`backupset`, `restorehistory`)
- Maintenance plans, log shipping configuration, Database Mail
- Policy-based management, legacy SSIS package storage

**What happens if it is lost or corrupt:** backups can still be restored if you have files, but you lose job definitions, schedules, mail setup and history. You rebuild it with `/ACTION=REBUILDCATALOG` and restore from backup.

| Table (examples) | Content |
|---|---|
| `msdb.dbo.sysjobs` | Agent job definitions |
| `msdb.dbo.sysschedules` | Job schedules |
| `msdb.dbo.backupset` | Every backup taken |
| `msdb.dbo.restorehistory` | Every restore performed |

## 5. tempdb — the shared scratch space

![tempdb lifecycle from instance start through workload to restart](image:2)

**Recreated on every start** from `model`, and cleared on restart. There is only **one `tempdb` per instance**, shared by every database and session.

**What uses it:**

| Use | Example |
|---|---|
| User temp tables | `CREATE TABLE #temp (...)`; global `##temp` |
| Table variables | `DECLARE @t TABLE (...)` |
| Internal worktables | `SORT`, hash joins, hash aggregates, spools |
| Version store | RCSI / snapshot isolation, triggers, online index rebuild, MARS |
| Cursors and DBCC | Server-side cursors, consistency checks |
| Other | Service Broker queues, XML, LOB intermediates |

**What happens if it is full:** queries that need disk space for sorting or versioning fail; versions may be marked failed. Find the consumer with `sys.dm_db_file_space_usage` / `sys.dm_db_session_space_usage`.

**Configuration rules of thumb** (Module 9 covers internals):

- Pre-size all `tempdb` data files equally (avoid autogrow storms).
- Add one data file per CPU core up to 8, then grow in multiples of 4 if you still see allocation contention.
- Set the same size and growth for every `tempdb` data file (SQL Server 2016+ grows all files together).
- Place it on fast storage if possible; enable trace flags only with a reason (TF 1117/1118 are pre-2016 fixes; newer versions have equivalent behaviour).
- Never shrink `tempdb` in production for fun.

```sql
SELECT file_id, name, size * 8 / 1024 AS size_mb, growth, is_percent_growth
FROM tempdb.sys.database_files;
```

## 6. Resource — the hidden database

- Stores **system objects** (the `sys` schema objects you see in every database) and is **read-only**.
- Usually **hidden**: shows in `sys.databases` with `database_id = 32767`, and `mssqlsystemresource.mdf` lives in the instance's `Binn` folder with a matching `.ldf`.
- Never move, edit or attach it. Patching SQL Server updates Resource automatically — that is the main reason it exists: easier, faster servicing.
- It is not listed in SSMS Object Explorer by default.

`SELECT * FROM sys.databases;` → look for `name = 'Resource'`, `database_id = 32767`. Do not try `USE Resource`.

## 7. What breaks when one is lost

![Table showing what each system database holds, what breaks and what you should back up](image:1)

| If lost… | Symptom | Recovery |
|---|---|---|
| `master` | Instance fails to start or starts with missing logins/databases | Rebuild with setup `/ACTION=REBUILDCATALOG`, restore `master`, then recover user DBs |
| `model` | New databases have wrong defaults | Restore `model` from backup; recreate from a known-good copy if no backup |
| `msdb` | Agent jobs and backup history gone | Rebuild with setup, restore `msdb` |
| `tempdb` | Instance restarts; rebuilt from `model` | Nothing to restore — fix the cause |
| `Resource` | Should never happen (managed by setup) | Repair/upgrade the instance |

> **Interview:** "You lose msdb. Can you restore backups?" → Yes, if the backup files and `master` are intact. You lose the *history* and *jobs*, not the backup files themselves.

## 8. Interview corner

**1. Name the system databases and one responsibility of each.**

**Answer:** `master` (logins, databases, config), `model` (template), `msdb` (Agent, history, mail), `tempdb` (scratch space), `Resource` (hidden system objects).

**2. Which system database is recreated on every start?**

**Answer:** `tempdb`, copied from `model` at every instance start. No backups.

**3. Where would you look for a list of all databases and their files?**

**Answer:** `master` — `sys.databases` and `sys.master_files`.

**4. What is stored in msdb?**

**Answer:** Agent jobs, schedules, alerts, operators, backup/restore history, maintenance plans, log shipping, Database Mail, policy-based management.

**5. Can you create user tables in model?**

**Answer:** Technically yes — and they get copied into every new database. Do not; it is a template, not a workspace.

**6. What is the Resource database and why is it hidden?**

**Answer:** A read-only system database of system objects with `database_id = 32767`, updated by setup/patching for faster servicing. You never modify or move it.

**7. How many tempdb databases exist per instance?**

**Answer:** One, shared by all databases and sessions.

## 9. Rapid recall

| Database | In one breath |
|---|---|
| master | Server metadata: logins, databases, files, config; back it up |
| model | Template for new databases and tempdb; keep it clean |
| msdb | Agent jobs, schedules, backup history, mail; back it up |
| tempdb | Shared scratch space, recreated on start, never backed up |
| Resource | Hidden read-only system objects, managed by setup |
| Purposes | Know what each holds, what breaks, and what you back up |
