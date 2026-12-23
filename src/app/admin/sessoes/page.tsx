'use client';

import React, { useState, useCallback } from 'react';
import {
  Layers, Clock, CheckCircle2, PlayCircle, CheckCheck, XCircle, UserX,
  Calendar, Video, MapPin, Search, Filter, ToggleLeft, ToggleRight,
  ChevronDown, Loader2, RefreshCw, WifiOff, SlidersHorizontal, Eye,
  Phone, Mail, MessageSquare, X,
  Copy, Link2, CheckSquare,
} from 'lucide-react';
import { useFetch, useMutation } from '@/hooks/useFetch';
import { SessionStatus, SessionModality } from '@prisma/client';

// ── Types ─────────────────────────────────────────────────────────────────

interface SessionItem {
  id: string;
  sessionNumber: number;
  patientName: string;
  patientEmail: string | null;
  patientPhone: string | null;
  patientCode: string | null;
  isAnonymous: boolean;
  serviceAreaId: string | null;
  serviceAreaName: string | null;
  modality: SessionModality;
  status: SessionStatus;
  scheduledStartAt: string | null;
  scheduledEndAt: string | null;
  notesCount: number;
  latestNote: string | null;
  documentsCount: number;
}

// ── Constants ────────────────────────────────────────────────────────────

const COLUMNS: { key: SessionStatus; label: string; icon: React.ElementType; color: string; bgHeader: string }[] = [
  { key: 'REQUESTED', label: 'Solicitadas', icon: Clock, color: 'text-amber-600', bgHeader: 'bg-amber-500/10 border-amber-500/20' },
  { key: 'CONFIRMED', label: 'Confirmadas', icon: CheckCircle2, color: 'text-emerald-600', bgHeader: 'bg-emerald-500/10 border-emerald-500/20' },
  { key: 'IN_PROGRESS', label: 'Em andamento', icon: PlayCircle, color: 'text-blue-600', bgHeader: 'bg-blue-500/10 border-blue-500/20' },
  { key: 'COMPLETED', label: 'Concluídas', icon: CheckCheck, color: 'text-indigo-600', bgHeader: 'bg-indigo-500/10 border-indigo-500/20' },
  { key: 'CANCELLED', label: 'Canceladas', icon: XCircle, color: 'text-red-600', bgHeader: 'bg-red-500/10 border-red-500/20' },
  { key: 'NO_SHOW', label: 'Ausentes', icon: UserX, color: 'text-purple-600', bgHeader: 'bg-purple-500/10 border-purple-500/20' },
];

const STATUS_TRANSITIONS: Record<SessionStatus, { label: string; next: SessionStatus }[]> = {
  REQUESTED: [
    { label: 'Confirmar', next: 'CONFIRMED' },
    { label: 'Cancelar', next: 'CANCELLED' },
  ],
  CONFIRMED: [
    { label: 'Iniciar Consulta', next: 'IN_PROGRESS' },
    { label: 'Cancelar', next: 'CANCELLED' },
  ],
  IN_PROGRESS: [
    { label: 'Concluir', next: 'COMPLETED' },
    { label: 'Registar Ausência', next: 'NO_SHOW' },
  ],
  COMPLETED: [],
  CANCELLED: [],
  NO_SHOW: [],
  RESCHEDULED: [
    { label: 'Confirmar', next: 'CONFIRMED' },
  ],
};

// ── Helpers ─────────────────────────────────────────────────────────────

function formatDateTime(iso: string | null) {
  if (!iso) return 'A definir pelo clínico';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return 'A definir pelo clínico';
  const today = new Date();
  const isToday = d.toDateString() === today.toDateString();
  const time = d.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' });
  if (isToday) return `Hoje às ${time}`;
  const yesterday = new Date(today); yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === yesterday.toDateString()) return `Ontem às ${time}`;
  return `${d.toLocaleDateString('pt-PT', { day: 'numeric', month: 'short' })} às ${time}`;
}

function buildUrl(filters: Filters): string {
  const params = new URLSearchParams();
  if (filters.todayOnly) params.set('todayOnly', 'true');
  if (filters.startDate) params.set('startDate', filters.startDate);
  if (filters.endDate) params.set('endDate', filters.endDate);
  if (filters.modality && filters.modality !== 'ALL') params.set('modality', filters.modality);
  if (filters.status && filters.status !== 'ALL') params.set('status', filters.status);
  if (filters.search) params.set('search', filters.search);
  return `/api/admin/sessoes?${params.toString()}`;
}

