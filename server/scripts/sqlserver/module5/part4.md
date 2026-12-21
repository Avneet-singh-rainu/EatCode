# Triggers: DML, DDL, LOGON & Multi-Row Patterns

**Module 5 · Part 4 of 7** · Next: Temporary & Intermediate Objects: #temp, ##temp, Table Variables, TVPs & CTEs

**Level:** Essential → Advanced · **Stack:** SQL Server, T-SQL · **Read after:** Part 3

**In one line:** A trigger is a special stored procedure that fires automatically in response to a DML, DDL or LOGON event — it runs once per statement and must always treat `INSERTED` and `DELETED` as sets.

## Learning goal

Explain what triggers are, write DML, DDL and LOGON triggers, distinguish `AFTER` and `INSTEAD OF`, use the `INSERTED` and `DELETED` logical tables, handle multi-row statements, control nested / recursive triggers and execution order, and recognise performance traps and anti-patterns.

## 1. What is a trigger? DML triggers

![DML triggers: AFTER vs INSTEAD OF + INSERTED and DELETED](image:0)

- A **DML trigger** fires on `INSERT`, `UPDATE` or `DELETE` against a table or view.
- **`AFTER` (or `FOR`) trigger** runs after the statement's rows are changed and after constraint checks. Use it for audit logs, change history and validation that cannot be a constraint.
- **`INSTEAD OF` trigger** replaces the original DML statement entirely — you write the real `INSERT` / `UPDATE` / `DELETE` yourself. Used mainly on **views** to make them updatable.
- **`INSERTED`** holds the new rows (`INSERT`, `UPDATE`); **`DELETED`** holds the old rows (`UPDATE`, `DELETE`). `INSERT` → only `INSERTED`; `DELETE` → only `DELETED`; `UPDATE` → both.
- Triggers fire **once per statement**, not once per row — one `UPDATE` touching 1000 rows fires the trigger once and `INSERTED` contains 1000 rows.

```sql
CREATE OR ALTER TRIGGER dbo.trg_Orders_Audit ON dbo.Orders
AFTER INSERT, UPDATE, DELETE AS
BEGIN
  SET NOCOUNT ON;
  INSERT INTO dbo.OrderAudit (OrderID, Action, ChangedAt)
  SELECT OrderID, 'U', SYSUTCDATETIME() FROM INSERTED;   -- also handle DELETED
END;
```

## 2. DDL triggers and LOGON triggers

![DML, DDL and LOGON triggers — scope and events](image:1)

| Trigger type | Scope | Events | Typical use |
|---|---|---|---|
| **DML trigger** | Table or view | `INSERT`, `UPDATE`, `DELETE` | Audit, guard rules, cascading logic |
| **DDL trigger** | Database or server | `CREATE_TABLE`, `ALTER_TABLE`, `DROP_TABLE`, `CREATE_PROCEDURE`, … | Audit or block schema changes |
| **LOGON trigger** | Server only | `LOGON` | Restrict logins to business hours / IP ranges, audit logins |

```sql
-- Database-scoped DDL trigger: block new tables
CREATE OR ALTER TRIGGER trg_NoCreateTable ON DATABASE
FOR CREATE_TABLE AS
BEGIN
  ROLLBACK;   -- undo the DDL; inspect EVENTDATA() for EventType / ObjectName / TSQLCommand
END;

-- Server-scoped LOGON trigger
CREATE TRIGGER trg_LogonHours ON ALL SERVER WITH EXECUTE AS 'sa'
FOR LOGON AS
BEGIN
  IF DATEPART(hour, GETDATE()) NOT BETWEEN 8 AND 19 ROLLBACK;
END;
```

- **DDL triggers** can `ROLLBACK` the DDL event and inspect `EVENTDATA()` XML to see what was attempted.
- **LOGON triggers** need server-level permissions (`ALTER ANY LOGIN`) and fire for every login — keep them tiny and safe.

