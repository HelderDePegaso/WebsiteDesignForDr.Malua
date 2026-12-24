ALTER TABLE "sessions"
  ALTER COLUMN "encounterSessionNumber" DROP NOT NULL;

UPDATE "sessions"
SET "encounterSessionNumber" = NULL
WHERE "encounterId" IS NULL;

WITH numbered_sessions AS (
  SELECT
    "id",
    ROW_NUMBER() OVER (
      PARTITION BY "encounterId"
      ORDER BY COALESCE("scheduledStartAt", "requestedAt") ASC,
               "requestedAt" ASC,
               "id" ASC
    )::INTEGER AS "encounterSessionNumber"
  FROM "sessions"
  WHERE "encounterId" IS NOT NULL
)
UPDATE "sessions" AS session
SET "encounterSessionNumber" = numbered_sessions."encounterSessionNumber"
FROM numbered_sessions
WHERE session."id" = numbered_sessions."id";
