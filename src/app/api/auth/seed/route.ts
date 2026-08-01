import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { UserRole } from '@prisma/client';
import { hashPassword } from '@/lib/auth/password';

export async function POST() {
  try {
    const devPasswordHash = await hashPassword('dev.123');

    // 1. Admin Dev Account
    const existingAdmin = await prisma.user.findUnique({
      where: { email: 'admin@dev.com' },
    });

    if (!existingAdmin) {
      await prisma.user.create({
        data: {
          fullName: 'Administrador Dev',
          email: 'admin@dev.com',
          phoneNumber: '+351912345678',
          passwordHash: devPasswordHash,
          role: UserRole.ADMIN,
          isActive: true,
        },
      });
    }

    // 2. Patient Dev Account
    const existingPatient = await prisma.user.findUnique({
      where: { email: 'paciente@dev.com' },
    });

    if (!existingPatient) {
      await prisma.user.create({
        data: {
          fullName: 'Paciente Dev',
          email: 'paciente@dev.com',
          phoneNumber: '+351987654321',
          passwordHash: devPasswordHash,
          role: UserRole.PATIENT,
          isActive: true,
        },
      });
    }

    return NextResponse.json({
      success: true,
      message: 'Contas de desenvolvimento asseguradas.',
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro ao criar contas dev.';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function GET() {
  return POST();
}
