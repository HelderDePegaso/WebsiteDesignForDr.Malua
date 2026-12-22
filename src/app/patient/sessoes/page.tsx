'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { CalendarDays, CheckCircle2, Clock3, Video } from 'lucide-react';
import { useFetch } from '@/hooks/useFetch';

interface PatientSession {
  id: string;
  sessionNumber: number;
  modality: string;
  status: string;
  scheduledStartAt: string | null;
  scheduledEndAt: string | null;
  serviceAreaName: string | null;
  pendingTaskCount: number;
  canJoin: boolean;
  tasks: Array<{ id: string; title: string; status: string; dueAt: string | null }>;
}

const STATUS_LABELS: Record<string, string> = {
  REQUESTED: 'Solicitada',
  CONFIRMED: 'Confirmada',
  RESCHEDULED: 'Reagendada',
  IN_PROGRESS: 'Em curso',
  COMPLETED: 'Concluída',
  CANCELLED: 'Cancelada',
  NO_SHOW: 'Ausência registada',
};

function formatDate(value: string | null) {
  if (!value) return 'Data por confirmar';
  return new Date(value).toLocaleString('pt-PT', { dateStyle: 'medium', timeStyle: 'short' });
}

export default function PatientSessionsPage() {
  const { data, loading, error, refetch } = useFetch<PatientSession[]>('/api/patient/sessoes');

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

      <div className="space-y-3">
        {data?.map((session) => (
          <Link key={session.id} href={`/patient/sessoes/${session.id}`} className={`block rounded-2xl border bg-[var(--card)] p-5 transition hover:border-emerald-600/50 ${session.pendingTaskCount ? 'border-amber-500/40' : 'border-[var(--border)]'}`}>
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-semibold">Sessão #{session.sessionNumber}</h2>
                  <span className="rounded-full bg-[var(--secondary)] px-2.5 py-1 text-xs">{STATUS_LABELS[session.status] || session.status}</span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/10 px-2.5 py-1 text-xs text-indigo-800">
                    {session.modality === 'PRESENTIAL' ? <CalendarDays className="h-3.5 w-3.5" /> : <Video className="h-3.5 w-3.5" />}
                    {session.modality === 'PRESENTIAL' ? 'Presencial' : 'Online'}
                  </span>
                </div>
                <p className="text-sm text-[var(--muted-foreground)]">{formatDate(session.scheduledStartAt)}{session.serviceAreaName ? ` · ${session.serviceAreaName}` : ''}</p>
              </div>

              {session.pendingTaskCount > 0 ? (
                <span className="inline-flex items-center gap-2 rounded-xl bg-amber-500/10 px-3 py-2 text-sm font-semibold text-amber-900">
                  <Clock3 className="h-4 w-4" />
                  {session.pendingTaskCount} tarefa{session.pendingTaskCount === 1 ? '' : 's'} por concluir
                </span>
              ) : session.tasks.length > 0 ? (
                <span className="inline-flex items-center gap-2 text-sm text-emerald-700"><CheckCircle2 className="h-4 w-4" />Tarefas concluídas</span>
              ) : null}
            </div>
            {session.canJoin && (
              <p className="mt-4 rounded-lg bg-emerald-500/10 px-3 py-2 text-sm font-semibold text-emerald-800">
                A videochamada está disponível — abra a sessão para entrar.
              </p>
            )}
          </Link>
        ))}
      </div>
    </div>
  );
}
