# Numeric Data Types

**Module 2 · Part 2 of 7** · Next: Character & String Data Types

**Level:** Essential + Important · **Stack:** SQL Server, T-SQL · **Read after:** SQL Command Categories

**In one line:** Pick the smallest integer that fits, use `DECIMAL`/`NUMERIC` for exact money and maths, and use `FLOAT`/`REAL` only when approximations are acceptable.

## Learning goal

Name all ten SQL Server numeric types, state their storage and range, and choose correctly between integer types, exact decimal types, approximate floating-point types and money types.

## 1. Integer types

![TINYINT, SMALLINT, INT and BIGINT with size and range](image:0)

| Type | Bytes | Range (signed) | Typical use |
|---|---|---|---|
| **TINYINT** | 1 | `0` to `255` (unsigned only) | Age, small counters, status codes |
| **SMALLINT** | 2 | `-32,768` to `32,767` | Small lookup IDs, year offsets |
| **INT** | 4 | `-2,147,483,648` to `2,147,483,647` | Default surrogate key |
| **BIGINT** | 8 | `-9,223,372,036,854,775,808` to `9,223,372,036,854,775,807` | High-volume IDs, event counts |

```sql
CREATE TABLE dbo.Products (
    ProductID  INT IDENTITY(1,1) PRIMARY KEY,
    StockCount INT NOT NULL CONSTRAINT DF_Products_Stock DEFAULT 0,
    ViewCount  BIGINT NOT NULL CONSTRAINT DF_Products_Views DEFAULT 0,
    Rating     TINYINT NULL CHECK (Rating BETWEEN 1 AND 5)
);
```

> **Interview:** "I have 4 billion rows — which key type?" → `BIGINT`. `INT` tops out at ~2.14 billion, so a `BIGINT` key avoids a painful migration later. Do not use `BIGINT` for every column by habit: 8 bytes vs 4 doubles key and index size.

## 2. Exact decimal: DECIMAL and NUMERIC

**`DECIMAL(p, s)` and `NUMERIC(p, s)` are functionally identical** in SQL Server. Both store exact base-10 numbers up to **38 digits** of precision.

- **p = precision** — total number of digits stored (1–38; default 18)
- **s = scale** — digits after the decimal point (0 ≤ s ≤ p; default 0)

| Precision `p` | Storage | Example declaration |
|---|---|---|
| 1–9 digits | 5 bytes | `DECIMAL(9,2)` |
| 10–19 digits | 9 bytes | `DECIMAL(19,4)` |
| 20–28 digits | 13 bytes | `DECIMAL(28,6)` |
| 29–38 digits | 17 bytes | `DECIMAL(38,10)` |

```sql
-- Price: 5 digits before the decimal, 2 after
Total DECIMAL(10,2) NOT NULL

-- Typical money column: plenty of whole-dollar range, 4 decimals
Amount DECIMAL(19,4) NOT NULL

-- 0.1 + 0.2 = 0.30 exactly
SELECT CAST(0.1 AS DECIMAL(5,1)) + CAST(0.2 AS DECIMAL(5,1));  -- 0.30
```

> **Trap:** `DECIMAL(p,s)` rounds values with more scale than `s`. For example, `DECIMAL(5,2)` cannot store `1.239` as `1.239` — it becomes `1.24`. Pick scale carefully for rates and currency.

## 3. Approximate numbers: FLOAT and REAL

![Exact DECIMAL compared with approximate FLOAT and REAL](image:1)

| Type | Bytes | Significant digits | Note |
|---|---|---|---|
| **REAL** | 4 | ~7 | Same as `FLOAT(24)` |
| **FLOAT(1–24)** | 4 | ~7 | SQL Server treats it as `REAL` |
| **FLOAT(25–53)** | 8 | ~15 | Default `FLOAT` = `FLOAT(53)` |

```sql
SELECT CAST(0.1 AS FLOAT) + CAST(0.2 AS FLOAT);  -- 0.30000000000000004 (binary approximation)
```

**When to use approximate types:** scientific measurements, coordinates, sensor readings, statistics — values that are approximate by nature.

> **Trap:** Never use `FLOAT`/`REAL` for invoices, invoices totals or account balances. Binary floating point cannot represent `0.10` or `0.20` exactly, so equality checks and sums drift.

## 4. MONEY and SMALLMONEY

| Type | Bytes | Range | Scale |
|---|---|---|---|
| **MONEY** | 8 | ±922,337,203,685,477.5808 | Fixed 4 decimals |
| **SMALLMONEY** | 4 | ±214,748.3647 | Fixed 4 decimals |

- Legacy types, kept for compatibility.
- Fixed 4-decimal scale can be a problem for currencies that use 0 or 3 decimals, and money arithmetic is not always as clear as `DECIMAL`.
- **Prefer `DECIMAL(19,4)`** for new currency columns.

## 5. Choosing a numeric type

![Decision tree for choosing integer, decimal, approximate or legacy money types](image:2)

| Question | Choose |
|---|---|
| Whole number that fits 0–255? | `TINYINT` |
| Whole number that fits ±32,767? | `SMALLINT` |
| Whole number around billions? | `INT` |
| Whole number beyond ±2.1 billion? | `BIGINT` |
| Exactly two/decimal places, money or totals? | `DECIMAL(p, s)` / `NUMERIC(p, s)` |
| Approximate scientific value? | `REAL` (4 B) or `FLOAT` (8 B) |
| Legacy schema using money types? | Keep `MONEY` only if already required |

> **Interview:** "Difference between `DECIMAL` and `FLOAT`?" → `DECIMAL` is exact base-10 with fixed precision/scale and is chosen for money; `FLOAT` is approximate binary floating point and can show rounding artefacts like `0.30000000000000004`.

## Quick interview round

| Question | One-line answer |
|---|---|
| Is `TINYINT` signed? | No — `0` to `255`. |
| Bytes for `INT` vs `BIGINT`? | 4 vs 8. |
| Difference between `DECIMAL` and `NUMERIC`? | None in SQL Server — synonyms. |
| What is `DECIMAL(10,2)`? | 10 total digits, 2 after the decimal → 8 before. |
| Which type for currency? | `DECIMAL(19,4)` or suitable `DECIMAL(p,s)`, not `FLOAT`. |
| What is `FLOAT(24)`? | Same storage as `REAL` — 4 bytes. |
| Does `DECIMAL(5,2)` store `12.345`? | It rounds to `12.35`. |
