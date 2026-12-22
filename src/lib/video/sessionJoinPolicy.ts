import { SessionModality, SessionStatus } from '@prisma/client';

const JOIN_EARLY_WINDOW_MS = 5 * 60 * 1000;

export function canJoinScheduledVideoSession(
  session: {
    modality: SessionModality;
    status: SessionStatus;
    scheduledStartAt: Date | null;
    scheduledEndAt: Date | null;
  },
  now = new Date(),
): boolean {
  if (session.modality === SessionModality.PRESENTIAL) return false;
  if (session.status === SessionStatus.IN_PROGRESS) return true;
  if (session.status !== SessionStatus.CONFIRMED || !session.scheduledStartAt) return false;
  if (session.scheduledEndAt && session.scheduledEndAt <= now) return false;

  const startsAt = session.scheduledStartAt.getTime();
  const currentTime = now.getTime();
  if (startsAt >= currentTime) return startsAt - currentTime <= JOIN_EARLY_WINDOW_MS;

  return Boolean(session.scheduledEndAt && session.scheduledEndAt > now);
}
