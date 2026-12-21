# Tools, Services, Authentication & Connectivity

**Module 1 · Part 4 of 4** · Next: Module 2 — SQL and T-SQL Fundamentals

**Level:** Essential · **Stack:** SSMS 22, SQL Server Configuration Manager, T-SQL · **Read after:** System Databases Deep Dive

**In one line:** SSMS and `sqlcmd` run queries, Configuration Manager runs services and protocols, and every connection picks an authentication mode, a port and a connection string.

## Learning goal

Pick the right tool for a task, name the main SQL Server services and service accounts, compare Windows, SQL and Mixed Mode authentication, trace how a client reaches an instance over TCP/IP, and read a connection string.

## 1. Tools

![The main SQL Server tools around an instance](image:0)

| Tool | Runs on | Use it for |
|---|---|---|
| **SQL Server Management Studio (SSMS)** | Windows | Query editor, Object Explorer, execution plans, Activity Monitor, Agent jobs, import/export, restore wizards. **SSMS 22** is the current release |
| **VS Code + MSSQL extension** | Windows, macOS, Linux | Cross-platform querying, notebooks, scripts |
| **sqlcmd** | CLI, any OS | Scripts, CI/CD, automation; supports `-v` variables and `:setvar` |
| **bcp** | CLI | Fast bulk import/export with a format file |
| **Configuration Manager** | Windows | Start/stop services, enable protocols, set fixed ports, aliases, startup parameters |
| **SQL Server Profiler / Extended Events** | Windows / SSMS | Trace queries, waits, deadlocks (Extended Events is the modern choice) |
| **Database Engine Tuning Advisor** | Windows | Suggest indexes/statistics from a workload (use with care) |

```powershell
# Connect with sqlcmd using Windows auth
sqlcmd -S localhost\SQLEXPRESS -E -d ShopDB -Q "SELECT @@VERSION"

# Connect with a SQL login and run a script file
sqlcmd -S tcp:10.0.0.12,1433 -U app -P "$env:SQL_PASSWORD" -d ShopDB -i .\schema.sql
```

> **Trap:** SSMS and `sqlcmd` are not the server. They are clients that send TDS over a protocol. If the protocol, port, firewall or auth is wrong, the tool fails even when SQL Server is healthy.

## 2. Services and service accounts

![SQL Server services and their roles](image:1)

| Service | Instance name | Role |
|---|---|---|
| SQL Server | `MSSQLSERVER` or `MSSQL$NAME` | The Database Engine |
| SQL Server Agent | `SQLAgent$NAME` | Jobs, schedules, alerts, maintenance (not on Express) |
| SQL Server Browser | `SQLBrowser` | Resolves named instances and dynamic ports on **UDP 1434** |
| Full-text filter daemon | `MSSQLFDLauncher$NAME` | Word breaking for full-text search |
| SSIS / SSRS | `MsDtsServer`, report server | ETL packages and reports (separate installs) |
| PolyBase / ML services | `PolyBase`, `SQLTELEMETRY` | External data, Python/R execution |

**Service accounts** (set per service in Configuration Manager):

| Account type | Example | When to use |
|---|---|---|
| **Virtual account** (default for new installs) | `NT Service\MSSQLSERVER` | Least privilege on the local machine; no password to manage |
| **Managed service account / gMSA** | `DOMAIN\gmsa-sql$` | Domain resources (file shares, backups, Kerberos) with automatic password rotation |
| **Domain account** | `DOMAIN\svc_sql` | Needs domain access; you manage the password |
| **Built-in** | `LocalSystem`, `NetworkService`, `LocalService` | Avoid for the engine; LocalSystem has excessive local rights |

- Each service gets its own account. Separate the Engine account from the Agent account where policy requires it.
- Grant the engine account only the rights it needs: "Perform volume maintenance tasks" (instant file initialisation), "Log on as a service", and access to its data folders.
- Windows Authentication to remote resources (backup share, linked server) needs the account to be a domain identity or gMSA.

> **Interview:** "Why prefer a managed service account or virtual account over LocalSystem?" → Least privilege, no stored password, automatic password management, and it is a domain identity if needed.

## 3. Authentication modes

![Decision tree for Windows, SQL login and Mixed Mode authentication](image:2)

| Mode | Who proves identity | Credentials | Typical use |
|---|---|---|---|
| **Windows Authentication** | Active Directory / Windows | Kerberos or NTLM ticket — no password in the app | Domain users and services, best default in a Windows domain |
| **SQL Server Authentication** | SQL Server itself | Login + password hash stored in `master` | Non-domain clients, Linux apps, legacy vendor tools |
| **Mixed Mode** | Both | Either of the above | You need SQL logins *and* Windows users on the same instance |
| **Contained database users** | The database | Password at database level, no server login | Easier database migration without server logins |
| **Microsoft Entra ID** | Entra | Token / password / managed identity | Azure SQL, SQL Server 2022+ linked to Azure Arc |

