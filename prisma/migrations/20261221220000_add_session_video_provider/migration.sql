CREATE TYPE "VideoProvider" AS ENUM ('DAILY', 'AGORA');

ALTER TABLE "sessions"
  ADD COLUMN "videoProvider" "VideoProvider" NOT NULL DEFAULT 'DAILY';

ALTER TABLE "video_sessions" ALTER COLUMN "roomUrl" DROP NOT NULL;

-- Preserva o provedor de salas já registadas, quando aplicável.
UPDATE "sessions" AS s
SET "videoProvider" = 'AGORA'
FROM "video_sessions" AS v
WHERE v."sessionId" = s."id" AND UPPER(v."provider") = 'AGORA';
