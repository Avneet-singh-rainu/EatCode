const express = require("express");
const router = express.Router();
const prisma = require("../utils/prisma");
const { withId } = require("../utils/serialize");
const { authMiddleware, adminMiddleware } = require("../utils/auth");
const {
  sanitizeSvgDataUrlsInValue,
  assertNoUnsafeSvgInValue,
} = require("../utils/svgSanitize");


// Admin curriculum tree. Only lightweight metadata is returned; article bodies and images stay out of this response.
router.get("/admin/tree", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const rows = await prisma.topic.findMany({
      select: {
        id: true, track: true, trackOrder: true, kind: true, name: true,
        topicOrder: true, contentOrder: true, title: true, difficulty: true,
        createdAt: true, updatedAt: true,
      },
      orderBy: [
        { trackOrder: "asc" }, { topicOrder: "asc" },
        { contentOrder: "asc" }, { createdAt: "asc" }, { id: "asc" },
      ],
    });
    const trackMap = new Map();
    for (const row of rows) {
      const trackName = (row.track || "DSA").trim() || "DSA";
      if (!trackMap.has(trackName)) {
        trackMap.set(trackName, {
          track: trackName, order: row.trackOrder || 0, createdAt: row.createdAt,
          topics: new Map(),
        });
      }
      const trackNode = trackMap.get(trackName);
      if (row.createdAt < trackNode.createdAt) trackNode.createdAt = row.createdAt;
      const topicName = (row.name || "Misc").trim() || "Misc";
      if (!trackNode.topics.has(topicName)) {
        trackNode.topics.set(topicName, {
          name: topicName, order: row.topicOrder || 0, createdAt: row.createdAt, items: [],
        });
      }
      const topicNode = trackNode.topics.get(topicName);
      if (row.createdAt < topicNode.createdAt) topicNode.createdAt = row.createdAt;
      topicNode.items.push(row);
    }
    const tree = [...trackMap.values()]
      .sort((a, b) => a.order - b.order || a.createdAt - b.createdAt || a.track.localeCompare(b.track))
      .map((trackNode) => ({
        track: trackNode.track,
        topics: [...trackNode.topics.values()]
          .sort((a, b) => a.order - b.order || a.createdAt - b.createdAt || a.name.localeCompare(b.name)),
      }));
    const [total, byKind] = await Promise.all([
      prisma.topic.count(),
      prisma.topic.groupBy({ by: ["kind"], _count: { _all: true } }),
    ]);
    const stats = byKind.reduce((acc, row) => {
      if (row.kind === "article") acc.articles = row._count._all;
      else acc.problems += row._count._all;
      return acc;
    }, { articles: 0, problems: 0 });
    stats.total = total;
    stats.tracks = tree.length;
    res.json({ tree, stats });
  } catch (error) {
    console.error("Error fetching curriculum tree:", error);
    res.status(500).json({ message: "Could not load curriculum order." });
  }
});

// Persist an ordering change for one level of the curriculum tree.
router.put("/admin/reorder", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { level, track, items } = req.body || {};
    if (!Array.isArray(items) || items.length < 1 || items.length > 500) {
      return res.status(400).json({ message: "A valid ordered item list is required." });
    }
    let operations;
    if (level === "track") {
      operations = items.map((item, order) => {
        if (typeof item.track !== "string" || !item.track.trim()) throw new Error("Invalid track.");
        return prisma.topic.updateMany({ where: { track: item.track }, data: { trackOrder: order } });
      });
    } else if (level === "topic") {
      if (typeof track !== "string" || !track.trim()) return res.status(400).json({ message: "Track is required." });
      operations = items.map((item, order) => {
        if (typeof item.name !== "string" || !item.name.trim()) throw new Error("Invalid topic.");
        return prisma.topic.updateMany({
          where: { track, OR: [{ name: item.name }, ...(item.name === "Misc" ? [{ name: null }, { name: "" }] : [])] },
          data: { topicOrder: order },
        });
      });
    } else if (level === "content") {
      if (typeof track !== "string" || !track.trim() || typeof req.body.topic !== "string") {
        return res.status(400).json({ message: "Track and topic are required." });
      }
      operations = items.map((item, order) => {
        if (typeof item.id !== "string" || !item.id.trim()) throw new Error("Invalid content item.");
        return prisma.topic.updateMany({
          where: { id: item.id, track, OR: [{ name: req.body.topic }, ...(req.body.topic === "Misc" ? [{ name: null }, { name: "" }] : [])] },
          data: { contentOrder: order },
        });
      });
    } else {
      return res.status(400).json({ message: "Unsupported curriculum level." });
    }
    await prisma.$transaction(operations);
    res.json({ message: "Learning order saved." });
  } catch (error) {
    console.error("Error saving curriculum order:", error);
    res.status(400).json({ message: error.message || "Could not save learning order." });
  }
});

