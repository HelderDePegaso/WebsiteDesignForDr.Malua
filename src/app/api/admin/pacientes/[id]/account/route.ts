import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import prisma from '@/lib/prisma';
import { getAuthCookie } from '@/lib/auth/cookies';
import { verifyAuthToken } from '@/lib/auth/jwt';
import { hasClinicalAccess } from '@/lib/auth/permissions';
import { UserRole, UserStatus } from '@prisma/client';
import { isValidPhone, normalizePhone } from '@/lib/auth/identifier';

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const token = await getAuthCookie();
    const payload = token ? await verifyAuthToken(token) : null;
    if (!payload || !hasClinicalAccess(payload.role)) {
      return NextResponse.json({ message: 'Acesso negado' }, { status: 403 });
    }

    const { id } = await params;
    const body = await req.json();
    const password = typeof body.password === 'string' ? body.password : '';
    if (password.length < 6) {
      return NextResponse.json({ message: 'A palavra-passe deve conter pelo menos 6 caracteres.' }, { status: 400 });
    }

    const profile = await prisma.patientProfile.findUnique({ where: { userId: id } });
    if (!profile) return NextResponse.json({ message: 'Ficha de paciente não encontrada.' }, { status: 404 });
    const phone = profile.phone ? normalizePhone(profile.phone) : null;
    if (phone && !isValidPhone(phone)) {
      return NextResponse.json({ message: 'O telefone da ficha deve conter apenas algarismos.' }, { status: 400 });
    }
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user || user.role !== UserRole.PATIENT) {
      return NextResponse.json({ message: 'A conta associada não é uma conta de paciente.' }, { status: 409 });
    }

    const updated = await prisma.user.update({
      where: { id },
      data: {
        fullName: profile.fullName,
        email: profile.email,
        phone,
        passwordHash: await bcrypt.hash(password, 10),
        status: UserStatus.ACTIVE,
      },
      select: { id: true, fullName: true, email: true, status: true },
    });
    return NextResponse.json({ success: true, data: updated });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro ao ativar a conta do paciente.';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
