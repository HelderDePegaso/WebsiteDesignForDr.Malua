'use client';

import React, { useState } from 'react';
import {
  Video, Mic, MicOff, Camera, CameraOff, Lock, Play, Users,
  Clock, ExternalLink, CheckCircle2, Loader2, WifiOff, RefreshCw, MessageSquare, PhoneOff
} from 'lucide-react';
import { useFetch } from '@/hooks/useFetch';
import { SessionStatus } from '@prisma/client';
import { DailyVideoCallContainer } from '@/components/video/DailyVideoCallContainer';

// ── Types ────────────────────────────────────────────────────────────────

interface OnlineQueueItem {
  id: string;
  sessionNumber: number;
  patientName: string;
  patientEmail: string | null;
  scheduledStartAt: string;
  scheduledEndAt: string;
  status: SessionStatus;
  isNow: boolean;
  formattedTime: string;
}

interface OnlineQueueData {
  queue: OnlineQueueItem[];
  psychologistName: string;
  roomId: string;
  totalOnlineToday: number;
}

interface ActiveCallData {
  sessionId: string;
  roomUrl: string;
  token: string;
  isOwner: boolean;
  patientName: string;
  psychologistName: string;
}

// ── Main Component ──────────────────────────────────────────────────────

export default function AtendimentoOnlinePage() {
  const { data, loading, error, refetch } = useFetch<OnlineQueueData>('/api/admin/atendimento-online/queue');

  const [activeCall, setActiveCall] = useState<ActiveCallData | null>(null);
  const [joiningSessionId, setJoiningSessionId] = useState<string | null>(null);
  const [joinError, setJoinError] = useState<string | null>(null);

  const queue = data?.queue || [];
  const currentSession = queue.find((s) => s.isNow) || queue[0];
  const initials = (data?.psychologistName || 'Dr. José Malua')
    .split(' ')
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
    .toUpperCase();

  const handleStartCall = async (sessionId: string) => {
    try {
      setJoiningSessionId(sessionId);
      setJoinError(null);

      const res = await fetch('/api/video/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId }),
      });

      const result = await res.json();
      if (!result.success || !result.data) {
        throw new Error(result.message || 'Erro ao preparar sala de vídeo.');
      }

      setActiveCall({
        sessionId: result.data.sessionId,
        roomUrl: result.data.roomUrl,
        token: result.data.token,
        isOwner: result.data.isOwner,
        patientName: result.data.patientName,
        psychologistName: result.data.psychologistName,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Falha ao entrar na consulta.';
      setJoinError(msg);
    } finally {
      setJoiningSessionId(null);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">

      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 shadow-xs">
        <div>
          <h1 className="text-xl font-serif font-bold text-[var(--foreground)] flex items-center gap-2">
            <Video className="w-5 h-5 text-indigo-600" />
            <span>Consultório de Atendimento Online</span>
          </h1>
          <p className="text-xs text-[var(--muted-foreground)] mt-1">
            Sala virtual encriptada com infraestrutura Daily.co para videoconsultas em tempo real.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {data && (
            <span className="text-xs text-[var(--muted-foreground)] font-medium">
              <b className="text-[var(--foreground)]">{data.totalOnlineToday}</b> consultas online hoje
            </span>
          )}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-400 text-xs font-medium">
            <Lock className="w-3.5 h-3.5" />
            <span>Ligação Encriptada</span>
          </div>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* Virtual Room Area */}
        <div className="lg:col-span-2 space-y-4">

          {activeCall ? (
            /* Live Daily Video Call Container */
            <div className="h-[600px] w-full">
              <DailyVideoCallContainer
                sessionId={activeCall.sessionId}
                roomUrl={activeCall.roomUrl}
                token={activeCall.token}
                isOwner={activeCall.isOwner}
                patientName={activeCall.patientName}
                psychologistName={activeCall.psychologistName}
                onCallEnded={() => {
                  setActiveCall(null);
                  refetch();
                }}
              />
            </div>
          ) : (
            /* Pre-call Consultório Dashboard Box */
            <div className="bg-black/90 rounded-2xl p-6 text-white aspect-video relative flex flex-col justify-between overflow-hidden shadow-xl border border-white/10">

              {/* Top Bar */}
              <div className="flex items-center justify-between relative z-10">
                <div className="flex items-center gap-2 px-3 py-1 bg-white/10 backdrop-blur-md rounded-full text-xs text-white">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span>Sala Virtual Daily.co</span>
                </div>
                {currentSession && (
                  <div className="px-3 py-1 bg-indigo-600/80 backdrop-blur-md rounded-full text-xs text-white font-semibold animate-pulse">
                    EM CURSO · {currentSession.patientName}
                  </div>
                )}
                <span className="text-xs text-white/60 font-mono">HD 1080p</span>
              </div>

              {/* Center Avatar & Info */}
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6 bg-gradient-to-b from-transparent via-emerald-950/20 to-black/80">
                <div className="w-20 h-20 rounded-full bg-[#1B4332] text-white flex items-center justify-center font-serif text-2xl font-bold border-2 border-emerald-400 mb-3 shadow-lg">
                  {initials}
                </div>
                <h3 className="text-lg font-serif font-bold text-white">{data?.psychologistName || 'Dr. José Malua'}</h3>
                <p className="text-xs text-emerald-200/80 mt-1">
                  {currentSession
                    ? `Pronto para iniciar consulta com ${currentSession.patientName}`
                    : 'A aguardar entrada do paciente na fila'}
                </p>

                {joinError && (
                  <div className="mt-4 text-xs text-red-200 bg-red-950/90 border border-red-500/50 p-3.5 px-4 rounded-xl max-w-lg mx-auto shadow-xl flex items-start gap-2.5 text-left">
                    <span className="text-base leading-none">⚠️</span>
                    <div>
                      <h5 className="font-bold text-red-300 mb-0.5">Erro de Configuração / Conexão:</h5>
                      <p className="leading-relaxed text-red-200/90">{joinError}</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Bottom Launch Button */}
              <div className="relative z-10 flex items-center justify-between bg-white/10 backdrop-blur-md p-3.5 rounded-xl border border-white/15">
                <div className="text-xs text-white/70">
                  <span>Infraestrutura ativa com WebRTC nativo & Daily.co</span>
                </div>

                <button
                  disabled={!currentSession || joiningSessionId === currentSession.id}
                  onClick={() => currentSession && handleStartCall(currentSession.id)}
                  className="inline-flex items-center gap-2 px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-lg transition-all cursor-pointer"
                >
                  {joiningSessionId ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>A preparar sala...</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 fill-current" />
                      <span>{currentSession ? `Entrar na Consulta (${currentSession.patientName})` : 'Entrar na Consulta'}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Technical Info */}
          <div className="bg-[var(--card)] border border-[var(--border)] rounded-xl p-4 shadow-xs">
            <p className="text-xs text-[var(--muted-foreground)] leading-relaxed">
              <span className="font-semibold text-[var(--foreground)]">💡 Integração Ativa Daily.co:</span>{' '}
              As videochamadas utilizam salas criadas sob demanda no Daily.co com tokens de acesso encriptados e temporários.
              Tanto o psicólogo quanto o paciente comunicam diretamente com transmissão de vídeo HD e áudio de baixa latência.
            </p>
          </div>
        </div>

        {/* Right Column: Queue */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-serif font-bold text-[var(--foreground)] flex items-center gap-2">
              <Users className="w-4 h-4 text-indigo-600" />
              <span>Fila de Espera Online Hoje</span>
            </h2>
            <button onClick={refetch} className="p-1.5 rounded-lg hover:bg-[var(--secondary)] transition-colors" title="Atualizar">
              <RefreshCw className={`w-4 h-4 text-[var(--muted-foreground)] ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>

          {/* Error */}
          {error && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-700 dark:text-red-400 text-xs">
              <WifiOff className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Loading */}
          {loading && !data && (
            <div className="space-y-2">
              {[1, 2].map((i) => <div key={i} className="h-20 rounded-xl bg-[var(--border)] animate-pulse" />)}
            </div>
          )}

          {/* Empty State */}
          {!loading && !error && queue.length === 0 && (
            <div className="py-10 text-center bg-[var(--card)] border border-dashed border-[var(--border)] rounded-xl">
              <Video className="w-10 h-10 text-[var(--muted-foreground)]/40 mx-auto mb-3" />
              <p className="text-sm font-medium text-[var(--muted-foreground)]">Sem consultas online agendadas hoje</p>
            </div>
          )}

          {/* Queue Items */}
          <div className="space-y-3">
            {queue.map((item) => (
              <div
                key={item.id}
                className={`p-4 rounded-xl border space-y-2 transition-all ${
                  item.isNow
                    ? 'bg-indigo-500/10 border-indigo-500/30'
                    : 'bg-[var(--card)] border-[var(--border)]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold font-serif text-[var(--foreground)]">{item.patientName}</span>
                  <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                    item.isNow
                      ? 'bg-indigo-600 text-white animate-pulse'
                      : 'bg-[var(--secondary)] text-[var(--muted-foreground)]'
                  }`}>
                    {item.isNow ? 'Na Sala' : 'Agendada'}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs text-[var(--muted-foreground)]">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {item.formattedTime}
                  </span>
                  
                  <button
                    disabled={joiningSessionId === item.id}
                    onClick={() => handleStartCall(item.id)}
                    className="text-[11px] font-medium text-indigo-600 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <span>{activeCall?.sessionId === item.id ? 'Na chamada' : 'Iniciar'}</span>
                    <Play className="w-3 h-3 fill-current" />
                  </button>
                </div>

                {item.patientEmail && (
                  <p className="text-[10px] text-[var(--muted-foreground)] truncate">{item.patientEmail}</p>
                )}
              </div>
            ))}
          </div>

          {/* Instructions */}
          <div className="p-4 rounded-xl bg-[var(--card)] border border-[var(--border)] text-xs text-[var(--muted-foreground)] space-y-2">
            <h4 className="font-semibold text-[var(--foreground)] flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Instruções do Consultório Remoto</span>
            </h4>
            <p className="text-[11px] leading-relaxed">
              Os pacientes registados podem aceder diretamente através do seu portal de atendimento online.
              Ao clicar em <b>Iniciar</b>, a sala encriptada Daily.co é criada automaticamente e a permissão é concedida.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
