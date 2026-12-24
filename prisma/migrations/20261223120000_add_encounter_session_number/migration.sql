ALTER TABLE "sessions"
  ADD COLUMN "encounterSessionNumber" INTEGER;

WITH numbered_sessions AS (
  SELECT
    "id",
    ROW_NUMBER() OVER (
      PARTITION BY "patientUserId", "encounterId"
      ORDER BY COALESCE("scheduledStartAt", "requestedAt") ASC,
               "requestedAt" ASC,
               "id" ASC
    )::INTEGER AS "encounterSessionNumber"
  FROM "sessions"
)
UPDATE "sessions" AS session
SET "encounterSessionNumber" = numbered_sessions."encounterSessionNumber"
FROM numbered_sessions
WHERE session."id" = numbered_sessions."id";

ALTER TABLE "sessions"
  ALTER COLUMN "encounterSessionNumber" SET NOT NULL;

CREATE INDEX "sessions_patientUserId_encounterId_encounterSessionNumber_idx"
  ON "sessions"("patientUserId", "encounterId", "encounterSessionNumber");
