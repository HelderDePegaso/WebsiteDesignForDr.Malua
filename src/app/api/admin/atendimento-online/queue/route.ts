import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getAuthCookie } from '@/lib/auth/cookies';
import { verifyAuthToken } from '@/lib/auth/jwt';
import { SessionModality, SessionStatus, UserRole } from '@prisma/client';
import { hasClinicalAccess } from '@/lib/auth/permissions';

export async function GET(req: NextRequest) {
  try {
    const token = await getAuthCookie();
    if (!token) return NextResponse.json({ message: 'Não autorizado' }, { status: 401 });
    const payload = await verifyAuthToken(token);
    if (!payload || !hasClinicalAccess(payload.role)) return NextResponse.json({ message: 'Acesso negado' }, { status: 403 });

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

    const onlineSessions = await prisma.session.findMany({
      where: {
        ...(payload.role === UserRole.PSYCHOLOGIST ? { psychologistUserId: payload.sub } : {}),
        modality: SessionModality.ONLINE,
        scheduledStartAt: { gte: startOfToday, lte: endOfToday },
        status: {
          in: [SessionStatus.CONFIRMED, SessionStatus.IN_PROGRESS, SessionStatus.REQUESTED],
        },
      },
      include: {
        patient: { select: { fullName: true, email: true } },
      },
      orderBy: { scheduledStartAt: 'asc' },
    });

    // Psychologist info
    const psychologist = await prisma.user.findUnique({
      where: { id: payload.sub },
      include: { psychologistProfile: true },
    });

    const queue = onlineSessions.map((s) => {
      const startTime = s.scheduledStartAt ? new Date(s.scheduledStartAt) : null;
      const endTime = s.scheduledEndAt ? new Date(s.scheduledEndAt) : null;
      const isNow = s.status === SessionStatus.IN_PROGRESS ||
        (!!startTime && !!endTime && startTime <= now && endTime >= now);

      return {
        id: s.id,
        sessionNumber: s.sessionNumber,
        patientName: s.patient.fullName,
        patientEmail: s.patient.email,
        scheduledStartAt: s.scheduledStartAt ? s.scheduledStartAt.toISOString() : null,
        scheduledEndAt: s.scheduledEndAt ? s.scheduledEndAt.toISOString() : null,
        status: s.status,
        isNow,
        formattedTime: startTime ? startTime.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' }) : 'A definir',
      };
    });

    const roomId = `DR-MALUA-${process.env.NEXT_PUBLIC_APP_URL ? 'PROD' : 'DEV'}-ROOM`;

    return NextResponse.json({
      success: true,
      data: {
        queue,
        psychologistName: psychologist?.fullName || 'Dr. José Malua',
        roomId,
        totalOnlineToday: onlineSessions.length,
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro ao carregar fila online';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
