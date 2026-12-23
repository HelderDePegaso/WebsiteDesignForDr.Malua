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

    const profile = await prisma.psychologistProfile.findUnique({
      where: { userId: payload.sub },
    });

    const socialLinks = (profile?.socialLinks as Record<string, unknown>) || {};
    const preferences = {
      timezone: (socialLinks.timezone as string) || 'Africa/Luanda',
      defaultSessionDurationMin: (socialLinks.defaultSessionDurationMin as number) || 50,
      minSessionGapMin: (socialLinks.minSessionGapMin as number) || 10,
      currency: (socialLinks.currency as string) || 'Kz',
      autoConfirmBookings: (socialLinks.autoConfirmBookings as boolean) ?? false,
    };

    return NextResponse.json({ success: true, data: preferences });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro ao obter preferências';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const token = await getAuthCookie();
    if (!token) return NextResponse.json({ message: 'Não autorizado' }, { status: 401 });
    const payload = await verifyAuthToken(token);
    if (!payload || payload.role !== UserRole.ADMIN) return NextResponse.json({ message: 'Acesso negado' }, { status: 403 });

    const body = await req.json();
    const { timezone, defaultSessionDurationMin, minSessionGapMin, currency, autoConfirmBookings } = body;

    const existing = await prisma.psychologistProfile.findUnique({
      where: { userId: payload.sub },
    });

    const existingLinks = (existing?.socialLinks as Record<string, unknown>) || {};
    const updatedSocialLinks = {
      ...existingLinks,
      timezone: timezone || 'Africa/Luanda',
      defaultSessionDurationMin: defaultSessionDurationMin ? parseInt(defaultSessionDurationMin, 10) : 50,
      minSessionGapMin: minSessionGapMin ? parseInt(minSessionGapMin, 10) : 10,
      currency: currency || 'Kz',
      autoConfirmBookings: !!autoConfirmBookings,
    };

    await prisma.psychologistProfile.upsert({
      where: { userId: payload.sub },
      create: {
        userId: payload.sub,
        socialLinks: updatedSocialLinks,
      },
      update: {
        socialLinks: updatedSocialLinks,
      },
    });

    return NextResponse.json({ success: true, data: updatedSocialLinks, message: 'Preferências salvas com sucesso.' });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro ao salvar preferências';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
