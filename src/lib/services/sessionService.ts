import prisma from '@/lib/prisma';
import { SessionStatus, SessionModality, Prisma } from '@prisma/client';

export interface SessionFilterQuery {
  todayOnly?: boolean;
  startDate?: string;
  endDate?: string;
  status?: SessionStatus;
  modality?: SessionModality | 'ALL';
  search?: string;
}

export interface CreateSessionInput {
  patientUserId: string;
  serviceAreaId?: string;
  modality: SessionModality;
  scheduledStartAt: Date | string;
  scheduledEndAt: Date | string;
  cancellationReason?: string;
}

/**
 * Lists clinical sessions with filtering by date range, today-only toggle, status, modality, and search.
 */
export async function getSessions(filters: SessionFilterQuery) {
  const where: Prisma.SessionWhereInput = {};

  // Date filtering
  if (filters.todayOnly) {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
    where.scheduledStartAt = { gte: startOfToday, lte: endOfToday };
  } else if (filters.startDate || filters.endDate) {
    where.scheduledStartAt = {};
    if (filters.startDate) {
      where.scheduledStartAt.gte = new Date(filters.startDate);
    }
    if (filters.endDate) {
      const endD = new Date(filters.endDate);
      endD.setHours(23, 59, 59, 999);
      where.scheduledStartAt.lte = endD;
    }
  }

  // Status filter
  if (filters.status) {
    where.status = filters.status;
  }

  // Modality filter
  if (filters.modality && filters.modality !== 'ALL') {
    where.modality = filters.modality as SessionModality;
  }

  // Search by patient name, email, phone, or complaint
  if (filters.search?.trim()) {
    const term = filters.search.trim();
    where.OR = [
      { patient: { fullName: { contains: term, mode: 'insensitive' } } },
      { patient: { email: { contains: term, mode: 'insensitive' } } },
      { patient: { phone: { contains: term, mode: 'insensitive' } } },
      { notes: { some: { content: { contains: term, mode: 'insensitive' } } } },
    ];
  }

  const sessions = await prisma.session.findMany({
    where,
    include: {
      patient: {
        include: {
          patientProfile: true,
        },
      },
      psychologist: true,
      serviceArea: true,
      notes: {
        orderBy: { createdAt: 'desc' },
      },
      documents: true,
      statusHistory: {
        orderBy: { changedAt: 'desc' },
      },
    },
    orderBy: {
      scheduledStartAt: 'asc',
    },
  });

  return sessions.map((s) => ({
    id: s.id,
    sessionNumber: s.sessionNumber,
    patientUserId: s.patientUserId,
    patientName: s.patient.fullName,
    patientEmail: s.patient.email,
    patientPhone: s.patient.phone,
    patientCode: s.patient.patientProfile?.patientCode || null,
    serviceAreaId: s.serviceAreaId,
    serviceAreaName: s.serviceArea?.name || null,
    modality: s.modality,
    status: s.status,
    scheduledStartAt: s.scheduledStartAt.toISOString(),
    scheduledEndAt: s.scheduledEndAt.toISOString(),
    startedAt: s.startedAt?.toISOString() || null,
    endedAt: s.endedAt?.toISOString() || null,
    cancelledAt: s.cancelledAt?.toISOString() || null,
    cancellationReason: s.cancellationReason,
    notesCount: s.notes.length,
    latestNote: s.notes[0]?.content || null,
    documentsCount: s.documents.length,
  }));
}

/**
 * Gets full details of a specific session including clinical notes, status history, and patient info.
 */
