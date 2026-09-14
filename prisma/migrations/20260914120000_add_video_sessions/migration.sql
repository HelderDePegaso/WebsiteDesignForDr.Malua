-- CreateEnum
DO $$ BEGIN
    CREATE TYPE "VideoSessionStatus" AS ENUM ('PREPARING', 'ACTIVE', 'ENDED', 'FAILED');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- CreateTable
CREATE TABLE IF NOT EXISTS "video_sessions" (
    "id" UUID NOT NULL,
    "sessionId" UUID NOT NULL,
    "provider" TEXT NOT NULL DEFAULT 'DAILY',
    "roomName" TEXT NOT NULL,
    "roomUrl" TEXT NOT NULL,
    "status" "VideoSessionStatus" NOT NULL DEFAULT 'PREPARING',
    "startedAt" TIMESTAMPTZ,
    "endedAt" TIMESTAMPTZ,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "video_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "video_sessions_sessionId_key" ON "video_sessions"("sessionId");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "video_sessions_roomName_key" ON "video_sessions"("roomName");

-- AddForeignKey
DO $$ BEGIN
    ALTER TABLE "video_sessions" ADD CONSTRAINT "video_sessions_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;
