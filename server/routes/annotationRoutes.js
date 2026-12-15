const express = require("express");
const prisma = require("../utils/prisma");
const { authMiddleware } = require("../utils/auth");
const {
  sanitizeSvgDataUrlsInValue,
  assertNoUnsafeSvgInValue,
} = require("../utils/svgSanitize");

const router = express.Router();

const KINDS = new Set(["drawing", "highlight", "notes", "progress", "format"]);
// Keep one annotation small enough to stay a fast single-row upsert, and cap
// the total per account so a single user cannot exhaust project storage.
const MAX_BYTES = 300 * 1024;
const MAX_USER_BYTES = 20 * 1024 * 1024;

router.use(authMiddleware);

function kindFrom(req, res) {
  const kind = String(req.params.kind || "");
  if (!KINDS.has(kind)) {
    res.status(400).json({ message: "unsupported annotation kind" });
    return null;
  }
  return kind;
}

function topicIdFrom(req, res) {
  const topicId = String(req.params.topicId || "").trim();
  if (!topicId || topicId.length > 64) {
    res.status(400).json({ message: "invalid topic id" });
    return null;
  }
  return topicId;
}

// GET /api/annotations/:topicId/:kind -> { data, updatedAt }
router.get("/:topicId/:kind", async (req, res) => {
  const kind = kindFrom(req, res);
  const topicId = kind && topicIdFrom(req, res);
  if (!kind || !topicId) return;

  try {
    const row = await prisma.annotation.findUnique({
      where: {
        userId_topicId_kind: { userId: req.auth.id, topicId, kind },
      },
      select: { data: true, updatedAt: true },
    });
    return res.json({ data: row?.data ?? null, updatedAt: row?.updatedAt ?? null });
  } catch (error) {
    console.error("annotation load failed:", error.message);
    return res.status(500).json({ message: "Could not load annotations" });
  }
});

// PUT /api/annotations/:topicId/:kind { data } -> upsert
router.put("/:topicId/:kind", async (req, res) => {
  const kind = kindFrom(req, res);
  const topicId = kind && topicIdFrom(req, res);
  if (!kind || !topicId) return;

  assertNoUnsafeSvgInValue(req.body?.data, "annotation");
  const data = sanitizeSvgDataUrlsInValue(req.body?.data);
  if (data === undefined || data === null) {
    return res.status(400).json({ message: "data is required" });
  }
  if (typeof data !== "object") {
    return res.status(400).json({ message: "data must be an object or array" });
  }

  const sizeBytes = Buffer.byteLength(JSON.stringify(data), "utf8");
  if (sizeBytes > MAX_BYTES) {
    return res.status(413).json({
      message: "This annotation is too large to sync",
      code: "too_large",
      limitBytes: MAX_BYTES,
      sizeBytes,
    });
  }

  try {
    const topic = await prisma.topic.findUnique({
      where: { id: topicId },
      select: { id: true },
    });
    if (!topic) return res.status(404).json({ message: "Topic not found" });

    const totals = await prisma.annotation.aggregate({
      where: {
        userId: req.auth.id,
        NOT: { topicId, kind },
      },
      _sum: { sizeBytes: true },
    });
    const used = totals._sum.sizeBytes || 0;
    if (used + sizeBytes > MAX_USER_BYTES) {
      return res.status(413).json({
        message: "Your annotation storage is full",
        code: "account_full",
        limitBytes: MAX_USER_BYTES,
      });
    }

    const row = await prisma.annotation.upsert({
      where: {
        userId_topicId_kind: { userId: req.auth.id, topicId, kind },
      },
      create: { userId: req.auth.id, topicId, kind, data, sizeBytes },
      update: { data, sizeBytes },
      select: { updatedAt: true },
    });

    return res.json({ ok: true, sizeBytes, updatedAt: row.updatedAt });
  } catch (error) {
    if (error?.statusCode === 400) {
      return res.status(400).json({ message: error.message });
    }
    console.error("annotation save failed:", error.message);
    return res.status(500).json({ message: "Could not save annotations" });
  }
});

// DELETE /api/annotations/:topicId/:kind
router.delete("/:topicId/:kind", async (req, res) => {
  const kind = kindFrom(req, res);
  const topicId = kind && topicIdFrom(req, res);
  if (!kind || !topicId) return;

  try {
    await prisma.annotation.deleteMany({
      where: { userId: req.auth.id, topicId, kind },
    });
    return res.json({ ok: true });
  } catch (error) {
    console.error("annotation delete failed:", error.message);
    return res.status(500).json({ message: "Could not delete annotations" });
  }
});

module.exports = router;
