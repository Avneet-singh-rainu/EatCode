// Seeds the SQL Server track, Module 6 (Transactions and Concurrency) into Postgres.
// Usage:
//   node scripts/seed-sqlserver-module6.cjs          -> local DB (server/.env)
//   node scripts/seed-sqlserver-module6.cjs --prod   -> production (server/.env.neon.backup)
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

const diagrams = require("./sqlserver/module6/diagrams.cjs");

const TRACK = "SQL Server";
const TRACK_ORDER = 6;
const TOPIC_ORDER = 5;
const PHASE = "6. Transactions and Concurrency (Module 6)";

const ARTICLES = [
  {
    contentOrder: 0,
    title: "Transaction Fundamentals: Lifecycle, Modes, Savepoints & XACT_STATE",
    desc: "What a transaction is and why it is required, BEGIN TRANSACTION, COMMIT, ROLLBACK, SAVE TRANSACTION, nested transactions, @@TRANCOUNT, XACT_STATE(), implicit transactions, explicit transactions, autocommit mode, transaction scope and boundaries.",
    diagramKeys: ["m6TxnLifecycle", "m6TxnModes", "m6SaveNested", "m6XactScope"],
    file: "part1.md",
  },
  {
    contentOrder: 1,
    title: "ACID Properties: Atomicity, Consistency, Isolation & Durability",
    desc: "Atomicity, Consistency, Isolation and Durability, real-world ACID bank-transfer examples, how SQL Server enforces each property with the transaction log, constraints, lock/row-versioning isolation and crash recovery.",
    diagramKeys: ["m6AcidCore", "m6AcidBank", "m6AcidSql"],
    file: "part2.md",
  },
  {
    contentOrder: 2,
    title: "Isolation Levels: Lock-Based, Snapshot, RCSI & Choosing the Right One",
    desc: "READ UNCOMMITTED, READ COMMITTED, REPEATABLE READ, SERIALIZABLE, SNAPSHOT, READ COMMITTED SNAPSHOT (RCSI), lock-based vs row-versioning isolation, isolation level comparison and choosing the appropriate isolation level.",
    diagramKeys: ["m6IsolationLadder", "m6SnapshotRcsi", "m6IsolationCompare", "m6IsolationChoose"],
    file: "part3.md",
  },
  {
    contentOrder: 3,
    title: "Concurrency Problems: Anomalies, Blocking, Deadlocks & Race Conditions",
    desc: "Dirty reads, non-repeatable reads, phantom reads, lost updates, write skew, read skew, blocking, deadlocks, lock escalation, latch contention, race conditions, and optimistic vs pessimistic concurrency.",
    diagramKeys: ["m6DirtyReads", "m6LostReadSkew", "m6BlockDeadlock", "m6OptimisticPessimistic"],
    file: "part4.md",
  },
  {
    contentOrder: 4,
    title: "Locking Mechanisms: Modes, Granularity, Compatibility & Hints",
    desc: "Shared (S), Exclusive (X), Update (U), intent (IS/IX/SIX), schema locks, key-range locks, row/page/table/database lock granularity, lock escalation, the lock compatibility matrix, and lock hints UPDLOCK, HOLDLOCK, ROWLOCK, TABLOCK, NOLOCK, READPAST and NOWAIT.",
    diagramKeys: ["m6LockModes", "m6LockGranularity", "m6LockCompat", "m6LockHints"],
    file: "part5.md",
  },
  {
    contentOrder: 5,
    title: "Deadlocks: Detection, Diagnosis, Prevention & Retry",
    desc: "Deadlock fundamentals, deadlock cycle, wait-for graph, deadlock victim and priority, deadlock graphs, Extended Events deadlock reports, deadlock detection and resolution, consistent access order, reducing transaction duration, index-related deadlocks and application-level retry strategies.",
    diagramKeys: ["m6DeadlockCycle", "m6DeadlockDetect", "m6DeadlockPrevent", "m6DeadlockRetry"],
    file: "part6.md",
  },
  {
    contentOrder: 6,
    title: "Row Versioning: Version Store, Cleanup & Optimistic Concurrency",
    desc: "Version store, tempdb version store, Persistent Version Store (PVS) with Accelerated Database Recovery, SNAPSHOT isolation, RCSI, row-version cleanup, long-running transactions, version-store growth and optimistic concurrency with ROWVERSION.",
    diagramKeys: ["m6VersionStore", "m6VersionGrowth", "m6OptimisticRowVer"],
    file: "part7.md",
  },
  {
    contentOrder: 7,
    title: "Distributed Transactions: MSDTC, Two-Phase Commit & Coordination",
    desc: "Local transactions, distributed transactions, Microsoft Distributed Transaction Coordinator (MSDTC), two-phase commit, transaction coordination and cross-database transaction considerations.",
    diagramKeys: ["m6LocalDistributed", "m6Msdtc", "m6TwoPhaseCommit"],
    file: "part8.md",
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
  const mdPath = path.join(__dirname, "sqlserver", "module6", spec.file);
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
    tags: ["SQL Server", "T-SQL", "Transactions", "Concurrency", "Locking", "Interview"],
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
