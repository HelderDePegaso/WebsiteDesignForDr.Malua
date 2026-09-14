'use client';

import React, { useEffect, useState, use } from 'react';
import Link from 'next/link';
import { Video, ShieldCheck, Lock, AlertCircle, ArrowLeft, Loader2, Calendar, Clock } from 'lucide-react';
import { DailyVideoCallContainer } from '@/components/video/DailyVideoCallContainer';

interface PageProps {
  params: Promise<{ sessionId: string }>;
}

interface VideoSessionData {
  sessionId: string;
  sessionNumber: number;
  roomUrl: string;
  token: string;
  isOwner: boolean;
  patientName: string;
  psychologistName: string;
  scheduledStartAt: string | null;
}

export default function PatientAtendimentoOnlinePage({ params }: PageProps) {
  const resolvedParams = use(params);
  const sessionId = resolvedParams.sessionId;

  const [videoData, setVideoData] = useState<VideoSessionData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [callEnded, setCallEnded] = useState(false);

  useEffect(() => {
    async function loadVideoToken() {
      try {
        setLoading(true);
        setError(null);

        const res = await fetch('/api/video/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId }),
        });

        const result = await res.json();
        if (!res.ok || !result.success || !result.data) {
          throw new Error(result.message || 'Não foi possível aceder à videochamada.');
        }

        setVideoData(result.data);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Erro de autorização.';
        setError(msg);
      } finally {
        setLoading(false);
      }
    }

    if (sessionId) {
      loadVideoToken();
    }
  }, [sessionId]);

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)] p-4 sm:p-8">
      <div className="max-w-6xl mx-auto space-y-6">

        {/* Top Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 shadow-sm">
          <div>
            <div className="flex items-center gap-3">
              <Link
                href="/"
                className="p-2 rounded-xl border border-[var(--border)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--secondary)] transition-all"
                title="Voltar ao Início"
              >
                <ArrowLeft className="w-4 h-4" />
              </Link>
              <h1 className="text-xl font-serif font-bold text-[var(--foreground)] flex items-center gap-2">
                <Video className="w-5 h-5 text-emerald-600" />
                <span>Consulta Online Psicologia</span>
              </h1>
            </div>
            <p className="text-xs text-[var(--muted-foreground)] mt-1.5 ml-11">
              Plataforma de Videoconsulta do Dr. José Malua · Sessão #{videoData?.sessionNumber || '---'}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-400 text-xs font-medium">
              <Lock className="w-3.5 h-3.5" />
              <span>Conexão Clínica Encriptada</span>
            </div>
          </div>
        </div>

        {/* Main Video Call Area */}
        {loading && (
          <div className="py-24 bg-[var(--card)] border border-[var(--border)] rounded-2xl flex flex-col items-center justify-center text-center space-y-4">
            <Loader2 className="w-10 h-10 text-emerald-600 animate-spin" />
            <div>
              <h3 className="text-base font-serif font-bold text-[var(--foreground)]">A Autenticar e Preparar Sala Virtual...</h3>
              <p className="text-xs text-[var(--muted-foreground)] mt-1">A verificar credenciais e a estabelecer ligação encriptada</p>
            </div>
          </div>
        )}

        {error && !loading && (
          <div className="py-16 px-6 bg-[var(--card)] border border-[var(--border)] rounded-2xl flex flex-col items-center justify-center text-center space-y-4 max-w-md mx-auto">
            <div className="w-14 h-14 rounded-full bg-red-500/10 border border-red-500/20 text-red-600 flex items-center justify-center">
              <AlertCircle className="w-7 h-7" />
            </div>
            <div>
              <h3 className="text-base font-serif font-bold text-[var(--foreground)]">Acesso Não Autorizado</h3>
              <p className="text-xs text-[var(--muted-foreground)] mt-2 leading-relaxed">{error}</p>
            </div>
            <div className="pt-2 flex items-center gap-3">
              <Link
                href="/login"
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-md transition-all"
              >
                Iniciar Sessão
              </Link>
              <Link
                href="/"
                className="px-5 py-2.5 bg-[var(--secondary)] text-[var(--foreground)] font-semibold text-xs rounded-xl border border-[var(--border)] hover:bg-[var(--border)] transition-all"
              >
                Voltar ao Início
              </Link>
            </div>
          </div>
        )}

        {callEnded && (
          <div className="py-16 px-6 bg-[var(--card)] border border-[var(--border)] rounded-2xl flex flex-col items-center justify-center text-center space-y-4 max-w-md mx-auto">
            <div className="w-14 h-14 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 flex items-center justify-center">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <div>
              <h3 className="text-lg font-serif font-bold text-[var(--foreground)]">Consulta Concluída</h3>
              <p className="text-xs text-[var(--muted-foreground)] mt-1.5 leading-relaxed">
                A sua sessão de atendimento psicológico online foi terminada com sucesso. Obrigado!
              </p>
            </div>
            <Link
              href="/"
              className="mt-4 px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-md transition-all"
            >
              Voltar à Página Principal
            </Link>
          </div>
        )}

        {videoData && !loading && !error && !callEnded && (
          <div className="h-[650px] w-full">
            <DailyVideoCallContainer
              sessionId={videoData.sessionId}
              roomUrl={videoData.roomUrl}
              token={videoData.token}
              isOwner={videoData.isOwner}
              patientName={videoData.patientName}
              psychologistName={videoData.psychologistName}
              onCallEnded={() => setCallEnded(true)}
            />
          </div>
        )}

      </div>
    </div>
  );
}
