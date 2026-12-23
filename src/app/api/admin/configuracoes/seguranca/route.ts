import { NextRequest, NextResponse } from 'next/server';
import { UserRole } from '@prisma/client';
import prisma from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { getAuthCookie } from '@/lib/auth/cookies';
import { verifyAuthToken } from '@/lib/auth/jwt';

export async function POST(req: NextRequest) {
  try {
    const token = await getAuthCookie();
    if (!token) return NextResponse.json({ message: 'Não autorizado' }, { status: 401 });
    const payload = await verifyAuthToken(token);
    if (!payload || payload.role !== UserRole.ADMIN) return NextResponse.json({ message: 'Acesso negado' }, { status: 403 });

    const body = await req.json();
    const { currentPassword, newPassword, confirmPassword } = body;

    if (!currentPassword || !newPassword || !confirmPassword) {
      return NextResponse.json({ message: 'Todos os campos de palavra-passe são obrigatórios.' }, { status: 400 });
    }

    if (newPassword !== confirmPassword) {
      return NextResponse.json({ message: 'A nova palavra-passe e a confirmação não coincidem.' }, { status: 400 });
    }

    if (newPassword.length < 6) {
      return NextResponse.json({ message: 'A nova palavra-passe deve ter pelo menos 6 caracteres.' }, { status: 400 });
    }

    // Get current user passwordHash from DB
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
    });

    if (!user) {
      return NextResponse.json({ message: 'Utilizador não encontrado.' }, { status: 404 });
    }

    // Verify current password with bcrypt
    const isCurrentValid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isCurrentValid) {
      return NextResponse.json({ message: 'A palavra-passe atual está incorreta.' }, { status: 400 });
    }

    // Hash new password and update in database
    const newPasswordHash = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { id: payload.sub },
      data: { passwordHash: newPasswordHash },
    });

    return NextResponse.json({ success: true, message: 'Palavra-passe alterada com sucesso.' });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro ao alterar palavra-passe';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
