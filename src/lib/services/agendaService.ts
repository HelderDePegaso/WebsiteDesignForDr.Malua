import prisma from '@/lib/prisma';
import { getConfiguredVideoProvider } from '@/lib/video/videoProviderConfig';
import { SessionModality, SessionStatus, UserRole } from '@prisma/client';

export interface AgendaQuery {
  date: string; // YYYY-MM-DD
  modality?: SessionModality | 'ALL';
  psychologistUserId?: string;
}

export interface AgendaSlot {
  timeSlot: string; // e.g. "09:00 - 10:00"
  startAt: string;
  endAt: string;
  isAvailable: boolean;
  blockReason?: string | null;
  session?: {
    id: string;
    sessionNumber: number;
    patientName: string;
    patientEmail: string | null;
    modality: SessionModality;
    status: SessionStatus;
    isAnonymous: boolean;
    serviceAreaName: string | null;
  } | null;
}

/**
 * Computes calendar time slots for a given date by combining recurring working rules, exceptions, and existing bookings.
 */
export async function getAgendaByDate(query: AgendaQuery) {
  const targetDate = new Date(query.date);
  const startOfDay = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate(), 0, 0, 0, 0);
  const endOfDay = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate(), 23, 59, 59, 999);

  // JS weekday: 0 = Sun, 1 = Mon, ..., 6 = Sat
  const weekday = targetDate.getDay();

  // 1. Fetch psychologist admin user
  const psychologist = await prisma.user.findFirst({
    where: {
      role: { in: [UserRole.ADMIN, UserRole.PSYCHOLOGIST] },
      ...(query.psychologistUserId ? { id: query.psychologistUserId } : {}),
    },
    orderBy: { role: 'asc' },
    select: { id: true },
  });

  if (!psychologist) {
    return { slots: [], rules: [], exceptions: [], sessions: [] };
  }

  // 2. Fetch recurring rules for this weekday
  const rules = await prisma.availabilityRule.findMany({
    where: {
      psychologistUserId: psychologist.id,
      weekday,
      isActive: true,
    },
    orderBy: { startTime: 'asc' },
  });

  // 3. Fetch exceptions covering targetDate
  const exceptions = await prisma.availabilityException.findMany({
    where: {
      psychologistUserId: psychologist.id,
      startAt: { lte: endOfDay },
      endAt: { gte: startOfDay },
    },
  });

  // 4. Fetch sessions on targetDate
  const sessions = await prisma.session.findMany({
    where: {
      ...(query.psychologistUserId ? { psychologistUserId: query.psychologistUserId } : {}),
      scheduledStartAt: { gte: startOfDay, lte: endOfDay },
    },
    include: {
      patient: { include: { patientProfile: true } },
      serviceArea: true,
    },
    orderBy: { scheduledStartAt: 'asc' },
  });

  // Generate hourly slots from 08:00 to 19:00
  const slots: AgendaSlot[] = [];

  for (let hour = 8; hour < 19; hour++) {
    const slotStart = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate(), hour, 0, 0, 0);
    const slotEnd = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate(), hour + 1, 0, 0, 0);

    const timeSlotStr = `${String(hour).padStart(2, '0')}:00 - ${String(hour + 1).padStart(2, '0')}:00`;

    // Check if slot falls within working rules
    const matchesRule = rules.find((r) => {
      const [rStartH] = r.startTime.split(':').map(Number);
      const [rEndH] = r.endTime.split(':').map(Number);
      return hour >= rStartH && hour < rEndH;
    });

    // Check if slot is blocked by an exception
    const exception = exceptions.find((e) => e.startAt <= slotStart && e.endAt >= slotEnd);

    // Check if a session is booked in this slot
    const session = sessions.find((s) => {
      if (!s.scheduledStartAt) return false;
      const sStart = new Date(s.scheduledStartAt);
      return sStart.getHours() === hour;
    });

    let isAvailable = !!matchesRule && !exception && !session;
    let blockReason: string | null = null;

    if (exception) {
      isAvailable = false;
      blockReason = exception.reason || `Bloqueado (${exception.blockType})`;
    } else if (!matchesRule) {
      isAvailable = false;
      blockReason = 'Fora do horário de expediente';
    }

    slots.push({
      timeSlot: timeSlotStr,
      startAt: slotStart.toISOString(),
      endAt: slotEnd.toISOString(),
      isAvailable,
      blockReason,
      session: session
        ? {
            id: session.id,
            sessionNumber: session.sessionNumber,
            patientName: session.patient.patientProfile?.fullName || session.patient.fullName,
            patientEmail: session.patient.patientProfile?.email || session.patient.email,
            modality: session.modality,
            status: session.status,
            isAnonymous: Boolean(session.patient.patientProfile?.isAnonymous),
            serviceAreaName: session.serviceArea?.name || null,
          }
        : null,
    });
  }

  const representedSessions = new Set(slots.flatMap((slot) => slot.session ? [slot.session.id] : []));
  for (const session of sessions) {
    if (!session.scheduledStartAt || representedSessions.has(session.id)) continue;
    const startAt = session.scheduledStartAt;
    const endAt = session.scheduledEndAt || new Date(startAt.getTime() + 50 * 60 * 1000);
    slots.push({
      timeSlot: `${startAt.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' })} - ${endAt.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' })}`,
      startAt: startAt.toISOString(),
      endAt: endAt.toISOString(),
      isAvailable: false,
      blockReason: 'Agendamento fora do horário habitual',
      session: {
        id: session.id,
        sessionNumber: session.sessionNumber,
        patientName: session.patient.patientProfile?.fullName || session.patient.fullName,
        patientEmail: session.patient.patientProfile?.email || session.patient.email,
        modality: session.modality,
        status: session.status,
        isAnonymous: Boolean(session.patient.patientProfile?.isAnonymous),
        serviceAreaName: session.serviceArea?.name || null,
      },
    });
  }
  slots.sort((left, right) => left.startAt.localeCompare(right.startAt));

  // Filter by modality if requested
  const filteredSlots = query.modality && query.modality !== 'ALL'
    ? slots.filter((s) => !s.session || s.session.modality === query.modality)
    : slots;

  return {
    date: query.date,
    slots: filteredSlots,
    totalBooked: sessions.length,
    totalAvailable: slots.filter((s) => s.isAvailable).length,
  };
}

