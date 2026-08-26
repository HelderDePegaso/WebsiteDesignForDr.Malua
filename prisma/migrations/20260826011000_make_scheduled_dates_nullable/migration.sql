-- AlterTable
ALTER TABLE "sessions" ALTER COLUMN "scheduledStartAt" DROP NOT NULL;
ALTER TABLE "sessions" ALTER COLUMN "scheduledEndAt" DROP NOT NULL;
