const express = require("express");
const crypto = require("crypto");
const router = express.Router();
const prisma = require("../utils/prisma");
const { authMiddleware, optionalAuthMiddleware, adminMiddleware, JWT_SECRET } = require("../utils/auth");

function today() {
  return new Date().toISOString().slice(0, 10);
}

function clientIp(req) {
  const forwarded = req.headers["x-forwarded-for"];
  const raw = (Array.isArray(forwarded) ? forwarded[0] : forwarded || "")
    .split(",")[0]
    .trim();
  return raw || req.socket?.remoteAddress || "unknown";
}

// Public page-view beacon. If a valid JWT is present, identity comes from
// the verified token; never trust a userId supplied by browser input.
router.post("/", optionalAuthMiddleware, async (req, res) => {
  try {
    const path = String(req.body?.path || "/").slice(0, 200);
    if (!path.startsWith("/")) {
      return res.status(400).json({ message: "bad path" });
    }

    const day = today();
    const ipHash = crypto
      .createHmac("sha256", JWT_SECRET)
      .update(`${clientIp(req)}|${day}`)
      .digest("hex");
    const userId = typeof req.auth?.id === "string" ? req.auth.id : null;

    await prisma.visit.create({
      data: { path, day, ipHash, userId, identityVerified: Boolean(userId) },
    });
    return res.status(201).json({ ok: true });
  } catch (error) {
    // Analytics must never break the application.
    return res.status(200).json({ ok: false });
  }
});

// Admin-only aggregate analytics.
router.get("/stats", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const days = Math.min(Math.max(parseInt(req.query.days, 10) || 30, 1), 90);
    const since = new Date();
    since.setUTCDate(since.getUTCDate() - (days - 1));
    const sinceDay = since.toISOString().slice(0, 10);

    const [perDay, topPaths, topTracks, signups, totals] = await Promise.all([
      prisma.$queryRaw`
        SELECT
          day,
          COUNT(*)::int AS views,
          COUNT(DISTINCT COALESCE(CASE WHEN "identityVerified" THEN "userId" END, "ipHash"))::int AS visitors,
          COUNT(DISTINCT CASE WHEN "identityVerified" THEN "userId" END)::int AS signedInVisitors,
          COUNT(DISTINCT CASE WHEN NOT "identityVerified" THEN "ipHash" END)::int AS anonymousVisitorDays
        FROM "Visit"
        WHERE day >= ${sinceDay}
        GROUP BY day
        ORDER BY day ASC
      `,
      prisma.$queryRaw`
        SELECT
          path,
          COUNT(*)::int AS views,
          COUNT(DISTINCT COALESCE(CASE WHEN "identityVerified" THEN "userId" END, "ipHash"))::int AS visitors
        FROM "Visit"
        WHERE day >= ${sinceDay}
        GROUP BY path
        ORDER BY views DESC
        LIMIT 20
      `,
      prisma.$queryRaw`
        SELECT
          SPLIT_PART(path, '/', 3) AS track,
          COUNT(*)::int AS views,
          COUNT(DISTINCT COALESCE(CASE WHEN "identityVerified" THEN "userId" END, "ipHash"))::int AS visitors
        FROM "Visit"
        WHERE day >= ${sinceDay} AND path LIKE '/topics/%'
        GROUP BY track
        ORDER BY views DESC
        LIMIT 20
      `,
      prisma.$queryRaw`
        SELECT
          TO_CHAR("createdAt", 'YYYY-MM-DD') AS day,
          COUNT(*)::int AS signups
        FROM "User"
        WHERE "createdAt" >= ${since.toISOString()}::timestamptz
        GROUP BY day
        ORDER BY day ASC
      `,
      prisma.$queryRaw`
        SELECT
          COUNT(*)::int AS views,
          COUNT(DISTINCT COALESCE(CASE WHEN "identityVerified" THEN "userId" END, "ipHash"))::int AS visitors,
          COUNT(DISTINCT CASE WHEN "identityVerified" THEN "userId" END)::int AS signedInVisitors,
          COUNT(DISTINCT CASE WHEN NOT "identityVerified" THEN "ipHash" END)::int AS anonymousVisitorDays
        FROM "Visit"
        WHERE day >= ${sinceDay}
      `,
    ]);

    res.json({
      days,
      since: sinceDay,
      perDay,
      topPaths,
      topTracks,
      signups,
      totals: totals[0],
      metricDefinitions: {
        views: "Recorded page-view beacons. Reloads and repeat visits count again.",
        visitors:
          "Distinct verified account IDs plus anonymous daily IP hashes during the selected period. Anonymous visitors may be counted again on another day. Historical client-supplied IDs are treated as anonymous.",
        signups: "New User records created during the selected period.",
      },
    });
  } catch (error) {
    console.error("stats failed:", error.message);
    res.status(500).json({ message: "stats failed" });
  }
});

module.exports = router;
