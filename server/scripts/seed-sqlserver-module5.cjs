// Seeds the SQL Server track, Module 5 (Database Objects and Programmability) into Postgres.
// Usage:
//   node scripts/seed-sqlserver-module5.cjs          -> local DB (server/.env)
//   node scripts/seed-sqlserver-module5.cjs --prod   -> production (server/.env.neon.backup)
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
const { sanitizeSvgMarkup } = require("../utils/svgSanitize");

const diagrams = require("./sqlserver/module5/diagrams.cjs");

const TRACK = "SQL Server";
const TRACK_ORDER = 6;
const TOPIC_ORDER = 4;
const PHASE = "5. Database Objects and Programmability (Module 5)";

const ARTICLES = [
  {
    contentOrder: 0,
    title: "Views: Virtual Tables, Updatable Views & Indexed Views",
    desc: "What a view is, CREATE / ALTER / DROP VIEW, views with joins and aggregation, updatable views, WITH CHECK OPTION, SCHEMABINDING, indexed views, and view vs table vs stored procedure vs CTE.",
    diagramKeys: ["m5ViewConcept", "m5UpdatableView", "m5IndexedView", "m5ViewVs"],
    file: "part1.md",
  },
  {
    contentOrder: 1,
    title: "Stored Procedures: Parameters, Execution, Plans & Security",
    desc: "What a stored procedure is, CREATE / ALTER / DROP PROCEDURE, input, output and default parameters, validation, return values, EXEC patterns, nested and temporary procedures, dynamic SQL in procedures, plan reuse, WITH RECOMPILE, OPTION (RECOMPILE), parameter sniffing, security and encryption.",
    diagramKeys: ["m5ProcAnatomy", "m5ProcExec", "m5PlanReuse", "m5ProcSecurity"],
    file: "part2.md",
  },
  {
    contentOrder: 2,
    title: "User-Defined Functions: Scalar, iTVF, MSTVF & Performance",
    desc: "What UDFs are, scalar-valued functions, inline table-valued functions, multi-statement table-valued functions, determinism, SCHEMABINDING, function limitations, scalar UDF inlining, function vs stored procedure and performance considerations.",
    diagramKeys: ["m5UdfTypes", "m5UdfRules", "m5UdfVsProc"],
    file: "part3.md",
  },
  {
    contentOrder: 3,
    title: "Triggers: DML, DDL, LOGON & Multi-Row Patterns",
    desc: "What a trigger is, DML triggers, AFTER and INSTEAD OF triggers, INSERTED and DELETED logical tables, DDL triggers, LOGON triggers, multi-row trigger handling, nested and recursive triggers, execution order, performance, trigger vs stored procedure and anti-patterns.",
    diagramKeys: ["m5TriggerFiring", "m5TriggerTypes", "m5TriggerMultiRow", "m5TriggerOps"],
    file: "part4.md",
  },
  {
    contentOrder: 4,
    title: "Temporary & Intermediate Objects: #temp, ##temp, Table Variables, TVPs & CTEs",
    desc: "Local and global temporary tables, table variables, table-valued parameters, memory-optimized table variables, temporary table vs table variable vs CTE, scope and lifecycle, statistics and indexing, and tempdb usage.",
    diagramKeys: ["m5TempScope", "m5TableVar", "m5Tvp"],
    file: "part5.md",
  },
  {
    contentOrder: 5,
    title: "Dynamic SQL: EXEC, sp_executesql, Injection & Patterns",
    desc: "What dynamic SQL is, EXEC() vs sp_executesql, parameterized dynamic SQL, dynamic table and column names, SQL injection risks, dynamic search conditions, plan caching, parameterization, dynamic pivoting and QUOTENAME().",
    diagramKeys: ["m5DynamicSql", "m5SqlInjection", "m5DynamicPatterns"],
    file: "part6.md",
  },
  {
    contentOrder: 6,
    title: "Error Handling: TRY...CATCH, THROW, XACT_STATE & Propagation",
    desc: "TRY...CATCH, THROW and RAISERROR, ERROR_NUMBER(), ERROR_MESSAGE(), ERROR_LINE(), ERROR_PROCEDURE(), XACT_STATE(), transaction-safe error handling, @@ERROR, error propagation and nested error handling.",
    diagramKeys: ["m5TryCatch", "m5XactState", "m5ErrorPropagation"],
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
  sanitizeSvgMarkup(svg, { rejectUnsafe: true });
}

function toDataUrl(svg) {
  return "data:image/svg+xml;base64," + Buffer.from(svg, "utf8").toString("base64");
}

function buildArticle(spec) {
  const mdPath = path.join(__dirname, "sqlserver", "module5", spec.file);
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
    tags: ["SQL Server", "T-SQL", "Stored Procedures", "Triggers", "Interview"],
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
