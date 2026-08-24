'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Sliders, Save, CheckCircle2, AlertCircle, Loader2, RefreshCw, Clock, Globe, Coins
} from 'lucide-react';
import { useMutation } from '@/hooks/useFetch';

interface PreferencesData {
  timezone: string;
  defaultSessionDurationMin: number;
  minSessionGapMin: number;
  currency: string;
  autoConfirmBookings: boolean;
}

export default function PreferenciasPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { mutate, loading: saving } = useMutation<unknown, { success: boolean; message?: string }>();

  const [form, setForm] = useState<PreferencesData>({
    timezone: 'Africa/Luanda',
    defaultSessionDurationMin: 50,
    minSessionGapMin: 10,
    currency: 'Kz',
    autoConfirmBookings: false,
  });

  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  const fetchPreferences = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/configuracoes/preferencias');
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || `Erro ${res.status}`);
      if (json.data) {
        setForm({
          timezone: json.data.timezone || 'Africa/Luanda',
          defaultSessionDurationMin: json.data.defaultSessionDurationMin ?? 50,
          minSessionGapMin: json.data.minSessionGapMin ?? 10,
          currency: json.data.currency || 'Kz',
          autoConfirmBookings: !!json.data.autoConfirmBookings,
        });
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar preferências');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPreferences();
  }, [fetchPreferences]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    const result = await mutate('/api/admin/configuracoes/preferencias', 'PATCH', form);
    if (result && result.success) {
      setSuccessMsg('Preferências clínicas salvas com sucesso na base de dados!');
      setTimeout(() => setSuccessMsg(null), 3000);
    } else {
      setValidationError('Erro ao salvar preferências. Tente novamente.');
    }
  };

  const inputClass = "w-full px-3.5 py-2.5 bg-[var(--background)] border border-[var(--border)] rounded-xl text-xs text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/40 transition-all";
  const labelClass = "block text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)] mb-1.5";

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 shadow-xs">
        <h1 className="text-xl font-serif font-bold text-[var(--foreground)] flex items-center gap-2">
          <Sliders className="w-5 h-5 text-[var(--primary)]" />
          <span>Preferências do Sistema Clínico</span>
        </h1>
        <p className="text-xs text-[var(--muted-foreground)] mt-1">
          Ajustes de fuso horário, duração padrão de consultas, intervalos e moeda da plataforma do Dr. Malua.
        </p>
      </div>

      {/* Success Banner */}
      {successMsg && (
        <div className="flex items-center gap-2.5 p-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 rounded-xl text-xs font-semibold animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Error state */}
      {error && (
        <div className="flex items-center justify-between gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-700 text-xs font-semibold">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4" />
            <span>Erro ao carregar preferências: {error}</span>
          </div>
          <button onClick={fetchPreferences} className="underline cursor-pointer flex items-center gap-1">
            <RefreshCw className="w-3 h-3" /> Tentar novamente
          </button>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && (
        <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-8 space-y-6 animate-pulse">
          <div className="h-4 w-40 bg-[var(--border)] rounded" />
          <div className="grid grid-cols-2 gap-4">
            <div className="h-10 bg-[var(--border)] rounded-xl" />
            <div className="h-10 bg-[var(--border)] rounded-xl" />
          </div>
          <div className="h-10 bg-[var(--border)] rounded-xl" />
        </div>
      )}

      {/* Form */}
      {!loading && !error && (
        <form onSubmit={handleSubmit} className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 shadow-xs space-y-6">
          {validationError && (
            <div className="flex items-center gap-2 p-3 bg-red-500/10 border border-red-500/20 text-red-700 text-xs font-semibold rounded-xl">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{validationError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className={labelClass}>Fuso Horário Clínico</label>
              <div className="relative">
                <Globe className="w-4 h-4 absolute left-3 top-3 text-[var(--muted-foreground)]" />
                <select
                  value={form.timezone}
                  onChange={(e) => setForm({ ...form, timezone: e.target.value })}
                  className={`${inputClass} pl-9`}
                >
                  <option value="Africa/Luanda">Africa/Luanda (WAT, GMT+1)</option>
                  <option value="Europe/Lisbon">Europe/Lisbon (WET/WEST, GMT+0/+1)</option>
                  <option value="UTC">UTC (Universal Coordinated Time)</option>
                </select>
              </div>
            </div>

            <div>
              <label className={labelClass}>Moeda Exibida na Tabela de Preços</label>
              <div className="relative">
                <Coins className="w-4 h-4 absolute left-3 top-3 text-[var(--muted-foreground)]" />
                <input
                  type="text"
                  value={form.currency}
                  onChange={(e) => setForm({ ...form, currency: e.target.value })}
                  placeholder="Kz"
                  className={`${inputClass} pl-9 font-mono font-bold`}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className={labelClass}>Duração Padrão da Consulta (minutos)</label>
              <div className="relative">
                <Clock className="w-4 h-4 absolute left-3 top-3 text-[var(--muted-foreground)]" />
                <input
                  type="number"
                  value={form.defaultSessionDurationMin}
                  onChange={(e) => setForm({ ...form, defaultSessionDurationMin: parseInt(e.target.value, 10) || 50 })}
                  className={`${inputClass} pl-9 font-mono`}
                />
              </div>
            </div>

            <div>
              <label className={labelClass}>Intervalo Mínimo entre Sessões (minutos)</label>
              <div className="relative">
                <Clock className="w-4 h-4 absolute left-3 top-3 text-[var(--muted-foreground)]" />
                <input
                  type="number"
                  value={form.minSessionGapMin}
                  onChange={(e) => setForm({ ...form, minSessionGapMin: parseInt(e.target.value, 10) || 10 })}
                  className={`${inputClass} pl-9 font-mono`}
                />
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-[var(--border)] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="autoConfirm"
                checked={form.autoConfirmBookings}
                onChange={(e) => setForm({ ...form, autoConfirmBookings: e.target.checked })}
                className="rounded border-[var(--border)] text-[var(--primary)] focus:ring-[var(--primary)] cursor-pointer"
              />
              <label htmlFor="autoConfirm" className="text-xs font-semibold text-[var(--foreground)] select-none cursor-pointer">
                Confirmar automaticamente novas solicitações de agendamento online
              </label>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-[var(--primary)] text-white text-xs font-semibold rounded-xl hover:opacity-90 transition-opacity disabled:opacity-50 shadow-md cursor-pointer shrink-0"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>Guardar Preferências</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
