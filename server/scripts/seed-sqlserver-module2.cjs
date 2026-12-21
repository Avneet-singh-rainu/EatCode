// Seeds the SQL Server track, Module 2 (SQL and T-SQL Fundamentals) into Postgres.
// Usage:
//   node scripts/seed-sqlserver-module2.cjs          -> local DB (server/.env)
//   node scripts/seed-sqlserver-module2.cjs --prod   -> production (server/.env.neon.backup)
//
// Each article is idempotent: matched on (track, name, kind, contentOrder) and updated.

const fs = require("fs");
const path = require("path");

const isProd = process.argv.includes("--prod");
const envFile = isProd ? ".env.neon.backup" : ".env";
require("dotenv").config({ path: path.join(__dirname, "..", envFile) });
// utils/prisma calls dotenv.config() for .env, but dotenv never overrides existing vars,
// so the production URL loaded above wins when --prod is passed.
const prisma = require("../utils/prisma");

const diagrams = require("./sqlserver/module2/diagrams.cjs");

const TRACK = "SQL Server";
const TRACK_ORDER = 6;
const TOPIC_ORDER = 1;
const PHASE = "2. SQL and T-SQL Fundamentals (Module 2)";

const ARTICLES = [
  {
    contentOrder: 0,
    title: "SQL Command Categories",
    desc: "DDL, DML, DQL, DCL and TCL: the five command families, what each changes, and transaction behaviour in SQL Server.",
    diagramKeys: ["a1Map", "a1Differences", "a1Verbs", "a1Transactions"],
    file: "part1.md",
  },
  {
    contentOrder: 1,
    title: "Numeric Data Types",
    desc: "TINYINT to BIGINT, exact DECIMAL/NUMERIC, approximate FLOAT/REAL, MONEY/SMALLMONEY and how to choose.",
    diagramKeys: ["a2Integers", "a2Float", "a2Pick"],
    file: "part2.md",
  },
  {
    contentOrder: 2,
    title: "Character & String Data Types",
    desc: "CHAR vs VARCHAR, NCHAR vs NVARCHAR, Unicode vs non-Unicode, MAX text types and deprecated TEXT/NTEXT.",
    diagramKeys: ["a3Strings", "a3CharVsVarchar", "a3Unicode", "a3Max"],
    file: "part3.md",
  },
  {
    contentOrder: 3,
    title: "Date/Time, Other Types & Conversions",
    desc: "DATE, DATETIME2, DATETIMEOFFSET, UTC storage, BIT/GUID/binary/XML/spatial types, CAST, CONVERT, TRY_* and precedence.",
    diagramKeys: ["a2Special", "a2Choose", "a4Dates", "a4DateCompare", "a4Conversion", "a4Precedence"],
    file: "part4.md",
  },
  {
    contentOrder: 4,
    title: "Basic SQL Commands",
    desc: "CREATE, INSERT, SELECT, UPDATE, DELETE, TRUNCATE, DROP, ALTER, SELECT INTO, IDENTITY, SEQUENCE, DEFAULT and GO.",
    diagramKeys: ["a5Crud", "a5Identity", "a5Sequence", "a5Batch"],
    file: "part5.md",
  },
  {
    contentOrder: 5,
    title: "Operators & Expressions",
    desc: "Arithmetic, comparison, logical operators, precedence, three-valued NULL logic, predicates, CASE, IIF and NULL helpers.",
    diagramKeys: ["a6Precedence", "a6Null", "a6Predicates", "a6ExistsAnyAll", "a6Case"],
    file: "part6.md",
  },
  {
    contentOrder: 6,
    title: "Built-in Functions",
    desc: "Aggregate, string, date/time, mathematical, system/metadata and JSON functions with examples and interview traps.",
    diagramKeys: ["a7Aggregate", "a7String", "a7Date", "a7Math", "a7System", "a7Json"],
    file: "part7.md",
  },
];

