import prisma from '@/lib/prisma';
import { getConfiguredVideoProvider } from '@/lib/video/videoProviderConfig';
import { SessionStatus, SessionModality, UserRole, UserStatus, PatientOnboardingStatus, Prisma } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { randomBytes } from 'node:crypto';
import { generateNextPatientCode } from './patientService';
import { isValidPhone, normalizePhone } from '@/lib/auth/identifier';

export interface SessionFilterQuery {
  todayOnly?: boolean;
  startDate?: string;
  endDate?: string;
  status?: SessionStatus;
  modality?: SessionModality | 'ALL';
  search?: string;
  psychologistUserId?: string;
}

export interface CreateSessionInput {
  patientUserId: string;
  serviceAreaId?: string;
  modality: SessionModality;
  scheduledStartAt?: Date | string | null;
  scheduledEndAt?: Date | string | null;
  cancellationReason?: string;
}

export interface PublicBookingInput {
  fullName: string;
  email?: string | null;
  phone?: string;
  serviceAreaId?: string;
  serviceAreaName?: string;
  modality?: SessionModality;
  scheduledStartAt?: Date | string | null;
  message?: string;
}

/**
 * Lists clinical sessions with filtering by date range, today-only toggle, status, modality, and search.
 */
export async function getSessions(filters: SessionFilterQuery) {
  const where: Prisma.SessionWhereInput = {};
  if (filters.psychologistUserId) where.psychologistUserId = filters.psychologistUserId;

  // Status filter
  if (filters.status) {
    where.status = filters.status;
  }

  // Date filtering: if status is explicitly REQUESTED, do not restrict strictly to today unless requested
  if (filters.todayOnly && filters.status !== SessionStatus.REQUESTED) {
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
    patientName: s.patient.patientProfile?.fullName || s.patient.fullName,
    patientEmail: s.patient.patientProfile?.email || s.patient.email,
    patientPhone: s.patient.patientProfile?.phone || s.patient.phone,
    patientCode: s.patient.patientProfile?.patientCode || null,
    isAnonymous: Boolean(s.patient.patientProfile?.isAnonymous),
    serviceAreaId: s.serviceAreaId,
    serviceAreaName: s.serviceArea?.name || null,
    modality: s.modality,
    status: s.status,
    scheduledStartAt: s.scheduledStartAt ? s.scheduledStartAt.toISOString() : null,
    scheduledEndAt: s.scheduledEndAt ? s.scheduledEndAt.toISOString() : null,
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
export async function getSessionById(sessionId: string, psychologistUserId?: string) {
  const session = await prisma.session.findUnique({
    where: { id: sessionId, ...(psychologistUserId ? { psychologistUserId } : {}) },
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
    patientName: session.patient.patientProfile?.fullName || session.patient.fullName,
    patientEmail: session.patient.patientProfile?.email || session.patient.email,
    patientPhone: session.patient.patientProfile?.phone || session.patient.phone,
    patientCode: session.patient.patientProfile?.patientCode || null,
    isAnonymous: Boolean(session.patient.patientProfile?.isAnonymous),
    emergencyContactName: session.patient.patientProfile?.emergencyContactName || null,
    emergencyContactPhone: session.patient.patientProfile?.emergencyContactPhone || null,
    serviceAreaId: session.serviceAreaId,
    serviceAreaName: session.serviceArea?.name || null,
    modality: session.modality,
    status: session.status,
    scheduledStartAt: session.scheduledStartAt ? session.scheduledStartAt.toISOString() : null,
    scheduledEndAt: session.scheduledEndAt ? session.scheduledEndAt.toISOString() : null,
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
  reason?: string,
  scheduledStartAt?: Date | string | null,
  scheduledEndAt?: Date | string | null,
  userRole?: UserRole,
) {
  const currentSession = await prisma.session.findUnique({
    where: { id: sessionId },
    select: { status: true, psychologistUserId: true },
  });

  if (!currentSession) {
    throw new Error('Sessão não encontrada.');
  }
  if (userRole === UserRole.PSYCHOLOGIST && currentSession.psychologistUserId !== changedByUserId) {
    throw new Error('Acesso negado a esta sessão.');
  }

  const fromStatus = currentSession.status;
  const now = new Date();

  // Additional timestamps based on target status
  const updateData: Prisma.SessionUpdateInput = {
    status: toStatus,
  };

  if (scheduledStartAt !== undefined) {
    const sStart = scheduledStartAt ? new Date(scheduledStartAt) : null;
    updateData.scheduledStartAt = sStart;

    if (scheduledEndAt !== undefined) {
      updateData.scheduledEndAt = scheduledEndAt ? new Date(scheduledEndAt) : null;
    } else if (sStart) {
      updateData.scheduledEndAt = new Date(sStart.getTime() + 50 * 60 * 1000);
    }
  }

  if (toStatus === SessionStatus.CONFIRMED) {
    // Check if patient was newly created via booking and is currently INACTIVE
    const sessionWithPatient = await prisma.session.findUnique({
      where: { id: sessionId },
      select: {
        patientUserId: true,
        patient: {
          select: {
            id: true,
            status: true,
            isNewViaBooking: true,
          },
        },
      },
    });

    if (sessionWithPatient?.patient) {
      const p = sessionWithPatient.patient;
      if (p.isNewViaBooking === true && p.status === UserStatus.INACTIVE) {
        await prisma.user.update({
          where: { id: p.id },
          data: {
            status: UserStatus.ACTIVE,
            isNewViaBooking: false,
          },
        });
      }
    }

    // TODO: Notificar o solicitante/paciente sobre a confirmação do pedido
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
        reason: reason || (toStatus === SessionStatus.CONFIRMED ? 'Consulta confirmada pelo clínico.' : null),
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

/**
 * Creates a public appointment booking request submitted from the homepage (#contacto).
 * If date/time is NOT provided by frontend, scheduledStartAt and scheduledEndAt remain null.
 */
export async function createPublicBookingRequest(input: PublicBookingInput) {
  const videoProvider = getConfiguredVideoProvider();
  const email = input.email?.trim() ? input.email.trim().toLowerCase() : null;
  const fullName = input.fullName.trim();
  const rawPhone = input.phone?.trim() || null;
  if (!rawPhone || !isValidPhone(rawPhone)) {
    throw new Error('O telefone deve conter apenas algarismos.');
  }
  const phone = normalizePhone(rawPhone);

  // 1. Find or create patient user
  const matchingProfile = await prisma.patientProfile.findFirst({
    where: { OR: [...(email ? [{ email }] : []), ...(phone ? [{ phone }] : [])] },
    include: { user: { include: { patientProfile: true } } },
  });
  let patientUser = matchingProfile?.user || await prisma.user.findFirst({
    where: {
      OR: [
        ...(email ? [{ email }] : []),
        ...(phone ? [{ phone }] : []),
      ],
      role: UserRole.PATIENT,
    },
    include: { patientProfile: true },
  });

  if (!patientUser) {
    const patientCode = await generateNextPatientCode();
    const defaultPassword = await bcrypt.hash(randomBytes(32).toString('base64url'), 10);

    patientUser = await prisma.user.create({
      data: {
        fullName,
        email,
        phone,
        passwordHash: defaultPassword,
        role: UserRole.PATIENT,
        status: UserStatus.INACTIVE, // Pending confirmation
        isNewViaBooking: true,       // Marked as new user via booking
        patientProfile: {
          create: {
            patientCode,
            fullName: input.fullName,
            email: input.email || null,
            phone,
            onboardingStatus: PatientOnboardingStatus.PENDING,
          },
        },
      },
      include: { patientProfile: true },
    });
  }

  if (!patientUser.patientProfile) {
    patientUser = await prisma.user.update({
      where: { id: patientUser.id },
      data: {
        patientProfile: {
          create: {
            patientCode: await generateNextPatientCode(),
            fullName: patientUser.fullName,
            email: patientUser.email,
            phone: patientUser.phone,
          },
        },
      },
      include: { patientProfile: true },
    });
  }

  // 2. Find psychologist/admin user
  const adminUser = await prisma.user.findFirst({
    where: { role: { in: [UserRole.ADMIN, UserRole.PSYCHOLOGIST] } },
    orderBy: { createdAt: 'asc' },
  });
  if (!adminUser) throw new Error('Utilizador Administrador não encontrado.');

  // 3. Resolve service area if provided by ID or by name search
  let serviceAreaId: string | null = null;
  if (input.serviceAreaId) {
    const area = await prisma.serviceArea.findUnique({ where: { id: input.serviceAreaId } });
    if (area) serviceAreaId = area.id;
  } else if (input.serviceAreaName) {
    const area = await prisma.serviceArea.findFirst({
      where: { name: { contains: input.serviceAreaName, mode: 'insensitive' } },
    });
    if (area) serviceAreaId = area.id;
  }

  // 4. Process optional start & end date
  let scheduledStartAt: Date | null = null;
  let scheduledEndAt: Date | null = null;

  if (input.scheduledStartAt) {
    const parsed = new Date(input.scheduledStartAt);
    if (!isNaN(parsed.getTime())) {
      scheduledStartAt = parsed;
      scheduledEndAt = new Date(parsed.getTime() + 50 * 60 * 1000);
    }
  }

  // 5. Create Session with status REQUESTED
  const modality = input.modality || SessionModality.ONLINE;

  if (!patientUser.patientProfile) throw new Error('Ficha clínica do paciente não encontrada.');

  const session = await prisma.session.create({
    data: {
      videoProvider,
      patientUserId: patientUser.id,
      psychologistUserId: adminUser.id,
      serviceAreaId,
      modality,
      status: SessionStatus.REQUESTED,
      scheduledStartAt,
      scheduledEndAt,
      createdByUserId: patientUser.id,
      ...(input.message?.trim()
        ? {
            notes: {
              create: {
                psychologistUserId: adminUser.id,
                content: `[Pedido de Agendamento Público]: ${input.message.trim()}`,
              },
            },
          }
        : {}),
      statusHistory: {
        create: {
          fromStatus: null,
          toStatus: SessionStatus.REQUESTED,
          changedByUserId: patientUser.id,
          reason: 'Pedido de consulta registado via formulário público de contacto.',
        },
      },
    },
    include: {
      patient: { include: { patientProfile: true } },
      serviceArea: true,
    },
  });

  // 6. Create Notification for Admin
  const dateInfo = scheduledStartAt
    ? `para ${scheduledStartAt.toLocaleDateString('pt-PT')} às ${scheduledStartAt.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' })}`
    : 'com data/horário a definir pelo clínico';

  await prisma.notification.create({
    data: {
      userId: adminUser.id,
      type: 'APPOINTMENT',
      title: '🗓️ Nova Consulta Solicitada',
      message: `${fullName} solicitou uma consulta (${modality === 'ONLINE' ? 'Online' : 'Presencial'}) ${dateInfo}.`,
    },
  });

  return {
    id: session.id,
    sessionNumber: session.sessionNumber,
    patientName: session.patient.patientProfile?.fullName || session.patient.fullName,
    status: session.status,
    scheduledStartAt: session.scheduledStartAt ? session.scheduledStartAt.toISOString() : null,
  };
}
