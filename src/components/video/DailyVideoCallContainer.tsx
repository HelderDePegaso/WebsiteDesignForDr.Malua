'use client';

import React, { useEffect, useRef, useState } from 'react';
import DailyIframe, { DailyCall } from '@daily-co/daily-js';
import { Loader2, Video, ShieldCheck, UserCheck, PhoneOff, AlertCircle } from 'lucide-react';
import { CallControls } from './CallControls';
import { DevicePermissionError } from './DevicePermissionError';

interface DailyVideoCallContainerProps {
  sessionId: string | null;
  quickCallId: string | null;
  roomUrl: string;
  token: string;
  isOwner?: boolean;
  patientName?: string;
  psychologistName?: string;
  onCallEnded?: () => void;
}

export function DailyVideoCallContainer({
  sessionId,
  quickCallId,
  roomUrl,
  token,
  isOwner = false,
  patientName,
  psychologistName,
  onCallEnded,
}: DailyVideoCallContainerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const callFrameRef = useRef<DailyCall | null>(null);

  const [connectionState, setConnectionState] = useState<'INITIALIZING' | 'CONNECTING' | 'CONNECTED' | 'DISCONNECTED' | 'ERROR'>('INITIALIZING');
  const [micEnabled, setMicEnabled] = useState(true);
  const [cameraEnabled, setCameraEnabled] = useState(true);
  const [permissionError, setPermissionError] = useState<'permission-denied' | 'device-not-found' | 'generic' | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!containerRef.current || !roomUrl || !token) return;

    let isMounted = true;

    async function initDailyCall() {
      try {
        setConnectionState('CONNECTING');
        setPermissionError(null);
        setErrorMessage(null);

        // Destroy any existing global call instance in Daily.co SDK singleton
        const existingInstance = DailyIframe.getCallInstance();
        if (existingInstance) {
          try {
            await existingInstance.destroy();
          } catch {
            // Ignore if already destroyed
          }
        }

        if (callFrameRef.current) {
          try {
            await callFrameRef.current.destroy();
          } catch {
            // Ignore
          }
          callFrameRef.current = null;
        }

        if (!containerRef.current || !isMounted) return;

        // Clean container DOM element
        containerRef.current.innerHTML = '';

        // Create embedded Daily iframe with clean controls
        const frame = DailyIframe.createFrame(containerRef.current, {
          iframeStyle: {
            width: '100%',
            height: '100%',
            border: '0',
            borderRadius: '1rem',
          },
          showLeaveButton: false,
          showFullscreenButton: true,
        });

        callFrameRef.current = frame;

        // Event listeners
        frame.on('joined-meeting', () => {
          if (!isMounted) return;
          setConnectionState('CONNECTED');
          setMicEnabled(frame.localAudio());
          setCameraEnabled(frame.localVideo());
          void fetch('/api/video/start', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sessionId, quickCallId }),
          }).then(async (response) => {
            if (!response.ok) {
              const result = await response.json();
              throw new Error(result.message || 'Não foi possível registar o início da consulta.');
            }
          }).catch(async (error: unknown) => {
            if (!isMounted) return;
            setErrorMessage(error instanceof Error ? error.message : 'Não foi possível registar o início da consulta.');
            setConnectionState('ERROR');
            await frame.leave().catch(() => {});
          });
        });

        frame.on('left-meeting', () => {
          if (!isMounted) return;
          setConnectionState('DISCONNECTED');
          if (onCallEnded) onCallEnded();
        });

        frame.on('error', (e: unknown) => {
          const detail = typeof e === 'object' && e !== null ? (JSON.stringify(e) === '{}' ? String(e) : JSON.stringify(e)) : String(e);
          console.error(`[DailyCall Error]: ${detail}`);

          if (!isMounted) return;
          const errObj = e as { errorMsg?: string; message?: string; error?: { message?: string; msg?: string }; msg?: string };
          const msg = errObj?.errorMsg || errObj?.error?.msg || errObj?.error?.message || errObj?.message || errObj?.msg || detail;
          
          if (msg.includes('permissions') || msg.includes('NotAllowedError')) {
            setPermissionError('permission-denied');
          } else {
            setErrorMessage(msg || 'Erro de ligação à sala de videochamada.');
            setConnectionState('ERROR');
          }
        });

        frame.on('camera-error', (e: unknown) => {
          const detail = typeof e === 'object' && e !== null ? JSON.stringify(e) : String(e);
          console.error(`[DailyCall Camera Error]: ${detail}`);
          if (!isMounted) return;
          setPermissionError('permission-denied');
        });

        // Conectar à sala real do Daily.co com o Meeting Token autenticado
        await frame.join({
          url: roomUrl,
          token: token,
        });
      } catch (err: unknown) {
        const detail = err instanceof Error ? err.message : (typeof err === 'object' && err !== null ? JSON.stringify(err) : String(err));
        console.error(`[initDailyCall catch]: ${detail}`);

        if (!isMounted) return;
        if (detail.includes('Permission') || detail.includes('NotAllowedError')) {
          setPermissionError('permission-denied');
        } else {
          setErrorMessage(detail || 'Falha ao conectar à videochamada.');
          setConnectionState('ERROR');
        }
      }
    }

    initDailyCall();

    return () => {
      isMounted = false;
      const instance = DailyIframe.getCallInstance();
      if (instance) {
        instance.destroy().catch(() => {});
      }
      if (callFrameRef.current) {
        callFrameRef.current.destroy().catch(() => {});
        callFrameRef.current = null;
      }
    };
  }, [sessionId, quickCallId, roomUrl, token, onCallEnded]);

  const handleToggleMic = async () => {
    if (!callFrameRef.current) return;
    const current = callFrameRef.current.localAudio();
    callFrameRef.current.setLocalAudio(!current);
    setMicEnabled(!current);
  };

  const handleToggleCamera = async () => {
    if (!callFrameRef.current) return;
    const current = callFrameRef.current.localVideo();
    callFrameRef.current.setLocalVideo(!current);
    setCameraEnabled(!current);
  };

  const handleLeaveCall = async () => {
    try {
      if (callFrameRef.current) {
        await callFrameRef.current.leave();
      }
      // Call end endpoint
      await fetch('/api/video/end', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId, quickCallId }),
      });
    } catch (err) {
      console.error('Erro ao sair da chamada:', err);
    } finally {
      setConnectionState('DISCONNECTED');
      if (onCallEnded) onCallEnded();
    }
  };

  return (
    <div className="flex flex-col h-full min-h-[550px] w-full bg-zinc-950 rounded-2xl overflow-hidden shadow-2xl border border-zinc-800 relative">
      
      {/* Top Header bar */}
      <div className="flex items-center justify-between px-6 py-3 bg-zinc-900/80 border-b border-zinc-800 text-white relative z-10">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center font-bold">
            <Video className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-serif font-bold text-white flex items-center gap-2">
              <span>Videoconsulta Clínica</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-sans border border-emerald-500/30">
                {isOwner ? 'Psicólogo' : 'Paciente'}
              </span>
            </h2>
            <p className="text-[11px] text-zinc-400">
              {patientName && psychologistName ? `${psychologistName} · ${patientName}` : 'Consulta remota em direto'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1 bg-emerald-500/10 border border-emerald-500/20 rounded-full text-xs text-emerald-400 font-medium">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Encriptação Ativa</span>
          </div>
        </div>
      </div>

      {/* Main Video Frame & Overlays */}
      <div className="relative flex-1 w-full bg-zinc-950 flex items-center justify-center min-h-[400px]">
        {/* Permission Error State */}
        {permissionError && (
          <div className="absolute inset-0 z-30 bg-zinc-950/95 flex items-center justify-center p-6">
            <DevicePermissionError
              errorType={permissionError}
              onRetry={() => {
                setPermissionError(null);
                setConnectionState('CONNECTING');
              }}
            />
          </div>
        )}

        {/* Loading / Connecting Overlay */}
        {(connectionState === 'INITIALIZING' || connectionState === 'CONNECTING') && !permissionError && (
          <div className="absolute inset-0 z-20 bg-zinc-950/90 flex flex-col items-center justify-center text-white space-y-4">
            <Loader2 className="w-10 h-10 text-emerald-500 animate-spin" />
            <div className="text-center">
              <h3 className="text-base font-serif font-bold text-white">A Ligar ao Consultório Virtual...</h3>
              <p className="text-xs text-zinc-400 mt-1">A estabelecer ligação segura de alta qualidade com o Daily.co</p>
            </div>
          </div>
        )}

        {/* Error Overlay */}
        {connectionState === 'ERROR' && !permissionError && (
          <div className="absolute inset-0 z-20 bg-zinc-950/95 flex flex-col items-center justify-center text-white p-6 text-center space-y-4">
            <div className="w-14 h-14 rounded-full bg-red-500/10 border border-red-500/30 text-red-500 flex items-center justify-center">
              <AlertCircle className="w-7 h-7" />
            </div>
            <div>
              <h3 className="text-base font-serif font-bold text-white">Falha na Conexão</h3>
              <p className="text-xs text-zinc-400 mt-1 max-w-md">{errorMessage || 'Não foi possível ligar à sala de videochamada.'}</p>
            </div>
            <button
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-zinc-800 hover:bg-zinc-700 text-white font-bold text-xs rounded-xl transition-all cursor-pointer"
            >
              Tentar Novamente
            </button>
          </div>
        )}

        {/* Disconnected Overlay */}
        {connectionState === 'DISCONNECTED' && (
          <div className="absolute inset-0 z-20 bg-zinc-950 flex flex-col items-center justify-center text-white p-6 text-center space-y-4">
            <div className="w-14 h-14 rounded-full bg-zinc-800 text-zinc-400 flex items-center justify-center">
              <PhoneOff className="w-7 h-7" />
            </div>
            <div>
              <h3 className="text-lg font-serif font-bold text-white">Consulta Terminada</h3>
              <p className="text-xs text-zinc-400 mt-1">A sessão de videochamada foi encerrada com sucesso.</p>
            </div>
          </div>
        )}

        {/* The actual Daily iframe container */}
        <div ref={containerRef} className="w-full h-full absolute inset-0" />
      </div>

      {/* Bottom Controls Bar */}
      {connectionState === 'CONNECTED' && (
        <div className="p-4 bg-zinc-950/90 border-t border-zinc-800/80 relative z-10">
          <CallControls
            micEnabled={micEnabled}
            cameraEnabled={cameraEnabled}
            onToggleMic={handleToggleMic}
            onToggleCamera={handleToggleCamera}
            onLeaveCall={handleLeaveCall}
            isOwner={isOwner}
          />
        </div>
      )}
    </div>
  );
}
