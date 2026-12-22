-- Patient clinical identity, scoped call access, ad-hoc calls and clinician role.
-- Apply once before deploying the matching Prisma schema and application code.

ALTER TYPE "UserRole" ADD VALUE IF NOT EXISTS 'PSYCHOLOGIST';

CREATE TYPE "QuickCallStatus" AS ENUM (
  'WAITING',
  'IN_PROGRESS',
  'ENDED',
  'CANCELLED'
);

CREATE TABLE "patient_records" (
  "id" UUID NOT NULL,
  "patientCode" TEXT NOT NULL,
  "fullName" TEXT NOT NULL,
  "email" TEXT,
  "phone" TEXT,
  "birthDate" DATE,
  "gender" "Gender",
  "address" TEXT,
  "emergencyContactName" TEXT,
  "emergencyContactPhone" TEXT,
  "onboardingStatus" "PatientOnboardingStatus" NOT NULL DEFAULT 'PENDING',
  "accountUserId" UUID,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "patient_records_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "patient_records_patientCode_key" UNIQUE ("patientCode"),
  CONSTRAINT "patient_records_phone_key" UNIQUE ("phone"),
  CONSTRAINT "patient_records_accountUserId_key" UNIQUE ("accountUserId"),
  CONSTRAINT "patient_records_accountUserId_fkey"
    FOREIGN KEY ("accountUserId") REFERENCES "users"("id")
    ON DELETE SET NULL ON UPDATE CASCADE
);

-- Existing patient user IDs are reused as record IDs for a stable, lossless backfill.
INSERT INTO "patient_records" (
  "id",
  "patientCode",
  "fullName",
  "email",
  "phone",
  "birthDate",
  "gender",
  "address",
  "emergencyContactName",
  "emergencyContactPhone",
  "onboardingStatus",
  "accountUserId",
  "createdAt",
  "updatedAt"
)
SELECT
  u."id",
  COALESCE(pp."patientCode", 'PAT-LEGACY-' || REPLACE(u."id"::TEXT, '-', '')),
  u."fullName",
  u."email",
  u."phone",
  u."birthDate",
  u."gender",
  pp."address",
  pp."emergencyContactName",
  pp."emergencyContactPhone",
  COALESCE(pp."onboardingStatus", 'PENDING'::"PatientOnboardingStatus"),
  u."id",
  u."createdAt",
  u."updatedAt"
FROM "users" AS u
LEFT JOIN "patient_profiles" AS pp ON pp."userId" = u."id"
WHERE u."role" = 'PATIENT';

CREATE INDEX "patient_records_fullName_idx" ON "patient_records"("fullName");

ALTER TABLE "sessions" ADD COLUMN "patientRecordId" UUID;
UPDATE "sessions" AS s
SET "patientRecordId" = pr."id"
FROM "patient_records" AS pr
WHERE pr."accountUserId" = s."patientUserId";
ALTER TABLE "sessions"
  ADD CONSTRAINT "sessions_patientRecordId_fkey"
  FOREIGN KEY ("patientRecordId") REFERENCES "patient_records"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
CREATE INDEX "sessions_patientRecordId_idx" ON "sessions"("patientRecordId");

ALTER TABLE "encounters" ADD COLUMN "patientRecordId" UUID;
UPDATE "encounters" AS e
SET "patientRecordId" = pr."id"
FROM "patient_records" AS pr
WHERE pr."accountUserId" = e."patientUserId";
ALTER TABLE "encounters" ALTER COLUMN "patientUserId" DROP NOT NULL;
ALTER TABLE "encounters"
  ADD CONSTRAINT "encounters_patientRecordId_fkey"
  FOREIGN KEY ("patientRecordId") REFERENCES "patient_records"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "encounters"
  ADD CONSTRAINT "encounters_patient_identity_check"
  CHECK ("patientUserId" IS NOT NULL OR "patientRecordId" IS NOT NULL);
CREATE INDEX "encounters_patientRecordId_idx" ON "encounters"("patientRecordId");

