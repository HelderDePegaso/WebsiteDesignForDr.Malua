import { createHash } from 'node:crypto';
import prisma from '@/lib/prisma';
import {
  Prisma,
  QuickCallStatus,
  SessionStatus,
  VideoProvider,
  VideoSessionStatus,
  UserRole,
} from '@prisma/client';
import { generateAgoraTokens } from './agoraTokenService';
import { dailyVideoProvider } from './dailyProvider';
import { createVideoRoomProvider } from './videoRoomProvider';
import { getCallGrant } from './callAccessService';
import { canJoinScheduledVideoSession } from './sessionJoinPolicy';
import type { AgoraConnection, DailyConnection, VideoCallMetadata } from './videoTypes';

export interface RequestingUser {
  id: string;
  role: UserRole;
  fullName: string;
  callAccessToken?: string;
}

export class VideoSessionError extends Error {
  constructor(message: string, readonly statusCode: number) {
    super(message);
    this.name = 'VideoSessionError';
  }
}

export type JoinVideoCallResult = VideoCallMetadata & (DailyConnection | AgoraConnection);

function getAgoraUid(callId: string, userId: string): number {
  const hash = createHash('sha256').update(`${callId}:${userId}`).digest();
  return (hash.readUInt32BE(0) % 0xffffffff) + 1;
}

async function prepareVideoRoom(input: {
  callId: string;
  roomName: string;
  provider: VideoProvider;
  existing: { id: string; roomName: string; roomUrl: string | null } | null;
}) {
  const roomProvider = createVideoRoomProvider(input.provider);
  if (input.existing) {
    if (input.provider !== VideoProvider.DAILY || await roomProvider.getRoom(input.existing.roomName)) {
      return input.existing;
    }

    const room = await roomProvider.createRoom({
      consultationId: input.callId,
      name: input.existing.roomName,
      enableChat: true,
      expInSeconds: 7200,
    });
    return prisma.videoSession.update({
      where: { id: input.existing.id },
      data: {
        roomName: room.name,
        roomUrl: room.url,
        status: VideoSessionStatus.PREPARING,
        startedAt: null,
      },
    });
  }

  const room = await roomProvider.createRoom({
    consultationId: input.callId,
    name: input.roomName,
    enableChat: true,
    expInSeconds: 7200,
  });
  try {
    return await prisma.videoSession.create({
      data: {
        ...(input.callId.startsWith('quickcall:') ? { quickCallId: input.callId.slice('quickcall:'.length) } : { sessionId: input.callId }),
        provider: input.provider,
        roomName: room.name,
        roomUrl: room.url,
        status: VideoSessionStatus.PREPARING,
      },
    });
  } catch (error: unknown) {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== 'P2002') throw error;
    const existing = input.callId.startsWith('quickcall:')
      ? await prisma.videoSession.findUnique({ where: { quickCallId: input.callId.slice('quickcall:'.length) } })
      : await prisma.videoSession.findUnique({ where: { sessionId: input.callId } });
    if (!existing) throw error;
    return existing;
  }
}

async function issueConnection(input: {
  provider: VideoProvider;
  videoSession: { id: string; roomName: string; roomUrl: string | null };
  callId: string;
  participantId: string;
  participantName: string;
  isOwner: boolean;
  metadata: VideoCallMetadata;
}): Promise<JoinVideoCallResult> {
  if (input.provider === VideoProvider.DAILY) {
    if (!input.videoSession.roomUrl) {
      throw new VideoSessionError('A sala de vídeo não tem URL disponível.', 500);
    }
    const token = await dailyVideoProvider.createAccessToken({
      roomName: input.videoSession.roomName,
      userId: input.participantId,
      userName: input.participantName,
      isOwner: input.isOwner,
      expInSeconds: 7200,
    });
    return {
      ...input.metadata,
      provider: 'daily',
      roomUrl: input.videoSession.roomUrl,
      token,
    };
  }

  const agoraTokens = generateAgoraTokens(
    input.videoSession.roomName,
    getAgoraUid(input.callId, input.participantId),
    input.participantId,
  );
  return {
    ...input.metadata,
    provider: 'agora',
    appId: agoraTokens.appId,
    channel: agoraTokens.channel,
    uid: agoraTokens.uid,
    rtcToken: agoraTokens.rtcToken,
    rtmUserId: agoraTokens.rtmUserId,
    rtmToken: agoraTokens.rtmToken,
    rtcExpiresAt: agoraTokens.rtcExpiresAt,
    rtmExpiresAt: agoraTokens.rtmExpiresAt,
  };
}

