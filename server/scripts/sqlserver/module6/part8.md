# Distributed Transactions: MSDTC, Two-Phase Commit & Coordination

**Module 6 · Part 8 of 8** · Next: Module 7 (checklist continues in the SQL Server track)

**Level:** Intermediate → Advanced · **Stack:** SQL Server, T-SQL · **Read after:** Row Versioning (Module 6, Part 7)

**In one line:** A local transaction has one resource manager and one commit; a distributed transaction spans multiple resource managers and needs a coordinator (MSDTC) driving two-phase commit so everyone commits or everyone rolls back.

## Learning goal

Distinguish local and distributed transactions, explain transaction coordination and the role of the Microsoft Distributed Transaction Coordinator (MSDTC), describe two-phase commit and its failure modes, and list cross-database transaction considerations.

## 1. Local vs distributed transactions

![Local vs distributed transactions and cross-database considerations](image:0)

| Aspect | Local transaction | Distributed transaction |
|---|---|---|
| Resource managers (RMs) | One | Two or more (different instances / databases / systems) |
| Coordinator | None needed — the single RM handles commit/rollback | A transaction manager/coordinator (MSDTC) |
| Scope | One database, or multiple databases on the **same SQL Server instance** | Multiple instances, linked servers, message queues, other RMs |
| Protocol | Normal transaction + commit | Prepare/vote, then commit (two-phase commit) |
| Cost | Fast, simple | Extra network round trips, prepared locks, failure modes |

**Cross-database transactions — the key distinction:**

- **Same SQL Server instance, multiple databases:** still a **local transaction**. One instance is one resource manager; `BEGIN TRAN; UPDATE db1…; UPDATE db2…; COMMIT;` works with one atomic commit and rollback covers both databases. **No MSDTC required.**
- **Different instances or different systems:** multiple resource managers → needs **MSDTC**. For example, updating a local table and a table through a linked server to another SQL Server instance.

```sql
-- Same instance across two databases → still a local transaction
BEGIN TRANSACTION;
  UPDATE SalesDB.dbo.Accounts  SET Balance -= 100 WHERE AccountID = 1;
  UPDATE BillingDB.dbo.Accounts SET Balance += 100 WHERE AccountID = 2;
COMMIT TRANSACTION;    -- single resource manager; rollback covers both DBs
```

## 2. MSDTC and transaction coordination

![MSDTC and transaction coordination across resource managers](image:1)

- **MSDTC (Microsoft Distributed Transaction Coordinator)** is the Windows transaction manager that coordinates distributed transactions. SQL Server instances act as **resource managers (RMs)** that **enlist** in the transaction.
- **Starting a DTC transaction from SQL Server:** `BEGIN DISTRIBUTED TRANSACTION;` explicitly starts a transaction coordinated by MSDTC. Calls to remote procedures / linked servers inside a local transaction can be **promoted** to a DTC transaction depending on the **remote proc transaction promotion** settings.
- **Application-level coordination:** .NET `TransactionScope` / `System.Transactions`, or other transaction managers, can also coordinate SQL Server connections — each connection enlists as an RM.
- **How MSDTC coordinates:** it assigns a transaction ID, drives prepare/commit across RMs, keeps a durable log of the decision, and handles recovery for in-doubt transactions.

**Operational checklist when using MSDTC:**

- The **MSDTC service** must be running on the coordinator and on every machine hosting a participating RM.
- **Network / firewall** rules must allow MSDTC/RPC traffic between hosts.
- **Linked server** security and RPC settings must be configured correctly.
- **Monitor** MSDTC logs and look for long-running or **in-doubt** transactions.
- **Cloud platforms differ:** for example, Azure SQL Database does not provide the same MSDTC-style distributed transaction support as SQL Server on-prem/VM; verify current platform support before designing around DTC.

