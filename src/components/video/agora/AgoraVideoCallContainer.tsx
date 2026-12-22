'use client';

import { useEffect, useRef, useState } from 'react';
import { Camera, CameraOff, Mic, MicOff, PhoneOff, Video } from 'lucide-react';
import type { AgoraConnection, VideoCallMetadata } from '@/lib/video/videoTypes';
import { DevicePermissionError } from '../DevicePermissionError';
import { AgoraChat } from './AgoraChat';
import { loadAgoraRtc, type AgoraLocalTracks, type AgoraRemoteUser, type AgoraRtcClient, type AgoraTrack } from './agoraSdk';

function RemoteVideo({ track }: { track: AgoraTrack }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!host.current) return;
    track.play(host.current);
    return () => track.stop();
  }, [track]);
  return <div ref={host} className="absolute inset-0" />;
}

export function AgoraVideoCallContainer({ data, onCallEnded }: {
  data: VideoCallMetadata & AgoraConnection;
  onCallEnded: () => void;
}) {
  const localHost = useRef<HTMLDivElement>(null);
  const clientRef = useRef<AgoraRtcClient | null>(null);
  const tracksRef = useRef<AgoraLocalTracks | null>(null);
  const stopMediaRef = useRef<(() => void) | null>(null);
  const leavingRef = useRef(false);
  const [remote, setRemote] = useState<AgoraRemoteUser[]>([]);
  const [state, setState] = useState<'connecting' | 'connected' | 'reconnecting' | 'ended' | 'error'>('connecting');
  const [deviceError, setDeviceError] = useState<'permission-denied' | 'device-not-found' | 'generic' | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [mic, setMic] = useState(true);
  const [camera, setCamera] = useState(true);
  const [controlError, setControlError] = useState<string | null>(null);
  const [participantNotice, setParticipantNotice] = useState<string | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const { appId, uid, rtcToken, channel } = data;

  useEffect(() => {
    let disposed = false;
    let client: AgoraRtcClient | undefined;
    let tracks: AgoraLocalTracks | undefined;
    let published = false;

    function closeTracks() {
      const closing = tracks;
      tracks = undefined;
      closing?.forEach((track) => { track.stop(); track.close(); });
      if (tracksRef.current === closing) tracksRef.current = null;
    }

    async function connect() {
      leavingRef.current = false;
      stopMediaRef.current = closeTracks;
      setState('connecting');
      setDeviceError(null);
      setControlError(null);
      setParticipantNotice(null);
      setRemote([]);
      setMic(true);
      setCamera(true);
      if (!appId || !rtcToken || !channel) {
        setState('error');
        return;
      }
      try {
        const sdk = await loadAgoraRtc();
        if (disposed || leavingRef.current) return;
        client = sdk.createClient({ mode: 'rtc', codec: 'vp8' });
        const current = client;
        const refresh = () => {
          if (!disposed && !leavingRef.current) setRemote([...current.remoteUsers]);
        };
        current.on('connection-state-change', (next, previous) => {
          if (disposed || leavingRef.current) return;
          if (next === 'RECONNECTING') {
            setState('reconnecting');
          } else if (next === 'CONNECTED' && previous === 'RECONNECTING' && published) {
            setState('connected');
            setControlError(null);
          } else if (next === 'DISCONNECTED' && previous !== 'DISCONNECTED') {
            closeTracks();
            setState('error');
          }
        });
        current.on('user-published', async (user, type) => {
          if (disposed || leavingRef.current) return;
          if (type !== 'audio' && type !== 'video') return;
          try {
            await current.subscribe(user, type);
            if (disposed || leavingRef.current) return;
            if (type === 'audio') user.audioTrack?.play();
            setParticipantNotice(null);
            refresh();
          } catch {
            if (!disposed && !leavingRef.current) setControlError('Não foi possível reproduzir a mídia do participante.');
          }
        });
        current.on('user-unpublished', (user, type) => {
          if (type === 'audio') user.audioTrack?.stop();
          refresh();
        });
        current.on('user-left', () => {
          if (!disposed && !leavingRef.current) setParticipantNotice('O outro participante saiu da chamada.');
          refresh();
        });
        await current.join(appId, channel, rtcToken, uid);
        if (disposed || leavingRef.current) {
          await current.leave().catch(() => {});
          return;
        }
        clientRef.current = current;
        tracks = await sdk.createMicrophoneAndCameraTracks();
        if (disposed || leavingRef.current) {
          closeTracks();
          await current.leave().catch(() => {});
          return;
        }
        tracksRef.current = tracks;
        if (localHost.current) tracks[1].play(localHost.current);
        await current.publish(tracks);
        published = true;
        const startResponse = await fetch('/api/video/start', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId: data.sessionId, quickCallId: data.quickCallId }),
        });
        if (!startResponse.ok) {
          throw new Error('Não foi possível registar o início da consulta.');
        }
        if (!disposed && !leavingRef.current) setState(current.connectionState === 'RECONNECTING' ? 'reconnecting' : 'connected');
      } catch (error: unknown) {
        closeTracks();
        if (client) await client.leave().catch(() => {});
        if (disposed || leavingRef.current) return;
        const detail = error instanceof Error ? error.name + ' ' + error.message : String(error);
        if (/NotAllowed|PERMISSION_DENIED|permission denied/i.test(detail)) setDeviceError('permission-denied');
        else if (/NotFound|DEVICE_NOT_FOUND/i.test(detail)) setDeviceError('device-not-found');
        setState('error');
      }
    }

    void connect();
    return () => {
      disposed = true;
      if (clientRef.current === client) clientRef.current = null;
      if (stopMediaRef.current === closeTracks) stopMediaRef.current = null;
      closeTracks();
      client?.remoteUsers.forEach((user) => { user.audioTrack?.stop(); user.videoTrack?.stop(); });
      if (client) void client.leave().catch(() => {});
    };
  }, [appId, uid, rtcToken, channel, attempt]);

  async function toggleTrack(index: 0 | 1) {
    const track = tracksRef.current?.[index];
    if (!track) return;
    const enabled = index === 0 ? mic : camera;
    try {
      await track.setEnabled(!enabled);
      if (index === 0) setMic(!enabled);
      else setCamera(!enabled);
      setControlError(null);
    } catch {
      setControlError('Não foi possível alterar o dispositivo.');
    }
  }

  async function leave() {
    leavingRef.current = true;
    setLeaving(true);
    try {
      const client = clientRef.current;
      clientRef.current = null;
      stopMediaRef.current?.();
      setState('ended');
      await client?.leave().catch(() => {});
      const response = await fetch('/api/video/end', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: data.sessionId, quickCallId: data.quickCallId }),
      });
      if (!response.ok) throw new Error('Não foi possível concluir a sessão.');
      onCallEnded();
    } catch {
      setControlError('Não foi possível concluir a sessão. Tente novamente.');
    } finally {
      setLeaving(false);
    }
  }

  return (
    <div className="flex h-full min-h-[550px] flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 text-white">
      <header className="flex items-center gap-3 border-b border-zinc-800 bg-zinc-900 px-5 py-3">
        <Video className="h-5 w-5 text-emerald-400" />
        <div>
          <h2 className="font-serif text-sm font-bold">Videoconsulta Clínica</h2>
          <p className="text-xs text-zinc-400">{data.psychologistName} · {data.patientName}</p>
        </div>
      </header>
      <div className="flex min-h-0 flex-1 flex-col gap-3 p-3 md:flex-row">
        <div className="grid min-h-[320px] flex-1 auto-rows-fr grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="relative min-h-48 overflow-hidden rounded-xl bg-zinc-900">
            <div ref={localHost} className="absolute inset-0" />
            <span className="absolute bottom-2 left-2 rounded bg-black/60 px-2 py-1 text-xs">Você{!camera ? ' · Câmara desligada' : ''}</span>
          </div>
          {remote.map((user) => (
            <div key={user.uid} className="relative min-h-48 overflow-hidden rounded-xl bg-zinc-900">
              {user.videoTrack && <RemoteVideo track={user.videoTrack} />}
              <span className="absolute bottom-2 left-2 rounded bg-black/60 px-2 py-1 text-xs">Participante</span>
            </div>
          ))}
          {state === 'connected' && remote.length === 0 && <div className="flex items-center justify-center rounded-xl bg-zinc-900 p-4 text-sm text-zinc-400">A aguardar o outro participante...</div>}
          {state === 'connecting' && <p className="self-center text-center text-sm text-zinc-400">A ligar à sala...</p>}
          {state === 'reconnecting' && <p role="status" className="self-center text-center text-sm text-amber-300">A restabelecer a ligação...</p>}
          {state === 'ended' && <p role="status" className="self-center text-center text-sm text-zinc-400">A chamada terminou.</p>}
          {state === 'error' && (
            <div className="self-center">
              {deviceError ? <DevicePermissionError errorType={deviceError} onRetry={() => setAttempt((value) => value + 1)} /> : (
                <div className="space-y-3 p-3 text-center">
                  <p role="alert" className="text-sm text-amber-300">Não foi possível ligar à sala de vídeo.</p>
                  <button onClick={() => setAttempt((value) => value + 1)} className="rounded-lg bg-zinc-800 px-4 py-2 text-sm">Tentar novamente</button>
                </div>
              )}
            </div>
          )}
        </div>
        {state !== 'ended' && data.rtmToken && data.rtmUserId && (
          <div className={chatOpen ? 'flex w-full md:w-64' : 'hidden'}>
            <AgoraChat appId={data.appId} channel={data.channel} token={data.rtmToken} userId={data.rtmUserId} />
          </div>
        )}
      </div>
      {participantNotice && state === 'connected' && <p role="status" className="px-4 py-2 text-sm text-zinc-400">{participantNotice}</p>}
      {controlError && <p role="alert" className="px-4 py-2 text-sm text-amber-300">{controlError}</p>}
      <footer className="flex flex-wrap items-center justify-center gap-3 border-t border-zinc-800 p-4">
        <button disabled={state !== 'connected'} onClick={() => void toggleTrack(0)} aria-label={mic ? 'Desativar microfone' : 'Ativar microfone'} className="rounded-xl bg-zinc-800 p-3 disabled:opacity-40">
          {mic ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5" />}
        </button>
        <button disabled={state !== 'connected'} onClick={() => void toggleTrack(1)} aria-label={camera ? 'Desativar câmara' : 'Ativar câmara'} className="rounded-xl bg-zinc-800 p-3 disabled:opacity-40">
          {camera ? <Camera className="h-5 w-5" /> : <CameraOff className="h-5 w-5" />}
        </button>
        {data.rtmToken && data.rtmUserId && <button onClick={() => setChatOpen(!chatOpen)} className="rounded-xl bg-zinc-800 px-4 py-3 text-sm">{chatOpen ? 'Fechar mensagens' : 'Mensagens'}</button>}
        <button disabled={leaving} onClick={() => void leave()} className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-3 text-sm disabled:opacity-50">
          <PhoneOff className="h-5 w-5" /> {data.isOwner ? 'Encerrar consulta' : 'Sair'}
        </button>
      </footer>
    </div>
  );
}