function participantIdentity(user: RequestingUser, grant: { id: string; patientName: string } | null) {
  const id = user.id || grant?.id;
  if (!id) throw new VideoSessionError('Não foi possível identificar o participante autorizado.', 403);
  return { id, name: user.id ? user.fullName : grant?.patientName || 'Paciente' };
}

async function ensureActivePatient(userId: string): Promise<void> {
  const patient = await prisma.user.findFirst({
    where: { id: userId, role: UserRole.PATIENT, status: 'ACTIVE' },
    select: { id: true },
  });
  if (!patient) throw new VideoSessionError('A conta de paciente está inativa ou já não existe.', 403);
}

export async function getOrCreateVideoSession(
  sessionId: string,
  user: RequestingUser,
): Promise<JoinVideoCallResult> {
  const session = await prisma.session.findUnique({
    where: { id: sessionId },
    include: {
      patient: { select: { id: true, fullName: true, email: true, patientProfile: { select: { fullName: true } } } },
      psychologist: { select: { id: true, fullName: true } },
      videoSession: true,
    },
  });
  if (!session) throw new VideoSessionError('Sessão clínica não encontrada.', 404);

  const isPatient = session.patientUserId === user.id;
  const isOwner = session.psychologistUserId === user.id || user.role === UserRole.ADMIN;
  if (isPatient) await ensureActivePatient(user.id);
  const grant = await getCallGrant(user.callAccessToken, { sessionId: session.id });
  if (!isPatient && !isOwner && !grant) {
    throw new VideoSessionError('Acesso negado. Não tem autorização para participar nesta videochamada.', 403);
  }
  if (!isOwner && !canJoinScheduledVideoSession(session)) {
    throw new VideoSessionError('A videochamada só pode ser aberta quando estiver em curso ou até cinco minutos antes do início.', 403);
  }
  if (session.videoSession?.status === VideoSessionStatus.ENDED && !isOwner) {
    throw new VideoSessionError('Esta videochamada já foi encerrada.', 409);
  }
  if (session.status === SessionStatus.CANCELLED) {
    throw new VideoSessionError('Esta consulta foi cancelada.', 400);
  }

  const roomName = `drmalua-session-${session.sessionNumber}-${session.id.substring(0, 8)}`;
  const videoSession = await prepareVideoRoom({
    callId: session.id,
    roomName,
    provider: session.videoProvider,
    existing: session.videoSession,
  });
  const participant = participantIdentity(user, grant);
  const metadata: VideoCallMetadata = {
    callType: 'scheduled',
    sessionId: session.id,
    quickCallId: null,
    sessionNumber: session.sessionNumber,
    videoSessionId: videoSession.id,
    roomName: videoSession.roomName,
    roomIdentifier: videoSession.roomName,
    isOwner,
    patientName: session.patient.patientProfile?.fullName || session.patient.fullName,
    psychologistName: session.psychologist.fullName,
    sessionStatus: session.status,
    scheduledStartAt: session.scheduledStartAt?.toISOString() || null,
  };

  return issueConnection({
    provider: session.videoProvider,
    videoSession,
    callId: session.id,
    participantId: participant.id,
    participantName: participant.name,
    isOwner,
    metadata,
  });
}

