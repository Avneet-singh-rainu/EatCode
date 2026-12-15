import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const rawSiteUrl =
  process.env.VITE_SITE_URL ||
  process.env.URL ||
  process.env.DEPLOY_PRIME_URL ||
  process.env.SITE_URL;

if (!rawSiteUrl) {
  console.warn(
    "[seo] No site URL configured. Set VITE_SITE_URL or let Netlify provide URL; skipping sitemap/robots generation."
  );
  process.exit(0);
}

const siteUrl = rawSiteUrl.replace(/\/$/, "");
const apiUrl = (
  process.env.VITE_API_URL || "https://eatcode-api.onrender.com"
).replace(/\/$/, "");

const trackSlug = (value) => String(value || "dsa").trim().toLowerCase();
const topicSlug = (value) => {
  const slug = String(value || "misc").trim().toLowerCase();
  return slug.endsWith("s") ? slug : `${slug}s`;
};
const escapeXml = (value) =>
  String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&apos;");

const paths = new Set(["/", "/topics", "/about", "/contact"]);

try {
  const response = await fetch(`${apiUrl}/api/topics?summary=true`, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new Error(`Topics API returned ${response.status}`);
  const payload = await response.json();
  const topics = Array.isArray(payload) ? payload : payload?.data;
  if (!Array.isArray(topics)) throw new Error("Topics API response was not an array");

  for (const item of topics) {
    const track = item?.track;
    const id = item?._id || item?.id;
    if (!track) continue;
    const trackPath = `/topics/${encodeURIComponent(trackSlug(track))}`;
    paths.add(trackPath);
    if (id) {
      paths.add(`${trackPath}/${encodeURIComponent(topicSlug(item.name))}/${encodeURIComponent(String(id))}`);
    }
  }
  console.log(`[seo] Added ${topics.length} public topic URLs to the sitemap.`);
} catch (error) {
  console.warn(`[seo] Could not fetch topic URLs; generating a sitemap for public static pages only: ${error.message}`);
}

const urls = [...paths].map((path) =>
  `  <url><loc>${escapeXml(siteUrl + path)}</loc></url>`
).join("\n");

const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
const robotsTxt = `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`;
const outputDir = resolve("build");
await mkdir(outputDir, { recursive: true });
await Promise.all([
  writeFile(resolve(outputDir, "sitemap.xml"), sitemapXml, "utf8"),
  writeFile(resolve(outputDir, "robots.txt"), robotsTxt, "utf8"),
]);
console.log(`[seo] Wrote sitemap.xml (${paths.size} URLs) and robots.txt to ${outputDir}.`);
