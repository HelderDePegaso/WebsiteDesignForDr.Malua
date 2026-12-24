import { EncounterStatus, Prisma, UserRole } from '@prisma/client';
import prisma from '@/lib/prisma';
import { VideoSessionError } from '@/lib/video/videoSessionService';
import { renumberEncounterSessions } from './encounterSessionNumber';

async function attachSessionToEncounter(
  transaction: Prisma.TransactionClient,
  sessionId: string,
  encounterId: string,
) {
  const session = await transaction.session.findUniqueOrThrow({
    where: { id: sessionId },
    select: { encounterId: true },
  });
  await transaction.session.update({ where: { id: sessionId }, data: { encounterId } });
  if (session.encounterId && session.encounterId !== encounterId) {
    await renumberEncounterSessions(transaction, session.encounterId);
  }
  await renumberEncounterSessions(transaction, encounterId);
}

export async function getOrCreateCallEncounter(input: {
  clinicianId: string;
  clinicianRole: UserRole;
  sessionId?: string;
  quickCallId?: string;
}) {
  if (Boolean(input.sessionId) === Boolean(input.quickCallId)) {
    throw new VideoSessionError('Indique uma única consulta ou chamada rápida.', 400);
  }

  return prisma.$transaction(async (transaction) => {
    let patientUserId: string | null = null;
    let title: string;

    if (input.sessionId) {
      const session = await transaction.session.findUnique({
        where: { id: input.sessionId },
        select: {
          id: true,
          sessionNumber: true,
          psychologistUserId: true,
          patientUserId: true,
          encounterId: true,
        },
      });
      if (!session) throw new VideoSessionError('Consulta não encontrada.', 404);
      if (input.clinicianRole === UserRole.PSYCHOLOGIST && session.psychologistUserId !== input.clinicianId) {
        throw new VideoSessionError('Acesso negado a esta consulta.', 403);
      }
      if (session.encounterId) {
        return transaction.encounter.findUniqueOrThrow({ where: { id: session.encounterId } });
      }
      patientUserId = session.patientUserId;
      title = `Atendimento clínico - Sessão #${session.sessionNumber}`;
    } else {
      const quickCall = await transaction.quickCall.findUnique({
        where: { id: input.quickCallId },
        select: {
          id: true,
          createdByUserId: true,
          patientUserId: true,
          encounterId: true,
          patientName: true,
          session: { select: { id: true } },
        },
      });
      if (!quickCall) throw new VideoSessionError('Chamada rápida não encontrada.', 404);
      if (input.clinicianRole === UserRole.PSYCHOLOGIST && quickCall.createdByUserId !== input.clinicianId) {
        throw new VideoSessionError('Acesso negado a esta chamada rápida.', 403);
      }
      if (quickCall.encounterId) {
        if (quickCall.session) await attachSessionToEncounter(transaction, quickCall.session.id, quickCall.encounterId);
        return transaction.encounter.findUniqueOrThrow({ where: { id: quickCall.encounterId } });
      }
      patientUserId = quickCall.patientUserId;
      title = `Atendimento clínico - ${quickCall.patientName || 'chamada rápida'}`;
    }

    if (!patientUserId) throw new VideoSessionError('A ficha de identidade clínica não está associada à chamada.', 409);

    let encounter = await transaction.encounter.findFirst({
      where: { patientUserId, status: EncounterStatus.OPEN },
      orderBy: { openedAt: 'desc' },
    });
    if (!encounter) {
      encounter = await transaction.encounter.create({
        data: {
          patientUserId,
          psychologistUserId: input.clinicianId,
          title,
          status: EncounterStatus.OPEN,
        },
      });
    }

    if (input.sessionId) {
      await attachSessionToEncounter(transaction, input.sessionId, encounter.id);
    } else {
      await transaction.quickCall.update({
        where: { id: input.quickCallId },
        data: { encounterId: encounter.id },
      });
      const linkedSession = await transaction.session.findUnique({
        where: { quickCallId: input.quickCallId },
        select: { id: true },
      });
      if (linkedSession) await attachSessionToEncounter(transaction, linkedSession.id, encounter.id);
    }

    return encounter;
  });
}
