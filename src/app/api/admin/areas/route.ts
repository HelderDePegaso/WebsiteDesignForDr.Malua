import { NextRequest, NextResponse } from 'next/server';
import { UserRole } from '@prisma/client';
import prisma from '@/lib/prisma';
import { getAuthCookie } from '@/lib/auth/cookies';
import { verifyAuthToken } from '@/lib/auth/jwt';

export async function GET() {
  try {
    const token = await getAuthCookie();
    if (!token) return NextResponse.json({ message: 'Não autorizado' }, { status: 401 });
    const payload = await verifyAuthToken(token);
    if (!payload || payload.role !== UserRole.ADMIN) return NextResponse.json({ message: 'Acesso negado' }, { status: 403 });

    const areas = await prisma.serviceArea.findMany({
      orderBy: { displayOrder: 'asc' },
      include: {
        sessions: {
          select: {
            patientUserId: true,
          },
        },
      },
    });

    const data = areas.map((area) => {
      const patientCount = new Set(area.sessions.map((s) => s.patientUserId)).size;
      const sessionCount = area.sessions.length;
      const { sessions, ...rest } = area;
      return {
        ...rest,
        patientCount,
        sessionCount,
      };
    });

    return NextResponse.json({ success: true, data });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro ao obter áreas de atendimento';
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
    const { name, description, duration, priceKz, tag, displayOrder, isActive } = body;

    if (!name?.trim()) {
      return NextResponse.json({ message: 'O nome da área de atendimento é obrigatório.' }, { status: 400 });
    }

    const nextOrder = displayOrder !== undefined && displayOrder !== '' ? parseInt(displayOrder, 10) : 0;
    const price = priceKz !== undefined && priceKz !== null && priceKz !== '' ? parseFloat(priceKz) : null;

    const newArea = await prisma.serviceArea.create({
      data: {
        name: name.trim(),
        description: description?.trim() || null,
        duration: duration?.trim() || null,
        priceKz: price,
        tag: tag?.trim() || null,
        displayOrder: isNaN(nextOrder) ? 0 : nextOrder,
        isActive: isActive !== undefined ? !!isActive : true,
      },
    });

    return NextResponse.json({ success: true, data: newArea }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro ao criar área de atendimento';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