export async function getOrCreateQuickCallVideoSession(
  quickCallId: string,
  user: RequestingUser,
): Promise<JoinVideoCallResult> {
  const quickCall = await prisma.quickCall.findUnique({
    where: { id: quickCallId },
    include: {
      createdBy: { select: { fullName: true } },
      patientProfile: { select: { userId: true, fullName: true } },
      videoSession: true,
    },
  });
  if (!quickCall) throw new VideoSessionError('Chamada rápida não encontrada.', 404);
  if (quickCall.status === QuickCallStatus.ENDED || quickCall.status === QuickCallStatus.CANCELLED) {
    throw new VideoSessionError('Esta chamada rápida já foi encerrada.', 400);
  }

  const isOwner = quickCall.createdByUserId === user.id || user.role === UserRole.ADMIN;
  const isPatient = quickCall.patientProfile?.userId === user.id;
  const grant = await getCallGrant(user.callAccessToken, { quickCallId });
  if (!isOwner && !isPatient && !grant) {
    throw new VideoSessionError('Acesso negado a esta chamada rápida.', 403);
  }

  const videoSession = await prepareVideoRoom({
    callId: `quickcall:${quickCall.id}`,
    roomName: `drmalua-quickcall-${quickCall.id.substring(0, 12)}`,
    provider: quickCall.provider,
    existing: quickCall.videoSession,
  });
  const participant = participantIdentity(user, grant);
  const metadata: VideoCallMetadata = {
    callType: 'quick',
    sessionId: null,
    quickCallId: quickCall.id,
    sessionNumber: null,
    videoSessionId: videoSession.id,
    roomName: videoSession.roomName,
    roomIdentifier: videoSession.roomName,
    isOwner,
    patientName: quickCall.patientProfile?.fullName || quickCall.patientName || 'Paciente',
    psychologistName: quickCall.createdBy.fullName,
    sessionStatus: quickCall.status,
    scheduledStartAt: null,
  };

  return issueConnection({
    provider: quickCall.provider,
    videoSession,
    callId: quickCall.id,
    participantId: participant.id,
    participantName: participant.name,
    isOwner,
    metadata,
  });
}

export async function markVideoSessionStarted(sessionId: string, user: RequestingUser): Promise<void> {
  const session = await prisma.session.findUnique({
    where: { id: sessionId },
    include: { videoSession: true },
  });
  if (!session) throw new VideoSessionError('Sessão clínica não encontrada.', 404);

  const isPatient = session.patientUserId === user.id;
  const isOwner = session.psychologistUserId === user.id || user.role === UserRole.ADMIN;
  if (isPatient) await ensureActivePatient(user.id);
  const grant = await getCallGrant(user.callAccessToken, { sessionId });
  if (!isPatient && !isOwner && !grant) {
    throw new VideoSessionError('Acesso negado. Não tem autorização para iniciar esta videochamada.', 403);
  }
  if (!isOwner && !canJoinScheduledVideoSession(session)) {
    throw new VideoSessionError('A videochamada só pode ser iniciada quando estiver em curso ou até cinco minutos antes do início.', 403);
  }
  if (!session.videoSession) throw new VideoSessionError('A sessão de vídeo ainda não foi preparada.', 400);
  if (session.status === SessionStatus.CANCELLED || session.status === SessionStatus.COMPLETED) {
    throw new VideoSessionError('Esta consulta não pode ser iniciada.', 400);
  }
  if (
    session.status !== SessionStatus.REQUESTED &&
    session.status !== SessionStatus.CONFIRMED &&
    session.status !== SessionStatus.IN_PROGRESS
  ) {
    throw new VideoSessionError('O estado da consulta não permite iniciar a videochamada.', 400);
  }
  if (session.videoSession.status === VideoSessionStatus.ENDED) {
    throw new VideoSessionError('A videochamada já foi encerrada.', 400);
  }

  const now = new Date();
  await prisma.$transaction(async (transaction) => {
    if (session.status === SessionStatus.CONFIRMED || session.status === SessionStatus.REQUESTED) {
      const updated = await transaction.session.updateMany({
        where: { id: session.id, status: session.status },
        data: { status: SessionStatus.IN_PROGRESS, startedAt: session.startedAt || now },
      });
      if (updated.count > 0) {
        await transaction.sessionStatusHistory.create({
          data: {
            sessionId: session.id,
            fromStatus: session.status,
            toStatus: SessionStatus.IN_PROGRESS,
            changedByUserId: user.id || session.patientUserId,
            reason: `Participante entrou na sala ${session.videoProvider}.`,
          },
        });
      } else {
        const latest = await transaction.session.findUnique({ where: { id: session.id } });
        if (latest?.status !== SessionStatus.IN_PROGRESS) {
          throw new VideoSessionError('O estado da consulta não permite iniciar a videochamada.', 400);
        }
      }
    }
    const updatedVideoSession = await transaction.videoSession.updateMany({
      where: { id: session.videoSession!.id, status: { not: VideoSessionStatus.ENDED } },
      data: { status: VideoSessionStatus.ACTIVE, startedAt: session.videoSession!.startedAt || now },
    });
    if (!updatedVideoSession.count) throw new VideoSessionError('A videochamada já foi encerrada.', 400);
  });
}

