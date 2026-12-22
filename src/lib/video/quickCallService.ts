import { QuickCallStatus, UserRole } from '@prisma/client';
import prisma from '@/lib/prisma';
import { isValidPhone, normalizePhone } from '@/lib/auth/identifier';
import { getConfiguredVideoProvider } from './videoProviderConfig';
import { generateNextPatientCode } from '@/lib/services/patientService';
import { CallAccessError } from './callAccessService';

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

  const patientRecords = await prisma.patientRecord.findMany({
    where: { phone: { not: null } },
    select: { id: true, fullName: true, phone: true },
  });
  let patientRecord = patientRecords.find((record) =>
    record.phone && normalizePhone(record.phone) === expectedPhone,
  ) || null;

  if (!patientRecord) {
    const patientName = input.patientName?.trim();
    if (!patientName) {
      throw new CallAccessError('Informe o nome do paciente para criar a respetiva ficha clínica.', 400);
    }
    patientRecord = await prisma.patientRecord.create({
      data: {
        patientCode: await generateNextPatientCode(),
        fullName: patientName,
        phone: expectedPhone,
      },
      select: { id: true, fullName: true, phone: true },
    });
  }

  const quickCall = await prisma.quickCall.create({
    data: {
      createdByUserId: creator.id,
      patientRecordId: patientRecord.id,
      expectedPhone,
      patientName: input.patientName?.trim() || patientRecord.fullName,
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
