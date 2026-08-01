'use client';

import React from 'react';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import {
  Calendar,
  Users,
  Layers,
  Video,
  Clock,
  ArrowRight,
  TrendingUp,
  Activity,
  Plus,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

export default function AdminDashboardPage() {
  const { user } = useAuth();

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
            Painel de gestão clínica. Acompanhe a agenda do dia, próximas sessões de terapia e a evolução dos seus pacientes.
          </p>
        </div>

        {/* Quick Action Badges */}
        <div className="relative z-10 mt-6 flex flex-wrap gap-3">
          <Link
            href="/admin/agenda"
            className="inline-flex items-center gap-2 px-4 py-2 bg-white text-[#1B4332] font-semibold text-xs rounded-xl shadow-md hover:bg-emerald-50 transition-all"
          >
            <Calendar className="w-4 h-4 text-[#1B4332]" />
            <span>Ver Agenda Hoje</span>
          </Link>
          <Link
            href="/admin/sessoes"
            className="inline-flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 text-white font-medium text-xs rounded-xl border border-white/20 transition-all"
          >
            <Layers className="w-4 h-4" />
            <span>Kanban de Sessões</span>
          </Link>
        </div>

        {/* Decorative Background Pattern */}
        <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-white/5 rounded-full blur-2xl pointer-events-none" />
      </div>

      {/* Primary Clinical KPI Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        
        {/* KPI 1: Sessões Hoje */}
        <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
              Sessões Hoje
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
              <Calendar className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-3xl font-bold text-[var(--foreground)] font-serif">4</span>
            <span className="text-xs font-medium text-emerald-600 flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5" /> 2 Online
            </span>
          </div>
          <p className="text-xs text-[var(--muted-foreground)]">Próxima às 10:00h</p>
        </div>

        {/* KPI 2: Pacientes Ativos */}
        <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
              Pacientes em Acompanhamento
            </span>
            <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-600 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-3xl font-bold text-[var(--foreground)] font-serif">28</span>
            <span className="text-xs text-[var(--muted-foreground)]">Activos</span>
          </div>
          <p className="text-xs text-[var(--muted-foreground)]">+3 novos este mês</p>
        </div>

        {/* KPI 3: Sessões Pendentes (Solicitadas) */}
        <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
              Solicitadas
            </span>
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-3xl font-bold text-[var(--foreground)] font-serif">2</span>
            <span className="text-xs text-amber-600 font-medium">Aguardam Confirmação</span>
          </div>
          <p className="text-xs text-[var(--muted-foreground)]">Requer validação na agenda</p>
        </div>

        {/* KPI 4: Atendimento Online */}
        <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
              Atendimento Online
            </span>
            <div className="w-9 h-9 rounded-xl bg-indigo-500/10 text-indigo-600 flex items-center justify-center">
              <Video className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-3xl font-bold text-[var(--foreground)] font-serif">14</span>
            <span className="text-xs text-indigo-600 font-medium">Este mês</span>
          </div>
          <p className="text-xs text-[var(--muted-foreground)]">Sala Zoom/WebRTC pronta</p>
        </div>

      </div>

      {/* Operational Sections Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Próximas Sessões de Hoje */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-serif font-bold text-[var(--foreground)] flex items-center gap-2">
              <Activity className="w-5 h-5 text-[var(--primary)]" />
              <span>Agenda de Hoje</span>
            </h2>
            <Link
              href="/admin/sessoes"
              className="text-xs font-semibold text-[var(--primary)] hover:underline flex items-center gap-1"
            >
              <span>Ver Kanban de Sessões</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-3">
            {[
              { time: '10:00 - 11:00', patient: 'Ana Sofia Martins', type: 'Presencial · Consultório Lisboa', status: 'Confirmada', statusBg: 'bg-emerald-500/10 text-emerald-700' },
              { time: '11:30 - 12:30', patient: 'Pedro Miguel Santos', type: 'Online · Vídeoconsulta', status: 'Em andamento', statusBg: 'bg-blue-500/10 text-blue-700' },
              { time: '15:00 - 16:00', patient: 'Mariana Duarte', type: 'Presencial · Consultório Lisboa', status: 'Confirmada', statusBg: 'bg-emerald-500/10 text-emerald-700' },
              { time: '17:00 - 18:00', patient: 'João Carlos Ramos', type: 'Online · Vídeoconsulta', status: 'Solicitada', statusBg: 'bg-amber-500/10 text-amber-700' },
            ].map((s, idx) => (
              <div
                key={idx}
                className="bg-[var(--card)] border border-[var(--border)] rounded-xl p-4 flex items-center justify-between gap-4 shadow-xs hover:border-[var(--primary)]/40 transition-colors"
              >
                <div className="flex items-center gap-4">
                  <div className="text-xs font-mono font-bold text-[var(--primary)] px-2.5 py-1 bg-[var(--primary)]/10 rounded-lg shrink-0">
                    {s.time}
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-[var(--foreground)]">{s.patient}</h3>
                    <p className="text-xs text-[var(--muted-foreground)]">{s.type}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${s.statusBg}`}>
                    {s.status}
                  </span>
                  {s.type.includes('Online') && (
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
        </div>

        {/* Right Column: Atalhos e Tarefas Clínicas */}
        <div className="space-y-6">
          
          {/* Quick Access Card */}
          <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-5 shadow-xs space-y-4">
            <h3 className="text-sm font-serif font-bold text-[var(--foreground)] uppercase tracking-wider text-[var(--muted-foreground)]">
              Acesso Rápido
            </h3>

            <div className="space-y-2">
              <Link
                href="/admin/pacientes"
                className="flex items-center justify-between p-3 rounded-xl bg-[var(--secondary)]/30 hover:bg-[var(--secondary)]/60 text-sm font-medium text-[var(--foreground)] transition-colors group"
              >
                <div className="flex items-center gap-2.5">
                  <Users className="w-4 h-4 text-[var(--primary)]" />
                  <span>Lista de Pacientes</span>
                </div>
                <ArrowRight className="w-4 h-4 text-[var(--muted-foreground)] group-hover:translate-x-1 transition-transform" />
              </Link>

              <Link
                href="/admin/atendimento-online"
                className="flex items-center justify-between p-3 rounded-xl bg-[var(--secondary)]/30 hover:bg-[var(--secondary)]/60 text-sm font-medium text-[var(--foreground)] transition-colors group"
              >
                <div className="flex items-center gap-2.5">
                  <Video className="w-4 h-4 text-indigo-600" />
                  <span>Sala Virtual Online</span>
                </div>
                <ArrowRight className="w-4 h-4 text-[var(--muted-foreground)] group-hover:translate-x-1 transition-transform" />
              </Link>

              <Link
                href="/admin/conteudo/artigos"
                className="flex items-center justify-between p-3 rounded-xl bg-[var(--secondary)]/30 hover:bg-[var(--secondary)]/60 text-sm font-medium text-[var(--foreground)] transition-colors group"
              >
                <div className="flex items-center gap-2.5">
                  <Plus className="w-4 h-4 text-emerald-600" />
                  <span>Publicar Novo Artigo</span>
                </div>
                <ArrowRight className="w-4 h-4 text-[var(--muted-foreground)] group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
          </div>

          {/* Clinical Notifications */}
          <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-5 shadow-xs space-y-3">
            <h3 className="text-sm font-serif font-bold text-[var(--foreground)] uppercase tracking-wider text-[var(--muted-foreground)]">
              Alertas Clínicos
            </h3>

            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-900 dark:text-amber-300 flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                <div>
                  <p className="font-semibold">2 Pedidos de Agendamento</p>
                  <p className="text-[11px] opacity-80 mt-0.5">Aguardam aprovação na aba de Sessões Solicitadas.</p>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-900 dark:text-emerald-300 flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                <div>
                  <p className="font-semibold">Notas de Sessão Atualizadas</p>
                  <p className="text-[11px] opacity-80 mt-0.5">Todas as fichas de ontem foram finalizadas.</p>
                </div>
              </div>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
