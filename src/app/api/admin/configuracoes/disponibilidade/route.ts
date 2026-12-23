import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getAuthCookie } from '@/lib/auth/cookies';
import { verifyAuthToken } from '@/lib/auth/jwt';
import { AvailabilityBlockType, UserRole } from '@prisma/client';

export async function GET() {
  try {
    const token = await getAuthCookie();
    if (!token) return NextResponse.json({ message: 'Não autorizado' }, { status: 401 });
    const payload = await verifyAuthToken(token);
    if (!payload || payload.role !== UserRole.ADMIN) return NextResponse.json({ message: 'Acesso negado' }, { status: 403 });

    const exceptions = await prisma.availabilityException.findMany({
      where: { psychologistUserId: payload.sub },
      orderBy: { startAt: 'asc' },
    });

    return NextResponse.json({ success: true, data: exceptions });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro ao obter bloqueios de disponibilidade';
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
    const { startAt, endAt, reason, blockType } = body;

    if (!startAt || !endAt) {
      return NextResponse.json({ message: 'A data inicial e data final são obrigatórias.' }, { status: 400 });
    }

    const startDate = new Date(startAt);
    const endDate = new Date(endAt);

    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
      return NextResponse.json({ message: 'Datas inválidas fornecidas.' }, { status: 400 });
    }

    if (startDate > endDate) {
      return NextResponse.json({ message: 'A data inicial não pode ser posterior à data final.' }, { status: 400 });
    }

    const newException = await prisma.availabilityException.create({
      data: {
        psychologistUserId: payload.sub,
        startAt: startDate,
        endAt: endDate,
        reason: reason?.trim() || null,
        blockType: Object.values(AvailabilityBlockType).includes(blockType)
          ? blockType
          : AvailabilityBlockType.UNAVAILABLE,
      },
    });

    return NextResponse.json({ success: true, data: newException }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro ao criar bloqueio de disponibilidade';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
