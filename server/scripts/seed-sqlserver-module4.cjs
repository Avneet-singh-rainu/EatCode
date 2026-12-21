// Seeds the SQL Server track, Module 4 (Database Design and Data Modeling) into Postgres.
// Usage:
//   node scripts/seed-sqlserver-module4.cjs          -> local DB (server/.env)
//   node scripts/seed-sqlserver-module4.cjs --prod   -> production (server/.env.neon.backup)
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

const diagrams = require("./sqlserver/module4/diagrams.cjs");

const TRACK = "SQL Server";
const TRACK_ORDER = 6;
const TOPIC_ORDER = 3;
const PHASE = "4. Database Design and Data Modeling (Module 4)";

const ARTICLES = [
  {
    contentOrder: 0,
    title: "Relational Model, Keys & Referential Integrity",
    desc: "Relational model, entities and attributes, tuples and relations, super/candidate/primary/alternate/composite keys, natural vs surrogate keys, unique identifiers, foreign keys and referential integrity.",
    diagramKeys: ["m4RelationalModel", "m4KeyHierarchy", "m4KeysCompared", "m4EmployeesKeys", "m4FkLink"],
    file: "part1.md",
  },
  {
    contentOrder: 1,
    title: "Relationships, Cardinality & Referential Actions",
    desc: "One-to-one, one-to-many and many-to-many relationships, junction/bridge tables, self-referencing relationships, referential integrity, ON DELETE / ON UPDATE actions (CASCADE, SET NULL, SET DEFAULT, NO ACTION) and orphan records.",
    diagramKeys: ["m4Cardinality", "m4ManyToMany", "m4SelfRef", "m4ReferentialActions", "m4Orphans"],
    file: "part2.md",
  },
  {
    contentOrder: 2,
    title: "Constraints: Types, Syntax, Enforcement & Trust",
    desc: "PRIMARY KEY, FOREIGN KEY, UNIQUE, NOT NULL, CHECK, DEFAULT, constraint naming, enabling and disabling constraints, WITH CHECK vs WITH NOCHECK, trusted vs untrusted constraints and optimizer impact.",
    diagramKeys: ["m4ConstraintTypes", "m4ConstraintSyntax", "m4EnableDisable", "m4TrustedUntrusted", "m4DefaultCheck"],
    file: "part3.md",
  },
  {
    contentOrder: 3,
    title: "Normalization, Anomalies & Functional Dependencies",
    desc: "Data redundancy, update/insert/delete anomalies, functional, partial and transitive dependencies, 1NF through 5NF and BCNF, step-by-step normalization and normalization vs denormalization.",
    diagramKeys: ["m4Anomalies", "m4NormalForms", "m4FunctionalDeps", "m4NormalizeExample", "m4Denormalize"],
    file: "part4.md",
  },
  {
    contentOrder: 4,
    title: "ER Modeling, OLTP vs OLAP, Star & Snowflake, SCD & Hierarchies",
    desc: "ER diagrams, logical vs physical database design, OLTP and OLAP modeling, fact and dimension tables, star and snowflake schemas, Slowly Changing Dimensions Type 0-3, and hierarchical data with adjacency lists, nested sets and closure tables.",
    diagramKeys: ["m4ErDiagram", "m4LogicalPhysical", "m4OltpOlap", "m4StarSnowflake", "m4ScdTypes", "m4HierarchyModels"],
    file: "part5.md",
  },
  {
    contentOrder: 5,
    title: "Temporal, Audit, Soft Delete, Multi-Tenancy & Partitioning",
    desc: "Temporal data modeling and system-versioned tables, audit columns, soft delete vs hard delete, multi-tenant database design patterns and SQL Server table partitioning considerations.",
    diagramKeys: ["m4TemporalTables", "m4AuditSoftDelete", "m4MultiTenant", "m4Partitioning"],
    file: "part6.md",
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
  const mdPath = path.join(__dirname, "sqlserver", "module4", spec.file);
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
    tags: ["SQL Server", "T-SQL", "Database Design", "Data Modeling", "Interview"],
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