export async function getSessionById(sessionId: string) {
  const session = await prisma.session.findUnique({
    where: { id: sessionId },
    include: {
      patient: {
        include: {
          patientProfile: true,
        },
      },
      psychologist: true,
      serviceArea: true,
      notes: {
        orderBy: { createdAt: 'desc' },
      },
      documents: {
        orderBy: { createdAt: 'desc' },
      },
      statusHistory: {
        include: {
          changedBy: {
            select: { fullName: true, role: true },
          },
        },
        orderBy: { changedAt: 'desc' },
      },
    },
  });

  if (!session) return null;

  return {
    id: session.id,
    sessionNumber: session.sessionNumber,
    patientUserId: session.patientUserId,
    patientName: session.patient.fullName,
    patientEmail: session.patient.email,
    patientPhone: session.patient.phone,
    patientCode: session.patient.patientProfile?.patientCode || null,
    emergencyContactName: session.patient.patientProfile?.emergencyContactName || null,
    emergencyContactPhone: session.patient.patientProfile?.emergencyContactPhone || null,
    serviceAreaId: session.serviceAreaId,
    serviceAreaName: session.serviceArea?.name || null,
    modality: session.modality,
    status: session.status,
    scheduledStartAt: session.scheduledStartAt.toISOString(),
    scheduledEndAt: session.scheduledEndAt.toISOString(),
    startedAt: session.startedAt?.toISOString() || null,
    endedAt: session.endedAt?.toISOString() || null,
    cancelledAt: session.cancelledAt?.toISOString() || null,
    cancellationReason: session.cancellationReason,
    notes: session.notes.map((n) => ({
      id: n.id,
      content: n.content,
      createdAt: n.createdAt.toISOString(),
    })),
    documents: session.documents.map((d) => ({
      id: d.id,
      fileName: d.fileName,
      mimeType: d.mimeType,
      sizeBytes: Number(d.sizeBytes),
      createdAt: d.createdAt.toISOString(),
    })),
    statusHistory: session.statusHistory.map((h) => ({
      id: h.id,
      fromStatus: h.fromStatus,
      toStatus: h.toStatus,
      changedByName: h.changedBy.fullName,
      reason: h.reason,
      changedAt: h.changedAt.toISOString(),
    })),
  };
}

/**
 * Updates a session's status with an audit trail entry in `SessionStatusHistory`.
 */
export async function updateSessionStatus(
  sessionId: string,
  toStatus: SessionStatus,
  changedByUserId: string,
  reason?: string
) {
  const currentSession = await prisma.session.findUnique({
    where: { id: sessionId },
    select: { status: true },
  });

  if (!currentSession) {
    throw new Error('Sessão não encontrada.');
  }

  const fromStatus = currentSession.status;
  const now = new Date();

  // Additional timestamps based on target status
  const updateData: Prisma.SessionUpdateInput = {
    status: toStatus,
  };

  if (toStatus === SessionStatus.CONFIRMED && !currentSession.status) {
    updateData.confirmedAt = now;
  } else if (toStatus === SessionStatus.IN_PROGRESS) {
    updateData.startedAt = now;
  } else if (toStatus === SessionStatus.COMPLETED) {
    updateData.endedAt = now;
  } else if (toStatus === SessionStatus.CANCELLED) {
    updateData.cancelledAt = now;
    if (reason) updateData.cancellationReason = reason;
  }

  const [updatedSession] = await prisma.$transaction([
    prisma.session.update({
      where: { id: sessionId },
      data: updateData,
    }),
    prisma.sessionStatusHistory.create({
      data: {
        sessionId,
        fromStatus,
        toStatus,
        changedByUserId,
        reason: reason || null,
      },
    }),
  ]);

  return updatedSession;
}

/**
 * Creates a clinical note associated with a session.
 */
export async function createSessionNote(
  sessionId: string,
  psychologistUserId: string,
  content: string
) {
  if (!content || !content.trim()) {
    throw new Error('O conteúdo da nota clínica não pode estar vazio.');
  }

  const note = await prisma.sessionNote.create({
    data: {
      sessionId,
      psychologistUserId,
      content: content.trim(),
    },
  });

  return {
    id: note.id,
    sessionId: note.sessionId,
    content: note.content,
    createdAt: note.createdAt.toISOString(),
  };
}
