# Date/Time, Other Types & Conversions

**Module 2 · Part 4 of 7** · Next: Basic SQL Commands

**Level:** Essential + Advanced · **Stack:** SQL Server 2025 (17.x), T-SQL · **Read after:** Character & String Data Types

**In one line:** Use `DATE`, `DATETIME2` and `DATETIMEOFFSET` for modern date/time work, pick special types (`BIT`, GUID, binary, XML, spatial, UDT) by job, and convert explicitly with `CAST`/`CONVERT` or safely with `TRY_CAST`/`TRY_CONVERT`.

## Learning goal

Match every SQL Server date/time and special data type to a real use case, explain how `DATETIME2` improves on `DATETIME`, store UTC correctly, and control conversions with `CAST`, `CONVERT`, `TRY_*` and data type precedence.

## 1. Date and time data types

![DATE, TIME, DATETIME, DATETIME2, SMALLDATETIME and DATETIMEOFFSET compared](image:2)

| Type | Bytes | Range | Precision / use |
|---|---|---|---|
| **DATE** | 3 | `0001-01-01` to `9999-12-31` | Day only — birthdays, due dates |
| **TIME(n)** | 3–5 | `00:00:00` to `23:59:59.9999999` | `n` = 0–7 fractional digits (default 7) |
| **DATETIME** | 8 | `1753-01-01` to `9999-12-31` | ~3.33 ms, legacy; not ANSI |
| **DATETIME2(n)** | 6–8 | `0001-01-01` to `9999-12-31` | Up to 100 ns (`n=7`), ANSI; preferred |
| **SMALLDATETIME** | 4 | `1900-01-01` to `2079-06-06` | Minute precision; seconds rounded |
| **DATETIMEOFFSET(n)** | 8–10 | `0001-01-01` to `9999-12-31` | UTC datetime + offset −14:00 to +14:00 |

```sql
CREATE TABLE dbo.Events (
    EventID   INT IDENTITY(1,1) PRIMARY KEY,
    EventDate DATE NOT NULL,
    StartsAt  TIME(0) NOT NULL,
    CreatedAt DATETIME2(3) NOT NULL CONSTRAINT DF_Events_Created DEFAULT SYSUTCDATETIME(),
    LocalTime DATETIMEOFFSET(0) NULL
);
```

## 2. DATETIME vs DATETIME2, and time zones / UTC

![DATETIME compared with DATETIME2, plus UTC and DATETIMEOFFSET guidance](image:3)

| Question | `DATETIME` | `DATETIME2(n)` |
|---|---|---|
| Range | 1753–9999 | 0001–9999 |
| Precision | ~3.33 ms (`.000 .003 .007`) | 0–7 digits (100 ns at 7) |
| Storage | Always 8 bytes | 6–8 bytes depending on `n` |
| ANSI / ISO-8601 | Legacy | Standard |
| Recommendation | Only for old schemas | Use for new schemas |

**Time zone rules**

- **Store UTC** (`SYSUTCDATETIME()` into `DATETIME2`) and convert to local time at display.
- **Or store `DATETIMEOFFSET`** when the original offset matters (flight times, contracts, logs across zones).
- Use `AT TIME ZONE` (SQL Server 2016+) to convert between named zones (Windows time zone names like `'India Standard Time'`, `'Pacific Standard Time'`).
- Never store future local times in a zone with daylight saving — DST rules can change.

```sql
SELECT SYSUTCDATETIME() AS UtcNow, SYSDATETIMEOFFSET() AS ServerOffsetNow;

SELECT CreatedAt AT TIME ZONE 'UTC' AT TIME ZONE 'India Standard Time' AS IstTime
FROM dbo.Events;
```

> **Trap:** `DATETIMEOFFSET` remembers the offset, **not** the time zone name. `'2026-07-01 10:00 -07:00'` cannot know future DST rules; keep a separate zone-name column if you need future conversions.

## 3. Other data types

![BIT, UNIQUEIDENTIFIER, BINARY, VARBINARY, XML, SQL_VARIANT, GEOMETRY, GEOGRAPHY and UDT](image:0)

| Type | Stores | Bytes | Notes |
|---|---|---|---|
| **BIT** | `0`, `1` or `NULL` | 1 bit (columns packed) | Any non-zero value converts to `1`; use for flags |
| **UNIQUEIDENTIFIER** | 16-byte GUID | 16 | `NEWID()` random, `NEWSEQUENTIALID()` sequential (for clustered keys) |
| **BINARY(n)** | Fixed-length bytes 1–8,000 | `n` | Padded; hashes, crypto tokens, fixed payloads |
| **VARBINARY(n / MAX)** | Variable bytes 1–8,000 or 2 GB | actual + overhead | Files, images, encrypted blobs |
| **XML** | XML document / fragment | up to 2 GB | `.value()`, `.query()`, `.exist()`, `.modify()` |
| **SQL_VARIANT** | Values of many types | up to 8,016 | Avoid in table design — slow, unpredictable, hard to index |
| **GEOMETRY** | Planar shapes | varies | Flat-earth points/lines/polygons, local maps |
| **GEOGRAPHY** | Round-earth shapes | varies | Lat/long, global distance (SRID 4326) |
| **User-defined types** | Alias type, table type, CLR UDT | varies | `CREATE TYPE Phone FROM NVARCHAR(20)` or table types for TVPs |

