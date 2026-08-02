'use client';

import React, { useState } from 'react';
import {
  Video, Mic, MicOff, Camera, CameraOff, Lock, Play, Users,
  Clock, ExternalLink, CheckCircle2, Loader2, WifiOff, RefreshCw, MessageSquare,
} from 'lucide-react';
import { useFetch } from '@/hooks/useFetch';
import { SessionStatus } from '@prisma/client';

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

// ── Main Component ──────────────────────────────────────────────────────

export default function AtendimentoOnlinePage() {
  const [micOn, setMicOn] = useState(true);
  const [cameraOn, setCameraOn] = useState(true);

  const { data, loading, error, refetch } = useFetch<OnlineQueueData>('/api/admin/atendimento-online/queue');

  const queue = data?.queue || [];
  const currentSession = queue.find((s) => s.isNow);
  const initials = (data?.psychologistName || 'Dr. José Malua')
    .split(' ')
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
    .toUpperCase();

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
            Sala virtual encriptada para consultas de psicologia à distância.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {data && (
            <span className="text-xs text-[var(--muted-foreground)] font-medium">
              <b className="text-[var(--foreground)]">{data.totalOnlineToday}</b> consultas online hoje
            </span>
          )}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 text-xs font-medium">
            <Lock className="w-3.5 h-3.5" />
            <span>Ligação Encriptada</span>
          </div>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* Virtual Room */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-black/90 rounded-2xl p-6 text-white aspect-video relative flex flex-col justify-between overflow-hidden shadow-xl border border-white/10">

            {/* Top Bar */}
            <div className="flex items-center justify-between relative z-10">
              <div className="flex items-center gap-2 px-3 py-1 bg-white/10 backdrop-blur-md rounded-full text-xs text-white">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>Sala {data?.roomId || 'DR-MALUA-ROOM'}</span>
              </div>
              {currentSession && (
                <div className="px-3 py-1 bg-indigo-600/80 backdrop-blur-md rounded-full text-xs text-white font-semibold animate-pulse">
                  EM CURSO · {currentSession.patientName}
                </div>
              )}
              <span className="text-xs text-white/60 font-mono">HD 1080p</span>
            </div>

            {/* Center Avatar */}
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6 bg-gradient-to-b from-transparent via-emerald-950/20 to-black/80">
              <div className="w-20 h-20 rounded-full bg-[#1B4332] text-white flex items-center justify-center font-serif text-2xl font-bold border-2 border-emerald-400 mb-3 shadow-lg">
                {initials}
              </div>
              <h3 className="text-lg font-serif font-bold text-white">{data?.psychologistName || 'Dr. José Malua'}</h3>
              <p className="text-xs text-emerald-200/80 mt-1">
                {currentSession
                  ? `Em consulta com ${currentSession.patientName}`
                  : 'Pronto para iniciar a videoconsulta'}
              </p>
            </div>

            {/* Bottom Controls */}
            <div className="relative z-10 flex items-center justify-between bg-white/10 backdrop-blur-md p-3 rounded-xl border border-white/15">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setMicOn(!micOn)}
                  className={`p-2.5 rounded-xl transition-all ${micOn ? 'bg-white/20 text-white hover:bg-white/30' : 'bg-red-500 text-white'}`}
                  title={micOn ? 'Desativar Microfone' : 'Ativar Microfone'}
                >
                  {micOn ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
                </button>

                <button
                  onClick={() => setCameraOn(!cameraOn)}
                  className={`p-2.5 rounded-xl transition-all ${cameraOn ? 'bg-white/20 text-white hover:bg-white/30' : 'bg-red-500 text-white'}`}
                  title={cameraOn ? 'Desativar Câmara' : 'Ativar Câmara'}
                >
                  {cameraOn ? <Camera className="w-5 h-5" /> : <CameraOff className="w-5 h-5" />}
                </button>

                <button
                  className="p-2.5 rounded-xl bg-white/20 text-white hover:bg-white/30 transition-all"
                  title="Chat"
                >
                  <MessageSquare className="w-5 h-5" />
                </button>
              </div>

              <button className="inline-flex items-center gap-2 px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-lg transition-all cursor-pointer">
                <Play className="w-4 h-4 fill-current" />
                <span>{currentSession ? 'Retomar Consulta' : 'Entrar na Consulta'}</span>
              </button>
            </div>
          </div>

          {/* Technical Info */}
          <div className="bg-[var(--card)] border border-[var(--border)] rounded-xl p-4 shadow-xs">
            <p className="text-xs text-[var(--muted-foreground)] leading-relaxed">
              <span className="font-semibold text-[var(--foreground)]">💡 Integração de Vídeo:</span>{' '}
              A sala está preparada para integrar WebRTC nativo, Jitsi Meet, Daily.co ou Zoom SDK.
              O controlo de câmara, microfone, chat e partilha de ecrã estão estruturados e prontos para activação.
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
            <div className="flex items-center gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-700 text-xs">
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
              <p className="text-sm font-medium text-[var(--muted-foreground)]">Sem consultas online hoje</p>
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
                  <button className="text-[11px] font-medium text-indigo-600 hover:underline flex items-center gap-1">
                    <span>Enviar Link</span>
                    <ExternalLink className="w-3 h-3" />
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
              O link de acesso individual é enviado automaticamente por e-mail ao paciente 15 minutos antes do início da sessão.
              A sala é gerada de forma única e expira após o término da consulta.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
