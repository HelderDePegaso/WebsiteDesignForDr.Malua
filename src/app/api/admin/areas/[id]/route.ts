import { NextRequest, NextResponse } from 'next/server';
import { UserRole } from '@prisma/client';
import prisma from '@/lib/prisma';
import { getAuthCookie } from '@/lib/auth/cookies';
import { verifyAuthToken } from '@/lib/auth/jwt';

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function PATCH(req: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const token = await getAuthCookie();
    if (!token) return NextResponse.json({ message: 'Não autorizado' }, { status: 401 });
    const payload = await verifyAuthToken(token);
    if (!payload || payload.role !== UserRole.ADMIN) return NextResponse.json({ message: 'Acesso negado' }, { status: 403 });

    const body = await req.json();
    const { name, description, duration, priceKz, tag, displayOrder, isActive } = body;

    const data: Record<string, unknown> = {};
    if (name !== undefined) data.name = name.trim();
    if (description !== undefined) data.description = description?.trim() || null;
    if (duration !== undefined) data.duration = duration?.trim() || null;
    if (priceKz !== undefined) data.priceKz = priceKz !== null && priceKz !== '' ? parseFloat(priceKz) : null;
    if (tag !== undefined) data.tag = tag?.trim() || null;
    if (displayOrder !== undefined) data.displayOrder = parseInt(displayOrder, 10);
    if (isActive !== undefined) data.isActive = !!isActive;

    const updated = await prisma.serviceArea.update({
      where: { id },
      data,
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro ao atualizar área de atendimento';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const token = await getAuthCookie();
    if (!token) return NextResponse.json({ message: 'Não autorizado' }, { status: 401 });
    const payload = await verifyAuthToken(token);
    if (!payload || payload.role !== UserRole.ADMIN) return NextResponse.json({ message: 'Acesso negado' }, { status: 403 });

    // Check if used by any sessions before deleting
    const sessionCount = await prisma.session.count({
      where: { serviceAreaId: id },
    });

    if (sessionCount > 0) {
      // Deactivate instead of hard deleting if sessions exist
      const deactivated = await prisma.serviceArea.update({
        where: { id },
        data: { isActive: false },
      });
      return NextResponse.json({
        success: true,
        message: 'Área desativada em vez de eliminada por possuir consultas associadas.',
        data: deactivated,
      });
    }

    await prisma.serviceArea.delete({
      where: { id },
    });

    return NextResponse.json({ success: true, message: 'Área de atendimento eliminada com sucesso.' });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro ao eliminar área de atendimento';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