// Admin-only, paginated content listing. Fetch only the visible page and summary fields.
router.get("/admin/list", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const pageSize = Math.min(50, Math.max(5, Number.parseInt(req.query.pageSize, 10) || 15));
    const search = String(req.query.search || "").trim();
    const kind = ["problem", "article"].includes(String(req.query.kind)) ? String(req.query.kind) : "";
    const where = {
      ...(kind ? { kind } : {}),
      ...(search ? {
        OR: [
          { title: { contains: search, mode: "insensitive" } },
          { name: { contains: search, mode: "insensitive" } },
          { track: { contains: search, mode: "insensitive" } },
        ],
      } : {}),
    };
    const [items, total, byKind, tracks] = await Promise.all([
      prisma.topic.findMany({
        where,
        orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: { id: true, track: true, kind: true, name: true, title: true, difficulty: true, tags: true, updatedAt: true },
      }),
      prisma.topic.count({ where }),
      prisma.topic.groupBy({ by: ["kind"], _count: { _all: true } }),
      prisma.topic.findMany({ distinct: ["track"], select: { track: true } }),
    ]);
    const stats = byKind.reduce((acc, row) => {
      if (row.kind === "article") acc.articles = row._count._all;
      else acc.problems += row._count._all;
      return acc;
    }, { articles: 0, problems: 0 });
    stats.total = stats.articles + stats.problems;
    stats.tracks = tracks.length;
    res.json({ items: withId(items), total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)), stats });
  } catch (error) {
    console.error("Error fetching admin content page:", error);
    res.status(500).json({ message: "Error fetching content" });
  }
});

// Dropdown options are small distinct-value queries, not a full content download.
router.get("/admin/options", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const trackRows = await prisma.topic.findMany({
      select: { track: true, trackOrder: true, createdAt: true },
      orderBy: [{ trackOrder: "asc" }, { createdAt: "asc" }],
    });
    const trackMap = new Map();
    for (const row of trackRows) {
      const name = (row.track || "DSA").trim() || "DSA";
      if (!trackMap.has(name)) trackMap.set(name, name);
    }
    const tracks = [...trackMap.values()];
    const track = String(req.query.track || "").trim();
    const topicRows = track
      ? await prisma.topic.findMany({
          where: { track: { equals: track, mode: "insensitive" }, name: { not: null } },
          select: { name: true, topicOrder: true, createdAt: true },
          orderBy: [{ topicOrder: "asc" }, { createdAt: "asc" }],
        })
      : [];
    const topics = [...new Set(topicRows.map((row) => (row.name || "").trim()).filter(Boolean))];
    res.json({ tracks, topics });
  } catch (error) {
    console.error("Error fetching content options:", error);
    res.status(500).json({ message: "Error fetching content options" });
  }
});

// GET /api/topics -> all topics, optional ?track=DSA filter
router.get("/", async (req, res) => {
  try {
    const where = req.query.track
      ? { track: { equals: String(req.query.track), mode: "insensitive" } }
      : undefined;
    const summary = String(req.query.summary || "").toLowerCase() === "true";
    const topics = await prisma.topic.findMany({
      where,
      orderBy: [
        { trackOrder: "asc" },
        { topicOrder: "asc" },
        { contentOrder: "asc" },
        { createdAt: "asc" },
        { id: "asc" },
      ],
      ...(summary
        ? {
            select: {
              id: true,
              track: true,
              kind: true,
              name: true,
              title: true,
              difficulty: true,
              tags: true,
            },
          }
        : {}),
    });
    res.json(withId(topics));
  } catch (error) {
    console.error("Error fetching topics:", error);
    res.status(500).json({ message: "Error fetching topics" });
  }
});

