import { createHash } from 'node:crypto';
import prisma from '@/lib/prisma';
import { Prisma, SessionStatus, VideoSessionStatus, UserRole } from '@prisma/client';
import { generateAgoraTokens } from './agoraTokenService';
import { dailyVideoProvider } from './dailyProvider';
import { createVideoRoomProvider } from './videoRoomProvider';
import type { AgoraConnection, DailyConnection, VideoCallMetadata } from './videoTypes';

export interface RequestingUser {
  id: string;
  role: UserRole;
  fullName: string;
}

export class VideoSessionError extends Error {
  constructor(message: string, readonly statusCode: number) {
    super(message);
    this.name = 'VideoSessionError';
  }
}

export type JoinVideoCallResult = VideoCallMetadata & (DailyConnection | AgoraConnection);

function getAgoraUid(sessionId: string, userId: string): number {
  const hash = createHash('sha256').update(`${sessionId}:${userId}`).digest();
  return (hash.readUInt32BE(0) % 0xffffffff) + 1;
}

/**
 * Prepara a sala do provedor registado para a consulta e atualiza a sessão.
 */
export async function getOrCreateVideoSession(
  sessionId: string,
  user: RequestingUser
): Promise<JoinVideoCallResult> {
  // 1. Fetch Session with relations
  const session = await prisma.session.findUnique({
    where: { id: sessionId },
    include: {
      patient: { select: { id: true, fullName: true, email: true } },
      psychologist: { select: { id: true, fullName: true } },
      videoSession: true,
    },
  });

  if (!session) {
    throw new VideoSessionError('Sessão clínica não encontrada.', 404);
  }

  // 2. Authorization check
  const isPatient = session.patientUserId === user.id;
  const isPsychologist = session.psychologistUserId === user.id || user.role === UserRole.ADMIN;

  if (!isPatient && !isPsychologist) {
    throw new VideoSessionError('Acesso negado. Não tem autorização para participar nesta videochamada.', 403);
  }

  if (session.status === SessionStatus.CANCELLED) {
    throw new VideoSessionError('Esta consulta foi cancelada.', 400);
  }

  const roomProvider = createVideoRoomProvider(session.videoProvider);

  // Prepara ou recupera o registo da sala.
  let videoSession = session.videoSession;
  const now = new Date();

  if (videoSession && session.videoProvider === 'DAILY') {
    const existingRoom = await roomProvider.getRoom(videoSession.roomName);
    
    if (!existingRoom) {
      console.log(`[videoSessionService] Sala ${videoSession.roomName} não encontrada no Daily.co. A recriar sala...`);
      const newRoom = await roomProvider.createRoom({
        consultationId: session.id,
        name: videoSession.roomName,
        enableChat: true,
        expInSeconds: 7200,
      });

      videoSession = await prisma.videoSession.update({
        where: { id: videoSession.id },
        data: {
          roomUrl: newRoom.url,
          roomName: newRoom.name,
          status: VideoSessionStatus.ACTIVE,
          updatedAt: now,
        },
      });
    }
  } else if (!videoSession) {
    const roomName = `drmalua-session-${session.sessionNumber}-${session.id.substring(0, 8)}`;
    
    const room = await roomProvider.createRoom({
      consultationId: session.id,
      name: roomName,
      enableChat: true,
      expInSeconds: 7200, // 2 hours validity
    });

    try {
      videoSession = await prisma.videoSession.create({
        data: {
          sessionId: session.id,
          provider: session.videoProvider,
          roomName: room.name,
          roomUrl: room.url,
          status: session.videoProvider === 'DAILY' ? VideoSessionStatus.ACTIVE : VideoSessionStatus.PREPARING,
          startedAt: session.videoProvider === 'DAILY' ? now : null,
        },
      });
    } catch (error: unknown) {
      if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== 'P2002') throw error;
      // O outro participante pode ter criado o mesmo registo em simultâneo.
      videoSession = await prisma.videoSession.findUnique({ where: { sessionId: session.id } });
      if (!videoSession) throw error;
    }

    // If clinical session status was CONFIRMED or REQUESTED, transition to IN_PROGRESS
    if (session.videoProvider === 'DAILY' && (session.status === SessionStatus.CONFIRMED || session.status === SessionStatus.REQUESTED)) {
      await prisma.$transaction(async (transaction) => {
        const updated = await transaction.session.updateMany({
          where: { id: session.id, status: session.status },
          data: {
            status: SessionStatus.IN_PROGRESS,
            startedAt: session.startedAt || now,
          },
        });
        if (updated.count === 0) return;
        await transaction.sessionStatusHistory.create({
          data: {
            sessionId: session.id,
            fromStatus: session.status,
            toStatus: SessionStatus.IN_PROGRESS,
            changedByUserId: user.id,
            reason: 'Videochamada iniciada via Daily.co',
          },
        });
      });
    }
  }

  const isOwner = isPsychologist;
  const metadata: VideoCallMetadata = {
    sessionId: session.id,
    sessionNumber: session.sessionNumber,
    videoSessionId: videoSession.id,
    roomName: videoSession.roomName,
    roomIdentifier: videoSession.roomName,
    isOwner,
    patientName: session.patient.fullName,
    psychologistName: session.psychologist.fullName,
    sessionStatus: session.status,
    scheduledStartAt: session.scheduledStartAt ? session.scheduledStartAt.toISOString() : null,
  };

  if (session.videoProvider === 'DAILY') {
    if (!videoSession.roomUrl) {
      throw new VideoSessionError('A sala de vídeo não tem URL disponível.', 500);
    }

    const token = await dailyVideoProvider.createAccessToken({
      roomName: videoSession.roomName,
      userId: user.id,
      userName: user.fullName,
      isOwner,
      expInSeconds: 7200,
    });

    return {
      ...metadata,
      provider: 'daily',
      roomUrl: videoSession.roomUrl,
      token,
    };
  }

  const agoraTokens = generateAgoraTokens(
    videoSession.roomName,
    getAgoraUid(session.id, user.id),
    user.id,
  );

  return {
    ...metadata,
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

/**
 * Marks the clinical session as started after an Agora participant joins successfully.
 */
export async function markVideoSessionStarted(
  sessionId: string,
  user: RequestingUser
): Promise<void> {
  const session = await prisma.session.findUnique({
    where: { id: sessionId },
    include: { videoSession: true },
  });

  if (!session) {
    throw new VideoSessionError('Sessão clínica não encontrada.', 404);
  }

  const isPatient = session.patientUserId === user.id;
  const isPsychologist = session.psychologistUserId === user.id || user.role === UserRole.ADMIN;
  if (!isPatient && !isPsychologist) {
    throw new VideoSessionError('Acesso negado. Não tem autorização para iniciar esta videochamada.', 403);
  }

  if (session.videoProvider !== 'AGORA') {
    throw new VideoSessionError('Este endpoint de início é exclusivo para chamadas Agora.', 400);
  }
  if (!session.videoSession) {
    throw new VideoSessionError('A sessão de vídeo ainda não foi preparada.', 400);
  }
  if (session.status === SessionStatus.CANCELLED || session.status === SessionStatus.COMPLETED) {
    throw new VideoSessionError('Esta consulta não pode ser iniciada.', 400);
  }
  if (session.status !== SessionStatus.REQUESTED
    && session.status !== SessionStatus.CONFIRMED
    && session.status !== SessionStatus.IN_PROGRESS) {
    throw new VideoSessionError('O estado da consulta não permite iniciar a videochamada.', 400);
  }
  if (session.videoSession.status === VideoSessionStatus.ENDED) {
    throw new VideoSessionError('A videochamada já foi encerrada.', 400);
  }

  const now = new Date();
  const videoSessionId = session.videoSession.id;
  const videoSessionStartedAt = session.videoSession.startedAt;
  await prisma.$transaction(async (transaction) => {
    if (session.status === SessionStatus.CONFIRMED || session.status === SessionStatus.REQUESTED) {
      const updated = await transaction.session.updateMany({
        where: { id: session.id, status: session.status },
        data: {
          status: SessionStatus.IN_PROGRESS,
          startedAt: session.startedAt || now,
        },
      });

      if (updated.count > 0) {
        await transaction.sessionStatusHistory.create({
          data: {
            sessionId: session.id,
            fromStatus: session.status,
            toStatus: SessionStatus.IN_PROGRESS,
            changedByUserId: user.id,
            reason: 'Participante entrou no canal Agora.',
          },
        });
      } else {
        const latestSession = await transaction.session.findUnique({ where: { id: session.id } });
        if (latestSession?.status !== SessionStatus.IN_PROGRESS) {
          throw new VideoSessionError('O estado da consulta não permite iniciar a videochamada.', 400);
        }
      }
    }

    const updatedVideoSession = await transaction.videoSession.updateMany({
      where: { id: videoSessionId, status: { not: VideoSessionStatus.ENDED } },
      data: {
        status: VideoSessionStatus.ACTIVE,
        startedAt: videoSessionStartedAt || now,
      },
    });
    if (updatedVideoSession.count === 0) {
      throw new VideoSessionError('A videochamada já foi encerrada.', 400);
    }
  });
}

/**
 * Ends a video call session and updates clinical session status.
 */
export async function endVideoSession(
  sessionId: string,
  user: RequestingUser
): Promise<{ success: boolean; message: string }> {
  const session = await prisma.session.findUnique({
    where: { id: sessionId },
    include: { videoSession: true },
  });

  if (!session) {
    throw new VideoSessionError('Sessão não encontrada.', 404);
  }

  const isPatient = session.patientUserId === user.id;
  const isPsychologist = session.psychologistUserId === user.id || user.role === UserRole.ADMIN;

  if (!isPatient && !isPsychologist) {
    throw new VideoSessionError('Acesso negado.', 403);
  }

  const now = new Date();

  if (session.videoSession) {
    await prisma.videoSession.update({
      where: { id: session.videoSession.id },
      data: {
        status: VideoSessionStatus.ENDED,
        endedAt: now,
      },
    });

    // Encerra a sala através do provedor registado.
    createVideoRoomProvider(session.videoProvider).closeRoom(session.videoSession.roomName).catch(() => {});
  }

  // Only psychologist / admin updates session to COMPLETED upon explicit termination
  if (isPsychologist && session.status !== SessionStatus.COMPLETED) {
    await prisma.$transaction([
      prisma.session.update({
        where: { id: session.id },
        data: {
          status: SessionStatus.COMPLETED,
          endedAt: now,
        },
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