export async function markQuickCallVideoStarted(quickCallId: string, user: RequestingUser): Promise<void> {
  const quickCall = await prisma.quickCall.findUnique({
    where: { id: quickCallId },
    include: { videoSession: true, patientProfile: { select: { userId: true } } },
  });
  if (!quickCall) throw new VideoSessionError('Chamada rápida não encontrada.', 404);
  const isOwner = quickCall.createdByUserId === user.id || user.role === UserRole.ADMIN;
  const isPatient = quickCall.patientProfile?.userId === user.id;
  const grant = await getCallGrant(user.callAccessToken, { quickCallId });
  if (!isOwner && !isPatient && !grant) throw new VideoSessionError('Acesso negado a esta chamada rápida.', 403);
  if (!quickCall.videoSession) throw new VideoSessionError('A sala de vídeo ainda não foi preparada.', 400);
  if (quickCall.status === QuickCallStatus.ENDED || quickCall.status === QuickCallStatus.CANCELLED) {
    throw new VideoSessionError('Esta chamada rápida já foi encerrada.', 400);
  }

  const now = new Date();
  await prisma.$transaction(async (transaction) => {
    await transaction.quickCall.updateMany({
      where: { id: quickCall.id, status: QuickCallStatus.WAITING },
      data: { status: QuickCallStatus.IN_PROGRESS, startedAt: now },
    });
    const updated = await transaction.videoSession.updateMany({
      where: { id: quickCall.videoSession!.id, status: { not: VideoSessionStatus.ENDED } },
      data: { status: VideoSessionStatus.ACTIVE, startedAt: quickCall.videoSession!.startedAt || now },
    });
    if (!updated.count) throw new VideoSessionError('A chamada rápida já foi encerrada.', 400);
    const linkedSession = await transaction.session.findUnique({ where: { quickCallId: quickCall.id }, select: { id: true, status: true } });
    if (linkedSession && linkedSession.status !== SessionStatus.IN_PROGRESS && linkedSession.status !== SessionStatus.COMPLETED) {
      await transaction.session.update({ where: { id: linkedSession.id }, data: { status: SessionStatus.IN_PROGRESS, startedAt: now } });
      await transaction.sessionStatusHistory.create({ data: {
        sessionId: linkedSession.id,
        fromStatus: linkedSession.status,
        toStatus: SessionStatus.IN_PROGRESS,
        changedByUserId: quickCall.createdByUserId,
        reason: 'Consulta rápida iniciada através do convite online.',
      } });
    }
  });
}