// GET /api/topics/tracks -> [{ track, topics, problems }]
router.get("/tracks", async (req, res) => {
  try {
    const all = await prisma.topic.findMany({
      select: { track: true, name: true, trackOrder: true, createdAt: true },
    });
    const map = new Map();
    for (const t of all) {
      const key = (t.track || "DSA").trim() || "DSA";
      if (!map.has(key)) map.set(key, { track: key, topics: new Set(), problems: 0, order: t.trackOrder || 0, createdAt: t.createdAt });
      const entry = map.get(key);
      if (t.createdAt < entry.createdAt) entry.createdAt = t.createdAt;
      entry.topics.add((t.name || "Misc").trim());
      entry.problems++;
    }
    const tracks = [...map.values()]
      .map((e) => ({ track: e.track, topics: e.topics.size, problems: e.problems, trackOrder: e.order, createdAt: e.createdAt }))
      .sort((a, b) => a.trackOrder - b.trackOrder || new Date(a.createdAt) - new Date(b.createdAt) || a.track.localeCompare(b.track));
    res.json(tracks);
  } catch (error) {
    console.error("Error fetching tracks:", error);
    res.status(500).json({ message: "Error fetching tracks" });
  }
});

async function getNextCurriculumOrder(data) {
  const track = String(data.track || "DSA").trim() || "DSA";
  const name = data.name ?? null;
  const sameTrack = await prisma.topic.findFirst({
    where: { track }, orderBy: { trackOrder: "desc" }, select: { trackOrder: true },
  });
  const anyTrack = sameTrack ? null : await prisma.topic.findFirst({
    orderBy: { trackOrder: "desc" }, select: { trackOrder: true },
  });
  const sameTopic = await prisma.topic.findFirst({
    where: { track, OR: [{ name }, ...(String(name || "").trim() === "Misc" ? [{ name: null }, { name: "" }] : [])] }, orderBy: { topicOrder: "desc" },
    select: { topicOrder: true },
  });
  const anyTopic = sameTopic ? null : await prisma.topic.findFirst({
    where: { track }, orderBy: { topicOrder: "desc" }, select: { topicOrder: true },
  });
  const sameContent = await prisma.topic.findFirst({
    where: { track, OR: [{ name }, ...(String(name || "").trim() === "Misc" ? [{ name: null }, { name: "" }] : [])] }, orderBy: { contentOrder: "desc" },
    select: { contentOrder: true },
  });
  return {
    track,
    trackOrder: data.trackOrder ?? (sameTrack?.trackOrder ?? ((anyTrack?.trackOrder ?? -1) + 1)),
    topicOrder: data.topicOrder ?? (sameTopic?.topicOrder ?? ((anyTopic?.topicOrder ?? -1) + 1)),
    contentOrder: data.contentOrder ?? ((sameContent?.contentOrder ?? -1) + 1),
  };
}

// POST /api/topics -> single or bulk create (admin only)
router.post("/", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    assertNoUnsafeSvgInValue(req.body, "topic");
    const newTopicsData = sanitizeSvgDataUrlsInValue(req.body);

    if (Array.isArray(newTopicsData)) {
      const result = await prisma.topic.createMany({
        data: newTopicsData,
        skipDuplicates: true,
      });
      // createMany returns count only, fetch back for compat
      const saved = await prisma.topic.findMany({
        orderBy: { createdAt: "desc" },
        take: result.count,
      });
      return res.status(201).json(withId(saved));
    } else {
      const orderedData = {
        ...newTopicsData,
        ...await getNextCurriculumOrder(newTopicsData),
      };
      const newTopic = await prisma.topic.create({
        data: orderedData,
      });
      return res.status(201).json(withId(newTopic));
    }
  } catch (error) {
    if (error?.statusCode === 400) {
      return res.status(400).json({ message: error.message });
    }
    console.error("Error inserting topics:", error);
    res.status(500).json({ message: "Error inserting topics" });
  }
});