/**
 * Creates a new clinical session booking from the Agenda.
 */
export async function createBooking(data: {
  patientUserId: string;
  serviceAreaId?: string;
  modality: SessionModality;
  scheduledStartAt: Date | string;
  scheduledEndAt: Date | string;
  createdByUserId: string;
}) {
  const videoProvider = getConfiguredVideoProvider();
  // Use the clinician creating this booking, retaining admin support.
  const psychologist = await prisma.user.findFirst({
    where: {
      id: data.createdByUserId,
      role: { in: [UserRole.ADMIN, UserRole.PSYCHOLOGIST] },
    },
    select: { id: true },
  });

  if (!psychologist) {
    throw new Error('Utilizador clínico não encontrado.');
  }
  const patientProfile = await prisma.patientProfile.findUnique({
    where: { userId: data.patientUserId },
    select: { userId: true },
  });
  if (!patientProfile) throw new Error('Ficha clínica do paciente não encontrada.');

  const startD = new Date(data.scheduledStartAt);
  const endD = new Date(data.scheduledEndAt);

  // Check overlap with existing confirmed/in-progress/requested sessions
  const overlap = await prisma.session.findFirst({
    where: {
      psychologistUserId: psychologist.id,
      status: { in: [SessionStatus.REQUESTED, SessionStatus.CONFIRMED, SessionStatus.IN_PROGRESS] },
      OR: [
        {
          scheduledStartAt: { lte: startD },
          scheduledEndAt: { gt: startD },
        },
        {
          scheduledStartAt: { lt: endD },
          scheduledEndAt: { gte: endD },
        },
      ],
    },
  });

  if (overlap) {
    throw new Error('Já existe uma consulta agendada para o horário selecionado.');
  }

  const session = await prisma.session.create({
    data: {
      videoProvider,
      patientUserId: data.patientUserId,
      psychologistUserId: psychologist.id,
      serviceAreaId: data.serviceAreaId || null,
      modality: data.modality,
      status: SessionStatus.CONFIRMED, // Created directly by admin -> CONFIRMED
      scheduledStartAt: startD,
      scheduledEndAt: endD,
      confirmedAt: new Date(),
      createdByUserId: data.createdByUserId,
      statusHistory: {
        create: {
          fromStatus: null,
          toStatus: SessionStatus.CONFIRMED,
          changedByUserId: data.createdByUserId,
          reason: 'Consulta agendada diretamente pelo consultório',
        },
      },
    },
    include: {
      patient: { include: { patientProfile: true } },
      serviceArea: true,
    },
  });

  return {
    id: session.id,
    sessionNumber: session.sessionNumber,
    patientName: session.patient.patientProfile?.fullName || session.patient.fullName,
    patientEmail: session.patient.patientProfile?.email || session.patient.email || null,
    modality: session.modality,
    status: session.status,
    serviceAreaName: session.serviceArea?.name || null,
    scheduledStartAt: session.scheduledStartAt ? session.scheduledStartAt.toISOString() : null,
    scheduledEndAt: session.scheduledEndAt ? session.scheduledEndAt.toISOString() : null,
  };
}
