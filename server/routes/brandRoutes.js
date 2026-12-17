const express = require("express");
const prisma = require("../utils/prisma");
const { authMiddleware, adminMiddleware } = require("../utils/auth");
const { sanitizeSvgMarkup } = require("../utils/svgSanitize");

const router = express.Router();

const DEFAULT_BRAND = {
  name: "EatCode",
  logoData: null,
  faviconData: null,
  pageTitle: "EatCode | Learn Data Structures, Algorithms & Coding",
  description:
    "Learn data structures, algorithms and programming through structured guides, explanations and coding practice.",
};

const MAX_ASSET_BYTES = 512 * 1024;
const ALLOWED_RASTER_TYPES = new Set(["image/png", "image/jpeg", "image/webp", "image/avif"]);

function validateAsset(value, field) {
  if (value == null || value === "") return null;
  if (typeof value !== "string" || value.length > MAX_ASSET_BYTES * 1.5) {
    throw new Error(`${field} must be an image smaller than 512KB`);
  }

  const match = value.match(/^data:(image\/(?:png|jpeg|webp|avif|svg\+xml));base64,([A-Za-z0-9+/]+={0,2})$/);
  if (!match) throw new Error(`${field} must be a PNG, JPEG, WebP, AVIF or SVG image`);

  const mime = match[1];
  const buffer = Buffer.from(match[2], "base64");
  if (!buffer.length || buffer.length > MAX_ASSET_BYTES) {
    throw new Error(`${field} must be an image smaller than 512KB`);
  }

  if (mime === "image/svg+xml") {
    const clean = sanitizeSvgMarkup(buffer.toString("utf8"), { rejectUnsafe: true });
    if (!clean) throw new Error(`${field} contains an invalid SVG`);
    return `data:image/svg+xml;base64,${Buffer.from(clean, "utf8").toString("base64")}`;
  }

  if (!ALLOWED_RASTER_TYPES.has(mime)) throw new Error("Unsupported image type");
  return value;
}

function serialize(row) {
  if (!row) return { ...DEFAULT_BRAND };
  return {
    name: row.name || DEFAULT_BRAND.name,
    logoData: row.logoData || null,
    faviconData: row.faviconData || null,
    pageTitle: row.pageTitle || DEFAULT_BRAND.pageTitle,
    description: row.description || DEFAULT_BRAND.description,
  };
}

// Public read endpoint: all visitors receive the same current brand settings.
router.get("/", async (_req, res) => {
  try {
    const row = await prisma.siteBrandSettings.findUnique({ where: { id: "global" } });
    res.set("Cache-Control", "public, max-age=30, stale-while-revalidate=60");
    return res.json({ brand: serialize(row) });
  } catch (error) {
    console.error("Brand settings read failed:", error.message);
    return res.status(500).json({ message: "Failed to load brand settings" });
  }
});

// Only admins can update the shared site identity.
router.put("/", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const body = req.body || {};
    const name = String(body.name || DEFAULT_BRAND.name).trim().slice(0, 80);
    const pageTitle = String(body.pageTitle || DEFAULT_BRAND.pageTitle).trim().slice(0, 160);
    const description = String(body.description || DEFAULT_BRAND.description).trim().slice(0, 320);
    if (!name) return res.status(400).json({ message: "Brand name is required" });

    const logoData = validateAsset(body.logoData, "Logo");
    const faviconData = validateAsset(body.faviconData, "Favicon");

    const row = await prisma.siteBrandSettings.upsert({
      where: { id: "global" },
      create: { id: "global", name, logoData, faviconData, pageTitle, description },
      update: { name, logoData, faviconData, pageTitle, description },
    });
    return res.json({ brand: serialize(row) });
  } catch (error) {
    const clientError = /must be|contains an invalid|Unsupported image/.test(error.message);
    if (!clientError) console.error("Brand settings update failed:", error.message);
    return res.status(clientError ? 400 : 500).json({
      message: clientError ? error.message : "Failed to save brand settings",
    });
  }
});

module.exports = router;