// GET /api/topics/id/:topicId -> single problem by id (for CodeEditor direct load)
router.get("/id/:topicId", async (req, res) => {
  try {
    const topic = await prisma.topic.findUnique({
      where: { id: req.params.topicId },
    });
    if (!topic) return res.status(404).json({ message: "topic not found" });
    res.status(200).json(withId(topic));
  } catch (error) {
    res.status(500).json({ message: "Error", error: String(error) });
  }
});

// PUT /api/topics/id/:topicId -> update (admin only)
router.put("/id/:topicId", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    assertNoUnsafeSvgInValue(req.body, "topic");
    const { id, _id, _count, createdAt, updatedAt, ...data } =
      sanitizeSvgDataUrlsInValue(req.body || {}) || {};
    if (data.examples === null) data.examples = undefined;
    // Never persist empty image entries (e.g. interrupted uploads)
    if (Array.isArray(data.exampleImages)) {
      data.exampleImages = data.exampleImages.filter(
        (s) => typeof s === "string" && s.length > 0
      );
    }
    const existing = await prisma.topic.findUnique({
      where: { id: req.params.topicId },
      select: { track: true, name: true },
    });
    if (!existing) return res.status(404).json({ message: "topic not found" });
    const nextTrack = String(data.track || existing.track || "DSA").trim() || "DSA";
    const nextName = Object.prototype.hasOwnProperty.call(data, "name") ? data.name : existing.name;
    const movedGroup = nextTrack !== existing.track || nextName !== existing.name;
    if (movedGroup) {
      const order = await getNextCurriculumOrder({ track: nextTrack, name: nextName });
      data.trackOrder = order.trackOrder;
      data.topicOrder = order.topicOrder;
      data.contentOrder = order.contentOrder;
    }
    const topic = await prisma.topic.update({
      where: { id: req.params.topicId },
      data,
    });
    res.status(200).json(withId(topic));
  } catch (error) {
    if (error?.statusCode === 400) {
      return res.status(400).json({ message: error.message });
    }
    if (error.code === "P2025") {
      return res.status(404).json({ message: "topic not found" });
    }
    res.status(400).json({ message: String(error.message || error) });
  }
});

// DELETE /api/topics/id/:topicId -> delete (admin only)
router.delete(
  "/id/:topicId",
  authMiddleware,
  adminMiddleware,
  async (req, res) => {
    try {
      await prisma.topic.delete({ where: { id: req.params.topicId } });
      res.status(200).json({ message: "deleted" });
    } catch (error) {
      if (error.code === "P2025") {
        return res.status(404).json({ message: "topic not found" });
      }
      res.status(400).json({ message: String(error.message || error) });
    }
  }
);

// GET /api/topics/:name -> find by category/name (case-insensitive, plural-tolerant)
// /topics/arrays -> matches DB name "Array", /topics/strings -> "String"
router.get("/:name", async (req, res) => {
  try {
    const raw = decodeURIComponent(req.params.name).trim();
    const singular = raw.toLowerCase().endsWith("s") ? raw.slice(0, -1) : raw;

    const and = [
      {
        OR: [
          { name: { equals: raw, mode: "insensitive" } },
          { name: { equals: singular, mode: "insensitive" } },
        ],
      },
    ];
    if (req.query.track) {
      and.push({
        track: { equals: String(req.query.track), mode: "insensitive" },
      });
    }

    const dataByName = await prisma.topic.findMany({
      where: { AND: and },
      orderBy: [{ topicOrder: "asc" }, { contentOrder: "asc" }, { createdAt: "asc" }, { id: "asc" }],
    });
    res.status(200).json(withId(dataByName));
  } catch (error) {
    console.log("error in findByName " + error);
    res.json({ message: "Error", error: String(error) });
  }
});

// POST /api/topics/:id (legacy: update isBookmarked, field doesn't exist in schema)
// Kept for backwards compat — just returns the topic.
router.post("/:id", async (req, res) => {
  try {
    const topic = await prisma.topic.findUnique({
      where: { id: req.params.id },
    });
    if (topic) {
      return res.status(200).json(withId(topic));
    }
    return res.status(404).json({ message: "topic not found" });
  } catch (error) {
    res.status(500).json({ message: "Error", error: String(error) });
  }
});

module.exports = router;
