import { QuickCallStatus, UserRole, UserStatus } from '@prisma/client';
import prisma from '@/lib/prisma';
import { isValidPhone, normalizePhone } from '@/lib/auth/identifier';
import { getConfiguredVideoProvider } from './videoProviderConfig';
import { generateNextPatientCode } from '@/lib/services/patientService';
import { CallAccessError } from './callAccessService';
import bcrypt from 'bcryptjs';
import { randomBytes, randomUUID } from 'node:crypto';

export async function createQuickCall(input: {
  creatorUserId: string;
  phone?: string;
  patientName?: string;
}) {
  const rawPhone = input.phone?.trim() || null;
  if (rawPhone && !isValidPhone(rawPhone)) {
    throw new CallAccessError('Informe um nÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Âºmero de telefone vÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¡lido.', 400);
  }
  const suppliedPhone = rawPhone ? normalizePhone(rawPhone) : null;

  const creator = await prisma.user.findUnique({
    where: { id: input.creatorUserId },
    select: { id: true, role: true },
  });
  if (!creator || (creator.role !== UserRole.ADMIN && creator.role !== UserRole.PSYCHOLOGIST)) {
    throw new CallAccessError('Apenas profissionais podem iniciar chamadas rÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¡pidas.', 403);
  }

  const profiles = suppliedPhone
    ? await prisma.patientProfile.findMany({ where: { phone: { not: null } }, include: { user: true } })
    : [];
  let patientProfile = profiles.find((profile) => profile.phone && normalizePhone(profile.phone) === suppliedPhone) || null;
  let phoneProvided = Boolean(suppliedPhone);

  if (!patientProfile) {
    let patientPhone = suppliedPhone;
    if (!patientPhone) {
      for (let attempts = 0; attempts < 20; attempts += 1) {
        const rows = await prisma.$queryRaw<Array<{ value: bigint }>>`SELECT nextval('anonymous_patient_phone_seq') AS value`;
        const candidate = `8${String(rows[0].value).padStart(8, '0')}`;
        const existing = await prisma.user.findFirst({ where: { phone: candidate }, select: { id: true } });
        if (!existing) {
          patientPhone = candidate;
          break;
        }
      }
      if (!patientPhone) throw new CallAccessError('No anonymous phone number is available.', 500);
    }

    if (suppliedPhone) {
      const conflictingUser = await prisma.user.findFirst({ where: { phone: suppliedPhone } });
      if (conflictingUser && conflictingUser.role !== UserRole.PATIENT) {
        throw new CallAccessError('Este telefone jÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¡ estÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¡ associado a outra conta do sistema.', 409);
      }
      if (conflictingUser?.role === UserRole.PATIENT) {
        const code = await generateNextPatientCode();
        const profile = await prisma.patientProfile.create({
          data: {
            userId: conflictingUser.id,
            patientCode: code,
            fullName: input.patientName?.trim() || conflictingUser.fullName,
            email: conflictingUser.email,
            phone: patientPhone,
          },
          include: { user: true },
        });
        patientProfile = profile;
      }
    }

    const patientName = input.patientName?.trim() || `Paciente anonimo ${patientPhone}`;
    if (!patientProfile) {
      const passwordHash = await bcrypt.hash(randomBytes(32).toString('base64url'), 10);
      const patientCode = await generateNextPatientCode();
      const anonymousEmail = `anonymous-${randomUUID()}@patients.invalid`;
      const patientUser = await prisma.user.create({
        data: {
          fullName: patientName,
          email: anonymousEmail,
          phone: patientPhone,
          passwordHash,
          role: UserRole.PATIENT,
          status: UserStatus.INACTIVE,
          patientProfile: { create: {
            patientCode,
            fullName: patientName,
            email: anonymousEmail,
            phone: patientPhone,
            isAnonymous: true,
          } },
        },
        include: { patientProfile: true },
      });
      patientProfile = patientUser.patientProfile ? { ...patientUser.patientProfile, user: patientUser } : null;
    }
  }
  if (!patientProfile) {
    throw new CallAccessError('A ficha clinica nao esta associada a conta do paciente.', 409);
  }

  const now = new Date();
  const quickCall = await prisma.$transaction(async (transaction) => {
    const call = await transaction.quickCall.create({
      data: {
        createdByUserId: creator.id,
        patientUserId: patientProfile.userId,
        expectedPhone: patientProfile.phone || suppliedPhone || '8',
        phoneProvided,
        patientName: input.patientName?.trim() || patientProfile.fullName,
        provider: getConfiguredVideoProvider(),
        status: QuickCallStatus.WAITING,
      },
      select: { id: true, patientName: true, expectedPhone: true, provider: true, status: true, createdAt: true },
    });
    const session = await transaction.session.create({
      data: {
        patientUserId: patientProfile.userId,
        psychologistUserId: creator.id,
        modality: 'ONLINE',
        videoProvider: call.provider,
        status: 'CONFIRMED',
        scheduledStartAt: now,
        scheduledEndAt: new Date(now.getTime() + 50 * 60 * 1000),
        confirmedAt: now,
        createdByUserId: creator.id,
        quickCallId: call.id,
        statusHistory: { create: { fromStatus: null, toStatus: 'CONFIRMED', changedByUserId: creator.id, reason: 'Consulta online criada atravÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â©s de convite de chamada.' } },
      },
      select: { id: true, sessionNumber: true },
    });
    return { ...call, sessionId: session.id, sessionNumber: session.sessionNumber };
  });

  return quickCall;
}

export async function setQuickCallStarted(quickCallId: string) {
  const quickCall = await prisma.quickCall.findUnique({ where: { id: quickCallId } });
  if (!quickCall) throw new CallAccessError('Chamada rÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¡pida nÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â£o encontrada.', 404);
  if (quickCall.status === QuickCallStatus.CANCELLED || quickCall.status === QuickCallStatus.ENDED) {
    throw new CallAccessError('Esta chamada rÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¡pida jÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¡ foi encerrada.', 409);
  }
  await prisma.quickCall.updateMany({
    where: { id: quickCallId, status: QuickCallStatus.WAITING },
    data: { status: QuickCallStatus.IN_PROGRESS, startedAt: new Date() },
  });
}

export async function finishQuickCall(quickCallId: string) {
  const quickCall = await prisma.quickCall.findUnique({
    where: { id: quickCallId },
    include: { videoSession: true, session: true },
  });
  if (!quickCall) throw new CallAccessError('Chamada rÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¡pida nÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â£o encontrada.', 404);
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
    if (quickCall.session && quickCall.session.status !== 'COMPLETED') {
      await transaction.session.update({ where: { id: quickCall.session.id }, data: { status: 'COMPLETED', endedAt: new Date() } });
      await transaction.sessionStatusHistory.create({ data: {
        sessionId: quickCall.session.id,
        fromStatus: quickCall.session.status,
        toStatus: 'COMPLETED',
        changedByUserId: quickCall.createdByUserId,
        reason: 'Consulta rÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¡pida encerrada pelo profissional.',
      } });
    }
    await transaction.callAccessGrant.updateMany({
      where: { invite: { quickCallId }, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  });
}
