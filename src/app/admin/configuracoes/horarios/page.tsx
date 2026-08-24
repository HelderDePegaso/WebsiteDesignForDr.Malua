'use client';

import React, { useState } from 'react';
import {
  Clock, Plus, Trash2, CheckCircle2, XCircle, AlertCircle,
  Loader2, RefreshCw, Inbox, Video, MapPin
} from 'lucide-react';
import { useFetch, useMutation } from '@/hooks/useFetch';

interface WeeklyRule {
  id: string;
  weekday: number; // 0=Sun, 1=Mon, ..., 6=Sat
  startTime: string;
  endTime: string;
  modality: 'ONLINE' | 'PRESENTIAL' | 'BOTH';
  isActive: boolean;
}

const WEEKDAYS = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
];

export default function HorariosPage() {
  const { data: rules, loading, error, refetch } = useFetch<WeeklyRule[]>('/api/admin/configuracoes/horarios');
  const { mutate: sendMutation, loading: mutationLoading } = useMutation<unknown, { success: boolean; message?: string }>();

  const [weekday, setWeekday] = useState('1'); // Monday
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('18:00');
  const [modality, setModality] = useState<'BOTH' | 'PRESENTIAL' | 'ONLINE'>('BOTH');

  const [validationError, setValidationError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const handleAddRule = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (!startTime || !endTime) {
      setValidationError('Por favor insira a hora de início e de fim.');
      return;
    }

    const result = await sendMutation('/api/admin/configuracoes/horarios', 'POST', {
      weekday: parseInt(weekday, 10),
      startTime,
      endTime,
      modality,
      isActive: true,
    });

    if (result) {
      setSuccessMsg('Horário semanal adicionado com sucesso!');
      refetch();
      setTimeout(() => setSuccessMsg(null), 3000);
    } else {
      setValidationError('Erro ao guardar horário. Tente novamente.');
    }
  };

  const toggleRuleActive = async (rule: WeeklyRule) => {
    const result = await sendMutation(`/api/admin/configuracoes/horarios/${rule.id}`, 'PATCH', {
      isActive: !rule.isActive,
    });
    if (result) refetch();
  };

  const handleDelete = async (id: string) => {
    const result = await sendMutation(`/api/admin/configuracoes/horarios/${id}`, 'DELETE');
    setDeleteConfirmId(null);
    if (result) {
      setSuccessMsg('Horário eliminado com sucesso.');
      refetch();
      setTimeout(() => setSuccessMsg(null), 3000);
    }
  };

  const modalityBadge = (m: string) => {
    if (m === 'ONLINE') return <span className="flex items-center gap-1 text-[10px] text-indigo-600 font-bold bg-indigo-500/10 px-2 py-0.5 rounded"><Video className="w-3 h-3" /> Online</span>;
    if (m === 'PRESENTIAL') return <span className="flex items-center gap-1 text-[10px] text-emerald-600 font-bold bg-emerald-500/10 px-2 py-0.5 rounded"><MapPin className="w-3 h-3" /> Presencial</span>;
    return <span className="flex items-center gap-1 text-[10px] text-purple-600 font-bold bg-purple-500/10 px-2 py-0.5 rounded">Presencial &amp; Online</span>;
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 shadow-xs flex items-center justify-between">
        <div>
          <h1 className="text-xl font-serif font-bold text-[var(--foreground)] flex items-center gap-2">
            <Clock className="w-5 h-5 text-[var(--primary)]" />
            <span>Horários de Atendimento Semanal</span>
          </h1>
          <p className="text-xs text-[var(--muted-foreground)] mt-1">
            Definição dos blocos de horário recorrentes para consultas presenciais e online por dia da semana.
          </p>
        </div>
      </div>

      {/* Success Alert */}
      {successMsg && (
        <div className="flex items-center gap-2.5 p-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 rounded-xl text-xs font-semibold animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Add Slot Form */}
      <form onSubmit={handleAddRule} className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 shadow-xs space-y-4">
        <h2 className="text-sm font-serif font-bold text-[var(--foreground)] flex items-center gap-2">
          <Plus className="w-4 h-4 text-[var(--primary)]" />
          <span>Adicionar Novo Bloco de Atendimento</span>
        </h2>

        {validationError && (
          <div className="flex items-center gap-2 p-3 bg-red-500/10 border border-red-500/20 text-red-700 text-xs font-semibold rounded-xl">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{validationError}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)] mb-1">Dia da Semana</label>
            <select
              value={weekday}
              onChange={(e) => setWeekday(e.target.value)}
              className="w-full px-3 py-2.5 bg-[var(--background)] border border-[var(--border)] rounded-xl text-xs text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/40"
            >
              {WEEKDAYS.map((day, idx) => (
                <option key={idx} value={idx}>{day}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)] mb-1">Hora Início</label>
            <input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full px-3 py-2.5 bg-[var(--background)] border border-[var(--border)] rounded-xl text-xs text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/40 font-mono"
              required
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)] mb-1">Hora Fim</label>
            <input
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="w-full px-3 py-2.5 bg-[var(--background)] border border-[var(--border)] rounded-xl text-xs text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/40 font-mono"
              required
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)] mb-1">Modalidade</label>
            <select
              value={modality}
              onChange={(e) => setModality(e.target.value as 'BOTH' | 'PRESENTIAL' | 'ONLINE')}
              className="w-full px-3 py-2.5 bg-[var(--background)] border border-[var(--border)] rounded-xl text-xs text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/40"
            >
              <option value="BOTH">Presencial &amp; Online</option>
              <option value="PRESENTIAL">Presencial</option>
              <option value="ONLINE">Online</option>
            </select>
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={mutationLoading}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[var(--primary)] text-white text-xs font-semibold rounded-xl hover:opacity-90 transition-opacity disabled:opacity-50 cursor-pointer"
          >
            {mutationLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
            <span>Adicionar Horário</span>
          </button>
        </div>
      </form>

      {/* Error state */}
      {error && (
        <div className="flex items-center justify-between gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-700 text-xs font-semibold">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4" />
            <span>Erro ao carregar horários: {error}</span>
          </div>
          <button onClick={refetch} className="underline cursor-pointer flex items-center gap-1">
            <RefreshCw className="w-3 h-3" /> Tentar novamente
          </button>
        </div>
      )}

      {/* Loading Skeletons */}
      {loading && (
        <div className="space-y-3 animate-pulse">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-16 rounded-xl bg-[var(--card)] border border-[var(--border)]" />
          ))}
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && rules && rules.length === 0 && (
        <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-10 text-center space-y-2">
          <Inbox className="w-8 h-8 text-[var(--muted-foreground)] mx-auto opacity-50" />
          <h3 className="text-sm font-serif font-bold text-[var(--foreground)]">Sem Horários de Atendimento Configurados</h3>
          <p className="text-xs text-[var(--muted-foreground)]">Adicione os blocos de horário semanais em que o Dr. Malua atende consultas.</p>
        </div>
      )}

      {/* Grouped Weekly Hours List */}
      {!loading && !error && rules && rules.length > 0 && (
        <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 shadow-xs space-y-6">
          <h2 className="text-sm font-serif font-bold text-[var(--foreground)]">Grade Semanal Configurada ({rules.length} blocos)</h2>

          {WEEKDAYS.map((dayName, dayIndex) => {
            const dayRules = rules.filter((r) => r.weekday === dayIndex);
            if (dayRules.length === 0) return null;

            return (
              <div key={dayIndex} className="space-y-2">
                <div className="text-xs font-bold text-[var(--primary)] uppercase tracking-wider font-serif border-b border-[var(--border)] pb-1">
                  {dayName}
                </div>

                <div className="space-y-2">
                  {dayRules.map((rule) => (
                    <div
                      key={rule.id}
                      className={`flex flex-col sm:flex-row items-start sm:items-center justify-between p-3.5 rounded-xl border transition-all gap-3 ${
                        rule.isActive
                          ? 'bg-[var(--background)] border-[var(--border)]'
                          : 'bg-zinc-500/5 border-zinc-300 dark:border-zinc-800 opacity-60'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="font-mono font-bold text-xs text-[var(--foreground)] bg-[var(--card)] px-3 py-1 rounded-lg border border-[var(--border)]">
                          {rule.startTime} — {rule.endTime}
                        </span>
                        {modalityBadge(rule.modality)}
                      </div>

                      <div className="flex items-center gap-3 self-end sm:self-auto">
                        <button
                          onClick={() => toggleRuleActive(rule)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                            rule.isActive
                              ? 'bg-emerald-500/10 text-emerald-700 border-emerald-500/20'
                              : 'bg-zinc-500/10 text-zinc-600 border-zinc-500/20'
                          }`}
                        >
                          {rule.isActive ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> : <XCircle className="w-3.5 h-3.5 text-zinc-400" />}
                          <span>{rule.isActive ? 'Ativo' : 'Inativo'}</span>
                        </button>

                        {deleteConfirmId === rule.id ? (
                          <div className="flex items-center gap-1">
                            <button onClick={() => handleDelete(rule.id)} className="px-2.5 py-1 bg-red-600 text-white text-xs font-bold rounded-lg cursor-pointer">
                              Sim
                            </button>
                            <button onClick={() => setDeleteConfirmId(null)} className="px-2 py-1 border text-xs rounded-lg cursor-pointer">
                              Não
                            </button>
                          </div>
                        ) : (
                          <button onClick={() => setDeleteConfirmId(rule.id)} className="p-1.5 rounded-lg bg-red-500/5 hover:bg-red-500/10 text-red-600 border border-red-500/20 cursor-pointer">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