CREATE TABLE "quick_calls" (
  "id" UUID NOT NULL,
  "createdByUserId" UUID NOT NULL,
  "patientRecordId" UUID,
  "encounterId" UUID,
  "expectedPhone" TEXT NOT NULL,
  "patientName" TEXT,
  "provider" "VideoProvider" NOT NULL,
  "status" "QuickCallStatus" NOT NULL DEFAULT 'WAITING',
  "startedAt" TIMESTAMPTZ,
  "endedAt" TIMESTAMPTZ,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "quick_calls_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "quick_calls_createdByUserId_fkey"
    FOREIGN KEY ("createdByUserId") REFERENCES "users"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "quick_calls_patientRecordId_fkey"
    FOREIGN KEY ("patientRecordId") REFERENCES "patient_records"("id")
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "quick_calls_encounterId_fkey"
    FOREIGN KEY ("encounterId") REFERENCES "encounters"("id")
    ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX "quick_calls_status_createdAt_idx" ON "quick_calls"("status", "createdAt");
CREATE INDEX "quick_calls_patientRecordId_idx" ON "quick_calls"("patientRecordId");
CREATE INDEX "quick_calls_encounterId_idx" ON "quick_calls"("encounterId");

ALTER TABLE "video_sessions" ALTER COLUMN "sessionId" DROP NOT NULL;
ALTER TABLE "video_sessions" ADD COLUMN "quickCallId" UUID;
ALTER TABLE "video_sessions"
  ADD CONSTRAINT "video_sessions_quickCallId_key" UNIQUE ("quickCallId"),
  ADD CONSTRAINT "video_sessions_quickCallId_fkey"
    FOREIGN KEY ("quickCallId") REFERENCES "quick_calls"("id")
    ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT "video_sessions_exactly_one_target_check"
    CHECK (
      ("sessionId" IS NOT NULL AND "quickCallId" IS NULL)
      OR ("sessionId" IS NULL AND "quickCallId" IS NOT NULL)
    );

CREATE TABLE "call_invites" (
  "id" UUID NOT NULL,
  "tokenHash" TEXT NOT NULL,
  "codeHash" TEXT NOT NULL,
  "expectedPhone" TEXT NOT NULL,
  "requiresAccount" BOOLEAN NOT NULL DEFAULT FALSE,
  "sessionId" UUID,
  "quickCallId" UUID,
  "createdByUserId" UUID NOT NULL,
  "failedAttempts" INTEGER NOT NULL DEFAULT 0,
  "expiresAt" TIMESTAMPTZ NOT NULL,
  "consumedAt" TIMESTAMPTZ,
  "revokedAt" TIMESTAMPTZ,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "call_invites_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "call_invites_tokenHash_key" UNIQUE ("tokenHash"),
  CONSTRAINT "call_invites_one_target_check"
    CHECK (
      ("sessionId" IS NOT NULL AND "quickCallId" IS NULL)
      OR ("sessionId" IS NULL AND "quickCallId" IS NOT NULL)
    ),
  CONSTRAINT "call_invites_sessionId_fkey"
    FOREIGN KEY ("sessionId") REFERENCES "sessions"("id")
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "call_invites_quickCallId_fkey"
    FOREIGN KEY ("quickCallId") REFERENCES "quick_calls"("id")
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "call_invites_createdByUserId_fkey"
    FOREIGN KEY ("createdByUserId") REFERENCES "users"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "call_invites_sessionId_expiresAt_idx" ON "call_invites"("sessionId", "expiresAt");
CREATE INDEX "call_invites_quickCallId_expiresAt_idx" ON "call_invites"("quickCallId", "expiresAt");

CREATE TABLE "call_access_grants" (
  "id" UUID NOT NULL,
  "inviteId" UUID NOT NULL,
  "tokenHash" TEXT NOT NULL,
  "expiresAt" TIMESTAMPTZ NOT NULL,
  "revokedAt" TIMESTAMPTZ,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "call_access_grants_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "call_access_grants_tokenHash_key" UNIQUE ("tokenHash"),
  CONSTRAINT "call_access_grants_inviteId_fkey"
    FOREIGN KEY ("inviteId") REFERENCES "call_invites"("id")
    ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "call_access_grants_inviteId_expiresAt_idx" ON "call_access_grants"("inviteId", "expiresAt");
