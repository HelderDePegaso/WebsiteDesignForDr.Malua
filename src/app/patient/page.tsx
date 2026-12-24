'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CalendarDays, CheckCircle2, ClipboardList, Clock3, FileText } from 'lucide-react';
import { useFetch } from '@/hooks/useFetch';

interface PatientOverview {
  patient: { fullName: string; patientCode: string | null };
  stats: { encounters: number; sessions: number; attendedSessions: number; unattendedSessions: number };
  encounters: Array<{ id: string; title: string; status: string; presentedComplaint: string | null; openedAt: string; closedAt: string | null }>;
  sessions: Array<{
    id: string;
    sessionNumber: number;
    encounterSessionNumber: number | null;
    modality: string;
    status: string;
    scheduledStartAt: string | null;
    serviceAreaName: string | null;
    pendingTaskCount: number;
    tasks: Array<{ id: string; title: string; status: string; dueAt: string | null }>;
    canJoin: boolean;
  }>;
  diagnoses: Array<{ id: string; title: string; assessment: string | null; sessionNumber: number | null; date: string }>;
}

function formatDate(value: string | null) {
  if (!value) return 'Data por confirmar';
  return new Date(value).toLocaleString('pt-PT', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export default function PatientHomePage() {
  const { data, loading, error, refetch } = useFetch<PatientOverview>('/api/patient/overview');
  const [showAllTasks, setShowAllTasks] = useState(false);
  const [showAllDiagnoses, setShowAllDiagnoses] = useState(false);

  useEffect(() => {
    const timer = setInterval(refetch, 30_000);
    return () => clearInterval(timer);
  }, [refetch]);

  if (loading) return <p className="py-16 text-center text-sm text-[var(--muted-foreground)]">A carregar a sua área...</p>;
  if (error || !data) {
    return (
      <div role="alert" className="mx-auto max-w-xl rounded-2xl border border-red-500/20 bg-red-500/5 p-6 text-center">
        <p className="font-semibold">Não foi possível carregar a sua área de paciente.</p>
        <p className="mt-2 text-sm text-[var(--muted-foreground)]">{error || 'Tente novamente mais tarde.'}</p>
        <Link href="/login?redirect=%2Fpatient" className="mt-4 inline-flex rounded-lg bg-[var(--primary)] px-4 py-2 text-sm font-semibold text-white">
          Iniciar sessão
        </Link>
      </div>
    );
  }

  const nextSession = data.sessions.find((session) => session.canJoin)
    || data.sessions
      .filter((session) => session.status === 'CONFIRMED' && session.scheduledStartAt && new Date(session.scheduledStartAt) > new Date())
      .sort((a, b) => new Date(a.scheduledStartAt!).getTime() - new Date(b.scheduledStartAt!).getTime())[0];
  const allTasks = data.sessions.flatMap((session) => session.tasks.map((task) => ({ ...task, sessionNumber: session.encounterSessionNumber })));
  const visibleTasks = showAllTasks ? allTasks : allTasks.slice(0, 5);
  const visibleDiagnoses = showAllDiagnoses ? data.diagnoses : data.diagnoses.slice(0, 5);

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 sm:p-8">
        <p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Bem-vindo(a)</p>
        <h1 className="mt-2 font-serif text-3xl font-bold">{data.patient.fullName}</h1>
        {data.patient.patientCode && <p className="mt-1 text-sm text-[var(--muted-foreground)]">Código de paciente: {data.patient.patientCode}</p>}
        {nextSession && (
          <div className="mt-6 flex flex-col justify-between gap-4 rounded-xl bg-emerald-500/5 p-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <CalendarDays className="mt-0.5 h-5 w-5 text-emerald-700" />
              <div>
                <p className="font-semibold">{nextSession.canJoin ? 'A sua sessão pode começar' : 'Próxima sessão'}</p>
                <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                  Sessão {nextSession.encounterSessionNumber ? `#${nextSession.encounterSessionNumber}` : 'N/A'} · {formatDate(nextSession.scheduledStartAt)}
                </p>
              </div>
            </div>
            <Link href={`/patient/sessoes/${nextSession.id}`} className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white">
              {nextSession.canJoin ? 'Abrir sessão' : 'Ver detalhes'} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}
      </section>

      <section aria-label="Estatísticas do acompanhamento" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Encounters', value: data.stats.encounters },
          { label: 'Sessões', value: data.stats.sessions },
          { label: 'Sessões atendidas', value: data.stats.attendedSessions },
          { label: 'Sessões não atendidas', value: data.stats.unattendedSessions },
        ].map((stat) => (
          <article key={stat.label} className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4">
            <p className="text-sm text-[var(--muted-foreground)]">{stat.label}</p>
            <p className="mt-1 font-serif text-2xl font-bold">{stat.value}</p>
          </article>
        ))}
      </section>

      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-serif text-xl font-bold">Histórico de sessões</h2>
            <p className="mt-1 text-sm text-[var(--muted-foreground)]">Consultas presenciais e online da sua conta.</p>
          </div>
          <Link href="/patient/sessoes" className="text-sm font-semibold text-emerald-700 hover:underline">Ver todas</Link>
        </div>
        {data.sessions.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[var(--border)] p-6 text-sm text-[var(--muted-foreground)]">Ainda não existem sessões associadas à sua conta.</p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {data.sessions.slice(0, 4).map((session) => (
              <Link key={session.id} href={`/patient/sessoes/${session.id}`} className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 transition hover:border-emerald-600/50">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-semibold">Sessão {session.encounterSessionNumber ? `#${session.encounterSessionNumber}` : 'N/A'}</span>
                  {session.pendingTaskCount > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2.5 py-1 text-xs font-semibold text-amber-800">
                      <Clock3 className="h-3.5 w-3.5" /> {session.pendingTaskCount} tarefa{session.pendingTaskCount === 1 ? '' : 's'} pendente{session.pendingTaskCount === 1 ? '' : 's'}
                    </span>
                  )}
                </div>
                <p className="mt-2 text-sm text-[var(--muted-foreground)]">{formatDate(session.scheduledStartAt)} · {session.modality === 'PRESENTIAL' ? 'Presencial' : 'Online'}</p>
                {session.serviceAreaName && <p className="mt-1 text-xs text-[var(--muted-foreground)]">{session.serviceAreaName}</p>}
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <FileText className="h-5 w-5 text-indigo-700" />
          <h2 className="font-serif text-xl font-bold">Encounters</h2>
        </div>
        {data.encounters.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[var(--border)] p-5 text-sm text-[var(--muted-foreground)]">Ainda não existem Encounters associados à sua conta.</p>
        ) : data.encounters.map((encounter) => (
          <article key={encounter.id} className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-semibold">{encounter.title}</h3>
              <span className="text-xs text-[var(--muted-foreground)]">{encounter.status === 'OPEN' ? 'Em curso' : 'Encerrado'} · {formatDate(encounter.openedAt)}</span>
            </div>
            {encounter.presentedComplaint ? (
              <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-[var(--muted-foreground)]">{encounter.presentedComplaint}</p>
            ) : (
              <p className="mt-3 text-sm text-[var(--muted-foreground)]">Ainda não foi registada uma queixa apresentada.</p>
            )}
          </article>
        ))}
      </section>

      <div className="grid gap-8 lg:grid-cols-2">
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <ClipboardList className="h-5 w-5 text-amber-700" />
          <h2 className="font-serif text-xl font-bold">Tarefas</h2>
        </div>
        {allTasks.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[var(--border)] p-5 text-sm text-[var(--muted-foreground)]">Ainda não existem tarefas associadas às suas sessões.</p>
        ) : (
          <div className="space-y-3">
            {visibleTasks.map((task) => (
              <article key={task.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--card)] p-4">
                <div>
                  <p className="font-semibold">{task.title}</p>
                  <p className="mt-1 text-xs text-[var(--muted-foreground)]">Sessão {task.sessionNumber ? `#${task.sessionNumber}` : 'N/A'}{task.dueAt ? ` · Prazo: ${formatDate(task.dueAt)}` : ''}</p>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${task.status === 'COMPLETED' ? 'bg-emerald-500/10 text-emerald-800' : 'bg-amber-500/10 text-amber-800'}`}>
                  {task.status === 'COMPLETED' ? 'Concluída' : 'Pendente'}
                </span>
              </article>
            ))}
          </div>
        )}
        {allTasks.length > 5 && (
          <button type="button" onClick={() => setShowAllTasks((show) => !show)} className="text-sm font-semibold text-emerald-700 hover:underline">
            {showAllTasks ? 'Mostrar menos' : `Ver todas as tarefas (${allTasks.length})`}
          </button>
        )}
      </section>

      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <FileText className="h-5 w-5 text-indigo-700" />
          <h2 className="font-serif text-xl font-bold">Diagnósticos e avaliações</h2>
        </div>
        {data.diagnoses.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[var(--border)] p-5 text-sm text-[var(--muted-foreground)]">Ainda não existem avaliações clínicas partilhadas.</p>
        ) : visibleDiagnoses.map((diagnosis) => (
          <article key={diagnosis.id} className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-5">
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-semibold">{diagnosis.title}</h3>
              <span className="shrink-0 text-xs text-[var(--muted-foreground)]">{formatDate(diagnosis.date)}</span>
            </div>
            {diagnosis.assessment && <p className="mt-3 line-clamp-2 whitespace-pre-wrap text-sm leading-relaxed text-[var(--muted-foreground)]">{diagnosis.assessment}</p>}
            {diagnosis.sessionNumber && <p className="mt-3 text-xs text-[var(--muted-foreground)]">Sessão #{diagnosis.sessionNumber}</p>}
          </article>
        ))}
        {data.diagnoses.length > 5 && (
          <button type="button" onClick={() => setShowAllDiagnoses((show) => !show)} className="text-sm font-semibold text-emerald-700 hover:underline">
            {showAllDiagnoses ? 'Mostrar menos' : `Ver todas as avaliações (${data.diagnoses.length})`}
          </button>
        )}
      </section>

      </div>

      <div className="flex items-center gap-2 text-xs text-[var(--muted-foreground)]">
        <CheckCircle2 className="h-4 w-4 text-emerald-700" />
        As informações apresentadas são as que foram registadas pelo profissional responsável.
      </div>
    </div>
  );
}
