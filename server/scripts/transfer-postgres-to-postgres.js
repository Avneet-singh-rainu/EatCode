// Copy data from one Postgres database to another (e.g. Neon -> local Postgres).
//
// Usage (PowerShell):
//   $env:SOURCE_DATABASE_URL="postgresql://...source..."
//   $env:TARGET_DATABASE_URL="postgresql://eatcode:eatcode@localhost:5432/eatcode?schema=public"
//   npm run transfer:pg
//
// Notes:
// - Run `npx prisma db push` on the target DB first (schema must exist).
// - Safe to re-run: rows are upserted by ID / unique keys.
// - Does NOT modify app runtime config; pass URLs explicitly.

require("dotenv").config();
const { PrismaClient } = require("@prisma/client");
const { PrismaPg } = require("@prisma/adapter-pg");

function makeClient(connectionString, label) {
  if (!connectionString) {
    throw new Error(`Missing ${label} connection string`);
  }
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
    log: ["error", "warn"],
  });
}

async function upsertMany(items, handler, label) {
  let ok = 0;
  for (const item of items) {
    await handler(item);
    ok += 1;
    if (ok % 100 === 0) console.log(`  ${label}: ${ok}/${items.length}`);
  }
  console.log(`  ${label}: ${ok}/${items.length}`);
}

async function main() {
  const sourceUrl = process.env.SOURCE_DATABASE_URL;
  const targetUrl =
    process.env.TARGET_DATABASE_URL || process.env.DATABASE_URL;

  if (!sourceUrl) throw new Error("Set SOURCE_DATABASE_URL");
  if (!targetUrl) throw new Error("Set TARGET_DATABASE_URL (or DATABASE_URL)");
  if (sourceUrl === targetUrl) {
    throw new Error("SOURCE_DATABASE_URL and TARGET_DATABASE_URL are the same");
  }

  const source = makeClient(sourceUrl, "SOURCE_DATABASE_URL");
  const target = makeClient(targetUrl, "TARGET_DATABASE_URL/DATABASE_URL");

  try {
  console.log("Connecting...");
  await source.$connect();
  await target.$connect();

  const [topics, users, visits, annotations] = await Promise.all([
    source.topic.findMany(),
    source.user.findMany(),
    source.visit.findMany(),
    source.annotation.findMany(),
  ]);
  const completed = await source.completed.findMany();

  console.log("Source counts:", {
    topics: topics.length,
    users: users.length,
    completed: completed.length,
    visits: visits.length,
    annotations: annotations.length,
  });

  console.log("Copying topics...");
  await upsertMany(
    topics,
    (t) =>
      target.topic.upsert({
        where: { id: t.id },
        update: {
          track: t.track,
          kind: t.kind,
          name: t.name,
          title: t.title,
          desc: t.desc,
          content: t.content,
          difficulty: t.difficulty,
          videoUrl: t.videoUrl,
          link: t.link,
          tags: t.tags ?? [],
          code: t.code ?? [],
          exampleImages: t.exampleImages ?? [],
          examples: t.examples ?? undefined,
          testcasecode: t.testcasecode,
          mainmethode: t.mainmethode,
          createdAt: t.createdAt,
          updatedAt: t.updatedAt,
        },
        create: {
          id: t.id,
          track: t.track,
          kind: t.kind,
          name: t.name,
          title: t.title,
          desc: t.desc,
          content: t.content,
          difficulty: t.difficulty,
          videoUrl: t.videoUrl,
          link: t.link,
          tags: t.tags ?? [],
          code: t.code ?? [],
          exampleImages: t.exampleImages ?? [],
          examples: t.examples ?? undefined,
          testcasecode: t.testcasecode,
          mainmethode: t.mainmethode,
          createdAt: t.createdAt,
          updatedAt: t.updatedAt,
        },
      }),
    "topics"
  );

  console.log("Copying users...");
  await upsertMany(
    users,
    (u) =>
      target.user.upsert({
        where: { id: u.id },
        update: {
          name: u.name,
          passwordHash: u.passwordHash,
          role: u.role,
          bookmarks: u.bookmarks ?? [],
          createdAt: u.createdAt,
          updatedAt: u.updatedAt,
        },
        create: {
          id: u.id,
          name: u.name,
          passwordHash: u.passwordHash,
          role: u.role,
          bookmarks: u.bookmarks ?? [],
          createdAt: u.createdAt,
          updatedAt: u.updatedAt,
        },
      }),
    "users"
  );

  console.log("Copying completed...");
  await upsertMany(
    completed,
    (c) =>
      target.completed.upsert({
        where: {
          userId_questionId: { userId: c.userId, questionId: c.questionId },
        },
        update: { completedAt: c.completedAt },
        create: {
          id: c.id,
          userId: c.userId,
          questionId: c.questionId,
          completedAt: c.completedAt,
        },
      }),
    "completed"
  );

  console.log("Copying visits...");
  await upsertMany(
    visits,
    (v) =>
      target.visit.upsert({
        where: { id: v.id },
        update: {
          path: v.path,
          day: v.day,
          ipHash: v.ipHash,
          userId: v.userId,
          createdAt: v.createdAt,
        },
        create: {
          id: v.id,
          path: v.path,
          day: v.day,
          ipHash: v.ipHash,
          userId: v.userId,
          createdAt: v.createdAt,
        },
      }),
    "visits"
  );

  console.log("Copying annotations...");
  await upsertMany(
    annotations,
    (a) =>
      target.annotation.upsert({
        where: {
          userId_topicId_kind: {
            userId: a.userId,
            topicId: a.topicId,
            kind: a.kind,
          },
        },
        update: {
          data: a.data,
          sizeBytes: a.sizeBytes,
          createdAt: a.createdAt,
          updatedAt: a.updatedAt,
        },
        create: {
          id: a.id,
          userId: a.userId,
          topicId: a.topicId,
          kind: a.kind,
          data: a.data,
          sizeBytes: a.sizeBytes,
          createdAt: a.createdAt,
          updatedAt: a.updatedAt,
        },
      }),
    "annotations"
  );

  const targetCounts = {
    topics: await target.topic.count(),
    users: await target.user.count(),
    completed: await target.completed.count(),
    visits: await target.visit.count(),
    annotations: await target.annotation.count(),
  };
  console.log("Target counts:", targetCounts);
  console.log("Done.");
  } finally {
    await source.$disconnect().catch(() => {});
    await target.$disconnect().catch(() => {});
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
