'use client';

import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, Clock3, FileText, Loader2, Video } from 'lucide-react';
import { useFetch } from '@/hooks/useFetch';
import { VideoCallStage } from '@/components/video/VideoCallStage';
import type { VideoCallData } from '@/lib/video/videoTypes';

interface PageProps {
  params: Promise<{ id: string }>;
}

interface PatientSessionDetails {
  id: string;
  sessionNumber: number;
  encounterSessionNumber: number | null;
  modality: string;
  status: string;
  scheduledStartAt: string | null;
  scheduledEndAt: string | null;
  startedAt: string | null;
  endedAt: string | null;
  serviceAreaName: string | null;
  anonymousAccess: boolean;
  canJoin: boolean;
  tasks: Array<{
    id: string;
    title: string;
    description: string | null;
    status: 'PENDING' | 'COMPLETED';
    dueAt: string | null;
    completedAt: string | null;
  }>;
  documents: Array<{
    id: string;
    fileName: string;
    mimeType: string;
    sizeBytes: number;
    createdAt: string;
  }>;
}

function formatDate(value: string | null) {
  if (!value) return 'Data por confirmar';
  return new Date(value).toLocaleString('pt-PT', { dateStyle: 'medium', timeStyle: 'short' });
}

export default function PatientSessionPage({ params }: PageProps) {
  const { id } = use(params);
  const { data: session, loading, error, refetch } = useFetch<PatientSessionDetails>(`/api/patient/sessoes/${id}`);
  const [videoData, setVideoData] = useState<VideoCallData | null>(null);
  const [videoLoading, setVideoLoading] = useState(false);
  const [videoError, setVideoError] = useState<string | null>(null);
  const [callEnded, setCallEnded] = useState(false);
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);
  const [taskError, setTaskError] = useState<string | null>(null);

  useEffect(() => {
    if (!session || session.status !== 'CONFIRMED' || session.modality === 'PRESENTIAL' || videoData) return;
    const timer = setInterval(refetch, 30_000);
    return () => clearInterval(timer);
  }, [session, videoData, refetch]);

  useEffect(() => {
    if (!session?.canJoin || session.modality === 'PRESENTIAL' || videoData || callEnded) return;
    let active = true;
    setVideoLoading(true);
    setVideoError(null);
    fetch('/api/video/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId: session.id }),
    })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok || !result.success || !result.data) {
          throw new Error(result.message || 'Não foi possível preparar a videochamada.');
        }
        return result.data as VideoCallData;
      })
      .then((data) => {
        if (active) setVideoData(data);
      })
      .catch((requestError: unknown) => {
        if (active) setVideoError(requestError instanceof Error ? requestError.message : 'Erro ao preparar a videochamada.');
      })
      .finally(() => {
        if (active) setVideoLoading(false);
      });
    return () => { active = false; };
  }, [session, videoData, callEnded]);

  const updateTask = async (taskId: string, completed: boolean) => {
    setUpdatingTaskId(taskId);
    setTaskError(null);
    try {
      const response = await fetch(`/api/patient/sessoes/${id}/tarefas/${taskId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ completed }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || 'Não foi possível atualizar a tarefa.');
      refetch();
    } catch (requestError) {
      setTaskError(requestError instanceof Error ? requestError.message : 'Erro ao atualizar a tarefa.');
    } finally {
      setUpdatingTaskId(null);
    }
  };

  if (loading) return <p className="py-16 text-center text-sm text-[var(--muted-foreground)]">A carregar a sessão...</p>;
  if (error || !session) {
    return (
      <div role="alert" className="mx-auto max-w-xl rounded-2xl border border-red-500/20 bg-red-500/5 p-6 text-center">
        <p className="font-semibold">Não foi possível abrir esta sessão.</p>
        <p className="mt-2 text-sm text-[var(--muted-foreground)]">{error || 'A sessão não está disponível para a sua conta ou convite.'}</p>
        <Link href="/patient/sessoes" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-emerald-700">
          <ArrowLeft className="h-4 w-4" /> Voltar às sessões
        </Link>
      </div>
    );
  }

  const isOnline = session.modality !== 'PRESENTIAL';

  return (
    <div className="space-y-6">
      <Link href={session.anonymousAccess ? '/' : '/patient/sessoes'} className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--muted-foreground)] hover:text-[var(--foreground)]">
        <ArrowLeft className="h-4 w-4" /> {session.anonymousAccess ? 'Sair da sessão' : 'Voltar às sessões'}
      </Link>

      <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-emerald-700">Detalhes da sessão</p>
            <h1 className="mt-1 font-serif text-2xl font-bold">Sessão {session.encounterSessionNumber ? `#${session.encounterSessionNumber}` : 'N/A'}</h1>
            <p className="mt-2 text-sm text-[var(--muted-foreground)]">
              {formatDate(session.scheduledStartAt)} · {session.modality === 'PRESENTIAL' ? 'Presencial' : 'Online'}
              {session.serviceAreaName ? ` · ${session.serviceAreaName}` : ''}
            </p>
          </div>
          <span className="rounded-full bg-[var(--secondary)] px-3 py-1.5 text-xs font-semibold">{session.status}</span>
        </div>
      </section>

      {isOnline && session.canJoin && !callEnded && (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Video className="h-5 w-5 text-emerald-700" />
            <h2 className="font-serif text-xl font-bold">Videochamada</h2>
          </div>
          {videoLoading && (
            <div className="flex min-h-56 flex-col items-center justify-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--card)]">
              <Loader2 className="h-8 w-8 animate-spin text-emerald-700" />
              <p className="text-sm text-[var(--muted-foreground)]">A preparar a sala virtual...</p>
            </div>
          )}
          {videoError && <p role="alert" className="rounded-xl bg-red-500/10 p-4 text-sm text-red-700">{videoError}</p>}
          {videoData && !videoLoading && !videoError && (
            <div className="h-[min(70vh,680px)] min-h-[420px] w-full">
              <VideoCallStage data={videoData} onCallEnded={() => { setCallEnded(true); setVideoData(null); }} />
            </div>
          )}
        </section>
      )}

      {callEnded && (
        <p role="status" className="rounded-xl bg-emerald-500/10 p-4 text-sm text-emerald-800">
          A sua participação na chamada terminou. Pode consultar as tarefas e documentos desta sessão abaixo.
        </p>
      )}

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-serif text-xl font-bold">Tarefas desta sessão</h2>
            <p className="mt-1 text-sm text-[var(--muted-foreground)]">Marque uma tarefa quando a tiver concluído.</p>
          </div>
          {session.tasks.some((task) => task.status === 'PENDING') && (
            <span className="rounded-full bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-900">
              {session.tasks.filter((task) => task.status === 'PENDING').length} por concluir
            </span>
          )}
        </div>
        {taskError && <p role="alert" className="rounded-lg bg-red-500/10 p-3 text-sm text-red-700">{taskError}</p>}
        {session.tasks.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[var(--border)] p-5 text-sm text-[var(--muted-foreground)]">Não foram atribuídas tarefas a esta sessão.</p>
        ) : session.tasks.map((task) => (
          <article key={task.id} className="flex items-start gap-3 rounded-xl border border-[var(--border)] bg-[var(--card)] p-4">
            <button
              type="button"
              disabled={updatingTaskId === task.id}
              onClick={() => void updateTask(task.id, task.status !== 'COMPLETED')}
              aria-label={task.status === 'COMPLETED' ? 'Marcar tarefa por concluir' : 'Marcar tarefa concluída'}
              className="mt-0.5 text-emerald-700 disabled:opacity-50"
            >
              {updatingTaskId === task.id
                ? <Loader2 className="h-5 w-5 animate-spin" />
                : <CheckCircle2 className={`h-5 w-5 ${task.status === 'COMPLETED' ? 'fill-emerald-100' : ''}`} />}
            </button>
            <div className="min-w-0 flex-1">
              <h3 className={`font-semibold ${task.status === 'COMPLETED' ? 'text-[var(--muted-foreground)] line-through' : ''}`}>{task.title}</h3>
              {task.description && <p className="mt-1 whitespace-pre-wrap text-sm text-[var(--muted-foreground)]">{task.description}</p>}
              <p className="mt-2 text-xs text-[var(--muted-foreground)]">
                {task.status === 'COMPLETED' ? 'Concluída' : 'Por concluir'}
                {task.dueAt ? ` · Prazo: ${formatDate(task.dueAt)}` : ''}
              </p>
            </div>
            {task.status === 'PENDING' && <Clock3 className="h-4 w-4 shrink-0 text-amber-700" />}
          </article>
        ))}
      </section>

      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <FileText className="h-5 w-5 text-indigo-700" />
          <h2 className="font-serif text-xl font-bold">Documentos da sessão</h2>
        </div>
        {session.documents.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[var(--border)] p-5 text-sm text-[var(--muted-foreground)]">Não há documentos disponíveis para esta sessão.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {session.documents.map((document) => (
              <a key={document.id} href={`/api/documents/${document.id}/download`} className="flex items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 hover:border-indigo-500/50">
                <FileText className="h-5 w-5 shrink-0 text-indigo-700" />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{document.fileName}</span>
                  <span className="block text-xs text-[var(--muted-foreground)]">{formatDate(document.createdAt)} · {(document.sizeBytes / 1024).toFixed(0)} KB</span>
                </span>
              </a>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