Important details:

- Windows Authentication is the safer default: no password in the connection string, central account lifecycle, Kerberos delegation.
- **Mixed Mode** is a server property (`LoginMode = 2`). Changing it needs a restart of the engine (or `ALTER LOGIN` / registry change then restart). The `sa` login is the built-in SQL admin — disable it or give it a strong unique password.
- SQL Server Authentication sends a password hash during login over the TDS login packet; without TLS the rest of the session is not encrypted. Use `Encrypt=True` (modern clients) with a trusted certificate.
- **Contained users:** `CREATE USER app WITH PASSWORD = '...'` inside a partially contained database (`CONTAINMENT = PARTIAL`).
- SQL logins can be disabled or locked by password policy; Windows accounts use domain policies.

```sql
-- Enforce Mixed Mode (instance property; requires restart to take effect)
EXEC xp_instance_regwrite
  N'HKEY_LOCAL_MACHINE', N'Software\Microsoft\MSSQLServer\MSSQLServer',
  N'LoginMode', REG_DWORD, 2;

-- Check logins and their types
SELECT name, type_desc, is_disabled FROM sys.server_principals
WHERE type IN ('S','U','G','R','T');
```

> **Trap:** You cannot switch authentication mode from SSMS while connected with a SQL login unless that login has `ALTER ANY LOGIN` or is `sysadmin`. And the change only takes effect after the service restarts.

## 4. TCP/IP, ports and network connectivity

![Connection path from client through firewall and listener to database](image:3)

| Item | Default | Notes |
|---|---|---|
| **Port for default instance** | TCP **1433** | Usually enabled; firewall must allow it |
| **Named instance port** | Dynamic (chosen at start) | Resolved via SQL Server Browser **UDP 1434**, or fix a port in Configuration Manager |
| **Shared memory** | Enabled locally | Only for clients on the same machine; `localhost`, `.`, `(local)` |
| **Named pipes** | Enabled locally, SMB port 445 | Older Windows mechanism; avoid across firewall boundaries |
| **SQL Browser** | Started on demand / automatic | Needed only for named instance name lookup; not for fixed ports |
| **Azure SQL** | 1433 gateway, redirects 11000–11999 | Open the firewall on both ranges |

**Protocols are off for some installs:** Express and Developer commonly have **TCP/IP disabled** by default. Enable it in Configuration Manager → SQL Server Network Configuration → Protocols for `INSTANCE` → TCP/IP, then restart the service. Check the error log for "Server is listening on ...".

**Connection troubleshooting order:**

1. Is the service running? (`services.msc`, Configuration Manager, error log)
2. Is TCP/IP enabled for that instance?
3. Is the port fixed or dynamic? Check the error log "Server is listening on" line or `sys.dm_exec_connections`.
4. Is SQL Browser running and UDP 1434 reachable? (or use `tcp:server,port`)
5. Is Windows Firewall / network security group allowing the port?
6. Is the login valid and allowed at this host? (`sys.server_principals`, connection failures in error log)
7. Is encryption required and trusted? (certificate mismatch fails the handshake)

**Local vs remote connectivity:**

| | Local | Remote |
|---|---|---|
| Transport | Shared memory (fastest) | TCP/IP (or named pipes) |
| Name | `localhost`, `.`, `(local)` | DNS name or IP, `SERVER\INSTANCE`, `tcp:SERVER,PORT` |
| Firewall | Not involved | Must allow the port |
| Auth | Windows auth works immediately | Needs domain trust, SQL login or Entra |
| Encryption | Often off locally | Should be on |

## 5. Connection strings

![Anatomy of a SQL Server connection string](image:4)

```text
Server=localhost\SQLEXPRESS;Database=ShopDB;User Id=app;Password=***;Encrypt=True;TrustServerCertificate=True;
Server=10.0.0.12,1433;Database=ShopDB;Integrated Security=True;Encrypt=True;
Server=tcp:myserver.database.windows.net,1433;Database=ShopDB;User ID=app@myserver;Password=***;Encrypt=True;
```

