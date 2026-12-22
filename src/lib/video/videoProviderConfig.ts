import type { VideoProviderType } from './videoTypes';
export type StoredVideoProvider = 'DAILY' | 'AGORA';

export function getConfiguredVideoProvider(
  value: string | undefined = process.env.VIDEO_PROVIDER
    ?? process.env.VIDEO_PROVER
    ?? process.env.TELEMEDICINE_VIDEO_PROVIDER,
): StoredVideoProvider {
  const provider = (value ?? 'daily').trim().toLowerCase();
  if (provider === 'daily') return 'DAILY';
  if (provider === 'agora') return 'AGORA';
  throw new Error('VIDEO_PROVIDER deve ser daily ou agora.');
}

export function toVideoProviderType(provider: StoredVideoProvider): VideoProviderType {
  return provider === 'AGORA' ? 'agora' : 'daily';
}
