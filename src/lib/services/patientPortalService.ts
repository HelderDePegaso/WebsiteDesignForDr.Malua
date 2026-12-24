import { PatientTaskStatus, SessionModality, SessionStatus, UserRole } from '@prisma/client';
import prisma from '@/lib/prisma';
import { getCallGrant } from '@/lib/video/callAccessService';
import { canJoinScheduledVideoSession } from '@/lib/video/sessionJoinPolicy';

export class PatientPortalError extends Error {
  constructor(message: string, readonly statusCode: number) {
    super(message);
    this.name = 'PatientPortalError';
  }
}

function isSessionActiveForJoin(session: {
  modality: SessionModality;
  status: SessionStatus;
  scheduledStartAt: Date | null;
  scheduledEndAt: Date | null;
}) {
  return canJoinScheduledVideoSession(session);
}

export async function getPatientOverview(userId: string) {
  const user = await prisma.user.findFirst({
    where: { id: userId, role: UserRole.PATIENT, status: 'ACTIVE' },
    select: {
      id: true,
      patientProfile: { select: { patientCode: true, fullName: true } },
    },
  });
  if (!user) throw new PatientPortalError('Conta de paciente não encontrada ou inativa.', 404);

  const [sessions, encounters, diagnoses] = await Promise.all([
    getPatientSessions(userId),
    prisma.encounter.findMany({
      where: { patientUserId: userId },
      select: {
        id: true,
        title: true,
        status: true,
        presentedComplaint: true,
        openedAt: true,
        closedAt: true,
      },
      orderBy: { openedAt: 'desc' },
    }),
    prisma.clinicalEvolution.findMany({
      where: { patientUserId: userId, assessment: { not: null } },
      select: { id: true, title: true, assessment: true, sessionNumber: true, evolutionDate: true },
      orderBy: { evolutionDate: 'desc' },
      take: 10,
    }),
  ]);

  return {
    patient: {
      fullName: user.patientProfile?.fullName || '',
      patientCode: user.patientProfile?.patientCode || null,
    },
    sessions,
    encounters: encounters.map((encounter) => ({
      id: encounter.id,
      title: encounter.title,
      status: encounter.status,
      presentedComplaint: encounter.presentedComplaint,
      openedAt: encounter.openedAt.toISOString(),
      closedAt: encounter.closedAt?.toISOString() || null,
    })),
    diagnoses: diagnoses.map((diagnosis) => ({
      id: diagnosis.id,
      title: diagnosis.title,
      assessment: diagnosis.assessment,
      sessionNumber: diagnosis.sessionNumber,
      date: diagnosis.evolutionDate.toISOString(),
    })),
    stats: {
      encounters: encounters.length,
      sessions: sessions.length,
      attendedSessions: sessions.filter((session) => session.status === SessionStatus.COMPLETED).length,
      unattendedSessions: sessions.filter((session) => session.status === SessionStatus.NO_SHOW).length,
    },
  };
}

export async function getPatientSessions(userId: string) {
  const sessions = await prisma.session.findMany({
    where: {
      patientUserId: userId,
    },
    select: {
      id: true,
      sessionNumber: true,
      encounterSessionNumber: true,
      modality: true,
      status: true,
      scheduledStartAt: true,
      scheduledEndAt: true,
      serviceArea: { select: { name: true } },
      patientTasks: {
        select: { id: true, status: true, title: true, dueAt: true },
        orderBy: [{ status: 'asc' }, { dueAt: 'asc' }, { createdAt: 'desc' }],
      },
      documents: {
        select: { id: true, fileName: true, sizeBytes: true, createdAt: true },
        orderBy: { createdAt: 'desc' },
      },
      _count: { select: { notes: true } },
    },
    orderBy: [{ scheduledStartAt: 'desc' }, { requestedAt: 'desc' }],
  });

  return sessions.map((session) => {
    const pendingTasks = session.patientTasks.filter((task) => task.status === PatientTaskStatus.PENDING);
    return {
      id: session.id,
      sessionNumber: session.sessionNumber,
      encounterSessionNumber: session.encounterSessionNumber,
      modality: session.modality,
      status: session.status,
      scheduledStartAt: session.scheduledStartAt?.toISOString() || null,
      scheduledEndAt: session.scheduledEndAt?.toISOString() || null,
      serviceAreaName: session.serviceArea?.name || null,
      tasks: session.patientTasks.map((task) => ({
        id: task.id,
        title: task.title,
        status: task.status,
        dueAt: task.dueAt?.toISOString() || null,
      })),
      documents: session.documents.map((document) => ({
        id: document.id,
        fileName: document.fileName,
        sizeBytes: Number(document.sizeBytes),
        createdAt: document.createdAt.toISOString(),
      })),
      noteCount: session._count.notes,
      pendingTaskCount: pendingTasks.length,
      canJoin: isSessionActiveForJoin(session),
    };
  });
}

