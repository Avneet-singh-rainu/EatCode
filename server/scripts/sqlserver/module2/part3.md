# Character & String Data Types

**Module 2 · Part 3 of 7** · Next: Date/Time, Other Types & Conversions

**Level:** Essential + Important · **Stack:** SQL Server, T-SQL · **Read after:** Numeric Data Types

**In one line:** Use `CHAR`/`NCHAR` for fixed-width codes, `VARCHAR`/`NVARCHAR` for variable text, the `N` versions for Unicode, and `MAX` for large text — never new `TEXT`/`NTEXT`.

## Learning goal

Compare `CHAR`, `VARCHAR`, `NCHAR` and `NVARCHAR`, explain Unicode vs non-Unicode, choose between `VARCHAR` and `NVARCHAR`, and handle large or deprecated text types correctly.

## 1. The four main string types

![CHAR, VARCHAR, NCHAR and NVARCHAR with lengths, bytes and use cases](image:0)

| Type | Encoding | Length | Storage | Use for |
|---|---|---|---|---|
| **CHAR(n)** | Non-Unicode (code page) | 1–8,000 bytes | Always `n` bytes, pads spaces | Fixed codes (`'IN'`, `'USD'`, `'M'`) |
| **VARCHAR(n)** | Non-Unicode (code page) | 1–8,000 bytes | Actual bytes + 2-byte overhead | Default ASCII/English text |
| **NCHAR(n)** | Unicode (UTF-16) | 1–4,000 chars | Always `2 × n` bytes | Fixed-width multilingual codes |
| **NVARCHAR(n)** | Unicode (UTF-16) | 1–4,000 chars | `2 × chars` + 2-byte overhead | User names, comments, multilingual text |

```sql
CREATE TABLE dbo.Customers (
    CountryCode CHAR(2)      NOT NULL,       -- 'IN', 'US'
    Email       VARCHAR(320) NOT NULL,       -- ASCII
    FullName    NVARCHAR(200) NOT NULL,      -- Unicode
    Notes       NVARCHAR(MAX) NULL           -- large Unicode text
);
```

## 2. CHAR vs VARCHAR

![CHAR always stores n characters with padding, VARCHAR stores only given characters](image:1)

| Question | `CHAR(10)` | `VARCHAR(10)` |
|---|---|---|
| Given `'AB'`, stores | `'AB        '` (8 spaces) | `'AB'` |
| Length used | Always 10 bytes | Actual length + overhead |
| Best for | Fixed codes, checksums, exact-width values | Names, emails, addresses, most text |
| Retrieval | Trailing spaces added automatically | No padding |

- `CHAR` comparisons ignore trailing spaces; `VARCHAR` values do too under most collations.
- `LEN('AB        ')` returns **2** (trailing spaces ignored); `DATALENGTH('AB        ')` returns **10** for `CHAR(10)`.

> **Trap:** Do not use `CHAR` for variable-length text to "save overhead." On wide columns it wastes storage and causes confusing trailing-space output. Use `CHAR` only when every value is exactly `n` characters.

## 3. Unicode vs non-Unicode, VARCHAR vs NVARCHAR

![VARCHAR uses a code page; NVARCHAR stores UTF-16 and needs N-prefixed literals](image:2)

| Aspect | `VARCHAR` (non-Unicode) | `NVARCHAR` (Unicode) |
|---|---|---|
| Encoding | One code page from the collation | UTF-16 (2 bytes per character) |
| Languages | Limited to that code page | Almost every language in one column |
| Literal prefix | `'text'` | **`N'text'`** |
| Storage | Usually 1 byte/ASCII char | 2 bytes/char (ASCII too) |
| When to choose | ASCII tags, emails, URLs, logs | Names, comments, addresses, emoji, global apps |

```sql
DECLARE @v VARCHAR(20)  = 'Zoë';    -- depends on code page; may become 'Zoe' or 'Zo?'
DECLARE @n NVARCHAR(20) = N'Zoë';   -- Unicode, always preserved

SELECT LEN(N'東京') AS UnicodeLength, DATALENGTH(N'東京') AS UnicodeBytes;  -- 2, 4
```

> **Interview:** "Why do we write `N'...'`?" → Without `N`, the literal is `VARCHAR` and is first interpreted using the database/session code page. Characters outside that code page can be lost before they ever reach an `NVARCHAR` column.

> **Modern note:** SQL Server 2019+ supports **UTF-8 collations** (for example `Latin1_General_100_CI_AS_SC_UTF8`), which let `VARCHAR` store Unicode in UTF-8. `NVARCHAR` remains the default portable choice for Unicode data.

## 4. Large text: VARCHAR(MAX), NVARCHAR(MAX) and deprecated TEXT/NTEXT

![VARCHAR(MAX), NVARCHAR(MAX) and why TEXT/NTEXT are deprecated](image:3)

| Type | Max size | Status | Notes |
|---|---|---|---|
| **VARCHAR(MAX)** | ~2 GB | Current | Non-Unicode; works with all string functions |
| **NVARCHAR(MAX)** | ~2 GB | Current | Unicode; works with all string functions |
| **TEXT** | ~2 GB | **Deprecated** | Non-Unicode; cannot compare with `=`; many functions require conversion |
| **NTEXT** | ~2 GB | **Deprecated** | Unicode version of TEXT; same limitations |

- Small `MAX` values (up to 8,000 bytes) can be stored **in-row**; larger values go to LOB pages.
- You cannot index a whole `MAX` column directly — use full-text search or a persisted/hash computed column.
- `VARCHAR(MAX)` and `NVARCHAR(MAX)` are valid for variables, parameters and JSON text.

```sql
DECLARE @doc NVARCHAR(MAX) = N'{"customer":"Asha","items":[1,2,3]}';
SELECT ISJSON(@doc) AS IsValidJson, LEN(@doc) AS Length;
```

> **Trap:** `VARCHAR(n)` with `n` > 8,000 is not allowed — use `VARCHAR(MAX)`. And `NVARCHAR(4000)` is the largest fixed `NVARCHAR`; `NVARCHAR(8000)` is invalid.

## Quick interview round

| Question | One-line answer |
|---|---|
| Difference between `CHAR` and `VARCHAR`? | Fixed padded length vs variable length. |
| Difference between `VARCHAR` and `NVARCHAR`? | Code page (1 byte-ish) vs UTF-16 Unicode (2 bytes/char). |
| Max length of `NVARCHAR(n)`? | 4,000 characters (`NVARCHAR(MAX)` for more). |
| Why `N'...'`? | Declares a Unicode literal. |
| What replaces `TEXT`/`NTEXT`? | `VARCHAR(MAX)` / `NVARCHAR(MAX)`. |
| Does LEN count trailing spaces? | No — use `DATALENGTH` for stored bytes. |
| Is `VARCHAR(MAX)` always stored off-row? | No — small values can stay in-row. |
