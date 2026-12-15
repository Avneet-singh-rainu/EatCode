-- Remove visitor-level identifiers from analytics storage.
-- Historical visit events remain as aggregate page-view records.
ALTER TABLE "Visit"
  DROP COLUMN IF EXISTS "ipHash",
  DROP COLUMN IF EXISTS "userId",
  DROP COLUMN IF EXISTS "identityVerified";
