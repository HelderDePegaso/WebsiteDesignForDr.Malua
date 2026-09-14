import prisma from '@/lib/prisma';
import { SessionStatus, VideoSessionStatus, UserRole } from '@prisma/client';
import { dailyVideoProvider } from './dailyProvider';

export interface RequestingUser {
  id: string;
  role: UserRole;
  fullName: string;
}

export interface JoinVideoCallResult {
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
 * Validates access, idempotently creates/fetches/verifies a Daily video room,
 * generates a meeting token for the user, and updates session status.
 * Auto-recreates the room on Daily.co cloud if it does not exist.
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

  // 3. Handle VideoSession record & Daily room creation / verification
  let videoSession = session.videoSession;
  const now = new Date();

  if (videoSession) {
    // Check if the room exists on Daily.co servers
    const existingDailyRoom = await dailyVideoProvider.getRoom(videoSession.roomName);
    
    // If room does not exist on Daily.co cloud, auto-recreate it
    if (!existingDailyRoom) {
      console.log(`[videoSessionService] Sala ${videoSession.roomName} não encontrada no Daily.co. A recriar sala...`);
      const newDailyRoom = await dailyVideoProvider.createRoom({
        name: videoSession.roomName,
        enableChat: true,
        expInSeconds: 7200,
      });

      videoSession = await prisma.videoSession.update({
        where: { id: videoSession.id },
        data: {
          roomUrl: newDailyRoom.url,
          roomName: newDailyRoom.name,
          status: VideoSessionStatus.ACTIVE,
          updatedAt: now,
        },
      });
    }
  } else {
    // Create specific unique room name for this clinical session
    const roomName = `drmalua-session-${session.sessionNumber}-${session.id.substring(0, 8)}`;
    
    // Create Daily room via provider
    const dailyRoom = await dailyVideoProvider.createRoom({
      name: roomName,
      enableChat: true,
      expInSeconds: 7200, // 2 hours validity
    });

    // Save VideoSession record in PostgreSQL
    videoSession = await prisma.videoSession.create({
      data: {
        sessionId: session.id,
        roomName: dailyRoom.name,
        roomUrl: dailyRoom.url,
        status: VideoSessionStatus.ACTIVE,
        startedAt: now,
      },
    });

    // If clinical session status was CONFIRMED or REQUESTED, transition to IN_PROGRESS
    if (session.status === SessionStatus.CONFIRMED || session.status === SessionStatus.REQUESTED) {
      await prisma.$transaction([
        prisma.session.update({
          where: { id: session.id },
          data: {
            status: SessionStatus.IN_PROGRESS,
            startedAt: session.startedAt || now,
          },
        }),
        prisma.sessionStatusHistory.create({
          data: {
            sessionId: session.id,
            fromStatus: session.status,
            toStatus: SessionStatus.IN_PROGRESS,
            changedByUserId: user.id,
            reason: 'Videochamada iniciada via Daily.co',
          },
        }),
      ]);
    }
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

  return {
    sessionId: session.id,
    sessionNumber: session.sessionNumber,
    videoSessionId: videoSession.id,
    roomName: videoSession.roomName,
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

    // Delete Daily room asynchronously
    dailyVideoProvider.deleteRoom(session.videoSession.roomName).catch(() => {});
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
