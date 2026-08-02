'use client';

import React from 'react';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { useFetch } from '@/hooks/useFetch';
import {
  Calendar, Users, Layers, Video, Clock, ArrowRight, TrendingUp,
  Activity, AlertCircle, CheckCircle2, Info, MapPin, Loader2,
  WifiOff,
} from 'lucide-react';
import { SessionStatus, SessionModality } from '@prisma/client';

// ── Types ──────────────────────────────────────────────────────────────────

interface DashboardStats {
  sessionsToday: { total: number; online: number; presential: number; nextSessionTime: string | null };
  activePatients: { total: number; newThisMonth: number };
  requestedSessions: { total: number };
  onlineSessionsThisMonth: { total: number };
  todayAgendaList: Array<{
    id: string; sessionNumber: number;
    scheduledStartAt: string; scheduledEndAt: string;
    patientName: string; patientEmail: string | null;
    modality: SessionModality; status: SessionStatus;
    serviceAreaName: string | null;
  }>;
  clinicalAlerts: Array<{ id: string; type: 'WARNING' | 'SUCCESS' | 'INFO'; title: string; message: string }>;
}

// ── Helpers ─────────────────────────────────────────────────────────────────

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' });
}

const SESSION_STATUS_LABELS: Record<SessionStatus, string> = {
  REQUESTED: 'Solicitada',
  CONFIRMED: 'Confirmada',
  IN_PROGRESS: 'Em andamento',
  COMPLETED: 'Concluída',
  CANCELLED: 'Cancelada',
  NO_SHOW: 'Ausente',
  RESCHEDULED: 'Reagendada',
};

const SESSION_STATUS_COLORS: Record<SessionStatus, string> = {
  REQUESTED: 'bg-amber-500/10 text-amber-700',
  CONFIRMED: 'bg-emerald-500/10 text-emerald-700',
  IN_PROGRESS: 'bg-blue-500/10 text-blue-700',
  COMPLETED: 'bg-indigo-500/10 text-indigo-700',
  CANCELLED: 'bg-red-500/10 text-red-700',
  NO_SHOW: 'bg-purple-500/10 text-purple-700',
  RESCHEDULED: 'bg-orange-500/10 text-orange-700',
};

// ── Skeleton ────────────────────────────────────────────────────────────────

function SkeletonKPI() {
  return (
    <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-5 shadow-xs space-y-3 animate-pulse">
      <div className="flex items-center justify-between">
        <div className="h-3 w-28 bg-[var(--border)] rounded" />
        <div className="w-9 h-9 rounded-xl bg-[var(--border)]" />
      </div>
      <div className="h-8 w-16 bg-[var(--border)] rounded" />
      <div className="h-3 w-24 bg-[var(--border)] rounded" />
    </div>
  );
}

