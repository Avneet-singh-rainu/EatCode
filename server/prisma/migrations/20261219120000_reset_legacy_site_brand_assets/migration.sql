-- The previous branding upload may still contain the old logo and favicon as data URLs.
-- Clear those stale overrides so the approved bundled transparent SVG assets are used
-- immediately on first paint. Admins can still upload custom branding afterwards.
UPDATE "SiteBrandSettings"
SET "logoData" = NULL,
    "faviconData" = NULL
WHERE "id" = 'global';
