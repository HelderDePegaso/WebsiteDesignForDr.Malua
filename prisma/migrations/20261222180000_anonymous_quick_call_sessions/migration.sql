CREATE SEQUENCE "anonymous_patient_phone_seq" START WITH 1 INCREMENT BY 1;

ALTER TABLE "patient_profiles"
  ADD COLUMN "isAnonymous" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "quick_calls"
  ADD COLUMN "phoneProvided" BOOLEAN NOT NULL DEFAULT true;

-- Older quick calls without an associated patient receive an inactive,
-- anonymous patient account and a sequential synthetic number: 8 + 8 digits.
UPDATE "quick_calls" AS quick_call
SET "patientUserId" = profile."userId"
FROM "patient_profiles" AS profile
WHERE quick_call."patientUserId" IS NULL
  AND quick_call."expectedPhone" <> '8'
  AND regexp_replace(profile."phone", '[^0-9+]', '', 'g') = regexp_replace(quick_call."expectedPhone", '[^0-9+]', '', 'g');

INSERT INTO "patient_profiles" (
  "userId", "patientCode", "fullName", "email", "phone", "onboardingStatus", "isAnonymous", "createdAt", "updatedAt"
)
SELECT DISTINCT patient."id", 'PAT-LEGACY-' || replace(patient."id"::text, '-', ''),
       patient."fullName", patient."email", patient."phone",
       'PENDING'::"PatientOnboardingStatus", false, patient."createdAt", patient."updatedAt"
FROM "users" AS patient
JOIN "quick_calls" AS quick_call ON quick_call."expectedPhone" = patient."phone"
WHERE quick_call."patientUserId" IS NULL
  AND patient."role" = 'PATIENT'::"UserRole"
  AND NOT EXISTS (SELECT 1 FROM "patient_profiles" AS profile WHERE profile."userId" = patient."id");

UPDATE "quick_calls" AS quick_call
SET "patientUserId" = patient."id"
FROM "users" AS patient
WHERE quick_call."patientUserId" IS NULL
  AND patient."role" = 'PATIENT'::"UserRole"
  AND patient."phone" = quick_call."expectedPhone";

INSERT INTO "users" (
  "id", "fullName", "email", "phone", "passwordHash", "role", "status", "createdAt", "updatedAt"
)
SELECT quick_call."id",
       COALESCE(NULLIF(quick_call."patientName", ''), 'Paciente anonimo'),
       'anonymous-quickcall-' || replace(quick_call."id"::text, '-', '') || '@patients.invalid',
       CASE
         WHEN quick_call."expectedPhone" NOT IN ('', '8')
           AND NOT EXISTS (SELECT 1 FROM "users" AS existing_user WHERE existing_user."phone" = quick_call."expectedPhone")
         THEN quick_call."expectedPhone"
         ELSE '8' || lpad(nextval('"anonymous_patient_phone_seq"')::text, 8, '0')
       END,
       '$2a$10$ajw3uNiYr0anL6c5rrXQueS2NmUqvNumGLVqJkhfl4dKPU.3l8jNi',
       'PATIENT'::"UserRole", 'INACTIVE'::"UserStatus",
       quick_call."createdAt", quick_call."updatedAt"
FROM "quick_calls" AS quick_call
WHERE quick_call."patientUserId" IS NULL;

INSERT INTO "patient_profiles" (
  "userId", "patientCode", "fullName", "email", "phone", "onboardingStatus", "isAnonymous", "createdAt", "updatedAt"
)
SELECT users."id", 'PAT-LEGACY-' || replace(users."id"::text, '-', ''),
       users."fullName", users."email", users."phone",
       'PENDING'::"PatientOnboardingStatus", true, users."createdAt", users."updatedAt"
FROM "users"
JOIN "quick_calls" AS quick_call ON quick_call."id" = users."id"
WHERE quick_call."patientUserId" IS NULL
  AND NOT EXISTS (SELECT 1 FROM "patient_profiles" WHERE "userId" = users."id");

UPDATE "quick_calls" AS quick_call
SET "patientUserId" = users."id",
    "expectedPhone" = users."phone",
    "phoneProvided" = quick_call."expectedPhone" NOT IN ('', '8')
      AND quick_call."expectedPhone" = users."phone"
FROM "users"
WHERE quick_call."patientUserId" IS NULL
  AND users."id" = quick_call."id";

SELECT setval(
  'anonymous_patient_phone_seq',
  COALESCE(MAX(substring("phone" from 2)::bigint), 1),
  MAX(substring("phone" from 2)::bigint) IS NOT NULL
)
FROM "users"
WHERE "phone" ~ '^8[0-9]{8}$';

ALTER TABLE "quick_calls" ALTER COLUMN "patientUserId" SET NOT NULL;
ALTER TABLE "quick_calls" DROP CONSTRAINT IF EXISTS "quick_calls_patientUserId_fkey";
ALTER TABLE "quick_calls"
  ADD CONSTRAINT "quick_calls_patientUserId_fkey"
  FOREIGN KEY ("patientUserId") REFERENCES "patient_profiles"("userId")
  ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "call_invites" ALTER COLUMN "expectedPhone" DROP NOT NULL;

ALTER TABLE "sessions" ADD COLUMN "quickCallId" UUID;
CREATE UNIQUE INDEX "sessions_quickCallId_key" ON "sessions"("quickCallId");
ALTER TABLE "sessions"
  ADD CONSTRAINT "sessions_quickCallId_fkey"
  FOREIGN KEY ("quickCallId") REFERENCES "quick_calls"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

-- Make every existing quick call visible in Sessions and Agenda.
INSERT INTO "sessions" (
  "id", "patientUserId", "psychologistUserId", "modality", "videoProvider", "status",
  "scheduledStartAt", "scheduledEndAt", "requestedAt", "confirmedAt", "startedAt", "endedAt",
  "quickCallId", "createdByUserId", "updatedAt"
)
SELECT gen_random_uuid(), quick_call."patientUserId", quick_call."createdByUserId", 'ONLINE'::"SessionModality",
       quick_call."provider",
       CASE quick_call."status"
         WHEN 'IN_PROGRESS'::"QuickCallStatus" THEN 'IN_PROGRESS'::"SessionStatus"
         WHEN 'ENDED'::"QuickCallStatus" THEN 'COMPLETED'::"SessionStatus"
         WHEN 'CANCELLED'::"QuickCallStatus" THEN 'CANCELLED'::"SessionStatus"
         ELSE 'CONFIRMED'::"SessionStatus"
       END,
       quick_call."createdAt", quick_call."createdAt" + INTERVAL '50 minutes',
       quick_call."createdAt", quick_call."createdAt", quick_call."startedAt", quick_call."endedAt",
       quick_call."id", quick_call."createdByUserId", quick_call."updatedAt"
FROM "quick_calls" AS quick_call
WHERE NOT EXISTS (
  SELECT 1 FROM "sessions" AS session WHERE session."quickCallId" = quick_call."id"
);
