import prisma from '@/lib/prisma';
import { Prisma, SessionStatus, VideoSessionStatus, UserRole } from '@prisma/client';
import { dailyVideoProvider } from './dailyProvider';
import { createVideoRoomProvider } from './videoRoomProvider';
import { toVideoProviderType } from './videoProviderConfig';
import type { VideoCallData } from './videoTypes';

export interface RequestingUser {
  id: string;
  role: UserRole;
  fullName: string;
}

export interface JoinVideoCallResult extends VideoCallData {
  sessionId: string;
  sessionNumber: number;
  videoSessionId: string;
  roomName: string;
  roomUrl: string;
  token: string;
  isOwner: boolean;
  patientName: string;
  psychologistName: string;
  sessionStatus: SessionStatus;
  scheduledStartAt: string | null;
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
    throw new Error('Sessão clínica não encontrada.');
  }

  // 2. Authorization check
  const isPatient = session.patientUserId === user.id;
  const isPsychologist = session.psychologistUserId === user.id || user.role === UserRole.ADMIN;

  if (!isPatient && !isPsychologist) {
    throw new Error('Acesso negado. Não tem autorização para participar nesta videochamada.');
  }

  if (session.status === SessionStatus.CANCELLED) {
    throw new Error('Esta consulta foi cancelada.');
  }

  const roomProvider = createVideoRoomProvider(session.videoProvider);

  // Prepara ou recupera o registo da sala.
  let videoSession = session.videoSession;
  const now = new Date();

  if (videoSession) {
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
  } else {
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

  if (session.videoProvider !== 'DAILY') {
    throw new Error('A emissão de credenciais para esta consulta Agora ainda não está disponível.');
  }

  // 4. Determine owner privilege & generate Meeting Token
  const isOwner = isPsychologist;
  const token = await dailyVideoProvider.createAccessToken({
    roomName: videoSession.roomName,
    userId: user.id,
    userName: user.fullName,
    isOwner,
    expInSeconds: 7200,
  });

  if (!videoSession.roomUrl) throw new Error('A sala de vídeo não tem URL disponível.');

  return {
    provider: toVideoProviderType(session.videoProvider),
    sessionId: session.id,
    sessionNumber: session.sessionNumber,
    videoSessionId: videoSession.id,
    roomName: videoSession.roomName,
    roomIdentifier: videoSession.roomName,
    roomUrl: videoSession.roomUrl,
    token,
    isOwner,
    patientName: session.patient.fullName,
    psychologistName: session.psychologist.fullName,
    sessionStatus: session.status,
    scheduledStartAt: session.scheduledStartAt ? session.scheduledStartAt.toISOString() : null,
  };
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
    throw new Error('Sessão não encontrada.');
  }

  const isPatient = session.patientUserId === user.id;
  const isPsychologist = session.psychologistUserId === user.id || user.role === UserRole.ADMIN;

  if (!isPatient && !isPsychologist) {
    throw new Error('Acesso negado.');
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
