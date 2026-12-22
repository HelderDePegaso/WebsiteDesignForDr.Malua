export type VideoProviderType = 'daily' | 'agora';

export interface VideoCallData {
  provider: VideoProviderType;
  sessionId: string;
  sessionNumber: number;
  roomIdentifier: string;
  roomUrl?: string;
  token: string;
  isOwner: boolean;
  patientName: string;
  psychologistName: string;
  scheduledStartAt: string | null;
  appId?: string;
  uid?: string | number;
  rtmToken?: string;
  rtmUserId?: string;
}
