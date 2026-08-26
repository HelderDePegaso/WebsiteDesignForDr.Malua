import prisma from '@/lib/prisma';
import { SessionStatus, SessionModality, UserRole, UserStatus } from '@prisma/client';

export interface DashboardStats {
  sessionsToday: {
    total: number;
    online: number;
    presential: number;
    nextSessionTime: string | null;
  };
  activePatients: {
    total: number;
    newThisMonth: number;
  };
  requestedSessions: {
    total: number;
  };
  onlineSessionsThisMonth: {
    total: number;
  };
  todayAgendaList: Array<{
    id: string;
    sessionNumber: number;
    scheduledStartAt: string | null;
    scheduledEndAt: string | null;
    patientName: string;
    patientEmail: string | null;
    modality: SessionModality;
    status: SessionStatus;
    serviceAreaName: string | null;
  }>;
  clinicalAlerts: Array<{
    id: string;
    type: 'WARNING' | 'SUCCESS' | 'INFO';
    title: string;
    message: string;
  }>;
}

/**
 * Computes real-time KPI metrics and today's agenda list directly from PostgreSQL via Prisma.
 */
export async function getDashboardStats(): Promise<DashboardStats> {
  const now = new Date();
  
  // Start and end of today in Lisbon/UTC
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

  // Start of current month
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);

  // 1. Sessions Today
  const sessionsTodayList = await prisma.session.findMany({
    where: {
      scheduledStartAt: {
        gte: startOfToday,
        lte: endOfToday,
      },
    },
    include: {
      patient: true,
      serviceArea: true,
    },
    orderBy: {
      scheduledStartAt: 'asc',
    },
  });

  const totalToday = sessionsTodayList.length;
  const onlineToday = sessionsTodayList.filter((s) => s.modality === SessionModality.ONLINE).length;
  const presentialToday = sessionsTodayList.filter((s) => s.modality === SessionModality.PRESENTIAL).length;

  // Find next upcoming session today
  const nextSession = sessionsTodayList.find((s) => s.scheduledStartAt && new Date(s.scheduledStartAt) >= now);
  let nextSessionTime: string | null = null;
  if (nextSession && nextSession.scheduledStartAt) {
    const d = new Date(nextSession.scheduledStartAt);
    nextSessionTime = d.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' });
  }

  // 2. Active Patients count
  const activePatientsTotal = await prisma.user.count({
    where: {
      role: UserRole.PATIENT,
      status: UserStatus.ACTIVE,
    },
  });

  const newPatientsThisMonth = await prisma.user.count({
    where: {
      role: UserRole.PATIENT,
      status: UserStatus.ACTIVE,
      createdAt: {
        gte: startOfMonth,
      },
    },
  });

  // 3. Requested Sessions awaiting confirmation
  const requestedSessionsCount = await prisma.session.count({
    where: {
      status: SessionStatus.REQUESTED,
    },
  });

  // 4. Online Sessions this month
  const onlineSessionsMonthCount = await prisma.session.count({
    where: {
      modality: SessionModality.ONLINE,
      scheduledStartAt: {
        gte: startOfMonth,
      },
      status: {
        in: [SessionStatus.CONFIRMED, SessionStatus.COMPLETED, SessionStatus.IN_PROGRESS],
      },
    },
  });

  // 5. Clinical Alerts
  const clinicalAlerts: DashboardStats['clinicalAlerts'] = [];

  if (requestedSessionsCount > 0) {
    clinicalAlerts.push({
      id: 'alert-requested',
      type: 'WARNING',
      title: `${requestedSessionsCount} Pedidos de Agendamento`,
      message: 'Aguardam aprovação no Kanban de Sessões Solicitadas.',
    });
  }

  const completedTodayCount = sessionsTodayList.filter((s) => s.status === SessionStatus.COMPLETED).length;
  if (completedTodayCount > 0) {
    clinicalAlerts.push({
      id: 'alert-completed',
      type: 'SUCCESS',
      title: `${completedTodayCount} Sessão(ões) Concluída(s) Hoje`,
      message: 'Registos de atendimento atualizados na base de dados.',
    });
  } else if (requestedSessionsCount === 0) {
    clinicalAlerts.push({
      id: 'alert-info',
      type: 'INFO',
      title: 'Agenda Regular',
      message: 'Todas as fichas de atendimento estão em dia.',
    });
  }

  // Format today's agenda list
  const formattedTodayAgenda = sessionsTodayList.map((s) => ({
    id: s.id,
    sessionNumber: s.sessionNumber,
    scheduledStartAt: s.scheduledStartAt ? s.scheduledStartAt.toISOString() : '',
    scheduledEndAt: s.scheduledEndAt ? s.scheduledEndAt.toISOString() : '',
    patientName: s.patient.fullName,
    patientEmail: s.patient.email,
    modality: s.modality,
    status: s.status,
    serviceAreaName: s.serviceArea?.name || null,
  }));

  return {
    sessionsToday: {
      total: totalToday,
      online: onlineToday,
      presential: presentialToday,
      nextSessionTime,
    },
    activePatients: {
      total: activePatientsTotal,
      newThisMonth: newPatientsThisMonth,
    },
    requestedSessions: {
      total: requestedSessionsCount,
    },
    onlineSessionsThisMonth: {
      total: onlineSessionsMonthCount,
    },
    todayAgendaList: formattedTodayAgenda,
    clinicalAlerts,
  };
}