export async function endVideoSession(
  sessionId: string,
  user: RequestingUser,
): Promise<{ success: boolean; message: string }> {
  const session = await prisma.session.findUnique({
    where: { id: sessionId },
    include: { videoSession: true },
  });
  if (!session) throw new VideoSessionError('Sessão não encontrada.', 404);

  const isPatient = session.patientUserId === user.id;
  const isOwner = session.psychologistUserId === user.id || user.role === UserRole.ADMIN;
  const grant = await getCallGrant(user.callAccessToken, { sessionId });
  if (!isPatient && !isOwner && !grant) throw new VideoSessionError('Acesso negado.', 403);

  if (!isOwner) return { success: true, message: 'Saiu da videochamada.' };

  const now = new Date();
  if (session.videoSession) {
    await prisma.videoSession.update({
      where: { id: session.videoSession.id },
      data: { status: VideoSessionStatus.ENDED, endedAt: now },
    });
    await createVideoRoomProvider(session.videoProvider)
      .closeRoom(session.videoSession.roomName)
      .catch((error: unknown) => console.error('[videoSessionService] Failed to close room:', error));
  }
  await prisma.callAccessGrant.updateMany({
    where: { invite: { sessionId: session.id }, revokedAt: null },
    data: { revokedAt: now },
  });

  if (session.status !== SessionStatus.COMPLETED) {
    await prisma.$transaction([
      prisma.session.update({
        where: { id: session.id },
        data: { status: SessionStatus.COMPLETED, endedAt: now },
      }),
      prisma.sessionStatusHistory.create({
        data: {
          sessionId: session.id,
          fromStatus: session.status,
          toStatus: SessionStatus.COMPLETED,
          changedByUserId: user.id,
          reason: 'Consulta encerrada pelo clínico na videochamada.',
        },
      }),
    ]);
  }
  return { success: true, message: 'Videochamada encerrada com sucesso.' };
}

export async function endQuickCallVideoSession(
  quickCallId: string,
  user: RequestingUser,
): Promise<{ success: boolean; message: string }> {
  const quickCall = await prisma.quickCall.findUnique({
    where: { id: quickCallId },
    include: { videoSession: true, patientProfile: { select: { userId: true } } },
  });
  if (!quickCall) throw new VideoSessionError('Chamada rápida não encontrada.', 404);

  const isOwner = quickCall.createdByUserId === user.id || user.role === UserRole.ADMIN;
  const isPatient = quickCall.patientProfile?.userId === user.id;
  const grant = await getCallGrant(user.callAccessToken, { quickCallId });
  if (!isOwner && !isPatient && !grant) throw new VideoSessionError('Acesso negado.', 403);
  if (!isOwner) return { success: true, message: 'Saiu da chamada.' };

  const now = new Date();
  await prisma.$transaction(async (transaction) => {
    await transaction.quickCall.update({
      where: { id: quickCall.id },
      data: { status: QuickCallStatus.ENDED, endedAt: now },
    });
    const linkedSession = await transaction.session.findUnique({ where: { quickCallId: quickCall.id }, select: { id: true, status: true } });
    if (linkedSession && linkedSession.status !== SessionStatus.COMPLETED) {
      await transaction.session.update({ where: { id: linkedSession.id }, data: { status: SessionStatus.COMPLETED, endedAt: now } });
      await transaction.sessionStatusHistory.create({ data: {
        sessionId: linkedSession.id,
        fromStatus: linkedSession.status,
        toStatus: SessionStatus.COMPLETED,
        changedByUserId: user.id,
        reason: 'Consulta rápida encerrada pelo profissional.',
      } });
    }
    if (quickCall.videoSession) {
      await transaction.videoSession.update({
        where: { id: quickCall.videoSession.id },
        data: { status: VideoSessionStatus.ENDED, endedAt: now },
      });
    }
    await transaction.callAccessGrant.updateMany({
      where: { invite: { quickCallId }, revokedAt: null },
      data: { revokedAt: now },
    });
  });
  if (quickCall.videoSession) {
    await createVideoRoomProvider(quickCall.provider)
      .closeRoom(quickCall.videoSession.roomName)
      .catch((error: unknown) => console.error('[videoSessionService] Failed to close quick-call room:', error));
  }
  return { success: true, message: 'Chamada encerrada.' };
}
