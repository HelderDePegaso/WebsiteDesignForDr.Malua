'use client';

import React from 'react';
import { useAuth } from '@/hooks/useAuth';
import { ShieldCheck, Users, Calendar, Bell, Settings, LogOut, Activity, FileText } from 'lucide-react';

export default function AdminDashboardPage() {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gradient-to-b from-[var(--background)] to-[var(--secondary)]/10 px-6 py-10">
      <div className="max-w-6xl mx-auto space-y-8">
        
        {/* Header Banner */}
        <div className="bg-[var(--background)] border border-[var(--border)] rounded-2xl p-8 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--primary)]/10 text-[var(--primary)] text-xs font-semibold uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4" />
              <span>Painel Administrativo</span>
            </div>
            <h1 className="text-3xl font-serif font-bold text-[var(--foreground)] tracking-tight">
              Bem-vindo, {user?.fullName || 'Administrador'}!
            </h1>
            <p className="text-sm text-[var(--muted-foreground)]">
              Sessão autenticada como <span className="font-mono text-xs font-medium text-[var(--foreground)]">{user?.email}</span>
            </p>
          </div>

          <button
            onClick={logout}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-red-500/10 hover:bg-red-500/20 text-red-600 dark:text-red-400 rounded-xl text-sm font-medium transition-colors border border-red-500/20 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Terminar Sessão</span>
          </button>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="bg-[var(--background)] border border-[var(--border)] rounded-xl p-5 shadow-sm space-y-2">
            <div className="flex items-center justify-between text-[var(--muted-foreground)]">
              <span className="text-xs font-medium uppercase tracking-wider">Pacientes</span>
              <Users className="w-5 h-5 text-[var(--primary)]" />
            </div>
            <div className="text-2xl font-bold text-[var(--foreground)]">--</div>
            <p className="text-xs text-[var(--muted-foreground)]">Pacientes registados na clínica</p>
          </div>

          <div className="bg-[var(--background)] border border-[var(--border)] rounded-xl p-5 shadow-sm space-y-2">
            <div className="flex items-center justify-between text-[var(--muted-foreground)]">
              <span className="text-xs font-medium uppercase tracking-wider">Consultas Abertas</span>
              <Activity className="w-5 h-5 text-emerald-500" />
            </div>
            <div className="text-2xl font-bold text-[var(--foreground)]">--</div>
            <p className="text-xs text-[var(--muted-foreground)]">Processos clínicos ativos</p>
          </div>

          <div className="bg-[var(--background)] border border-[var(--border)] rounded-xl p-5 shadow-sm space-y-2">
            <div className="flex items-center justify-between text-[var(--muted-foreground)]">
              <span className="text-xs font-medium uppercase tracking-wider">Sessões Agendadas</span>
              <Calendar className="w-5 h-5 text-amber-500" />
            </div>
            <div className="text-2xl font-bold text-[var(--foreground)]">--</div>
            <p className="text-xs text-[var(--muted-foreground)]">Agendamentos pendentes</p>
          </div>

          <div className="bg-[var(--background)] border border-[var(--border)] rounded-xl p-5 shadow-sm space-y-2">
            <div className="flex items-center justify-between text-[var(--muted-foreground)]">
              <span className="text-xs font-medium uppercase tracking-wider">Notificações</span>
              <Bell className="w-5 h-5 text-indigo-500" />
            </div>
            <div className="text-2xl font-bold text-[var(--foreground)]">--</div>
            <p className="text-xs text-[var(--muted-foreground)]">Alertas de sistema</p>
          </div>
        </div>

        {/* Quick Actions / Modules */}
        <div className="bg-[var(--background)] border border-[var(--border)] rounded-2xl p-6 shadow-sm space-y-4">
          <h2 className="text-lg font-serif font-semibold text-[var(--foreground)]">
            Módulos do Sistema
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl border border-[var(--border)] bg-[var(--secondary)]/10 hover:bg-[var(--secondary)]/20 transition-all cursor-pointer space-y-2">
              <div className="w-9 h-9 rounded-lg bg-[var(--primary)]/10 text-[var(--primary)] flex items-center justify-center">
                <Users className="w-5 h-5" />
              </div>
              <h3 className="font-semibold text-sm text-[var(--foreground)]">Gestão de Pacientes</h3>
              <p className="text-xs text-[var(--muted-foreground)]">Visualizar, pesquisar e gerir a ficha de pacientes.</p>
            </div>

            <div className="p-4 rounded-xl border border-[var(--border)] bg-[var(--secondary)]/10 hover:bg-[var(--secondary)]/20 transition-all cursor-pointer space-y-2">
              <div className="w-9 h-9 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
                <FileText className="w-5 h-5" />
              </div>
              <h3 className="font-semibold text-sm text-[var(--foreground)]">Fichas Clínicas (Encounters)</h3>
              <p className="text-xs text-[var(--muted-foreground)]">Acompanhamento e evolução das notas de sessão.</p>
            </div>

            <div className="p-4 rounded-xl border border-[var(--border)] bg-[var(--secondary)]/10 hover:bg-[var(--secondary)]/20 transition-all cursor-pointer space-y-2">
              <div className="w-9 h-9 rounded-lg bg-indigo-500/10 text-indigo-600 flex items-center justify-center">
                <Settings className="w-5 h-5" />
              </div>
              <h3 className="font-semibold text-sm text-[var(--foreground)]">Configurações Clínicas</h3>
              <p className="text-xs text-[var(--muted-foreground)]">Ajustar horários de atendimento e preferências do sistema.</p>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
