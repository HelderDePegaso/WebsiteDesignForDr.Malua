'use client';

import { lazy, Suspense, useCallback, useRef } from 'react';
import type { VideoCallData } from '@/lib/video/videoTypes';

const DailyStage = lazy(() => import('./DailyVideoCallContainer').then((module) => ({
  default: module.DailyVideoCallContainer,
})));
const AgoraStage = lazy(() => import('./agora/AgoraVideoCallContainer').then((module) => ({
  default: module.AgoraVideoCallContainer,
})));

export function VideoCallStage({ data, onCallEnded }: {
  data: VideoCallData;
  onCallEnded: () => void;
}) {
  const endedCallback = useRef(onCallEnded);
  endedCallback.current = onCallEnded;
  const handleEnded = useCallback(() => endedCallback.current(), []);

  return (
    <Suspense fallback={<div className="p-8 text-center">A carregar a sala de vídeo...</div>}>
      {data.provider === 'agora' ? (
        <AgoraStage data={data} onCallEnded={handleEnded} />
      ) : data.roomUrl ? (
        <DailyStage
          sessionId={data.sessionId}
          quickCallId={data.quickCallId}
          roomUrl={data.roomUrl}
          token={data.token}
          isOwner={data.isOwner}
          patientName={data.patientName}
          psychologistName={data.psychologistName}
          onCallEnded={handleEnded}
        />
      ) : (
        <p role="alert">A sala de vídeo não está disponível.</p>
      )}
    </Suspense>
  );
}
