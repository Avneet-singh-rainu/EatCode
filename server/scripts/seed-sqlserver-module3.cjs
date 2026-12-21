// Seeds the SQL Server track, Module 3 (Querying, Filtering, Joins and Advanced Queries) into Postgres.
// Usage:
//   node scripts/seed-sqlserver-module3.cjs          -> local DB (server/.env)
//   node scripts/seed-sqlserver-module3.cjs --prod   -> production (server/.env.neon.backup)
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

const diagrams = require("./sqlserver/module3/diagrams.cjs");

const TRACK = "SQL Server";
const TRACK_ORDER = 6;
const TOPIC_ORDER = 2;
const PHASE = "3. Querying, Filtering, Joins and Advanced Queries (Module 3)";

const ARTICLES = [
  {
    contentOrder: 0,
    title: "SELECT Fundamentals",
    desc: "SELECT, FROM, WHERE, DISTINCT, ORDER BY, TOP, OFFSET/FETCH, aliases, logical query processing order and logical vs physical execution.",
    diagramKeys: ["m3SelectAnatomy", "m3LogicalOrder", "m3TopOffset"],
    file: "part1.md",
  },
  {
    contentOrder: 1,
    title: "Filtering & Sorting",
    desc: "AND/OR, BETWEEN, IN, LIKE, NULL filtering, multi-column sorting, sorting by expressions and filtering before vs after aggregation.",
    diagramKeys: ["m3Predicates", "m3Sort", "m3WhereHaving"],
    file: "part2.md",
  },
  {
    contentOrder: 2,
    title: "Joins: INNER, OUTER, CROSS, SELF and APPLY",
    desc: "INNER, LEFT, RIGHT, FULL OUTER, CROSS and SELF joins, CROSS/OUTER APPLY, equi and non-equi joins, composite keys, ON vs WHERE and physical join operators.",
    diagramKeys: ["m3JoinTypes", "m3JoinSyntax", "m3Apply", "m3JoinAlgorithms"],
    file: "part3.md",
  },
  {
    contentOrder: 3,
    title: "Subqueries: Scalar, Correlated, EXISTS and ANY/ALL",
    desc: "Scalar, single-row, multi-row, correlated, non-correlated and nested subqueries, EXISTS/NOT EXISTS, IN vs EXISTS, ANY/ALL and optimization.",
    diagramKeys: ["m3SubqueryTypes", "m3Correlated", "m3ExistsIn"],
    file: "part4.md",
  },
  {
    contentOrder: 4,
    title: "Set Operators: UNION, UNION ALL, INTERSECT and EXCEPT",
    desc: "Combine query results with UNION, UNION ALL, INTERSECT and EXCEPT, duplicate elimination, column compatibility and set operators vs joins.",
    diagramKeys: ["m3SetOps", "m3SetRules"],
    file: "part5.md",
  },
  {
    contentOrder: 5,
    title: "Common Table Expressions (CTEs)",
    desc: "Basic and multiple CTEs, recursive CTEs with anchor and recursive members, UNION ALL, MAXRECURSION, and CTE vs temp table vs derived table.",
    diagramKeys: ["m3CteBasic", "m3CteRecursive", "m3CteVs"],
    file: "part6.md",
  },
  {
    contentOrder: 6,
    title: "Derived Tables & Table Expressions",
    desc: "Derived tables, inline table-valued functions, CROSS/OUTER APPLY, lateral join concepts, VALUES table constructor and table value expressions.",
    diagramKeys: ["m3Derived", "m3Values"],
    file: "part7.md",
  },
  {
    contentOrder: 7,
    title: "Grouping & Aggregation",
    desc: "GROUP BY, HAVING, WHERE vs HAVING, COUNT(*) vs COUNT(column), conditional aggregation, GROUPING SETS, ROLLUP, CUBE, GROUPING() and GROUPING_ID().",
    diagramKeys: ["m3GroupBy", "m3GroupingSets"],
    file: "part8.md",
  },
  {
    contentOrder: 8,
    title: "Pivoting: PIVOT and UNPIVOT",
    desc: "PIVOT rows into columns, UNPIVOT columns into rows, dynamic PIVOT with STRING_AGG and sp_executesql, and PIVOT vs conditional aggregation.",
    diagramKeys: ["m3Pivot", "m3DynamicPivot"],
    file: "part9.md",
  },
  {
    contentOrder: 9,
    title: "Window Functions",
    desc: "OVER, PARTITION BY, ORDER BY and frames, ROWS vs RANGE, ROW_NUMBER, RANK, DENSE_RANK, NTILE, LAG/LEAD, FIRST_VALUE/LAST_VALUE, running totals, moving averages and Top N per group.",
    diagramKeys: ["m3WindowBasics", "m3WindowFrames", "m3Ranking", "m3OffsetWindows"],
    file: "part10.md",
  },
  {
    contentOrder: 10,
    title: "Common Interview Query Patterns",
    desc: "2nd/Nth highest salary, duplicates and safe delete, employees earning more than managers, missing departments, top N per department, gaps and islands, running totals, overlapping ranges and hierarchy queries.",
    diagramKeys: ["m3SalaryPatterns", "m3Duplicates", "m3GapsIslands", "m3Hierarchy"],
    file: "part11.md",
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
  const mdPath = path.join(__dirname, "sqlserver", "module3", spec.file);
  const content = fs.readFileSync(mdPath, "utf8").replace(/^\uFEFF/, "").trim() + "\n";

  const images = spec.diagramKeys.map((key) => {
    if (typeof diagrams[key] !== "function") throw new Error(`Unknown diagram: ${key}`);
    const svg = diagrams[key]();
    assertSafeSvg(svg, key);
    return toDataUrl(svg);
  });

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
    difficulty: "Intermediate",
    tags: ["SQL Server", "T-SQL", "Joins", "Window Functions", "Interview"],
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
