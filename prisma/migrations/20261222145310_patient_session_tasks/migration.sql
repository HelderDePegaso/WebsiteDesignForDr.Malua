-- CreateEnum
CREATE TYPE "PatientTaskStatus" AS ENUM ('PENDING', 'COMPLETED');

-- CreateTable
CREATE TABLE "patient_tasks" (
    "id" UUID NOT NULL,
    "sessionId" UUID NOT NULL,
    "createdByUserId" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "status" "PatientTaskStatus" NOT NULL DEFAULT 'PENDING',
    "dueAt" TIMESTAMPTZ,
    "completedAt" TIMESTAMPTZ,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "patient_tasks_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "patient_tasks_sessionId_status_idx" ON "patient_tasks"("sessionId", "status");

-- AddForeignKey
ALTER TABLE "patient_tasks" ADD CONSTRAINT "patient_tasks_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "patient_tasks" ADD CONSTRAINT "patient_tasks_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