## 3. Multi-row trigger handling

![Multi-row triggers and set-based audit logging](image:2)

- **The classic bug:** `SELECT @id = OrderID FROM INSERTED;` — it silently picks one row and breaks on multi-row updates (or zero rows). Never assume one row.
- **Set-based rule:** join `INSERTED` to `DELETED` on the primary key and process **all affected rows** in one statement.
- A guard trigger can reject the whole statement: `IF EXISTS (SELECT 1 FROM INSERTED i JOIN DELETED d ON d.OrderID = i.OrderID WHERE i.Total < d.Total) THROW 50002, 'Total cannot decrease.', 1;`
- A logging trigger should insert **all** rows in one set-based `INSERT ... SELECT ... FROM INSERTED` (plus `DELETED` for deletes).
- Inside an `AFTER` trigger the statement's transaction is still open — `ROLLBACK` in the trigger rolls back the entire statement / transaction and continues the batch, so `THROW` is cleaner for validation errors.

```sql
IF EXISTS (SELECT 1 FROM INSERTED i JOIN DELETED d ON d.OrderID = i.OrderID
           WHERE i.Total < d.Total)
  THROW 50002, 'Total cannot decrease.', 1;
```

## 4. Nested triggers, recursion, order, performance & alternatives

![Trigger order, nesting, recursion, performance and alternatives](image:3)

| Control | How it works |
|---|---|
| **Execution order** | `sp_settriggerorder` sets First / Last for one trigger per table and event; others run in undefined order — never rely on it |
| **Nested triggers** | Trigger runs DML that fires another trigger; controlled by server option `nested triggers` (on by default) |
| **Recursive triggers** | A trigger updates its own table → fires itself again; direct recursion needs `RECURSIVE_TRIGGERS ON` (OFF by default) |
| **Inspect depth** | `TRIGGER_NESTLEVEL()` returns the current nesting level |
| **Disable** | `DISABLE TRIGGER trg ON dbo.Table;` / `ENABLE TRIGGER ...` — useful for controlled bulk loads |

- **Trigger vs stored procedure:** a trigger is implicit — it fires automatically on DML, shares the statement's transaction and locks, and returns no result sets; a procedure is called explicitly with `EXEC`, takes parameters and returns result sets. Use a constraint when a constraint can enforce the rule.
- **Performance:** triggers execute inside the same transaction and add overhead to every write; keep them set-based and tiny, no cursors or heavy queries, and no `SELECT` result sets back to the app.
- **Anti-patterns:** cursors inside triggers, hidden business logic in triggers, chains of triggers calling triggers, heavy work holding locks, relying on trigger order, assuming single-row inserts, or using triggers for things a `CHECK` / `UNIQUE` / FK constraint can do.

> **Interview:** "Why do triggers break when an UPDATE affects multiple rows?" → Because the trigger fires once per statement, so `SELECT @id = ... FROM INSERTED` loses rows; the trigger must treat `INSERTED` / `DELETED` as sets.

## Quick interview round

| Question | One-line answer |
|---|---|
| What is a trigger? | A special stored procedure that fires automatically on a DML, DDL or LOGON event. |
| `AFTER` vs `INSTEAD OF`? | `AFTER` runs after the DML and constraints; `INSTEAD OF` replaces the DML (often on views). |
| What is in `INSERTED` / `DELETED`? | New rows / old rows; on `UPDATE` both exist. |
| How often does a DML trigger fire? | Once per statement, not once per row. |
| Difference between DDL and LOGON triggers? | DDL triggers watch database / server schema events; LOGON triggers watch server logins. |
| Are nested triggers on by default? | Yes; recursive triggers are OFF by default. |
| How do you control trigger order? | `sp_settriggerorder` (First / Last); still don't rely on order between others. |
| Best alternative to a trigger? | Constraints (`CHECK`, `UNIQUE`, FK) or an explicitly called procedure. |