```sql
CREATE TYPE dbo.PhoneNumber FROM NVARCHAR(20) NULL;
CREATE TABLE dbo.Shipments (
    ShipmentID  UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    IsPriority  BIT NOT NULL DEFAULT 0,
    RowHash     VARBINARY(32) NULL,
    Metadata    XML NULL,
    Location    GEOGRAPHY NULL,
    ContactPhone dbo.PhoneNumber NULL
);
```

> **Interview:** "When would you use `sql_variant`?" → Rarely — it lets one column hold values of different types, useful only for generic system/metadata tables. Avoid it for business schemas; choose the correct concrete type.

## 4. Picking the right type

![Decision tree for choosing numeric, flag, GUID, binary, XML, text and date types](image:1)

| Need | Choose |
|---|---|
| Yes/no flag | `BIT` |
| Globally unique key | `UNIQUEIDENTIFIER` (or `INT`/`BIGINT` identity for narrower indexes) |
| Fixed binary payload | `BINARY(n)` |
| Variable binary / files | `VARBINARY(MAX)` |
| XML document or fragment | `XML` (or `NVARCHAR(MAX)` with JSON functions) |
| Local map geometry | `GEOMETRY` |
| Worldwide coordinates / distances | `GEOGRAPHY` |
| Date only | `DATE` |
| Timestamp | `DATETIME2(n)` (UTC) or `DATETIMEOFFSET(n)` |
| Reusable alias type | User-defined type (`CREATE TYPE ... FROM ...`) |

> **Trap:** `NEWID()` values are random and cause page splits in a clustered index. Prefer `NEWSEQUENTIALID()` for clustered GUID keys, or better use an `INT`/`BIGINT` identity key with a GUID as an alternate key.

## 5. Implicit vs explicit conversion

![Implicit conversion, CAST, CONVERT, TRY_CAST and TRY_CONVERT](image:4)

| Conversion | How it works | Example |
|---|---|---|
| **Implicit** | SQL Server converts automatically by precedence | `SELECT 5 + '2'` → `7` |
| **Explicit** | You request the conversion | `CAST('42' AS INT)` |
| **`CAST(expr AS type)`** | ANSI standard; errors on bad input | `CAST('42' AS INT)` → `42` |
| **`CONVERT(type, expr[, style])`** | T-SQL specific; `style` formats dates/numbers | `CONVERT(VARCHAR(10), GETDATE(), 120)` |
| **`TRY_CAST(expr AS type)`** | Same as `CAST`, returns `NULL` on failure | `TRY_CAST('abc' AS INT)` → `NULL` |
| **`TRY_CONVERT(type, expr[, style])`** | Same as `CONVERT`, returns `NULL` on failure | `TRY_CONVERT(INT, 'abc')` → `NULL` |

```sql
SELECT CAST('42' AS INT)                              AS CastInt,
       CONVERT(VARCHAR(10), SYSUTCDATETIME(), 120)    AS IsoDate,      -- 2026-12-17
       TRY_CAST('abc' AS INT)                         AS BadInt,       -- NULL
       TRY_CONVERT(DATE, '17/12/2026', 103)           AS ParsedDate;   -- 2026-12-17
```

| Common `CONVERT` date styles | Format |
|---|---|
| `101` | `mm/dd/yyyy` |
| `103` | `dd/mm/yyyy` |
| `112` | `yyyymmdd` |
| `120` | `yyyy-mm-dd hh:mi:ss` (ODBC) |
| `126` | ISO-8601 with `T` |

> **Trap:** `CAST`/`CONVERT` raise an error on invalid input and can abort a batch. Use `TRY_CAST`/`TRY_CONVERT` in ETL and user-input paths, then validate the `NULL`s separately.

## 6. Data type precedence

![Data type precedence ladder and mixed INT/VARCHAR examples](image:5)

When two expressions of different types meet, SQL Server converts the **lower-precedence** type to the **higher-precedence** type: `INT` → `DECIMAL` → `FLOAT`, `VARCHAR` → `INT` in numeric context, and so on.

```sql
SELECT 5 + '2'       AS A,   -- 7   ('2' converted to INT)
       '5' + 2       AS B,   -- 7   (INT wins)
       '5' + '2'     AS C;   -- '52' (both VARCHAR → concatenation)
```

> **Trap:** In `WHERE SomeVarcharColumn = 5`, SQL Server may convert the **column** to `INT`, which can prevent an index seek. Keep data types aligned or convert the literal/parameter, not the indexed column.

## Quick interview round

| Question | One-line answer |
|---|---|
| `DATETIME` vs `DATETIME2`? | `DATETIME2` has wider range, higher precision (100 ns), ANSI compliance and variable 6–8 byte storage. |
| How to store a timestamp for a global app? | `DATETIME2` in UTC, or `DATETIMEOFFSET` when the original offset must be preserved. |
| `GETDATE()` vs `SYSUTCDATETIME()`? | Local `DATETIME` vs UTC `DATETIME2`. |
| `NEWID()` vs `NEWSEQUENTIALID()`? | Random GUID vs sequential GUID. |
| `CAST` vs `CONVERT`? | `CAST` is ANSI; `CONVERT` adds style codes. |
| Which returns `NULL` on failure? | `TRY_CAST` / `TRY_CONVERT`. |
| `GEOMETRY` vs `GEOGRAPHY`? | Flat plane vs round earth (lat/long). |
| What happens with `'abc' + 5`? | Conversion error — `VARCHAR` cannot become `INT`. |
