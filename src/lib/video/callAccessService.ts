import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import {
  QuickCallStatus,
  SessionModality,
  SessionStatus,
  UserRole,
} from '@prisma/client';
import prisma from '@/lib/prisma';
import { normalizePhone } from '@/lib/auth/identifier';

const INVITE_LIFETIME_MS = 5 * 60 * 1000;
const GRANT_LIFETIME_MS = 2 * 60 * 60 * 1000;
const MAX_FAILED_ATTEMPTS = 5;

export class CallAccessError extends Error {
  constructor(message: string, readonly statusCode: number) {
    super(message);
    this.name = 'CallAccessError';
  }
}

function hash(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

function safeHashEquals(value: string, expectedHash: string): boolean {
  const actual = Buffer.from(hash(value), 'hex');
  const expected = Buffer.from(expectedHash, 'hex');
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export async function createCallInvite(input: {
  creatorUserId: string;
  creatorRole: UserRole;
  sessionId?: string;
  quickCallId?: string;
}) {
  if (Boolean(input.sessionId) === Boolean(input.quickCallId)) {
    throw new CallAccessError('Indique uma única chamada para gerar o convite.', 400);
  }

  let expectedPhone: string | null = null;
  let patientName = 'Paciente';
  let requiresAccount = false;

  if (input.sessionId) {
    const session = await prisma.session.findUnique({
      where: { id: input.sessionId },
      include: {
        patient: { select: { phone: true, fullName: true, status: true, patientProfile: { select: { phone: true, fullName: true } } } },
      },
    });
    if (!session) throw new CallAccessError('Consulta não encontrada.', 404);
    if (input.creatorRole === UserRole.PSYCHOLOGIST && session.psychologistUserId !== input.creatorUserId) {
      throw new CallAccessError('Acesso negado a esta consulta.', 403);
    }
    if (session.status === SessionStatus.CANCELLED || session.status === SessionStatus.COMPLETED) {
      throw new CallAccessError('Não é possível convidar para uma consulta encerrada ou cancelada.', 409);
    }
    if (session.modality === SessionModality.PRESENTIAL) {
      throw new CallAccessError('A consulta não está configurada para videochamada.', 409);
    }
    expectedPhone = session.patient.patientProfile?.phone || session.patient.phone;
    patientName = session.patient.patientProfile?.fullName || session.patient.fullName;
    requiresAccount = session.patient.status === 'ACTIVE';
  } else if (input.quickCallId) {
    const quickCall = await prisma.quickCall.findUnique({
      where: { id: input.quickCallId },
      include: { patientProfile: { select: { userId: true, fullName: true, phone: true, user: { select: { status: true } } } } },
    });
    if (!quickCall) throw new CallAccessError('Chamada rápida não encontrada.', 404);
    if (input.creatorRole === UserRole.PSYCHOLOGIST && quickCall.createdByUserId !== input.creatorUserId) {
      throw new CallAccessError('Acesso negado a esta chamada rápida.', 403);
    }
    if (quickCall.status === QuickCallStatus.ENDED || quickCall.status === QuickCallStatus.CANCELLED) {
      throw new CallAccessError('Esta chamada rápida já foi encerrada.', 409);
    }
    expectedPhone = quickCall.phoneProvided ? quickCall.expectedPhone : null;
    patientName = quickCall.patientProfile?.fullName || quickCall.patientName || 'Paciente';
    // Quick-call links already require the independently shared code and the linked phone.
    // Keep them usable by patients who do not have an active portal session.
    requiresAccount = false;
  }

  const normalizedPhone = expectedPhone ? normalizePhone(expectedPhone) : null;
  if (expectedPhone && !normalizedPhone) throw new CallAccessError('O telefone associado ao convite é inválido.', 409);

  const rawToken = randomBytes(32).toString('base64url');
  const code = String(randomInt(100000, 1000000));
  const expiresAt = new Date(Date.now() + INVITE_LIFETIME_MS);

  const invite = await prisma.$transaction(async (transaction) => {
    await transaction.callInvite.updateMany({
      where: {
        ...(input.sessionId ? { sessionId: input.sessionId } : { quickCallId: input.quickCallId }),
        consumedAt: null,
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });
    return transaction.callInvite.create({
      data: {
        tokenHash: hash(rawToken),
        codeHash: hash(code),
        expectedPhone: normalizedPhone,
        requiresAccount,
        sessionId: input.sessionId,
        quickCallId: input.quickCallId,
        createdByUserId: input.creatorUserId,
        expiresAt,
      },
      select: { id: true, expiresAt: true },
    });
  });

  return {
    inviteId: invite.id,
    token: rawToken,
    code,
    expiresAt: invite.expiresAt.toISOString(),
    expectedPhone: normalizedPhone,
    patientName,
    requiresAccount,
    sessionId: input.sessionId || null,
    quickCallId: input.quickCallId || null,
  };
}

export async function redeemCallInvite(input: {
  token: string;
  code: string;
  phone?: string;
  authenticatedUserId?: string;
}) {
  const tokenHash = hash(input.token);
  const invite = await prisma.callInvite.findUnique({
    where: { tokenHash },
    include: {
      session: {
        select: {
          id: true,
          patientUserId: true,
        },
      },
      quickCall: {
        select: {
          id: true,
          patientUserId: true,
        },
      },
    },
  });

  if (!invite || invite.revokedAt || invite.consumedAt || invite.expiresAt <= new Date()) {
    throw new CallAccessError('Este convite é inválido, expirou ou já foi utilizado.', 410);
  }
  if (invite.failedAttempts >= MAX_FAILED_ATTEMPTS) {
    throw new CallAccessError('Demasiadas tentativas. Solicite um novo convite ao profissional.', 429);
  }

  const normalizedPhone = normalizePhone(input.phone || '');
  const validPhone = !invite.expectedPhone || normalizedPhone === invite.expectedPhone;
  const validCode = safeHashEquals(input.code.trim(), invite.codeHash);
  if (!validPhone || !validCode) {
    await prisma.callInvite.updateMany({
      where: { id: invite.id, failedAttempts: { lt: MAX_FAILED_ATTEMPTS }, consumedAt: null },
      data: { failedAttempts: { increment: 1 } },
    });
    throw new CallAccessError('O telefone ou código não corresponde ao convite.', 401);
  }

  // Scheduled-session invites remain restricted to the patient's authenticated account.
  // Quick-call invites are authenticated by their one-time token, separate code and phone.
  if (invite.requiresAccount && invite.sessionId) {
    const expectedUserId = invite.session?.patientUserId || invite.quickCall?.patientUserId;
    if (!input.authenticatedUserId) {
      throw new CallAccessError('Inicie sessão na conta de paciente associada antes de continuar.', 401);
    }
    if (!expectedUserId || input.authenticatedUserId !== expectedUserId) {
      throw new CallAccessError('A conta autenticada não está associada a este convite.', 403);
    }
  }

  const accessToken = randomBytes(32).toString('base64url');
  const grantExpiresAt = new Date(Date.now() + GRANT_LIFETIME_MS);
  const grant = await prisma.$transaction(async (transaction) => {
    const consumed = await transaction.callInvite.updateMany({
      where: {
        id: invite.id,
        consumedAt: null,
        revokedAt: null,
        expiresAt: { gt: new Date() },
        failedAttempts: { lt: MAX_FAILED_ATTEMPTS },
      },
      data: { consumedAt: new Date() },
    });
    if (consumed.count !== 1) {
      throw new CallAccessError('Este convite já foi utilizado ou expirou.', 410);
    }
    return transaction.callAccessGrant.create({
      data: {
        inviteId: invite.id,
        tokenHash: hash(accessToken),
        expiresAt: grantExpiresAt,
      },
      select: { id: true, expiresAt: true },
    });
  });

  return {
    token: accessToken,
    grantId: grant.id,
    expiresAt: grant.expiresAt.toISOString(),
    sessionId: invite.sessionId,
    quickCallId: invite.quickCallId,
  };
}

export async function getCallGrant(rawToken: string | undefined, target: {
  sessionId?: string;
  quickCallId?: string;
}, options: { allowEndedSessionView?: boolean } = {}) {
  if (!rawToken) return null;
  const grant = await prisma.callAccessGrant.findUnique({
    where: { tokenHash: hash(rawToken) },
    include: {
      invite: {
        include: {
          session: {
            select: {
              id: true,
              status: true,
              patient: { select: { fullName: true, patientProfile: { select: { fullName: true } } } },
            },
          },
            quickCall: {
              select: {
                id: true,
                status: true,
                patientName: true,
                patientProfile: { select: { fullName: true } },
              },
            },
        },
      },
    },
  });
  if (!grant || grant.revokedAt || grant.expiresAt <= new Date()) return null;

  const invite = grant.invite;
  const targetMatches = target.sessionId
    ? invite.sessionId === target.sessionId
    : target.quickCallId
      ? invite.quickCallId === target.quickCallId
      : false;
  if (!targetMatches || invite.revokedAt || !invite.consumedAt) return null;
  if (invite.session?.status === SessionStatus.CANCELLED) return null;
  if (invite.session?.status === SessionStatus.COMPLETED && !options.allowEndedSessionView) return null;
  if (invite.quickCall?.status === QuickCallStatus.CANCELLED) return null;
  if (invite.quickCall?.status === QuickCallStatus.ENDED && !options.allowEndedSessionView) return null;

  return {
    id: grant.id,
    sessionId: invite.sessionId,
    quickCallId: invite.quickCallId,
    patientName: invite.session?.patient.patientProfile?.fullName
      || invite.session?.patient.fullName
      || invite.quickCall?.patientProfile?.fullName
      || invite.quickCall?.patientName
      || 'Paciente',
    expectedPhone: invite.expectedPhone,
  };
}

export const CALL_ACCESS_COOKIE = 'call_access';
export const CALL_ACCESS_MAX_AGE_SECONDS = GRANT_LIFETIME_MS / 1000;
