import { Prisma } from '@prisma/client';

type SessionTransaction = Prisma.TransactionClient;

async function lockEncounterSessionGroup(
  transaction: SessionTransaction,
  encounterId: string,
) {
  await transaction.$queryRaw`
    SELECT pg_advisory_xact_lock(
      hashtext('encounter_session_number'),
      hashtext(${encounterId})
    )
  `;
}

export async function renumberEncounterSessions(
  transaction: SessionTransaction,
  encounterId: string,
) {
  await lockEncounterSessionGroup(transaction, encounterId);
  await transaction.$executeRaw`
    WITH numbered_sessions AS (
      SELECT
        "id",
        ROW_NUMBER() OVER (
          ORDER BY COALESCE("scheduledStartAt", "requestedAt") ASC,
                   "requestedAt" ASC,
                   "id" ASC
        )::INTEGER AS "encounterSessionNumber"
      FROM "sessions"
      WHERE "encounterId" = ${encounterId}::uuid
    )
    UPDATE "sessions" AS session
    SET "encounterSessionNumber" = numbered_sessions."encounterSessionNumber"
    FROM numbered_sessions
    WHERE session."id" = numbered_sessions."id"
  `;
}
