import { QuickCallStatus, UserRole, UserStatus } from '@prisma/client';
import prisma from '@/lib/prisma';
import { isValidPhone, normalizePhone } from '@/lib/auth/identifier';
import { getConfiguredVideoProvider } from './videoProviderConfig';
import { generateNextPatientCode } from '@/lib/services/patientService';
import { CallAccessError } from './callAccessService';
import bcrypt from 'bcryptjs';
import { randomBytes } from 'node:crypto';

export async function createQuickCall(input: {
  creatorUserId: string;
  phone: string;
  patientName?: string;
}) {
  const expectedPhone = normalizePhone(input.phone);
  if (!isValidPhone(expectedPhone)) {
    throw new CallAccessError('Informe um número de telefone válido.', 400);
  }

  const creator = await prisma.user.findUnique({
    where: { id: input.creatorUserId },
    select: { id: true, role: true },
  });
  if (!creator || (creator.role !== UserRole.ADMIN && creator.role !== UserRole.PSYCHOLOGIST)) {
    throw new CallAccessError('Apenas profissionais podem iniciar chamadas rápidas.', 403);
  }

  let patientProfile = await prisma.patientProfile.findFirst({
    where: { phone: expectedPhone },
    include: { user: true },
  });

  if (!patientProfile) {
    const patientName = input.patientName?.trim();
    if (!patientName) {
      throw new CallAccessError('Informe o nome do paciente para criar a respetiva ficha clínica.', 400);
    }
    const passwordHash = await bcrypt.hash(randomBytes(32).toString('base64url'), 10);
    const patientCode = await generateNextPatientCode();
    const patientUser = await prisma.user.create({
      data: {
        fullName: patientName,
        passwordHash,
        role: UserRole.PATIENT,
        status: UserStatus.INACTIVE,
        patientProfile: { create: {
          patientCode,
          fullName: patientName,
          phone: expectedPhone,
        } },
      },
      include: { patientProfile: true },
    });
    patientProfile = patientUser.patientProfile ? { ...patientUser.patientProfile, user: patientUser } : null;
  }
  if (!patientProfile) {
    throw new CallAccessError('A conta do paciente não tem uma ficha clínica associada.', 409);
  }

  const quickCall = await prisma.quickCall.create({
    data: {
      createdByUserId: creator.id,
      patientUserId: patientProfile.userId,
      expectedPhone,
      patientName: input.patientName?.trim() || patientProfile.fullName,
      provider: getConfiguredVideoProvider(),
      status: QuickCallStatus.WAITING,
    },
    select: {
      id: true,
      patientName: true,
      expectedPhone: true,
      provider: true,
      status: true,
      createdAt: true,
    },
  });

  return quickCall;
}

export async function setQuickCallStarted(quickCallId: string) {
  const quickCall = await prisma.quickCall.findUnique({ where: { id: quickCallId } });
  if (!quickCall) throw new CallAccessError('Chamada rápida não encontrada.', 404);
  if (quickCall.status === QuickCallStatus.CANCELLED || quickCall.status === QuickCallStatus.ENDED) {
    throw new CallAccessError('Esta chamada rápida já foi encerrada.', 409);
  }
  await prisma.quickCall.updateMany({
    where: { id: quickCallId, status: QuickCallStatus.WAITING },
    data: { status: QuickCallStatus.IN_PROGRESS, startedAt: new Date() },
  });
}

export async function finishQuickCall(quickCallId: string) {
  const quickCall = await prisma.quickCall.findUnique({
    where: { id: quickCallId },
    include: { videoSession: true },
  });
  if (!quickCall) throw new CallAccessError('Chamada rápida não encontrada.', 404);
  if (quickCall.status === QuickCallStatus.ENDED) return;

  await prisma.$transaction(async (transaction) => {
    await transaction.quickCall.update({
      where: { id: quickCallId },
      data: { status: QuickCallStatus.ENDED, endedAt: new Date() },
    });
    if (quickCall.videoSession) {
      await transaction.videoSession.update({
        where: { id: quickCall.videoSession.id },
        data: { status: 'ENDED', endedAt: new Date() },
      });
    }
    await transaction.callAccessGrant.updateMany({
      where: { invite: { quickCallId }, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  });
}