| Part | Meaning | Tips |
|---|---|---|
| `Server` / `Data Source` | Host, optional `\instance` or `,port` | `tcp:` forces TCP; `localhost\SQLEXPRESS` uses Browser |
| `Database` / `Initial Catalog` | Default database for the session | User must be mapped there |
| `User Id` / `Password` | SQL login credentials | Keep out of source control; use env vars or a secret store |
| `Integrated Security=True` / `Trusted_Connection=Yes` | Windows/Kerberos authentication | No password in the string |
| `Encrypt=True` | Require TLS for the connection | Default in modern `Microsoft.Data.SqlClient` (4.0+) |
| `TrustServerCertificate=True` | Accept any server certificate | **Local dev only** — production must present a trusted cert |
| `Connection Timeout` | Seconds to wait for a login | Default 15–30 depending on driver |
| `Application Name` | Label in `sys.dm_exec_sessions` | Makes troubleshooting easier |
| `Pooling=True` + `Max Pool Size` | Reuse physical connections | Module 14 covers pools |
| `MultipleActiveResultSets=True` | Allow open readers while issuing another command | Only when the app needs it |

**Driver names:**

- .NET: `Microsoft.Data.SqlClient` (current) — `System.Data.SqlClient` is legacy
- Python: `pyodbc` with `ODBC Driver 18 for SQL Server` (or `SQLAlchemy` URL `mssql+pyodbc://...`)
- Node: `mssql` / `tedious`; Java: `mssql-jdbc`

> **Key term: TDS.** Tabular Data Stream — the application-layer protocol SQL Server uses. All clients speak it, wrapped in TLS when encryption is on.

**Security rules for connection strings:**

- Never hardcode passwords; read from environment variables, a secret manager or managed identity.
- Do not log full connection strings.
- Use least-privilege logins per application (Module 10), not `sa`.
- Use `Encrypt=True` with a valid certificate in production.
- Rotate passwords and remove unused logins.

## 6. Interview corner

**1. What is SSMS? Is it required to run SQL Server?**

**Answer:** SSMS is the Windows management and query tool. It is not required — `sqlcmd`, VS Code or an application driver can connect without it. The engine service is separate.

**2. What is SQL Server Configuration Manager used for?**

**Answer:** Managing services (start mode, account), network protocols and ports, client aliases, and startup parameters. Not for writing queries.

**3. Compare Windows Authentication and SQL Server Authentication.**

**Answer:** Windows auth uses Active Directory tickets (Kerberos/NTLM), no password in the app, central lifecycle. SQL auth uses a login and password stored in SQL Server, works for non-domain clients, requires secrets management and TLS.

**4. What is Mixed Mode authentication?**

**Answer:** An instance mode that allows both Windows logins and SQL logins. Set it when you need SQL logins (legacy apps, Linux clients). Changing the mode requires a restart.

**5. Which port does SQL Server use?**

**Answer:** TCP 1433 for a default instance. Named instances use a dynamic port by default, resolved through SQL Server Browser on UDP 1434; you can configure a fixed port.

**6. A remote client gets "server not found". What do you check?**

**Answer:** Service running, TCP/IP enabled on the instance, port fixed/dynamic and firewall open, SQL Browser UDP 1434 for named instance, then login and encryption. Check the SQL Server error log for the listening port.

**7. What is a connection string?**

**Answer:** A key-value string that tells the client driver how to connect: server/instance/port, database, credentials or Integrated Security, encryption and timeout options.

**8. Why is `TrustServerCertificate=True` a risk?**

**Answer:** It disables certificate validation, so any certificate is accepted — a man-in-the-middle risk. Use it only for local development; in production install a trusted certificate.

**9. What is a service account and why not use LocalSystem?**

**Answer:** The Windows account each SQL Server service runs under. LocalSystem has excessive local privileges; virtual accounts, gMSAs or domain accounts follow least privilege and are easier to audit.

## 7. Rapid recall

| Checklist item | Answer in one breath |
|---|---|
| SSMS | Windows query and management tool; not required by the engine |
| Configuration Manager | Services, protocols, ports, aliases, startup parameters |
| Services | Engine `MSSQLSERVER`/`MSSQL$NAME`, Agent, Browser, full-text daemon, SSIS/SSRS |
| Service accounts | Virtual account, gMSA, domain account; least privilege, not LocalSystem |
| Windows Authentication | Kerberos/NTLM, no password in app, best in a domain |
| SQL Server Authentication | Login + password stored in SQL Server, Mixed Mode + TLS |
| Mixed Mode | Windows + SQL logins on one instance; restart required to change |
| TCP/IP and ports | 1433 default, dynamic for named instances, Browser UDP 1434 |
| Connection string | Server, database, credentials, encryption, timeout options |
| Local vs remote | Shared memory locally; TCP + firewall + auth remotely |

**Module 1 complete.** Next: Module 2 — SQL and T-SQL fundamentals (commands, data types, conversion, NULL logic and built-in functions).