function assertSafeSvg(svg, label) {
  const forbidden = [
    /<script/i,
    /<foreignObject/i,
    /\son[a-z]+\s*=/i,
    /javascript:/i,
    /<iframe/i,
    /<embed/i,
    /<object/i,
    /xlink:href\s*=\s*["'](?!#)/i,
    /href\s*=\s*["'](?!#)/i,
  ];
  for (const pattern of forbidden) {
    if (pattern.test(svg)) throw new Error(`Unsafe SVG in ${label}: matched ${pattern}`);
  }
  if (!svg.startsWith("<svg") || !svg.endsWith("</svg>")) {
    throw new Error(`Malformed SVG in ${label}`);
  }
}

function toDataUrl(svg) {
  return "data:image/svg+xml;base64," + Buffer.from(svg, "utf8").toString("base64");
}

function buildArticle(spec) {
  const mdPath = path.join(__dirname, "sqlserver", "module2", spec.file);
  const content = fs.readFileSync(mdPath, "utf8").replace(/^\uFEFF/, "").trim() + "\n";

  const images = spec.diagramKeys.map((key) => {
    if (typeof diagrams[key] !== "function") throw new Error(`Unknown diagram: ${key}`);
    const svg = diagrams[key]();
    assertSafeSvg(svg, key);
    return toDataUrl(svg);
  });

  // Validate every image:N reference resolves and every image is referenced.
  const refs = [...content.matchAll(/!\[[^\]]*\]\(image:(\d+)\)/g)].map((m) => Number(m[1]));
  const bad = refs.filter((n) => !Number.isInteger(n) || n < 0 || n >= images.length);
  if (bad.length) throw new Error(`${spec.file}: broken image refs ${bad.join(", ")}`);
  const uniqueRefs = new Set(refs);
  for (let i = 0; i < images.length; i++) {
    if (!uniqueRefs.has(i)) throw new Error(`${spec.file}: image:${i} (${spec.diagramKeys[i]}) is never referenced`);
  }

  return {
    track: TRACK,
    trackOrder: TRACK_ORDER,
    topicOrder: TOPIC_ORDER,
    contentOrder: spec.contentOrder,
    kind: "article",
    name: PHASE,
    title: spec.title,
    desc: spec.desc,
    difficulty: "Beginner",
    tags: ["SQL Server", "T-SQL", "Database", "Interview"],
    exampleImages: images,
    content,
  };
}

(async () => {
  const built = ARTICLES.map(buildArticle);

  console.log(`Target: ${isProd ? "PRODUCTION" : "LOCAL"} | track "${TRACK}" | phase "${PHASE}"`);
  const before = await prisma.topic.count({ where: { track: TRACK, name: PHASE } });
  console.log(`Existing "${PHASE}" topics before: ${before}`);

  for (const data of built) {
    const existing = await prisma.topic.findFirst({
      where: { track: TRACK, name: PHASE, kind: "article", contentOrder: data.contentOrder },
      select: { id: true },
    });
    const saved = existing
      ? await prisma.topic.update({ where: { id: existing.id }, data })
      : await prisma.topic.create({ data });
    console.log(
      `${existing ? "updated" : "created"}  #${data.contentOrder}  ${data.title}  |  content ${data.content.length} chars  |  diagrams ${data.exampleImages.length}  |  id ${saved.id}`
    );
  }

  const rows = await prisma.topic.findMany({
    where: { track: TRACK, name: PHASE },
    orderBy: [{ topicOrder: "asc" }, { contentOrder: "asc" }],
    select: { id: true, title: true, contentOrder: true, content: true, exampleImages: true },
  });

  console.log(`\n"${PHASE}" topics after: ${rows.length}`);
  for (const row of rows) {
    const refs = [...(row.content || "").matchAll(/image:(\d+)/g)].map((m) => Number(m[1]));
    const broken = refs.filter((n) => n >= row.exampleImages.length);
    console.log(
      `  ${row.contentOrder}. ${row.title} | images ${row.exampleImages.length} | refs ${new Set(refs).size} | broken ${broken.length}`
    );
    if (broken.length) throw new Error(`Verification failed for ${row.title}`);
  }

  await prisma.$disconnect();
})().catch(async (error) => {
  console.error(error);
  try {
    await prisma.$disconnect();
  } catch {}
  process.exit(1);
});
