// Seeds the SQL Server track, Module 1 (SQL Server Fundamentals) into Postgres.
// Usage:
//   node scripts/seed-sqlserver-module1.cjs          -> local DB (server/.env)
//   node scripts/seed-sqlserver-module1.cjs --prod   -> production (server/.env.neon.backup)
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

const diagrams = require("./sqlserver/module1/diagrams.cjs");

const TRACK = "SQL Server";
const TRACK_ORDER = 6;
const PHASE = "1. SQL Server Fundamentals (Module 1)";

const ARTICLES = [
  {
    contentOrder: 0,
    title: "Databases, RDBMS & SQL Server",
    desc: "Database vs DBMS vs RDBMS, SQL vs T-SQL, database/schema/table, rows and columns, and the SQL Server engine layers.",
    diagramKeys: ["p1Layers", "p1Hierarchy", "p1SqlVsTsql", "p1Architecture", "p1TableAnatomy"],
    file: "part1.md",
  },
  {
    contentOrder: 1,
    title: "Instances, Files, Editions & Versions",
    desc: "Default vs named instances, MDF/NDF/LDF, write-ahead logging, SQL Server 2025 editions and licensing, versions and compatibility levels.",
    diagramKeys: ["p2Instances", "p2Files", "p2Wal", "p2Editions", "p2Versions"],
    file: "part2.md",
  },
  {
    contentOrder: 2,
    title: "System Databases Deep Dive",
    desc: "master, model, msdb, tempdb and Resource: what each holds, what breaks when it is lost, and how tempdb and model are recreated.",
    diagramKeys: ["p3Map", "p3Breakage", "p3Tempdb", "p3Model"],
    file: "part3.md",
  },
  {
    contentOrder: 3,
    title: "Tools, Services, Authentication & Connectivity",
    desc: "SSMS, Configuration Manager, services and accounts, Windows vs SQL vs Mixed Mode, TCP/IP ports, connection strings, local vs remote.",
    diagramKeys: ["p4Tools", "p4Services", "p4Auth", "p4Path", "p4ConnString"],
    file: "part4.md",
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
  const mdPath = path.join(__dirname, "sqlserver", "module1", spec.file);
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
    topicOrder: 0,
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
  const before = await prisma.topic.count({ where: { track: TRACK } });
  console.log(`Existing "${TRACK}" topics before: ${before}`);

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
    where: { track: TRACK },
    orderBy: [{ trackOrder: "asc" }, { topicOrder: "asc" }, { contentOrder: "asc" }],
    select: { id: true, title: true, contentOrder: true, content: true, exampleImages: true },
  });

  console.log(`\n"${TRACK}" topics after: ${rows.length}`);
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
