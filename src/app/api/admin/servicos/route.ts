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

    const services = await prisma.serviceArea.findMany({
      orderBy: { displayOrder: 'asc' },
    });

    return NextResponse.json({ success: true, data: services });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro ao obter serviços';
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
      return NextResponse.json({ message: 'O nome do serviço é obrigatório.' }, { status: 400 });
    }

    const nextOrder = displayOrder !== undefined ? parseInt(displayOrder, 10) : 0;
    const price = priceKz !== undefined && priceKz !== null ? parseFloat(priceKz) : null;

    const newService = await prisma.serviceArea.create({
      data: {
        name: name.trim(),
        description: description?.trim() || null,
        duration: duration?.trim() || null,
        priceKz: price,
        tag: tag?.trim() || null,
        displayOrder: nextOrder,
        isActive: isActive !== undefined ? !!isActive : true,
      },
    });

    return NextResponse.json({ success: true, data: newService }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro ao criar serviço';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
