'use client';

import React, { useState } from 'react';
import {
  CalendarCheck, Plus, Trash2, CheckCircle2, AlertCircle,
  Loader2, RefreshCw, Inbox, Calendar, ShieldAlert
} from 'lucide-react';
import { useFetch, useMutation } from '@/hooks/useFetch';

interface AvailabilityException {
  id: string;
  startAt: string;
  endAt: string;
  reason: string | null;
  blockType: string;
  createdAt: string;
}

export default function DisponibilidadePage() {
  const { data: exceptions, loading, error, refetch } = useFetch<AvailabilityException[]>('/api/admin/configuracoes/disponibilidade');
  const { mutate: sendMutation, loading: mutationLoading } = useMutation<unknown, { success: boolean; message?: string }>();

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');
  const [blockType, setBlockType] = useState('UNAVAILABLE');

  const [validationError, setValidationError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const handleAddBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (!startDate || !endDate) {
      setValidationError('Por favor selecione a data inicial e final do bloqueio.');
      return;
    }

    if (new Date(startDate) > new Date(endDate)) {
      setValidationError('A data de início não pode ser posterior à data de fim.');
      return;
    }

    const result = await sendMutation('/api/admin/configuracoes/disponibilidade', 'POST', {
      startAt: new Date(`${startDate}T00:00:00`).toISOString(),
      endAt: new Date(`${endDate}T23:59:59`).toISOString(),
      reason: reason || undefined,
      blockType,
    });

    if (result) {
      setSuccessMsg('Bloqueio de agenda adicionado com sucesso!');
      setStartDate('');
      setEndDate('');
      setReason('');
      refetch();
      setTimeout(() => setSuccessMsg(null), 3000);
    } else {
      setValidationError('Erro ao adicionar bloqueio. Tente novamente.');
    }
  };

  const handleDelete = async (id: string) => {
    const result = await sendMutation(`/api/admin/configuracoes/disponibilidade/${id}`, 'DELETE');
    setDeleteConfirmId(null);
    if (result) {
      setSuccessMsg('Bloqueio eliminado com sucesso.');
      refetch();
      setTimeout(() => setSuccessMsg(null), 3000);
    }
  };

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleDateString('pt-PT', { day: '2-digit', month: 'short', year: 'numeric' });
    } catch {
      return 'N/A';
    }
  };

  const blockTypeLabels: Record<string, string> = {
    VACATION: 'Férias',
    MEETING: 'Reunião / Formação',
    UNAVAILABLE: 'Indisponível',
    OTHER: 'Outro',
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 shadow-xs flex items-center justify-between">
        <div>
          <h1 className="text-xl font-serif font-bold text-[var(--foreground)] flex items-center gap-2">
            <CalendarCheck className="w-5 h-5 text-[var(--primary)]" />
            <span>Gestão de Disponibilidade &amp; Férias</span>
          </h1>
          <p className="text-xs text-[var(--muted-foreground)] mt-1">
            Configuração de bloqueio de datas, períodos de férias e exceções na agenda do Dr. Malua.
          </p>
        </div>
      </div>

      {/* Success alert */}
      {successMsg && (
        <div className="flex items-center gap-2.5 p-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 rounded-xl text-xs font-semibold animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Add Block Form */}
      <form onSubmit={handleAddBlock} className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 shadow-xs space-y-4">
        <h2 className="text-sm font-serif font-bold text-[var(--foreground)] flex items-center gap-2">
          <Plus className="w-4 h-4 text-[var(--primary)]" />
          <span>Adicionar Novo Bloqueio de Agenda</span>
        </h2>

        {validationError && (
          <div className="flex items-center gap-2 p-3 bg-red-500/10 border border-red-500/20 text-red-700 text-xs font-semibold rounded-xl">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{validationError}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)] mb-1">Data Inicial</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-4 py-2.5 bg-[var(--background)] border border-[var(--border)] rounded-xl text-xs text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/40"
              required
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)] mb-1">Data Final</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-4 py-2.5 bg-[var(--background)] border border-[var(--border)] rounded-xl text-xs text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/40"
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)] mb-1">Motivo / Descrição</label>
            <input
              type="text"
              placeholder="ex: Férias de Verão / Formação Externa"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full px-4 py-2.5 bg-[var(--background)] border border-[var(--border)] rounded-xl text-xs text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/40"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)] mb-1">Tipo de Bloqueio</label>
            <select
              value={blockType}
              onChange={(e) => setBlockType(e.target.value)}
              className="w-full px-4 py-2.5 bg-[var(--background)] border border-[var(--border)] rounded-xl text-xs text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/40"
            >
              <option value="UNAVAILABLE">Indisponível (Geral)</option>
              <option value="VACATION">Férias</option>
              <option value="MEETING">Reunião / Formação</option>
              <option value="OTHER">Outro</option>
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
            <span>Guardar Bloqueio</span>
          </button>
        </div>
      </form>

      {/* Error state */}
      {error && (
        <div className="flex items-center justify-between gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-700 text-xs font-semibold">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4" />
            <span>Erro ao carregar bloqueios: {error}</span>
          </div>
          <button onClick={refetch} className="underline cursor-pointer flex items-center gap-1">
            <RefreshCw className="w-3 h-3" /> Tentar novamente
          </button>
        </div>
      )}

      {/* Loading Skeletons */}
      {loading && (
        <div className="space-y-3 animate-pulse">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-16 rounded-xl bg-[var(--card)] border border-[var(--border)]" />
          ))}
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && exceptions && exceptions.length === 0 && (
        <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-10 text-center space-y-2">
          <Inbox className="w-8 h-8 text-[var(--muted-foreground)] mx-auto opacity-50" />
          <h3 className="text-sm font-serif font-bold text-[var(--foreground)]">Sem Bloqueios de Agenda Registados</h3>
          <p className="text-xs text-[var(--muted-foreground)]">Não existem períodos de férias ou bloqueios ativos na base de dados.</p>
        </div>
      )}

      {/* Blocked Dates List */}
      {!loading && !error && exceptions && exceptions.length > 0 && (
        <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 shadow-xs space-y-3">
          <h2 className="text-sm font-serif font-bold text-[var(--foreground)] mb-4">Períodos de Indisponibilidade Ativos ({exceptions.length})</h2>

          {exceptions.map((ex) => (
            <div key={ex.id} className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 rounded-xl bg-[var(--background)] border border-[var(--border)] gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-[var(--primary)]/10 text-[var(--primary)] text-[10px] font-bold uppercase">
                    {blockTypeLabels[ex.blockType] || ex.blockType}
                  </span>
                  <h3 className="text-xs font-semibold text-[var(--foreground)]">{ex.reason || 'Sem motivo especificado'}</h3>
                </div>
                <div className="flex items-center gap-2 text-xs text-[var(--muted-foreground)] font-mono">
                  <Calendar className="w-3.5 h-3.5 text-[var(--primary)]" />
                  <span>{formatDate(ex.startAt)}</span>
                  <span>até</span>
                  <span>{formatDate(ex.endAt)}</span>
                </div>
              </div>

              <div className="shrink-0 self-end sm:self-auto">
                {deleteConfirmId === ex.id ? (
                  <div className="flex items-center gap-2">
                    <button onClick={() => handleDelete(ex.id)} className="px-3 py-1 bg-red-600 text-white text-xs font-bold rounded-lg cursor-pointer">
                      Eliminar
                    </button>
                    <button onClick={() => setDeleteConfirmId(null)} className="px-2 py-1 border text-xs rounded-lg cursor-pointer">
                      Cancelar
                    </button>
                  </div>
                ) : (
                  <button onClick={() => setDeleteConfirmId(ex.id)} className="p-2 rounded-lg bg-red-500/5 hover:bg-red-500/10 text-red-600 border border-red-500/20 cursor-pointer">
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