```sql
-- Explicit DTC transaction across two SQL Server instances
BEGIN DISTRIBUTED TRANSACTION;
  UPDATE SalesDB.dbo.Accounts
     SET Balance -= 100
   WHERE AccountID = 1;                                   -- local instance

  UPDATE [LINKED_SRV].Sales.dbo.Accounts
     SET Balance += 100
   WHERE AccountID = 2;                                   -- remote instance

COMMIT TRANSACTION;   -- MSDTC coordinates prepare + commit on both RMs
```

**Cross-database considerations:**

- Keep transactions **short** — prepared locks are held until phase 2 finishes.
- Avoid **user think time**, external API calls and long-running queries inside a distributed transaction.
- Prefer redesigning into smaller, independent local transactions (outbox / saga / idempotent steps) when you don’t truly need cross-system atomicity.
- Watch for **unexpected promotion**: a local transaction that calls a linked server procedure can silently become a distributed transaction when promotion is enabled.
- Permissions matter: the linked-server login needs access to the remote objects; use least privilege.

## 3. Two-phase commit

![Two-phase commit: prepare, then commit; failure modes and costs](image:2)

Two-phase commit (2PC) makes sure **every RM agrees before any RM commits**.

| Phase | What happens |
|---|---|
| **Phase 1 — Prepare (vote)** | Coordinator sends **PREPARE** to every RM. Each RM writes prepare records to its log, holds its locks, and replies **READY** (or **NO/ERROR**). If any RM cannot prepare, the coordinator aborts the whole transaction. |
| **Phase 2 — Commit / Abort** | If **all** RMs voted READY, the coordinator logs the **COMMIT** decision and sends **COMMIT** to every RM; each RM commits its local transaction and acknowledges. If any voted NO or failed, the coordinator sends **ROLLBACK** instead. |

**Why two phases?** One RM cannot commit alone — another RM might still fail at commit time. Preparing first guarantees that once the coordinator decides to commit, every RM can honour that decision.

**Failure modes and costs:**

- **Coordinator crash after prepare:** RMs that voted READY are **in-doubt** — they hold locks and wait; when MSDTC recovers it reads its log and tells them commit or abort.
- **RM crash:** on recovery it reads its own prepared log and asks the coordinator for the decision.
- **Network partition:** participants wait / block until communication is restored and the transaction is resolved.
- **Blocking:** a prepared RM keeps its locks until phase 2 finishes, so other transactions on that data wait.
- **Latency:** extra round trips and log flushes for every distributed write; availability depends on the coordinator and network.

> **Interview:** "Why is two-phase commit needed?" → Without prepare, the first RM could commit while a second RM later fails, leaving data inconsistent across systems. Prepare ensures every RM has durably recorded what it needs and voted; only then does the coordinator log and broadcast the commit/abort decision.

## Quick interview round

| Question | One-line answer |
|---|---|
| What is a local transaction? | A transaction with a single resource manager — one database, or multiple databases on the same SQL Server instance. |
| When is a distributed transaction needed? | When the transaction spans multiple resource managers (different instances, linked servers, other systems). |
| Does updating two databases on the same SQL Server instance need MSDTC? | No — it is still a local transaction (one resource manager). |
| What is MSDTC? | Microsoft Distributed Transaction Coordinator — the Windows transaction manager that coordinates distributed transactions. |
| How do you start a DTC transaction in T-SQL? | `BEGIN DISTRIBUTED TRANSACTION;` (or a remote call inside a local transaction can promote it). |
| What are the phases of 2PC? | Phase 1 prepare/vote; Phase 2 commit/abort based on the coordinator’s durable decision. |
| What is an in-doubt transaction? | A prepared transaction whose RM has not yet received the coordinator’s final commit/abort decision. |
| Why avoid distributed transactions? | They add latency, hold locks through prepare, and introduce coordinator/network failure modes; prefer independent local transactions when possible. |
| What is transaction promotion? | A local transaction becoming a DTC transaction when it calls a remote resource, depending on `remote proc transaction promotion` settings. |
