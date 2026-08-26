'use client';

import React, { useState, useCallback } from 'react';
import {
  Layers, Clock, CheckCircle2, PlayCircle, CheckCheck, XCircle, UserX,
  Calendar, Video, MapPin, Search, Filter, ToggleLeft, ToggleRight,
  ChevronDown, Loader2, RefreshCw, WifiOff, SlidersHorizontal,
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
  todayOnly: true,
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
  updating: boolean;
}

function SessionCard({ session, onStatusChange, updating }: SessionCardProps) {
  const [expanded, setExpanded] = useState(false);
  const transitions = STATUS_TRANSITIONS[session.status] || [];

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
      <h3 className="text-xs font-bold text-[var(--foreground)] leading-tight">{session.patientName}</h3>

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
        <span className="flex items-center gap-1">
          <Calendar className="w-3 h-3" />
          {formatDateTime(session.scheduledStartAt)}
        </span>
        <div className="flex items-center gap-1 text-[10px] text-[var(--muted-foreground)]">
          {session.notesCount > 0 && <span className="px-1.5 py-0.5 rounded bg-[var(--secondary)] text-[var(--foreground)]">{session.notesCount} nota{session.notesCount !== 1 ? 's' : ''}</span>}
          {session.documentsCount > 0 && <span className="px-1.5 py-0.5 rounded bg-[var(--secondary)] text-[var(--foreground)]">{session.documentsCount} doc{session.documentsCount !== 1 ? 's' : ''}</span>}
        </div>
      </div>

      {/* Actions */}
      {transitions.length > 0 && (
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
      )}
    </div>
  );
}

// ── Main Component ──────────────────────────────────────────────────────

export default function SessoesPage() {
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [activeKanbanTab, setActiveKanbanTab] = useState<SessionStatus | 'TODAS'>('TODAS');
  const [showFilters, setShowFilters] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const { mutate } = useMutation<{ status: SessionStatus; reason?: string }, void>();

  const url = buildUrl(filters);
  const { data: sessions, loading, error, refetch } = useFetch<SessionItem[]>(url);

  const sessionList = sessions || [];

  const handleStatusChange = useCallback(async (id: string, newStatus: SessionStatus, reason?: string) => {
    setUpdatingId(id);
    await mutate(`/api/admin/sessoes/${id}`, 'PATCH', { status: newStatus, reason });
    setUpdatingId(null);
    refetch();
  }, [mutate, refetch]);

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

  // Columns to show (filtered by activeKanbanTab in mobile)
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

    </div>
  );
}