// ── Main Component ──────────────────────────────────────────────────────────

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const { data: stats, loading, error, refetch } = useFetch<DashboardStats>('/api/admin/dashboard/stats');

  return (
    <div className="space-y-8 max-w-7xl mx-auto">

      {/* Welcome Banner */}
      <div className="relative overflow-hidden bg-gradient-to-r from-[#1B4332] to-[#2D5A46] rounded-2xl p-6 md:p-8 text-white shadow-lg">
        <div className="relative z-10 space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-emerald-200 text-xs font-semibold uppercase tracking-wider backdrop-blur-md">
            <span>Consultório Clínico Digital</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-serif font-bold text-white tracking-tight">
            Bem-vindo de volta, {user?.fullName || 'Dr. José Malua'}!
          </h1>
          <p className="text-sm text-emerald-100/80 leading-relaxed">
            Painel de gestão clínica. Acompanhe a agenda do dia, próximas sessões e evolução dos pacientes.
          </p>
        </div>

        <div className="relative z-10 mt-6 flex flex-wrap gap-3">
          <Link href="/admin/agenda" className="inline-flex items-center gap-2 px-4 py-2 bg-white text-[#1B4332] font-semibold text-xs rounded-xl shadow-md hover:bg-emerald-50 transition-all">
            <Calendar className="w-4 h-4" />
            <span>Ver Agenda Hoje</span>
          </Link>
          <Link href="/admin/sessoes" className="inline-flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 text-white font-medium text-xs rounded-xl border border-white/20 transition-all">
            <Layers className="w-4 h-4" />
            <span>Kanban de Sessões</span>
          </Link>
        </div>
        <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-white/5 rounded-full blur-2xl pointer-events-none" />
      </div>

      {/* KPI Metrics */}
      {error ? (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-700 text-sm">
          <WifiOff className="w-5 h-5 shrink-0" />
          <div>
            <p className="font-semibold">Erro ao carregar métricas</p>
            <p className="text-xs opacity-80">{error}</p>
          </div>
          <button onClick={refetch} className="ml-auto text-xs font-semibold underline hover:no-underline">
            Tentar novamente
          </button>
        </div>
      ) : null}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => <SkeletonKPI key={i} />)
        ) : stats ? (
          <>
            {/* KPI 1: Sessões Hoje */}
            <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">Sessões Hoje</span>
                <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
                  <Calendar className="w-5 h-5" />
                </div>
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-3xl font-bold text-[var(--foreground)] font-serif">{stats.sessionsToday.total}</span>
                <span className="text-xs font-medium text-emerald-600 flex items-center gap-1">
                  <TrendingUp className="w-3.5 h-3.5" />
                  {stats.sessionsToday.online} Online
                </span>
              </div>
              <p className="text-xs text-[var(--muted-foreground)]">
                {stats.sessionsToday.nextSessionTime ? `Próxima às ${stats.sessionsToday.nextSessionTime}h` : 'Sem sessões pendentes'}
              </p>
            </div>

            {/* KPI 2: Pacientes Ativos */}
            <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">Pacientes em Acompanhamento</span>
                <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-600 flex items-center justify-center">
                  <Users className="w-5 h-5" />
                </div>
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-3xl font-bold text-[var(--foreground)] font-serif">{stats.activePatients.total}</span>
                <span className="text-xs text-[var(--muted-foreground)]">Activos</span>
              </div>
              <p className="text-xs text-[var(--muted-foreground)]">
                {stats.activePatients.newThisMonth > 0
                  ? `+${stats.activePatients.newThisMonth} novos este mês`
                  : 'Sem novos pacientes este mês'}
              </p>
            </div>

            {/* KPI 3: Solicitadas */}
            <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">Solicitadas</span>
                <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
                  <Clock className="w-5 h-5" />
                </div>
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-3xl font-bold text-[var(--foreground)] font-serif">{stats.requestedSessions.total}</span>
                <span className="text-xs text-amber-600 font-medium">Aguardam Confirmação</span>
              </div>
              <p className="text-xs text-[var(--muted-foreground)]">
                {stats.requestedSessions.total > 0 ? 'Requer validação na agenda' : 'Nenhuma pendente'}
              </p>
            </div>

            {/* KPI 4: Online Este Mês */}
            <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">Atendimento Online</span>
                <div className="w-9 h-9 rounded-xl bg-indigo-500/10 text-indigo-600 flex items-center justify-center">
                  <Video className="w-5 h-5" />
                </div>
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-3xl font-bold text-[var(--foreground)] font-serif">{stats.onlineSessionsThisMonth.total}</span>
                <span className="text-xs text-indigo-600 font-medium">Este mês</span>
              </div>
              <p className="text-xs text-[var(--muted-foreground)]">Sala virtual pronta</p>
            </div>
          </>
        ) : null}
      </div>

      {/* Operational Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* Today's Agenda */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-serif font-bold text-[var(--foreground)] flex items-center gap-2">
              <Activity className="w-5 h-5 text-[var(--primary)]" />
              <span>Agenda de Hoje</span>
            </h2>
            <Link href="/admin/sessoes" className="text-xs font-semibold text-[var(--primary)] hover:underline flex items-center gap-1">
              <span>Ver Kanban de Sessões</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="bg-[var(--card)] border border-[var(--border)] rounded-xl p-4 h-16 animate-pulse" />
              ))}
            </div>
          ) : stats?.todayAgendaList.length === 0 ? (
            <div className="bg-[var(--card)] border border-dashed border-[var(--border)] rounded-xl p-10 text-center">
              <Calendar className="w-10 h-10 text-[var(--muted-foreground)]/40 mx-auto mb-3" />
              <p className="text-sm font-medium text-[var(--muted-foreground)]">Sem consultas agendadas para hoje</p>
              <Link href="/admin/agenda" className="mt-2 inline-flex items-center gap-1 text-xs text-[var(--primary)] hover:underline">
                <span>Ir para a Agenda</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {stats?.todayAgendaList.map((s) => (
                <div
                  key={s.id}
                  className="bg-[var(--card)] border border-[var(--border)] rounded-xl p-4 flex items-center justify-between gap-4 shadow-xs hover:border-[var(--primary)]/40 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <div className="text-xs font-mono font-bold text-[var(--primary)] px-2.5 py-1 bg-[var(--primary)]/10 rounded-lg shrink-0">
                      {formatTime(s.scheduledStartAt)} — {formatTime(s.scheduledEndAt)}
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-[var(--foreground)]">{s.patientName}</h3>
                      <p className="text-xs text-[var(--muted-foreground)] flex items-center gap-1 mt-0.5">
                        {s.modality === 'ONLINE'
                          ? <><Video className="w-3 h-3 text-indigo-500" /> Vídeoconsulta</>
                          : <><MapPin className="w-3 h-3 text-emerald-600" /> Presencial</>}
                        {s.serviceAreaName && <span className="opacity-60">· {s.serviceAreaName}</span>}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${SESSION_STATUS_COLORS[s.status]}`}>
                      {SESSION_STATUS_LABELS[s.status]}
                    </span>
                    {s.modality === 'ONLINE' && (
                      <Link
                        href="/admin/atendimento-online"
                        className="p-2 rounded-lg bg-[var(--primary)] text-white hover:opacity-90 transition-opacity"
                        title="Entrar na Sala Virtual"
                      >
                        <Video className="w-4 h-4" />
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Column */}
        <div className="space-y-6">

          {/* Quick Access */}
          <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-5 shadow-xs space-y-4">
            <h3 className="text-sm font-serif font-bold text-[var(--muted-foreground)] uppercase tracking-wider">Acesso Rápido</h3>
            <div className="space-y-2">
              {[
                { href: '/admin/pacientes', icon: Users, label: 'Lista de Pacientes', color: 'text-[var(--primary)]' },
                { href: '/admin/atendimento-online', icon: Video, label: 'Sala Virtual Online', color: 'text-indigo-600' },
                { href: '/admin/sessoes', icon: Layers, label: 'Kanban de Sessões', color: 'text-emerald-600' },
              ].map(({ href, icon: Icon, label, color }) => (
                <Link key={href} href={href} className="flex items-center justify-between p-3 rounded-xl bg-[var(--secondary)]/30 hover:bg-[var(--secondary)]/60 text-sm font-medium text-[var(--foreground)] transition-colors group">
                  <div className="flex items-center gap-2.5">
                    <Icon className={`w-4 h-4 ${color}`} />
                    <span>{label}</span>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[var(--muted-foreground)] group-hover:translate-x-1 transition-transform" />
                </Link>
              ))}
            </div>
          </div>

          {/* Clinical Alerts */}
          <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-5 shadow-xs space-y-3">
            <h3 className="text-sm font-serif font-bold text-[var(--muted-foreground)] uppercase tracking-wider">Alertas Clínicos</h3>

            {loading ? (
              <div className="space-y-2">
                {[1, 2].map((i) => <div key={i} className="h-14 rounded-xl bg-[var(--border)] animate-pulse" />)}
              </div>
            ) : stats?.clinicalAlerts.length === 0 ? (
              <div className="p-3 rounded-xl bg-[var(--secondary)]/30 text-xs text-[var(--muted-foreground)] text-center">
                Sem alertas no momento
              </div>
            ) : (
              <div className="space-y-3 text-xs">
                {stats?.clinicalAlerts.map((alert) => {
                  const styles = {
                    WARNING: { bg: 'bg-amber-500/10 border-amber-500/20 text-amber-900 dark:text-amber-300', icon: AlertCircle, iconColor: 'text-amber-600' },
                    SUCCESS: { bg: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-900 dark:text-emerald-300', icon: CheckCircle2, iconColor: 'text-emerald-600' },
                    INFO: { bg: 'bg-blue-500/10 border-blue-500/20 text-blue-900 dark:text-blue-300', icon: Info, iconColor: 'text-blue-600' },
                  }[alert.type];

                  const AlertIcon = styles.icon;

                  return (
                    <div key={alert.id} className={`p-3 rounded-xl border ${styles.bg} flex items-start gap-2.5`}>
                      <AlertIcon className={`w-4 h-4 shrink-0 mt-0.5 ${styles.iconColor}`} />
                      <div>
                        <p className="font-semibold">{alert.title}</p>
                        <p className="text-[11px] opacity-80 mt-0.5">{alert.message}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </div>
      </div>

    </div>
  );
}
