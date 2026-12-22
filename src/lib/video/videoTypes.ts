import type { QuickCallStatus, SessionStatus } from '@prisma/client';

export type VideoProviderType = 'daily' | 'agora';

export interface VideoCallMetadata {
  callType: 'scheduled' | 'quick';
  sessionId: string | null;
  quickCallId: string | null;
  sessionNumber: number | null;
  videoSessionId: string;
  roomName: string;
  roomIdentifier: string;
  isOwner: boolean;
  patientName: string;
  psychologistName: string;
  sessionStatus: SessionStatus | QuickCallStatus;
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
