import type { SessionStatus } from '@prisma/client';

export type VideoProviderType = 'daily' | 'agora';

export interface VideoCallMetadata {
  sessionId: string;
  sessionNumber: number;
  videoSessionId: string;
  roomName: string;
  roomIdentifier: string;
  isOwner: boolean;
  patientName: string;
  psychologistName: string;
  sessionStatus: SessionStatus;
  scheduledStartAt: string | null;
}

export interface DailyConnection {
  provider: 'daily';
  roomUrl: string;
  token: string;
}

export interface AgoraConnection {
  provider: 'agora';
  appId: string;
  channel: string;
  uid: number;
  rtcToken: string;
  rtmUserId: string;
  rtmToken: string;
  rtcExpiresAt: number;
  rtmExpiresAt: number;
}

export type VideoConnection = DailyConnection | AgoraConnection;
export type VideoCallData = VideoCallMetadata & VideoConnection;
