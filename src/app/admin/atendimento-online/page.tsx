'use client';

import React, { useState } from 'react';
import {
  Video, Mic, MicOff, Camera, CameraOff, Lock, Play, Users,
  Clock, ExternalLink, CheckCircle2, Loader2, WifiOff, RefreshCw, MessageSquare, PhoneOff, Plus, Copy, X
} from 'lucide-react';
import { useFetch } from '@/hooks/useFetch';
import { SessionStatus } from '@prisma/client';
import { VideoCallStage } from '@/components/video/VideoCallStage';
import type { VideoCallData } from '@/lib/video/videoTypes';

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

interface QuickCallCreated {
  quickCall: { id: string; patientName: string | null; sessionId: string; sessionNumber: number };
  invite: { url: string; code: string; expiresAt: string };
}

// ── Main Component ──────────────────────────────────────────────────────

export default function AtendimentoOnlinePage() {
  const { data, loading, error, refetch } = useFetch<OnlineQueueData>('/api/admin/atendimento-online/queue');

  const [activeCall, setActiveCall] = useState<VideoCallData | null>(null);
  const [joiningSessionId, setJoiningSessionId] = useState<string | null>(null);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [showQuickCallForm, setShowQuickCallForm] = useState(false);
  const [quickCallName, setQuickCallName] = useState('');
  const [quickCallPhone, setQuickCallPhone] = useState('');
  const [quickCallCreated, setQuickCallCreated] = useState<QuickCallCreated | null>(null);
  const [quickCallError, setQuickCallError] = useState<string | null>(null);
  const [quickCallLoading, setQuickCallLoading] = useState(false);
  const [copiedValue, setCopiedValue] = useState<'link' | 'code' | null>(null);
  const [processLoading, setProcessLoading] = useState(false);
  const [processMessage, setProcessMessage] = useState<string | null>(null);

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

      setActiveCall(result.data);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Falha ao entrar na consulta.';
      setJoinError(msg);
    } finally {
      setJoiningSessionId(null);
    }
  };

  const handleCreateQuickCall = async (event: React.FormEvent) => {
    event.preventDefault();
    setQuickCallLoading(true);
    setQuickCallError(null);
    try {
      const response = await fetch('/api/admin/quick-calls', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ patientName: quickCallName, phone: quickCallPhone }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || 'Não foi possível criar a chamada.');
      setQuickCallCreated(result.data);
    } catch (error) {
      setQuickCallError(error instanceof Error ? error.message : 'Erro ao criar chamada rápida.');
    } finally {
      setQuickCallLoading(false);
    }
  };

  const handleJoinQuickCall = async () => {
    if (!quickCallCreated) return;
    setJoiningSessionId(quickCallCreated.quickCall.id);
    setJoinError(null);
    try {
      const response = await fetch('/api/video/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quickCallId: quickCallCreated.quickCall.id }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || 'Não foi possível entrar na chamada.');
      setActiveCall(result.data);
      setShowQuickCallForm(false);
    } catch (error) {
      setQuickCallError(error instanceof Error ? error.message : 'Erro ao entrar na chamada.');
    } finally {
      setJoiningSessionId(null);
    }
  };

  const copyText = async (value: string, kind: 'link' | 'code') => {
    setQuickCallError(null);
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Este navegador não disponibiliza a área de transferência.');
      await navigator.clipboard.writeText(value);
      setCopiedValue(kind);
      window.setTimeout(() => setCopiedValue(null), 1800);
    } catch (error) {
      setQuickCallError(error instanceof Error ? error.message : 'Não foi possível copiar para a área de transferência.');
    }
  };

  const createQuickCallEncounter = async () => {
    if (!quickCallCreated) return;
    setProcessLoading(true);
    setQuickCallError(null);
    try {
      const response = await fetch(`/api/admin/quick-calls/${quickCallCreated.quickCall.id}/encounter`, { method: 'POST' });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || 'Não foi possível associar o processo clínico.');
      setProcessMessage(`Processo clínico ${result.data.title} associado à chamada.`);
    } catch (error) {
      setQuickCallError(error instanceof Error ? error.message : 'Erro ao criar processo clínico.');
    } finally {
      setProcessLoading(false);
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
            Sala virtual para videoconsultas em tempo real.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => { setShowQuickCallForm(true); setQuickCallError(null); }}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-500"
          >
            <Plus className="h-4 w-4" /> Chamada rápida
          </button>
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

      {showQuickCallForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg space-y-5 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-lg font-bold text-[var(--foreground)]">Criar chamada rápida</h2>
              <button type="button" onClick={() => setShowQuickCallForm(false)} aria-label="Fechar" className="rounded-lg p-2 hover:bg-[var(--secondary)]"><X className="h-4 w-4" /></button>
            </div>
            {!quickCallCreated ? (
              <form onSubmit={handleCreateQuickCall} className="space-y-4">
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-[var(--muted-foreground)]">Nome do paciente (opcional)</span>
                  <input value={quickCallName} onChange={(event) => setQuickCallName(event.target.value)} className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2.5 text-sm" />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-[var(--muted-foreground)]">Telefone do paciente (opcional)</span>
                  <input type="tel" inputMode="numeric" pattern="[0-9]{7,15}" value={quickCallPhone} onChange={(event) => setQuickCallPhone(event.target.value)} className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2.5 text-sm" />
                  <span className="block text-[11px] text-[var(--muted-foreground)]">Sem telefone ou sem ficha correspondente, será criada uma conta anónima com um número sequencial.</span>
                </label>
                {quickCallError && <p role="alert" className="text-sm text-red-600">{quickCallError}</p>}
                <button disabled={quickCallLoading} className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">
                  {quickCallLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                  Criar convite e chamada
                </button>
              </form>
            ) : (
              <div className="space-y-4">
                <p className="text-sm text-[var(--foreground)]">Convite de <b>{quickCallCreated.quickCall.patientName || quickCallName}</b>. O link expira em cinco minutos e deve ser partilhado separadamente do código.</p>
                <div className="flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--background)] p-3">
                  <code className="min-w-0 flex-1 truncate text-xs">{quickCallCreated.invite.url}</code>
                  <button type="button" onClick={() => void copyText(quickCallCreated.invite.url, 'link')} aria-label={copiedValue === 'link' ? 'Link copiado' : 'Copiar link'} title={copiedValue === 'link' ? 'Link copiado' : 'Copiar link'} className="p-2 text-[var(--primary)]"><Copy className="h-4 w-4" /></button>
                </div>
                <p aria-live="polite" className="min-h-4 text-xs text-emerald-700">{copiedValue === 'link' ? 'Link copiado para a área de transferência.' : copiedValue === 'code' ? 'Código copiado para a área de transferência.' : ''}</p>
                <div className="flex items-center justify-between rounded-lg border border-amber-500/20 bg-amber-500/10 p-3">
                  <span className="text-xs font-semibold text-amber-800">Código para enviar separadamente</span>
                  <code className="text-lg font-bold tracking-[0.3em] text-amber-900">{quickCallCreated.invite.code}</code>
                </div>
                <div className="flex gap-3">
                  <button type="button" onClick={() => void copyText(quickCallCreated.invite.code, 'code')} className="flex-1 rounded-xl border border-[var(--border)] px-4 py-3 text-sm font-semibold">{copiedValue === 'code' ? 'Código copiado' : 'Copiar código'}</button>
                  <button type="button" onClick={() => void handleJoinQuickCall()} disabled={joiningSessionId === quickCallCreated.quickCall.id} className="flex-1 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">Entrar na chamada</button>
                </div>
                <button type="button" onClick={() => void createQuickCallEncounter()} disabled={processLoading} className="w-full rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-4 py-3 text-sm font-semibold text-indigo-800 disabled:opacity-50">
                  {processLoading ? 'A associar processo...' : 'Criar ou associar processo clínico'}
                </button>
                {processMessage && <p role="status" className="text-xs text-emerald-700">{processMessage}</p>}
                {quickCallError && <p role="alert" className="text-sm text-red-600">{quickCallError}</p>}
                <button type="button" onClick={() => { setQuickCallCreated(null); setProcessMessage(null); setQuickCallError(null); }} className="w-full text-xs text-[var(--muted-foreground)] underline">Criar outra chamada rápida</button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* Virtual Room Area */}
        <div className="lg:col-span-2 space-y-4">

          {activeCall ? (
            /* Live Daily Video Call Container */
            <div className="h-[600px] w-full">
              <VideoCallStage
                data={activeCall}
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
                  <span>Sala Virtual</span>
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
                  <span>Videochamada em tempo real</span>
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
              <span className="font-semibold text-[var(--foreground)]">Sala de vídeo:</span>{' '}
              O provedor é definido no agendamento de cada consulta.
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
              Ao clicar em <b>Iniciar</b>, a sala da consulta é preparada automaticamente.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
