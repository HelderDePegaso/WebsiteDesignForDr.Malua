-- CreateTable
CREATE TABLE IF NOT EXISTS "treatment_plans" (
    "id" UUID NOT NULL,
    "patientUserId" UUID NOT NULL,
    "psychologistUserId" UUID NOT NULL,
    "encounterId" UUID,
    "approach" TEXT,
    "goals" TEXT,
    "procedures" TEXT,
    "frequency" TEXT,
    "estimatedDuration" TEXT, 
    "medications" TEXT,
    "contraindications" TEXT,
    "notes" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "treatment_plans_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "treatment_plans_patientUserId_idx" ON "treatment_plans"("patientUserId");

-- AddForeignKey
DO $$ BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'treatment_plans_patientUserId_fkey'
    ) THEN
        ALTER TABLE "treatment_plans" ADD CONSTRAINT "treatment_plans_patientUserId_fkey" FOREIGN KEY ("patientUserId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'treatment_plans_psychologistUserId_fkey'
    ) THEN
        ALTER TABLE "treatment_plans" ADD CONSTRAINT "treatment_plans_psychologistUserId_fkey" FOREIGN KEY ("psychologistUserId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'treatment_plans_encounterId_fkey'
    ) THEN
        ALTER TABLE "treatment_plans" ADD CONSTRAINT "treatment_plans_encounterId_fkey" FOREIGN KEY ("encounterId") REFERENCES "encounters"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;
