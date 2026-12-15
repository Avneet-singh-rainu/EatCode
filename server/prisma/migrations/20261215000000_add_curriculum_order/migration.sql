ALTER TABLE "Topic"
  ADD COLUMN "trackOrder" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "topicOrder" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "contentOrder" INTEGER NOT NULL DEFAULT 0;

WITH track_positions AS (
  SELECT track, ROW_NUMBER() OVER (ORDER BY MIN("createdAt"), track) - 1 AS position
  FROM "Topic"
  GROUP BY track
)
UPDATE "Topic" AS topic
SET "trackOrder" = positions.position
FROM track_positions AS positions
WHERE topic.track = positions.track;

WITH topic_positions AS (
  SELECT track, name,
         ROW_NUMBER() OVER (PARTITION BY track ORDER BY MIN("createdAt"), COALESCE(name, 'Misc')) - 1 AS position
  FROM "Topic"
  GROUP BY track, name
)
UPDATE "Topic" AS topic
SET "topicOrder" = positions.position
FROM topic_positions AS positions
WHERE topic.track = positions.track
  AND topic.name IS NOT DISTINCT FROM positions.name;

WITH content_positions AS (
  SELECT id,
         ROW_NUMBER() OVER (
           PARTITION BY track, name
           ORDER BY "createdAt", id
         ) - 1 AS position
  FROM "Topic"
)
UPDATE "Topic" AS topic
SET "contentOrder" = positions.position
FROM content_positions AS positions
WHERE topic.id = positions.id;

CREATE INDEX "Topic_track_trackOrder_topicOrder_contentOrder_idx"
ON "Topic"("track", "trackOrder", "topicOrder", "contentOrder");
