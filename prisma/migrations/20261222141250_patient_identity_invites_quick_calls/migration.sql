/*
  Warnings:

  - A unique constraint covering the columns `[quickCallId]` on the table `video_sessions` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "QuickCallStatus" AS ENUM ('WAITING', 'IN_PROGRESS', 'ENDED', 'CANCELLED');

-- AlterEnum
ALTER TYPE "UserRole" ADD VALUE 'PSYCHOLOGIST';

-- AlterTable
ALTER TABLE "encounters" ADD COLUMN     "patientRecordId" UUID,
ALTER COLUMN "patientUserId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "sessions" ADD COLUMN     "patientRecordId" UUID;

-- AlterTable
ALTER TABLE "video_sessions" ADD COLUMN     "quickCallId" UUID,
ALTER COLUMN "sessionId" DROP NOT NULL;

-- CreateTable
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
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "patient_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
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
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "quick_calls_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "call_invites" (
    "id" UUID NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "codeHash" TEXT NOT NULL,
    "expectedPhone" TEXT NOT NULL,
    "requiresAccount" BOOLEAN NOT NULL DEFAULT false,
    "sessionId" UUID,
    "quickCallId" UUID,
    "createdByUserId" UUID NOT NULL,
    "failedAttempts" INTEGER NOT NULL DEFAULT 0,
    "expiresAt" TIMESTAMPTZ NOT NULL,
    "consumedAt" TIMESTAMPTZ,
    "revokedAt" TIMESTAMPTZ,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "call_invites_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "call_access_grants" (
    "id" UUID NOT NULL,
    "inviteId" UUID NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMPTZ NOT NULL,
    "revokedAt" TIMESTAMPTZ,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "call_access_grants_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "patient_records_patientCode_key" ON "patient_records"("patientCode");

-- CreateIndex
CREATE UNIQUE INDEX "patient_records_phone_key" ON "patient_records"("phone");

-- CreateIndex
CREATE UNIQUE INDEX "patient_records_accountUserId_key" ON "patient_records"("accountUserId");

-- CreateIndex
CREATE INDEX "patient_records_fullName_idx" ON "patient_records"("fullName");

-- CreateIndex
CREATE INDEX "quick_calls_status_createdAt_idx" ON "quick_calls"("status", "createdAt");

-- CreateIndex
CREATE INDEX "quick_calls_patientRecordId_idx" ON "quick_calls"("patientRecordId");

-- CreateIndex
CREATE UNIQUE INDEX "call_invites_tokenHash_key" ON "call_invites"("tokenHash");

-- CreateIndex
CREATE INDEX "call_invites_sessionId_expiresAt_idx" ON "call_invites"("sessionId", "expiresAt");

-- CreateIndex
CREATE INDEX "call_invites_quickCallId_expiresAt_idx" ON "call_invites"("quickCallId", "expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "call_access_grants_tokenHash_key" ON "call_access_grants"("tokenHash");

-- CreateIndex
CREATE INDEX "call_access_grants_inviteId_expiresAt_idx" ON "call_access_grants"("inviteId", "expiresAt");

-- CreateIndex
CREATE INDEX "encounters_patientRecordId_idx" ON "encounters"("patientRecordId");

-- CreateIndex
CREATE INDEX "sessions_patientRecordId_idx" ON "sessions"("patientRecordId");

-- CreateIndex
CREATE INDEX "sessions_encounterId_idx" ON "sessions"("encounterId");

-- CreateIndex
CREATE UNIQUE INDEX "video_sessions_quickCallId_key" ON "video_sessions"("quickCallId");

-- AddForeignKey
ALTER TABLE "patient_records" ADD CONSTRAINT "patient_records_accountUserId_fkey" FOREIGN KEY ("accountUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_patientRecordId_fkey" FOREIGN KEY ("patientRecordId") REFERENCES "patient_records"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "video_sessions" ADD CONSTRAINT "video_sessions_quickCallId_fkey" FOREIGN KEY ("quickCallId") REFERENCES "quick_calls"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quick_calls" ADD CONSTRAINT "quick_calls_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quick_calls" ADD CONSTRAINT "quick_calls_patientRecordId_fkey" FOREIGN KEY ("patientRecordId") REFERENCES "patient_records"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quick_calls" ADD CONSTRAINT "quick_calls_encounterId_fkey" FOREIGN KEY ("encounterId") REFERENCES "encounters"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "call_invites" ADD CONSTRAINT "call_invites_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "call_invites" ADD CONSTRAINT "call_invites_quickCallId_fkey" FOREIGN KEY ("quickCallId") REFERENCES "quick_calls"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "call_invites" ADD CONSTRAINT "call_invites_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "call_access_grants" ADD CONSTRAINT "call_access_grants_inviteId_fkey" FOREIGN KEY ("inviteId") REFERENCES "call_invites"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "encounters" ADD CONSTRAINT "encounters_patientRecordId_fkey" FOREIGN KEY ("patientRecordId") REFERENCES "patient_records"("id") ON DELETE CASCADE ON UPDATE CASCADE;