export async function getPatientSessionDetails(input: {
  sessionId: string;
  userId?: string;
  callAccessToken?: string;
}) {
  let guestGrant: Awaited<ReturnType<typeof getCallGrant>> = null;
  if (!input.userId) {
    guestGrant = await getCallGrant(
      input.callAccessToken,
      { sessionId: input.sessionId },
      { allowEndedSessionView: true },
    );
    if (!guestGrant) throw new PatientPortalError('Não tem autorização para consultar esta sessão.', 403);
  }

  const session = await prisma.session.findFirst({
    where: {
      id: input.sessionId,
      ...(input.userId
        ? {
            patientUserId: input.userId,
          }
        : {}),
    },
    select: {
      id: true,
      sessionNumber: true,
      encounterSessionNumber: true,
      modality: true,
      status: true,
      scheduledStartAt: true,
      scheduledEndAt: true,
      startedAt: true,
      endedAt: true,
      serviceArea: { select: { name: true } },
      patientTasks: {
        select: {
          id: true,
          title: true,
          description: true,
          status: true,
          dueAt: true,
          completedAt: true,
        },
        orderBy: [{ status: 'asc' }, { dueAt: 'asc' }, { createdAt: 'desc' }],
      },
      documents: {
        select: {
          id: true,
          fileName: true,
          mimeType: true,
          sizeBytes: true,
          createdAt: true,
        },
        orderBy: { createdAt: 'desc' },
      },
    },
  });
  if (!session) throw new PatientPortalError('Sessão não encontrada.', 404);

  return {
    id: session.id,
    sessionNumber: session.sessionNumber,
    encounterSessionNumber: session.encounterSessionNumber,
    modality: session.modality,
    status: session.status,
    scheduledStartAt: session.scheduledStartAt?.toISOString() || null,
    scheduledEndAt: session.scheduledEndAt?.toISOString() || null,
    startedAt: session.startedAt?.toISOString() || null,
    endedAt: session.endedAt?.toISOString() || null,
    serviceAreaName: session.serviceArea?.name || null,
    anonymousAccess: !input.userId,
    canJoin: isSessionActiveForJoin(session),
    tasks: session.patientTasks.map((task) => ({
      id: task.id,
      title: task.title,
      description: task.description,
      status: task.status,
      dueAt: task.dueAt?.toISOString() || null,
      completedAt: task.completedAt?.toISOString() || null,
    })),
    documents: session.documents.map((document) => ({
      id: document.id,
      fileName: document.fileName,
      mimeType: document.mimeType,
      sizeBytes: Number(document.sizeBytes),
      createdAt: document.createdAt.toISOString(),
    })),
  };
}

export async function createPatientTask(input: {
  sessionId: string;
  clinicianId: string;
  clinicianRole: UserRole;
  title: string;
  description?: string;
  dueAt?: string;
}) {
  const session = await prisma.session.findUnique({
    where: { id: input.sessionId },
    select: { id: true, psychologistUserId: true },
  });
  if (!session) throw new PatientPortalError('Sessão não encontrada.', 404);
  if (input.clinicianRole === UserRole.PSYCHOLOGIST && session.psychologistUserId !== input.clinicianId) {
    throw new PatientPortalError('Acesso negado a esta sessão.', 403);
  }

  const title = input.title.trim();
  if (!title || title.length > 160) {
    throw new PatientPortalError('O título da tarefa é obrigatório e deve ter até 160 caracteres.', 400);
  }
  const description = input.description?.trim();
  if (description && description.length > 4000) {
    throw new PatientPortalError('A descrição da tarefa deve ter até 4000 caracteres.', 400);
  }
  const dueAt = input.dueAt ? new Date(input.dueAt) : null;
  if (dueAt && Number.isNaN(dueAt.getTime())) {
    throw new PatientPortalError('A data limite da tarefa é inválida.', 400);
  }

  const task = await prisma.patientTask.create({
    data: {
      sessionId: session.id,
      createdByUserId: input.clinicianId,
      title,
      description: description || null,
      dueAt,
    },
    select: { id: true, title: true, status: true },
  });
  return task;
}

export async function updatePatientTaskStatus(input: {
  taskId: string;
  sessionId: string;
  completed: boolean;
  userId?: string;
  callAccessToken?: string;
}) {
  const task = await prisma.patientTask.findUnique({
    where: { id: input.taskId },
    select: {
      id: true,
      sessionId: true,
      session: {
        select: {
          patientUserId: true,
        },
      },
    },
  });
  if (!task || task.sessionId !== input.sessionId) {
    throw new PatientPortalError('Tarefa não encontrada.', 404);
  }

  if (input.userId) {
    if (
      task.session.patientUserId !== input.userId
    ) {
      throw new PatientPortalError('Não tem autorização para atualizar esta tarefa.', 403);
    }
  } else {
    const grant = await getCallGrant(
      input.callAccessToken,
      { sessionId: task.sessionId },
      { allowEndedSessionView: true },
    );
    if (!grant) throw new PatientPortalError('Não tem autorização para atualizar esta tarefa.', 403);
  }

  return prisma.patientTask.update({
    where: { id: task.id },
    data: input.completed
      ? { status: PatientTaskStatus.COMPLETED, completedAt: new Date() }
      : { status: PatientTaskStatus.PENDING, completedAt: null },
    select: { id: true, status: true, completedAt: true },
  });
}
