import { NextRequest, NextResponse } from 'next/server';
import { getAgendaByDate } from '@/lib/services/agendaService';
import { createBooking } from '@/lib/services/agendaService';
import { getAuthCookie } from '@/lib/auth/cookies';
import { verifyAuthToken } from '@/lib/auth/jwt';
import { SessionModality, UserRole } from '@prisma/client';
import { hasClinicalAccess } from '@/lib/auth/permissions';

export async function GET(req: NextRequest) {
  try {
    const token = await getAuthCookie();
    if (!token) return NextResponse.json({ message: 'Não autorizado' }, { status: 401 });
    const payload = await verifyAuthToken(token);
    if (!payload || !hasClinicalAccess(payload.role)) return NextResponse.json({ message: 'Acesso negado' }, { status: 403 });

    const { searchParams } = req.nextUrl;
    const date = searchParams.get('date') || new Date().toISOString().split('T')[0];
    const modality = searchParams.get('modality') as SessionModality | 'ALL' | null;

    const agenda = await getAgendaByDate({
      date,
      modality: modality || 'ALL',
      ...(payload.role === UserRole.PSYCHOLOGIST ? { psychologistUserId: payload.sub } : {}),
    });
    return NextResponse.json({ success: true, data: agenda });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro ao carregar agenda';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const token = await getAuthCookie();
    if (!token) return NextResponse.json({ message: 'Não autorizado' }, { status: 401 });
    const payload = await verifyAuthToken(token);
    if (!payload || !hasClinicalAccess(payload.role)) return NextResponse.json({ message: 'Acesso negado' }, { status: 403 });

    const body = await req.json();
    const { patientUserId, serviceAreaId, modality, scheduledStartAt, scheduledEndAt } = body;

    if (!patientUserId || !modality || !scheduledStartAt || !scheduledEndAt) {
      return NextResponse.json({ message: 'Dados de agendamento incompletos.' }, { status: 400 });
    }

    if (!Object.values(SessionModality).includes(modality)) {
      return NextResponse.json({ message: 'Modalidade inválida.' }, { status: 400 });
    }

    const booking = await createBooking({
      patientUserId,
      serviceAreaId: serviceAreaId || undefined,
      modality,
      scheduledStartAt,
      scheduledEndAt,
      createdByUserId: payload.sub,
    });

    return NextResponse.json({ success: true, data: booking }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro ao criar agendamento';
    const status = message.includes('já existe') ? 409 : 500;
    return NextResponse.json({ success: false, message }, { status });
  }
}
