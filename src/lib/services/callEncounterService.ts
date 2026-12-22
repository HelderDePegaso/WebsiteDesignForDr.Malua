import { EncounterStatus, UserRole } from '@prisma/client';
import prisma from '@/lib/prisma';
import { VideoSessionError } from '@/lib/video/videoSessionService';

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
    let patientRecordId: string | null = null;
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
          patientRecordId: true,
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
      patientRecordId = session.patientRecordId;
      patientUserId = session.patientUserId;
      title = `Atendimento clínico - Sessão #${session.sessionNumber}`;
    } else {
      const quickCall = await transaction.quickCall.findUnique({
        where: { id: input.quickCallId },
        select: {
          id: true,
          createdByUserId: true,
          patientRecordId: true,
          encounterId: true,
          patientName: true,
          patientRecord: { select: { accountUserId: true } },
        },
      });
      if (!quickCall) throw new VideoSessionError('Chamada rápida não encontrada.', 404);
      if (input.clinicianRole === UserRole.PSYCHOLOGIST && quickCall.createdByUserId !== input.clinicianId) {
        throw new VideoSessionError('Acesso negado a esta chamada rápida.', 403);
      }
      if (quickCall.encounterId) {
        return transaction.encounter.findUniqueOrThrow({ where: { id: quickCall.encounterId } });
      }
      patientRecordId = quickCall.patientRecordId;
      patientUserId = quickCall.patientRecord?.accountUserId || null;
      title = `Atendimento clínico - ${quickCall.patientName || 'chamada rápida'}`;
    }

    if (!patientRecordId) throw new VideoSessionError('A ficha de identidade clínica não está associada à chamada.', 409);

    let encounter = await transaction.encounter.findFirst({
      where: { patientRecordId, status: EncounterStatus.OPEN },
      orderBy: { openedAt: 'desc' },
    });
    if (!encounter) {
      encounter = await transaction.encounter.create({
        data: {
          patientRecordId,
          patientUserId,
          psychologistUserId: input.clinicianId,
          title,
          status: EncounterStatus.OPEN,
        },
      });
    }

    if (input.sessionId) {
      await transaction.session.update({
        where: { id: input.sessionId },
        data: { encounterId: encounter.id },
      });
    } else {
      await transaction.quickCall.update({
        where: { id: input.quickCallId },
        data: { encounterId: encounter.id },
      });
    }

    return encounter;
  });
}
