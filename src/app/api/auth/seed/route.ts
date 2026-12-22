/**
 * DEV-ONLY seed endpoint — creates development accounts if they don't exist.
 * This route should be disabled or protected in production.
 */
import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { UserRole, UserStatus } from '@prisma/client';
import { hashPassword } from '@/lib/auth/password';

export async function POST() {
  if (process.env.NODE_ENV === 'production') {
    return NextResponse.json({ error: 'Not available in production' }, { status: 403 });
  }

  try {
    const devPasswordHash = await hashPassword('dev.123');

    // 1. Admin Dev Account
    const existingAdmin = await prisma.user.findUnique({
      where: { email: 'admin@dev.com' },
    });

    if (!existingAdmin) {
      await prisma.user.create({
        data: {
          fullName: 'Dr. José Malua (Dev)',
          email: 'admin@dev.com',
          phone: '+351912345678',
          passwordHash: devPasswordHash,
          role: UserRole.ADMIN,
          status: UserStatus.ACTIVE,
        },
      });
    }

    // 2. Patient Dev Account
    const existingPatient = await prisma.user.findUnique({
      where: { email: 'paciente@dev.com' },
    });

    if (!existingPatient) {
      const patient = await prisma.user.create({
        data: {
          fullName: 'Paciente Dev',
          email: 'paciente@dev.com',
          phone: '+351987654321',
          passwordHash: devPasswordHash,
          role: UserRole.PATIENT,
          status: UserStatus.ACTIVE,
          patientProfile: {
            create: {
              patientCode: 'PAT-0002',
              onboardingStatus: 'PENDING',
            },
          },
          patientRecord: {
            create: {
              patientCode: 'PAT-0002',
              fullName: 'Paciente Dev',
              email: 'paciente@dev.com',
              phone: '+351987654321',
            },
          },
        },
      });
      void patient; // suppress unused warning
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
