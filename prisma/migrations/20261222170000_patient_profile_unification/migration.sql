-- Promote patient_profiles to the single clinical identity table.
ALTER TABLE "patient_profiles"
  ADD COLUMN "fullName" TEXT,
  ADD COLUMN "email" TEXT,
  ADD COLUMN "phone" TEXT,
  ADD COLUMN "birthDate" DATE,
  ADD COLUMN "gender" "Gender";

UPDATE "patient_profiles" AS profile
SET "fullName" = users."fullName",
    "email" = users."email",
    "phone" = users."phone",
    "birthDate" = users."birthDate",
    "gender" = users."gender"
FROM "users"
WHERE users."id" = profile."userId";

CREATE INDEX "patient_profiles_fullName_idx" ON "patient_profiles"("fullName");
CREATE INDEX "patient_profiles_phone_idx" ON "patient_profiles"("phone");

-- Legacy sessions already required a patient User. Reuse that account when the
-- newer PatientRecord link was missing, keeping notes and documents together.
UPDATE "patient_records" AS record
SET "accountUserId" = linked."patientUserId"
FROM (
  SELECT DISTINCT ON (session."patientRecordId")
         session."patientRecordId", session."patientUserId"
  FROM "sessions" AS session
  JOIN "users" AS patient ON patient."id" = session."patientUserId"
  WHERE session."patientRecordId" IS NOT NULL
    AND patient."role" = 'PATIENT'::"UserRole"
  ORDER BY session."patientRecordId", session."requestedAt" DESC
) AS linked
WHERE record."id" = linked."patientRecordId"
  AND record."accountUserId" IS NULL
  AND NOT EXISTS (
    SELECT 1 FROM "patient_records" AS already_linked
    WHERE already_linked."accountUserId" = linked."patientUserId"
      AND already_linked."id" <> record."id"
  );

-- Every clinical identity gets a User, even if the portal remains inactive.
-- The placeholder hash cannot be used while status is INACTIVE; account activation
-- must set a patient-selected password before changing the status to ACTIVE.
INSERT INTO "users" (
  "id", "fullName", "passwordHash", "role", "status", "createdAt", "updatedAt"
)
SELECT record."id", record."fullName",
       '$2a$10$ajw3uNiYr0anL6c5rrXQueS2NmUqvNumGLVqJkhfl4dKPU.3l8jNi',
       'PATIENT'::"UserRole", 'INACTIVE'::"UserStatus",
       record."createdAt", record."updatedAt"
FROM "patient_records" AS record
WHERE record."accountUserId" IS NULL
  AND NOT EXISTS (SELECT 1 FROM "users" WHERE "users"."id" = record."id");

UPDATE "users" AS account
SET "fullName" = record."fullName"
FROM "patient_records" AS record
WHERE record."accountUserId" = account."id";

-- Reuse account IDs for linked records. Preserve PatientProfile codes when one
-- already exists; use the PatientRecord code for newly migrated identities.
INSERT INTO "patient_profiles" (
  "userId", "patientCode", "fullName", "email", "phone", "birthDate", "gender",
  "address", "emergencyContactName", "emergencyContactPhone", "onboardingStatus",
  "createdAt", "updatedAt"
)
SELECT COALESCE(record."accountUserId", record."id"),
       CASE
         WHEN EXISTS (
           SELECT 1 FROM "patient_profiles" AS other
           WHERE other."patientCode" = record."patientCode"
             AND other."userId" <> COALESCE(record."accountUserId", record."id")
         ) THEN 'PAT-LEGACY-' || replace(record."id"::text, '-', '')
         ELSE record."patientCode"
       END,
       record."fullName", record."email", record."phone", record."birthDate", record."gender",
       record."address", record."emergencyContactName", record."emergencyContactPhone",
       record."onboardingStatus", record."createdAt", record."updatedAt"
FROM "patient_records" AS record
ON CONFLICT ("userId") DO UPDATE SET
  "fullName" = EXCLUDED."fullName",
  "email" = COALESCE(EXCLUDED."email", "patient_profiles"."email"),
  "phone" = COALESCE(EXCLUDED."phone", "patient_profiles"."phone"),
  "birthDate" = COALESCE(EXCLUDED."birthDate", "patient_profiles"."birthDate"),
  "gender" = COALESCE(EXCLUDED."gender", "patient_profiles"."gender"),
  "address" = COALESCE(EXCLUDED."address", "patient_profiles"."address"),
  "emergencyContactName" = COALESCE(EXCLUDED."emergencyContactName", "patient_profiles"."emergencyContactName"),
  "emergencyContactPhone" = COALESCE(EXCLUDED."emergencyContactPhone", "patient_profiles"."emergencyContactPhone"),
  "onboardingStatus" = EXCLUDED."onboardingStatus",
  "updatedAt" = EXCLUDED."updatedAt";

-- Ensure older PATIENT users without either profile representation are included.
INSERT INTO "patient_profiles" (
  "userId", "patientCode", "fullName", "email", "phone", "birthDate", "gender",
  "onboardingStatus", "createdAt", "updatedAt"
)
SELECT users."id", 'PAT-LEGACY-' || replace(users."id"::text, '-', ''),
       users."fullName", users."email", users."phone", users."birthDate", users."gender",
       'PENDING'::"PatientOnboardingStatus", users."createdAt", users."updatedAt"