// ── Filters State ────────────────────────────────────────────────────────

interface Filters {
  todayOnly: boolean;
  startDate: string;
  endDate: string;
  modality: SessionModality | 'ALL';
  status: SessionStatus | 'ALL';
  search: string;
}

const DEFAULT_FILTERS: Filters = {
  todayOnly: false,
  startDate: '',
  endDate: '',
  modality: 'ALL',
  status: 'ALL',
  search: '',
};

// ── Session Card ─────────────────────────────────────────────────────────

interface SessionCardProps {
  session: SessionItem;
  onStatusChange: (id: string, status: SessionStatus, reason?: string) => void;
  onOpenRequestedModal: (session: SessionItem) => void;
  updating: boolean;
}

function SessionCard({ session, onStatusChange, onOpenRequestedModal, updating }: SessionCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [invite, setInvite] = useState<{ url: string; code: string } | null>(null);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [inviteLoading, setInviteLoading] = useState(false);
  const [encounterMessage, setEncounterMessage] = useState<string | null>(null);
  const [encounterError, setEncounterError] = useState<string | null>(null);
  const [encounterLoading, setEncounterLoading] = useState(false);
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDescription, setTaskDescription] = useState('');
  const [taskDueAt, setTaskDueAt] = useState('');
  const [taskMessage, setTaskMessage] = useState<string | null>(null);
  const [taskError, setTaskError] = useState<string | null>(null);
  const [taskLoading, setTaskLoading] = useState(false);
  const transitions = STATUS_TRANSITIONS[session.status] || [];

  const createInvite = async () => {
    setInviteLoading(true);
    setInviteError(null);
    try {
      const response = await fetch(`/api/admin/sessoes/${session.id}/invite`, { method: 'POST' });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || 'Não foi possível gerar o convite.');
      setInvite(result.data);
    } catch (error) {
      setInviteError(error instanceof Error ? error.message : 'Erro ao criar convite.');
    } finally {
      setInviteLoading(false);
    }
  };

  const createEncounter = async () => {
    setEncounterLoading(true);
    setEncounterError(null);
    setEncounterMessage(null);
    try {
      const response = await fetch(`/api/admin/sessoes/${session.id}/encounter`, { method: 'POST' });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || 'Não foi possível associar o processo clínico.');
      setEncounterMessage(`Processo clínico associado: ${result.data.title}`);
    } catch (error) {
      setEncounterError(error instanceof Error ? error.message : 'Erro ao criar processo clínico.');
    } finally {
      setEncounterLoading(false);
    }
  };

  const assignTask = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setTaskLoading(true);
    setTaskMessage(null);
    setTaskError(null);
    try {
      const response = await fetch(`/api/admin/sessoes/${session.id}/tarefas`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: taskTitle,
          description: taskDescription || undefined,
          dueAt: taskDueAt ? new Date(taskDueAt).toISOString() : undefined,
        }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || 'Não foi possível atribuir a tarefa.');
      setTaskMessage('Tarefa atribuída ao paciente.');
      setTaskTitle('');
      setTaskDescription('');
      setTaskDueAt('');
      setShowTaskForm(false);
    } catch (error) {
      setTaskError(error instanceof Error ? error.message : 'Erro ao atribuir a tarefa.');
    } finally {
      setTaskLoading(false);
    }
  };

  return (
    <div className="bg-[var(--background)] border border-[var(--border)] rounded-xl p-3 shadow-xs space-y-2.5 hover:border-[var(--primary)]/50 transition-all group">

      {/* Top Row: Session # + Modality */}
      <div className="flex items-center justify-between text-[11px]">
        <span className="font-semibold text-[var(--primary)]">
          Sessão #{session.sessionNumber}
        </span>
        <span className={`flex items-center gap-1 px-2 py-0.5 rounded-md font-medium text-[10px] ${session.modality === 'ONLINE' ? 'bg-indigo-500/10 text-indigo-700' : 'bg-emerald-500/10 text-emerald-700'}`}>
          {session.modality === 'ONLINE' ? <Video className="w-3 h-3" /> : <MapPin className="w-3 h-3" />}
          {session.modality === 'ONLINE' ? 'Online' : 'Presencial'}
        </span>
      </div>

      {/* Patient Name */}
      <h3 className="text-xs font-bold text-[var(--foreground)] leading-tight">{session.patientName} {session.isAnonymous && <span className="ml-1 rounded-full bg-violet-500/10 px-2 py-0.5 text-[10px] text-violet-700">Anónimo</span>}</h3>

      {/* Service Area */}
      {session.serviceAreaName && (
        <p className="text-[10px] text-[var(--muted-foreground)] italic">{session.serviceAreaName}</p>
      )}

      {/* Notes preview */}
      {session.latestNote && (
        <p className="text-[11px] text-[var(--muted-foreground)] line-clamp-2 leading-relaxed bg-[var(--card)] rounded-lg p-2 border border-[var(--border)]">
          {session.latestNote}
        </p>
      )}

      {/* Footer */}
      <div className="pt-2 border-t border-[var(--border)] flex items-center justify-between text-[10px] text-[var(--muted-foreground)]">
        <span className="flex items-center gap-1 font-medium">
          <Calendar className="w-3 h-3 text-[var(--primary)]" />
          {formatDateTime(session.scheduledStartAt)}
        </span>
        <div className="flex items-center gap-1 text-[10px] text-[var(--muted-foreground)]">
          {session.notesCount > 0 && <span className="px-1.5 py-0.5 rounded bg-[var(--secondary)] text-[var(--foreground)]">{session.notesCount} nota{session.notesCount !== 1 ? 's' : ''}</span>}
          {session.documentsCount > 0 && <span className="px-1.5 py-0.5 rounded bg-[var(--secondary)] text-[var(--foreground)]">{session.documentsCount} doc{session.documentsCount !== 1 ? 's' : ''}</span>}
        </div>
      </div>

      {/* Actions */}
      {session.status === 'REQUESTED' ? (
        <div className="pt-2 border-t border-[var(--border)]">
          <button
            onClick={() => onOpenRequestedModal(session)}
            className="w-full flex items-center justify-center gap-1.5 text-xs font-semibold py-2 px-3 bg-amber-500/10 text-amber-700 border border-amber-500/30 rounded-lg hover:bg-amber-500/20 transition-all cursor-pointer shadow-2xs"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Ver Pedido</span>
          </button>
        </div>
      ) : transitions.length > 0 ? (
        <div className="pt-2 border-t border-[var(--border)] space-y-1.5">
          <button
            onClick={() => setExpanded(!expanded)}
            className="w-full flex items-center justify-between text-[10px] font-semibold text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
          >
            <span>Ações</span>
            <ChevronDown className={`w-3 h-3 transition-transform ${expanded ? 'rotate-180' : ''}`} />
          </button>

          {expanded && (
            <div className="space-y-1">
              {transitions.map((t) => (
                <button
                  key={t.next}
                  disabled={updating}
                  onClick={() => onStatusChange(session.id, t.next)}
                  className={`w-full text-[10px] font-semibold py-1.5 px-2 rounded-lg transition-all cursor-pointer disabled:opacity-50 ${
                    t.next === 'CANCELLED' || t.next === 'NO_SHOW'
                      ? 'bg-red-500/10 text-red-700 hover:bg-red-500/20'
                      : t.next === 'COMPLETED'
                      ? 'bg-indigo-500/10 text-indigo-700 hover:bg-indigo-500/20'
                      : 'bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20'
                  }`}
                >
                  {updating ? <Loader2 className="w-3 h-3 inline animate-spin mr-1" /> : null}
                  {t.label}
                </button>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {session.modality !== 'PRESENTIAL' && ['CONFIRMED', 'IN_PROGRESS'].includes(session.status) && (
        <div className="space-y-2 border-t border-[var(--border)] pt-2">
          <button
            type="button"
            disabled={inviteLoading}
            onClick={() => void createInvite()}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-500/10 px-3 py-2 text-[10px] font-semibold text-indigo-700 disabled:opacity-50"
          >
            {inviteLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Link2 className="h-3.5 w-3.5" />}
            Gerar convite de acesso (5 min)
          </button>
          {invite && (
            <div className="space-y-2 rounded-lg border border-[var(--border)] bg-[var(--card)] p-2.5">
              <div className="flex items-center gap-2">
                <code className="min-w-0 flex-1 truncate text-[10px]">{invite.url}</code>
                <button type="button" onClick={() => void navigator.clipboard.writeText(invite.url)} aria-label="Copiar link"><Copy className="h-3.5 w-3.5" /></button>
              </div>
              <div className="flex items-center justify-between text-[10px]">
                <span>Enviar este código separadamente</span>
                <button type="button" onClick={() => void navigator.clipboard.writeText(invite.code)} className="font-bold tracking-widest">{invite.code}</button>
              </div>
            </div>
          )}
          {inviteError && <p role="alert" className="text-[10px] text-red-600">{inviteError}</p>}
        </div>
      )}
      {session.modality !== 'PRESENTIAL' && ['CONFIRMED', 'IN_PROGRESS', 'COMPLETED'].includes(session.status) && (
        <div className="space-y-1 border-t border-[var(--border)] pt-2">
          <button
            type="button"
            disabled={encounterLoading}
            onClick={() => void createEncounter()}
            className="w-full rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-[10px] font-semibold text-emerald-800 disabled:opacity-50"
          >
            {encounterLoading ? 'A associar processo...' : 'Criar/associar processo clínico'}
          </button>
          {encounterMessage && <p role="status" className="text-[10px] text-emerald-700">{encounterMessage}</p>}
          {encounterError && <p role="alert" className="text-[10px] text-red-600">{encounterError}</p>}
        </div>
      )}
      <div className="space-y-2 border-t border-[var(--border)] pt-2">
        <button
          type="button"
          onClick={() => { setShowTaskForm((visible) => !visible); setTaskError(null); }}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[10px] font-semibold text-amber-900"
        >
          <CheckSquare className="h-3.5 w-3.5" />
          {showTaskForm ? 'Fechar tarefas' : 'Atribuir tarefa ao paciente'}
        </button>
        {showTaskForm && (
          <form onSubmit={assignTask} className="space-y-2 rounded-lg border border-[var(--border)] bg-[var(--card)] p-2.5">
            <input
              required
              maxLength={160}
              value={taskTitle}
              onChange={(event) => setTaskTitle(event.target.value)}
              placeholder="Título da tarefa"
              className="w-full rounded-md border border-[var(--border)] bg-[var(--background)] px-2 py-1.5 text-xs"
            />
            <textarea
              maxLength={4000}
              value={taskDescription}
              onChange={(event) => setTaskDescription(event.target.value)}
              placeholder="Instruções (opcional)"
              rows={2}
              className="w-full resize-y rounded-md border border-[var(--border)] bg-[var(--background)] px-2 py-1.5 text-xs"
            />
            <input
              type="datetime-local"
              value={taskDueAt}
              onChange={(event) => setTaskDueAt(event.target.value)}
              className="w-full rounded-md border border-[var(--border)] bg-[var(--background)] px-2 py-1.5 text-xs"
              aria-label="Prazo da tarefa"
            />
            <button type="submit" disabled={taskLoading} className="w-full rounded-md bg-amber-700 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">
              {taskLoading ? 'A guardar...' : 'Atribuir tarefa'}
            </button>
          </form>
        )}
        {taskMessage && <p role="status" className="text-[10px] text-emerald-700">{taskMessage}</p>}
        {taskError && <p role="alert" className="text-[10px] text-red-600">{taskError}</p>}
      </div>
    </div>
  );
}

// ── Requested Session Modal ─────────────────────────────────────────────

interface RequestedSessionModalProps {
  session: SessionItem;
  onClose: () => void;
  onConfirm: (session: SessionItem, scheduledStartAt: string | null, scheduledEndAt: string | null) => void;
  onCancel: (session: SessionItem, reason?: string) => void;
  updating: boolean;
}

function RequestedSessionModal({ session, onClose, onConfirm, onCancel, updating }: RequestedSessionModalProps) {
  const initialDate = session.scheduledStartAt ? session.scheduledStartAt.split('T')[0] : '';
  const initialTime = session.scheduledStartAt ? session.scheduledStartAt.split('T')[1]?.slice(0, 5) : '';

  const [date, setDate] = useState(initialDate);
  const [startTime, setStartTime] = useState(initialTime || '');
  const [endTime, setEndTime] = useState('');
  const [cancelReason, setCancelReason] = useState('');
  const [showCancelReason, setShowCancelReason] = useState(false);

  const handleConfirm = () => {
    let startIso: string | null = null;
    let endIso: string | null = null;

    if (date && startTime) {
      startIso = new Date(`${date}T${startTime}:00`).toISOString();
      if (endTime) {
        endIso = new Date(`${date}T${endTime}:00`).toISOString();
      } else {
        const s = new Date(`${date}T${startTime}:00`);
        endIso = new Date(s.getTime() + 50 * 60 * 1000).toISOString();
      }
    }

    // TODO: Notificar o solicitante/paciente sobre a confirmação do pedido
    onConfirm(session, startIso, endIso);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-fadeIn">
      <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl max-w-lg w-full p-6 space-y-6 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[var(--border)] pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold text-[var(--primary)] bg-[var(--primary)]/10 px-2 py-0.5 rounded">
                Sessão #{session.sessionNumber}
              </span>
              <span className="text-xs font-bold px-2 py-0.5 rounded bg-amber-500/10 text-amber-700 border border-amber-500/20">
                ● Solicitada
              </span>
            </div>
            <h2 className="text-lg font-serif font-bold text-[var(--foreground)] mt-1">
              Detalhes da Consulta Solicitada
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[var(--secondary)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Patient & Request Details */}
        <div className="space-y-4 text-xs">
          {/* Patient Info */}
          <div className="bg-[var(--background)] border border-[var(--border)] rounded-xl p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-[var(--foreground)]">{session.patientName}</span>
              {session.isAnonymous && <span className="rounded-full bg-violet-500/10 px-2 py-0.5 text-[10px] font-bold text-violet-700">Paciente anónimo</span>}
              {session.patientCode && (
                <span className="font-mono text-[10px] bg-[var(--secondary)] px-2 py-0.5 rounded text-[var(--muted-foreground)]">
                  {session.patientCode}
                </span>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-[var(--muted-foreground)]">
              <p className="flex items-center gap-1.5 text-emerald-700 font-semibold">
                <Phone className="w-3.5 h-3.5 shrink-0" />
                <span>{session.patientPhone || 'Telefone não informado'}</span>
              </p>
              <p className="flex items-center gap-1.5 truncate">
                <Mail className="w-3.5 h-3.5 shrink-0 text-[var(--primary)]" />
                <span>{session.patientEmail || 'Email não informado'}</span>
              </p>
            </div>
          </div>

          {/* Service & Modality */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-[var(--background)] border border-[var(--border)] rounded-xl p-3 space-y-1">
              <span className="text-[10px] font-bold text-[var(--muted-foreground)] uppercase tracking-wider">Serviço</span>
              <p className="font-semibold text-[var(--foreground)]">{session.serviceAreaName || 'Consulta Geral'}</p>
            </div>
            <div className="bg-[var(--background)] border border-[var(--border)] rounded-xl p-3 space-y-1">
              <span className="text-[10px] font-bold text-[var(--muted-foreground)] uppercase tracking-wider">Modalidade</span>
              <p className="font-semibold text-[var(--foreground)] flex items-center gap-1">
                {session.modality === 'ONLINE' ? <Video className="w-3.5 h-3.5 text-indigo-600" /> : <MapPin className="w-3.5 h-3.5 text-emerald-600" />}
                {session.modality === 'ONLINE' ? 'Online' : 'Presencial'}
              </p>
            </div>
          </div>

          {/* Patient Message / Reason */}
          {session.latestNote && (
            <div className="bg-amber-500/5 border border-amber-500/20 rounded-xl p-3.5 space-y-1">
              <span className="text-[10px] font-bold text-amber-700 uppercase tracking-wider flex items-center gap-1">
                <MessageSquare className="w-3.5 h-3.5" /> Mensagem do Solicitante
              </span>
              <p className="text-[var(--foreground)] leading-relaxed italic bg-[var(--card)] p-2.5 rounded-lg border border-[var(--border)]">
                {session.latestNote}
              </p>
            </div>
          )}

          {/* Schedule Adjuster */}
          <div className="bg-[var(--card)] border-2 border-[var(--primary)]/30 rounded-xl p-4 space-y-3">
            <div className="flex items-center gap-2 text-[var(--primary)] font-bold font-serif text-xs">
              <Calendar className="w-4 h-4" />
              <span>Ajustar Data e Horário da Consulta</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[10px] font-semibold text-[var(--muted-foreground)] mb-1 uppercase">Data</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-[var(--background)] border border-[var(--border)] rounded-lg text-xs focus:ring-1 focus:ring-[var(--primary)]"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-[var(--muted-foreground)] mb-1 uppercase">Hora Início</label>
                <input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-[var(--background)] border border-[var(--border)] rounded-lg text-xs focus:ring-1 focus:ring-[var(--primary)]"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-[var(--muted-foreground)] mb-1 uppercase">Hora Fim</label>
                <input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-[var(--background)] border border-[var(--border)] rounded-lg text-xs focus:ring-1 focus:ring-[var(--primary)]"
                />
              </div>
            </div>
          </div>

          {/* Cancellation reason input if clicking cancel */}
          {showCancelReason && (
            <div className="space-y-2 bg-red-500/5 border border-red-500/20 p-3 rounded-xl animate-fadeIn">
              <label className="block text-[10px] font-bold text-red-700 uppercase">Motivo do Cancelamento</label>
              <textarea
                rows={2}
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Indique o motivo da rejeição do pedido..."
                className="w-full p-2 bg-[var(--background)] border border-[var(--border)] rounded-lg text-xs focus:ring-1 focus:ring-red-500"
              />
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowCancelReason(false)}
                  className="px-3 py-1 text-xs font-semibold text-[var(--muted-foreground)] cursor-pointer"
                >
                  Voltar
                </button>
                <button
                  type="button"
                  disabled={updating}
                  onClick={() => onCancel(session, cancelReason)}
                  className="px-3 py-1 bg-red-600 text-white rounded-lg text-xs font-semibold hover:bg-red-700 cursor-pointer disabled:opacity-50"
                >
                  Confirmar Cancelamento
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Modal Actions */}
        {!showCancelReason && (
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[var(--border)]">
            {/* Fechar button (mantendo como solicitação) */}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-[var(--muted-foreground)] hover:text-[var(--foreground)] border border-[var(--border)] rounded-xl transition-colors cursor-pointer"
            >
              Fechar
            </button>

            {/* Cancelar button */}
            <button
              type="button"
              onClick={() => setShowCancelReason(true)}
              className="px-4 py-2 text-xs font-semibold text-red-700 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 rounded-xl transition-colors cursor-pointer"
            >
              Cancelar
            </button>

            {/* Confirmar button */}
            <button
              type="button"
              disabled={updating}
              onClick={handleConfirm}
              className="flex items-center gap-1.5 px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl shadow-md transition-all cursor-pointer disabled:opacity-50"
            >
              {updating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
              <span>Confirmar</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Main Component ──────────────────────────────────────────────────────

export default function SessoesPage() {
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [activeKanbanTab, setActiveKanbanTab] = useState<SessionStatus | 'TODAS'>('TODAS');
  const [showFilters, setShowFilters] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const [selectedRequestedSession, setSelectedRequestedSession] = useState<SessionItem | null>(null);

  const { mutate } = useMutation<Record<string, unknown>, void>();

  const url = buildUrl(filters);
  const { data: sessions, loading, error, refetch } = useFetch<SessionItem[]>(url);

  const sessionList = sessions || [];

  const handleStatusChange = useCallback(async (id: string, newStatus: SessionStatus, reason?: string) => {
    setUpdatingId(id);
    await mutate(`/api/admin/sessoes/${id}`, 'PATCH', { status: newStatus, reason });
    setUpdatingId(null);
    refetch();
  }, [mutate, refetch]);

  const handleConfirmRequested = useCallback(
    async (session: SessionItem, scheduledStartAt: string | null, scheduledEndAt: string | null) => {
      setUpdatingId(session.id);
      // TODO: Notificar o solicitante/paciente sobre a confirmação do pedido
      await mutate(`/api/admin/sessoes/${session.id}`, 'PATCH', {
        status: 'CONFIRMED',
        scheduledStartAt,
        scheduledEndAt,
      });
      setUpdatingId(null);
      setSelectedRequestedSession(null);
      refetch();
    },
    [mutate, refetch]
  );

  const handleCancelRequested = useCallback(
    async (session: SessionItem, reason?: string) => {
      setUpdatingId(session.id);
      await mutate(`/api/admin/sessoes/${session.id}`, 'PATCH', {
        status: 'CANCELLED',
        reason,
      });
      setUpdatingId(null);
      setSelectedRequestedSession(null);
      refetch();
    },
    [mutate, refetch]
  );

  const updateFilter = <K extends keyof Filters>(key: K, value: Filters[K]) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const toggleTodayOnly = () => {
    setFilters((prev) => ({
      ...prev,
      todayOnly: !prev.todayOnly,
      startDate: prev.todayOnly ? '' : '',
      endDate: prev.todayOnly ? '' : '',
    }));
  };

  const visibleColumns = activeKanbanTab === 'TODAS'
    ? COLUMNS
    : COLUMNS.filter((c) => c.key === activeKanbanTab);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">

      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 shadow-xs">
        <div>
          <h1 className="text-xl font-serif font-bold text-[var(--foreground)] flex items-center gap-2">
            <Layers className="w-5 h-5 text-[var(--primary)]" />
            <span>Kanban Operacional de Sessões</span>
          </h1>
          <p className="text-xs text-[var(--muted-foreground)] mt-1">
            Controlo completo do fluxo clínico nos 6 estados operacionais.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button onClick={refetch} className="p-2 rounded-xl border border-[var(--border)] hover:bg-[var(--secondary)] transition-colors" title="Atualizar">
            <RefreshCw className={`w-4 h-4 text-[var(--muted-foreground)] ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--secondary)] transition-colors text-xs font-medium"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>Filtros</span>
          </button>
        </div>
      </div>

      {/* Filter Panel */}
      {showFilters && (
        <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[var(--foreground)] flex items-center gap-2">
              <Filter className="w-4 h-4 text-[var(--primary)]" />
              Filtros Avançados
            </h2>
            <button
              onClick={() => { setFilters(DEFAULT_FILTERS); }}
              className="text-xs font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)] underline"
            >
              Limpar filtros
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">

            {/* Today Toggle */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-[var(--muted-foreground)]">Período</label>
              <button
                onClick={toggleTodayOnly}
                className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-semibold transition-all ${
                  filters.todayOnly
                    ? 'bg-[var(--primary)]/10 border-[var(--primary)]/30 text-[var(--primary)]'
                    : 'border-[var(--border)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
                }`}
              >
                {filters.todayOnly ? <ToggleRight className="w-4 h-4" /> : <ToggleLeft className="w-4 h-4" />}
                {filters.todayOnly ? 'Só hoje' : 'Todas as datas'}
              </button>
            </div>

            {/* Date Range — only shown when todayOnly is off */}
            {!filters.todayOnly && (
              <>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-medium text-[var(--muted-foreground)]">Data de início</label>
                  <input
                    type="date"
                    value={filters.startDate}
                    onChange={(e) => updateFilter('startDate', e.target.value)}
                    className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--background)] text-xs text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/40"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-medium text-[var(--muted-foreground)]">Data de fim</label>
                  <input
                    type="date"
                    value={filters.endDate}
                    onChange={(e) => updateFilter('endDate', e.target.value)}
                    className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--background)] text-xs text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/40"
                  />
                </div>
              </>
            )}

            {/* Modality */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-[var(--muted-foreground)]">Modalidade</label>
              <select
                value={filters.modality}
                onChange={(e) => updateFilter('modality', e.target.value as SessionModality | 'ALL')}
                className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--background)] text-xs text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/40"
              >
                <option value="ALL">Todas as modalidades</option>
                <option value="ONLINE">Online</option>
                <option value="PRESENTIAL">Presencial</option>
              </select>
            </div>

            {/* Status */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-[var(--muted-foreground)]">Estado</label>
              <select
                value={filters.status}
                onChange={(e) => updateFilter('status', e.target.value as SessionStatus | 'ALL')}
                className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--background)] text-xs text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/40"
              >
                <option value="ALL">Todos os estados</option>
                {COLUMNS.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
              </select>
            </div>

          </div>

          {/* Search */}
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-[var(--muted-foreground)]" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => updateFilter('search', e.target.value)}
              placeholder="Pesquisar por nome, e-mail ou telemóvel do paciente..."
              className="w-full pl-9 pr-4 py-2.5 bg-[var(--background)] border border-[var(--border)] rounded-xl text-xs text-[var(--foreground)] placeholder:text-[var(--muted-foreground)]/60 focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/40"
            />
          </div>
        </div>
      )}

      {/* Kanban Tab Filter */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        <button
          onClick={() => setActiveKanbanTab('TODAS')}
          className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
            activeKanbanTab === 'TODAS'
              ? 'bg-[var(--primary)] text-white shadow-xs'
              : 'bg-[var(--card)] text-[var(--muted-foreground)] border border-[var(--border)] hover:text-[var(--foreground)]'
          }`}
        >
          Todas ({sessionList.length})
        </button>

        {COLUMNS.map((col) => {
          const count = sessionList.filter((s) => s.status === col.key).length;
          const isActive = activeKanbanTab === col.key;
          return (
            <button
              key={col.key}
              onClick={() => setActiveKanbanTab(col.key)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap flex items-center gap-1.5 transition-all cursor-pointer ${
                isActive
                  ? 'bg-[var(--primary)] text-white shadow-xs font-semibold'
                  : 'bg-[var(--card)] text-[var(--muted-foreground)] border border-[var(--border)] hover:text-[var(--foreground)]'
              }`}
            >
              <span>{col.label}</span>
              <span className={`px-1.5 py-0.5 rounded-full text-[10px] ${isActive ? 'bg-white/20 text-white' : 'bg-[var(--secondary)] text-[var(--foreground)]'}`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Error State */}
      {error && (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-700 text-sm">
          <WifiOff className="w-5 h-5 shrink-0" />
          <div>
            <p className="font-semibold">Erro ao carregar sessões</p>
            <p className="text-xs opacity-80">{error}</p>
          </div>
          <button onClick={refetch} className="ml-auto text-xs font-semibold underline">
            Tentar novamente
          </button>
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="flex items-center justify-center py-16 gap-3 text-[var(--muted-foreground)]">
          <Loader2 className="w-6 h-6 animate-spin" />
          <span className="text-sm">A carregar sessões...</span>
        </div>
      )}

      {/* 6-Column Operational Kanban Board */}
      {!loading && !error && (
        <div className={`grid gap-4 items-start ${
          visibleColumns.length === 1
            ? 'grid-cols-1 max-w-sm'
            : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6'
        }`}>
          {visibleColumns.map((col) => {
            const colSessions = sessionList.filter((s) => s.status === col.key);
            const ColIcon = col.icon;

            return (
              <div key={col.key} className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-3.5 space-y-3 min-h-[300px]">

                {/* Column Header */}
                <div className={`p-2.5 rounded-xl border flex items-center justify-between ${col.bgHeader}`}>
                  <div className="flex items-center gap-2">
                    <ColIcon className={`w-4 h-4 ${col.color}`} />
                    <h2 className="text-xs font-bold font-serif text-[var(--foreground)]">{col.label}</h2>
                  </div>
                  <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-full bg-white/80 dark:bg-black/40 text-[var(--foreground)]">
                    {colSessions.length}
                  </span>
                </div>

                {/* Cards */}
                <div className="space-y-3">
                  {colSessions.length === 0 ? (
                    <div className="p-4 text-center text-[11px] text-[var(--muted-foreground)] italic border border-dashed border-[var(--border)] rounded-xl">
                      {filters.todayOnly ? 'Sem sessões hoje' : 'Sem sessões'}
                    </div>
                  ) : (
                    colSessions.map((session) => (
                      <SessionCard
                        key={session.id}
                        session={session}
                        onStatusChange={handleStatusChange}
                        onOpenRequestedModal={setSelectedRequestedSession}
                        updating={updatingId === session.id}
                      />
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal de Detalhes da Sessão Solicitada */}
      {selectedRequestedSession && (
        <RequestedSessionModal
          session={selectedRequestedSession}
          onClose={() => setSelectedRequestedSession(null)}
          onConfirm={handleConfirmRequested}
          onCancel={handleCancelRequested}
          updating={updatingId === selectedRequestedSession.id}
        />
      )}

    </div>
  );
}
