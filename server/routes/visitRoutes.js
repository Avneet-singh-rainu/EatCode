const express = require("express");
const router = express.Router();
const prisma = require("../utils/prisma");
const { authMiddleware, adminMiddleware } = require("../utils/auth");

function today() {
  return new Date().toISOString().slice(0, 10);
}

// Privacy-first page-view beacon.
// Store only the page path and date: no IP address/hash, account ID, JWT,
// cookies, fingerprint, or persistent visitor identifier.
router.post("/", async (req, res) => {
  try {
    const path = String(req.body?.path || "/").slice(0, 200);
    if (!path.startsWith("/") || path.startsWith("//")) {
      return res.status(400).json({ message: "bad path" });
    }

    await prisma.visit.create({
      data: { path, day: today() },
    });
    return res.status(201).json({ ok: true });
  } catch (error) {
    // Analytics must never break the application.
    return res.status(200).json({ ok: false });
  }
});

// Admin-only aggregate analytics. No visitor-level data is returned.
router.get("/stats", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const days = Math.min(Math.max(parseInt(req.query.days, 10) || 30, 1), 90);
    const since = new Date();
    since.setUTCDate(since.getUTCDate() - (days - 1));
    const sinceDay = since.toISOString().slice(0, 10);

    const [perDay, topPaths, topTracks, signups, totals] = await Promise.all([
      prisma.$queryRaw`
        SELECT day, COUNT(*)::int AS views
        FROM "Visit"
        WHERE day >= ${sinceDay}
        GROUP BY day
        ORDER BY day ASC
      `,
      prisma.$queryRaw`
        SELECT path, COUNT(*)::int AS views
        FROM "Visit"
        WHERE day >= ${sinceDay}
        GROUP BY path
        ORDER BY views DESC
        LIMIT 20
      `,
      prisma.$queryRaw`
        SELECT
          SPLIT_PART(path, '/', 3) AS track,
          COUNT(*)::int AS views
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
        SELECT COUNT(*)::int AS views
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
        views: "Recorded page-view events. Reloads and repeat visits count again.",
        signups: "New User records created during the selected period.",
      },
      privacy: "Page analytics store only route and date. No visitor identity, IP address, account ID, cookie, or fingerprint is stored by this analytics feature.",
    });
  } catch (error) {
    console.error("stats failed:", error.message);
    res.status(500).json({ message: "stats failed" });
  }
});

module.exports = router;
