'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, CalendarDays, CheckCircle2, FileText, Video } from 'lucide-react';
import { useFetch } from '@/hooks/useFetch';

interface PatientSession {
  id: string;
  sessionNumber: number;
  encounterSessionNumber: number | null;
  modality: string;
  status: string;
  scheduledStartAt: string | null;
  scheduledEndAt: string | null;
  serviceAreaName: string | null;
  pendingTaskCount: number;
  canJoin: boolean;
  tasks: Array<{ id: string; title: string; status: string; dueAt: string | null }>;
  documents: Array<{ id: string; fileName: string; sizeBytes: number; createdAt: string }>;
  noteCount: number;
}

const STATUS_LABELS: Record<string, string> = {
  REQUESTED: 'Solicitada',
  CONFIRMED: 'Confirmada',
  RESCHEDULED: 'Reagendada',
  IN_PROGRESS: 'Em curso',
  COMPLETED: 'Conclu\u00edda',
  CANCELLED: 'Cancelada',
  NO_SHOW: 'Aus\u00eancia registada',
};

function formatDate(value: string | null) {
  if (!value) return 'Data por confirmar';
  return new Date(value).toLocaleString('pt-PT', { dateStyle: 'medium', timeStyle: 'short' });
}

export default function PatientSessionsPage() {
  const { data, loading, error, refetch } = useFetch<PatientSession[]>('/api/patient/sessoes');
  const sessionsTrackRef = useRef<HTMLDivElement>(null);

  const scrollSessions = (direction: -1 | 1) => {
    if (!sessionsTrackRef.current) return;
    sessionsTrackRef.current.scrollBy({ left: direction * sessionsTrackRef.current.clientWidth * 0.82, behavior: 'smooth' });
  };

  useEffect(() => {
    const timer = setInterval(refetch, 30_000);
    return () => clearInterval(timer);
  }, [refetch]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-bold">As minhas sessões</h1>
        <p className="mt-2 text-sm text-[var(--muted-foreground)]">Histórico de consultas presenciais e online, com tarefas e documentos associados.</p>
      </div>

      {loading && <p className="py-12 text-center text-sm text-[var(--muted-foreground)]">A carregar sessões...</p>}
      {error && <p role="alert" className="rounded-xl bg-red-500/10 p-4 text-sm text-red-700">{error}</p>}
      {!loading && !error && data?.length === 0 && (
        <p className="rounded-xl border border-dashed border-[var(--border)] p-8 text-center text-sm text-[var(--muted-foreground)]">Ainda não existem sessões associadas à sua conta.</p>
      )}

      {data && data.length > 0 && (
        <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 sm:gap-3">
          <button type="button" onClick={() => scrollSessions(-1)} aria-label={'Sess\u00f5es anteriores'} className="rounded-full border border-[var(--border)]/60 bg-[var(--card)]/60 p-2 text-[var(--muted-foreground)] opacity-70 backdrop-blur-sm transition duration-200 hover:border-emerald-600/50 hover:bg-emerald-500/10 hover:text-emerald-700 hover:opacity-100 hover:shadow-md">
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div
            ref={sessionsTrackRef}
            aria-label={'Lista de sess\u00f5es; deslize horizontalmente para percorrer'}
            className="flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain scroll-smooth pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
        {data?.map((session) => (
          <article key={session.id} className={`flex h-[clamp(19rem,38vh,25rem)] w-[min(86vw,23rem)] shrink-0 snap-start flex-col rounded-2xl border bg-[var(--card)] p-5 transition hover:border-emerald-600/50 sm:w-[22rem] lg:w-[24rem] ${session.pendingTaskCount ? 'border-amber-500/40' : 'border-[var(--border)]'}`}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="font-serif text-xl font-bold">Sess&#227;o {session.encounterSessionNumber ? `#${session.encounterSessionNumber}` : 'N/A'}</h2>
                <p className="mt-1 truncate text-sm text-[var(--muted-foreground)]">{formatDate(session.scheduledStartAt)}</p>
                {session.serviceAreaName && <p className="mt-1 truncate text-xs text-[var(--muted-foreground)]">{session.serviceAreaName}</p>}
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-indigo-500/10 px-2.5 py-1 text-xs font-medium text-indigo-800">
                {session.modality === 'PRESENTIAL' ? <CalendarDays className="h-3.5 w-3.5" /> : <Video className="h-3.5 w-3.5" />}
                {session.modality === 'PRESENTIAL' ? 'Presencial' : session.modality === 'BOTH' ? 'H\u00edbrida' : 'Online'}
              </span>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[var(--secondary)] px-2.5 py-1 text-xs font-semibold">{STATUS_LABELS[session.status] || session.status}</span>
              {session.canJoin && <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-800">Dispon&#237;vel para entrar</span>}
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg bg-[var(--secondary)]/60 p-2">
                <p className="text-lg font-bold">{session.tasks.length}</p>
                <p className="text-[10px] text-[var(--muted-foreground)]">Tarefas</p>
              </div>
              <div className="rounded-lg bg-[var(--secondary)]/60 p-2">
                <p className="text-lg font-bold">{session.pendingTaskCount}</p>
                <p className="text-[10px] text-[var(--muted-foreground)]">Por concluir</p>
              </div>
              <div className="rounded-lg bg-[var(--secondary)]/60 p-2">
                <p className="text-lg font-bold">{session.documents.length}</p>
                <p className="text-[10px] text-[var(--muted-foreground)]">Documentos</p>
              </div>
            </div>

            <div className="mt-4 min-h-0 flex-1 space-y-3 overflow-hidden">
              {session.tasks.length > 0 && (
                <div>
                  <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">Tarefas</p>
                  {session.tasks.slice(0, 2).map((task) => (
                    <p key={task.id} className="truncate text-sm">{task.status === 'COMPLETED' ? 'Conclu\u00edda: ' : 'Pendente: '}{task.title}</p>
                  ))}
                  {session.tasks.length > 2 && <p className="text-xs text-[var(--muted-foreground)]">+{session.tasks.length - 2} tarefas</p>}
                </div>
              )}
              {session.documents.length > 0 && (
                <div>
                  <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">Documentos</p>
                  {session.documents.slice(0, 2).map((document) => (
                    <a key={document.id} href={`/api/documents/${document.id}/download`} className="flex items-center gap-1.5 truncate text-sm text-indigo-700 hover:underline">
                      <FileText className="h-3.5 w-3.5 shrink-0" /><span className="truncate">{document.fileName}</span>
                    </a>
                  ))}
                  {session.documents.length > 2 && <p className="text-xs text-[var(--muted-foreground)]">+{session.documents.length - 2} documentos</p>}
                </div>
              )}
              {session.noteCount > 0 && <p className="text-xs text-[var(--muted-foreground)]">{session.noteCount} nota{session.noteCount === 1 ? '' : 's'} registada{session.noteCount === 1 ? '' : 's'} pelo profissional</p>}
            </div>

            <Link href={`/patient/sessoes/${session.id}`} className="mt-3 inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-800">
              Abrir sess&#227;o <CheckCircle2 className="h-4 w-4" />
            </Link>
          </article>
        ))}
          </div>
          <button type="button" onClick={() => scrollSessions(1)} aria-label={'Pr\u00f3ximas sess\u00f5es'} className="rounded-full border border-[var(--border)]/60 bg-[var(--card)]/60 p-2 text-[var(--muted-foreground)] opacity-70 backdrop-blur-sm transition duration-200 hover:border-emerald-600/50 hover:bg-emerald-500/10 hover:text-emerald-700 hover:opacity-100 hover:shadow-md">
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