FROM "users"
WHERE users."role" = 'PATIENT'::"UserRole"
  AND NOT EXISTS (SELECT 1 FROM "patient_profiles" WHERE "userId" = users."id")
ON CONFLICT ("userId") DO NOTHING;

-- Older quick calls may not have a PatientRecord. Give each such contact an
-- inactive account and profile so the identity invariant also holds for calls.
INSERT INTO "users" (
  "id", "fullName", "passwordHash", "role", "status", "createdAt", "updatedAt"
)
SELECT DISTINCT ON (quick_call."expectedPhone") quick_call."id", COALESCE(quick_call."patientName", 'Paciente'),
       '$2a$10$ajw3uNiYr0anL6c5rrXQueS2NmUqvNumGLVqJkhfl4dKPU.3l8jNi',
       'PATIENT'::"UserRole", 'INACTIVE'::"UserStatus",
       quick_call."createdAt", quick_call."updatedAt"
FROM "quick_calls" AS quick_call
WHERE quick_call."patientRecordId" IS NULL
  AND NOT EXISTS (
    SELECT 1 FROM "patient_profiles" AS profile
    WHERE profile."phone" = quick_call."expectedPhone"
  )
ORDER BY quick_call."expectedPhone", quick_call."createdAt";

INSERT INTO "patient_profiles" (
  "userId", "patientCode", "fullName", "phone", "onboardingStatus", "createdAt", "updatedAt"
)
SELECT users."id", 'PAT-LEGACY-' || replace(users."id"::text, '-', ''),
       users."fullName", quick_call."expectedPhone",
       'PENDING'::"PatientOnboardingStatus", users."createdAt", users."updatedAt"
FROM "quick_calls" AS quick_call
JOIN "users" ON users."id" = quick_call."id"
WHERE quick_call."patientRecordId" IS NULL
  AND users."role" = 'PATIENT'::"UserRole"
  AND NOT EXISTS (SELECT 1 FROM "patient_profiles" WHERE "userId" = users."id")
ON CONFLICT ("userId") DO NOTHING;

-- Repoint clinical foreign keys from PatientRecord IDs to the mandatory User ID.
UPDATE "sessions" AS session
SET "patientUserId" = COALESCE(record."accountUserId", record."id")
FROM "patient_records" AS record
WHERE session."patientRecordId" = record."id";

UPDATE "encounters" AS encounter
SET "patientUserId" = COALESCE(record."accountUserId", record."id")
FROM "patient_records" AS record
WHERE encounter."patientRecordId" = record."id";

ALTER TABLE "sessions" DROP CONSTRAINT IF EXISTS "sessions_patientRecordId_fkey";
ALTER TABLE "sessions" DROP COLUMN "patientRecordId";

ALTER TABLE "encounters" DROP CONSTRAINT IF EXISTS "encounters_patientRecordId_fkey";
ALTER TABLE "encounters" DROP COLUMN "patientRecordId";
ALTER TABLE "encounters" DROP CONSTRAINT IF EXISTS "encounters_patientUserId_fkey";
ALTER TABLE "encounters"
  ADD CONSTRAINT "encounters_patientUserId_fkey"
  FOREIGN KEY ("patientUserId") REFERENCES "patient_profiles"("userId")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "quick_calls" RENAME COLUMN "patientRecordId" TO "patientUserId";
UPDATE "quick_calls" AS quick_call
SET "patientUserId" = COALESCE(record."accountUserId", record."id")
FROM "patient_records" AS record
WHERE quick_call."patientUserId" = record."id";
UPDATE "quick_calls" AS quick_call
SET "patientUserId" = (
  SELECT profile."userId"
  FROM "patient_profiles" AS profile
  WHERE profile."phone" = quick_call."expectedPhone"
  ORDER BY profile."createdAt", profile."userId"
  LIMIT 1
)
WHERE quick_call."patientUserId" IS NULL
  AND EXISTS (
    SELECT 1 FROM "patient_profiles" AS profile
    WHERE profile."phone" = quick_call."expectedPhone"
  );
ALTER TABLE "quick_calls" DROP CONSTRAINT IF EXISTS "quick_calls_patientRecordId_fkey";
ALTER TABLE "quick_calls"
  ADD CONSTRAINT "quick_calls_patientUserId_fkey"
  FOREIGN KEY ("patientUserId") REFERENCES "patient_profiles"("userId")
  ON DELETE SET NULL ON UPDATE CASCADE;
DROP INDEX IF EXISTS "quick_calls_patientRecordId_idx";
CREATE INDEX "quick_calls_patientUserId_idx" ON "quick_calls"("patientUserId");

ALTER TABLE "clinical_evolutions" DROP CONSTRAINT IF EXISTS "clinical_evolutions_patientUserId_fkey";
ALTER TABLE "clinical_evolutions"
  ADD CONSTRAINT "clinical_evolutions_patientUserId_fkey"
  FOREIGN KEY ("patientUserId") REFERENCES "patient_profiles"("userId")
  ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "treatment_plans" DROP CONSTRAINT IF EXISTS "treatment_plans_patientUserId_fkey";
ALTER TABLE "treatment_plans"
  ADD CONSTRAINT "treatment_plans_patientUserId_fkey"
  FOREIGN KEY ("patientUserId") REFERENCES "patient_profiles"("userId")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "patient_profiles"
  ALTER COLUMN "fullName" SET NOT NULL;

DROP TABLE "patient_records";
