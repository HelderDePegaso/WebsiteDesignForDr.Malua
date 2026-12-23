import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getAuthCookie } from '@/lib/auth/cookies';
import { verifyAuthToken } from '@/lib/auth/jwt';
import { SessionModality, UserRole } from '@prisma/client';

export async function GET() {
  try {
    const token = await getAuthCookie();
    if (!token) return NextResponse.json({ message: 'Não autorizado' }, { status: 401 });
    const payload = await verifyAuthToken(token);
    if (!payload || payload.role !== UserRole.ADMIN) return NextResponse.json({ message: 'Acesso negado' }, { status: 403 });

    const rules = await prisma.availabilityRule.findMany({
      where: { psychologistUserId: payload.sub },
      orderBy: [{ weekday: 'asc' }, { startTime: 'asc' }],
    });

    return NextResponse.json({ success: true, data: rules });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro ao obter horários semanais';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const token = await getAuthCookie();
    if (!token) return NextResponse.json({ message: 'Não autorizado' }, { status: 401 });
    const payload = await verifyAuthToken(token);
    if (!payload || payload.role !== UserRole.ADMIN) return NextResponse.json({ message: 'Acesso negado' }, { status: 403 });

    const body = await req.json();
    const { weekday, startTime, endTime, modality, isActive } = body;

    const day = parseInt(weekday, 10);
    if (isNaN(day) || day < 0 || day > 6) {
      return NextResponse.json({ message: 'Dia da semana inválido (0 a 6).' }, { status: 400 });
    }

    if (!startTime || !endTime) {
      return NextResponse.json({ message: 'Hora inicial e final são obrigatórias.' }, { status: 400 });
    }

    const newRule = await prisma.availabilityRule.create({
      data: {
        psychologistUserId: payload.sub,
        weekday: day,
        startTime: startTime.trim(),
        endTime: endTime.trim(),
        modality: Object.values(SessionModality).includes(modality) ? modality : SessionModality.BOTH,
        isActive: isActive !== undefined ? !!isActive : true,
      },
    });

    return NextResponse.json({ success: true, data: newRule }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro ao criar horário semanal';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
