'use client';

import React, { useState } from 'react';
import {
  Sparkles, Plus, Edit3, Trash2, CheckCircle2, XCircle,
  Loader2, AlertCircle, Clock, Tag, SortAsc, Inbox, RefreshCw, X, Users, Calendar
} from 'lucide-react';
import { useFetch, useMutation } from '@/hooks/useFetch';

// ── Types ────────────────────────────────────────────────────────────────────

interface ClinicalArea {
  id: string;
  name: string;
  description: string | null;
  duration: string | null;
  priceKz: number | null;
  tag: string | null;
  displayOrder: number;
  isActive: boolean;
  patientCount?: number;
  sessionCount?: number;
  createdAt: string;
}

interface AreaFormState {
  name: string;
  description: string;
  duration: string;
  priceKz: string;
  tag: string;
  displayOrder: string;
  isActive: boolean;
}

const initialFormState: AreaFormState = {
  name: '',
  description: '',
  duration: '50 min',
  priceKz: '',
  tag: '',
  displayOrder: '0',
  isActive: true,
};

// ── Skeletons ────────────────────────────────────────────────────────────────

function AreaSkeletonGrid() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 h-56 space-y-4">
          <div className="flex justify-between items-start">
            <div className="space-y-2 flex-1">
              <div className="h-4 w-3/4 bg-[var(--border)] rounded" />
              <div className="h-3 w-1/2 bg-[var(--border)] rounded opacity-60" />
            </div>
            <div className="h-6 w-16 bg-[var(--border)] rounded-lg" />
          </div>
          <div className="h-10 w-full bg-[var(--border)] rounded-xl opacity-40" />
          <div className="h-8 w-full bg-[var(--border)] rounded-lg opacity-30 pt-2" />
        </div>
      ))}
    </div>
  );
}

// ── Main Page Component ──────────────────────────────────────────────────────

export default function AreasPage() {
  const { data: areas, loading, error, refetch } = useFetch<ClinicalArea[]>('/api/admin/areas');
  const { mutate: sendMutation, loading: mutationLoading } = useMutation<unknown, { success: boolean; message?: string }>();

  // Modals state
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [selectedAreaId, setSelectedAreaId] = useState<string | null>(null);
  const [form, setForm] = useState<AreaFormState>(initialFormState);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Delete confirm state
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const openCreateModal = () => {
    setForm(initialFormState);
    setModalMode('create');
    setValidationError(null);
    setModalOpen(true);
  };

  const openEditModal = (area: ClinicalArea) => {
    setForm({
      name: area.name,
      description: area.description || '',
      duration: area.duration || '',
      priceKz: area.priceKz !== null && area.priceKz !== undefined ? String(area.priceKz) : '',
      tag: area.tag || '',
      displayOrder: String(area.displayOrder ?? 0),
      isActive: area.isActive,
    });
    setSelectedAreaId(area.id);
    setModalMode('edit');
    setValidationError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (!form.name.trim()) {
      setValidationError('O nome da área de atendimento é obrigatório.');
      return;
    }

    const price = form.priceKz.trim() ? parseFloat(form.priceKz) : null;
    if (price !== null && (isNaN(price) || price < 0)) {
      setValidationError('Por favor insira um preço válido maior ou igual a zero.');
      return;
    }

    const order = parseInt(form.displayOrder, 10);
    if (isNaN(order)) {
      setValidationError('A ordem de exibição deve ser um número inteiro.');
      return;
    }

    const payload = {
      name: form.name,
      description: form.description || undefined,
      duration: form.duration || undefined,
      priceKz: price,
      tag: form.tag || undefined,
      displayOrder: order,
      isActive: form.isActive,
    };

    let result;
    if (modalMode === 'create') {
      result = await sendMutation('/api/admin/areas', 'POST', payload);
    } else {
      result = await sendMutation(`/api/admin/areas/${selectedAreaId}`, 'PATCH', payload);
    }

    if (result) {
      setSuccessMsg(modalMode === 'create' ? 'Área criada com sucesso!' : 'Área atualizada com sucesso!');
      setModalOpen(false);
      refetch();
      setTimeout(() => setSuccessMsg(null), 3000);
    } else {
      setValidationError('Erro ao guardar a área. Tente novamente.');
    }
  };

  const toggleActiveStatus = async (area: ClinicalArea) => {
    const result = await sendMutation(`/api/admin/areas/${area.id}`, 'PATCH', {
      isActive: !area.isActive,
    });
    if (result) {
      refetch();
    }
  };

  const handleDelete = async (id: string) => {
    const result = await sendMutation(`/api/admin/areas/${id}`, 'DELETE');
    setDeleteConfirmId(null);
    if (result) {
      setSuccessMsg('Área eliminada ou desativada com sucesso.');
      refetch();
      setTimeout(() => setSuccessMsg(null), 3000);
    }
  };

  const formatPrice = (price: number | null | undefined): string => {
    if (price === null || price === undefined) return 'Sob consulta';
    return new Intl.NumberFormat('pt-PT').format(price) + ' Kz';
  };

  const inputClass = "w-full px-3 py-2.5 bg-[var(--background)] border border-[var(--border)] rounded-xl text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)]/50 focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/40 focus:border-[var(--primary)] transition-all";
  const labelClass = "block text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)] mb-1.5";

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 shadow-xs">
        <div>
          <h1 className="text-xl font-serif font-bold text-[var(--foreground)] flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[var(--primary)]" />
            <span>Áreas de Atendimento Clínico</span>
          </h1>
          <p className="text-xs text-[var(--muted-foreground)] mt-1">
            Especialidades e áreas de intervenção clínica geridas pela base de dados do consultório.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[var(--primary)] text-white text-xs font-semibold rounded-xl hover:opacity-90 shadow-md transition-all cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Nova Área</span>
        </button>
      </div>

      {/* Success Alert Banner */}
      {successMsg && (
        <div className="flex items-center gap-2.5 p-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 rounded-xl text-xs font-semibold animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Error State */}
      {error && (
        <div className="flex items-center justify-between gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-700 text-sm">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <div>
              <p className="font-semibold">Erro ao carregar áreas de atendimento</p>
              <p className="text-xs opacity-80">{error}</p>
            </div>
          </div>
          <button
            onClick={refetch}
            className="inline-flex items-center gap-1 text-xs font-semibold underline hover:opacity-80"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Tentar novamente
          </button>
        </div>
      )}

      {/* Loading Skeletons */}
      {loading && <AreaSkeletonGrid />}

      {/* Empty State */}
      {!loading && !error && areas && areas.length === 0 && (
        <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-12 text-center flex flex-col items-center justify-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-[var(--primary)]/10 text-[var(--primary)] flex items-center justify-center">
            <Inbox className="w-7 h-7" />
          </div>
          <div className="max-w-md space-y-1">
            <h3 className="text-base font-serif font-bold text-[var(--foreground)]">Nenhuma Área de Atendimento Encontrada</h3>
            <p className="text-xs text-[var(--muted-foreground)] leading-relaxed">
              Não existe nenhuma especialidade ou área cadastrada na base de dados. Clique abaixo para registar a primeira área.
            </p>
          </div>
          <button
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[var(--primary)] text-white text-xs font-semibold rounded-xl hover:opacity-90 transition-opacity cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Adicionar Primeira Área</span>
          </button>
        </div>
      )}

      {/* Areas Grid */}
      {!loading && !error && areas && areas.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-fadeIn">
          {areas.map((area) => (
            <div
              key={area.id}
              className={`bg-[var(--card)] border ${
                area.isActive ? 'border-[var(--border)]' : 'border-zinc-300 dark:border-zinc-800 opacity-65'
              } rounded-2xl p-6 shadow-xs hover:border-[var(--primary)]/50 transition-all flex flex-col justify-between space-y-4 group`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-serif font-bold text-[var(--foreground)] group-hover:text-[var(--primary)] transition-colors leading-snug">
                      {area.name}
                    </h3>
                    <span className="text-[9px] font-mono text-[var(--muted-foreground)] tracking-wider">
                      ORDEM: {area.displayOrder ?? 0}
                    </span>
                  </div>

                  {area.tag ? (
                    <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-500/10 text-amber-700 shrink-0">
                      {area.tag}
                    </span>
                  ) : (
                    <span className="text-[9px] font-mono text-[var(--muted-foreground)]/50">N/A</span>
                  )}
                </div>

                {area.description ? (
                  <p className="text-xs text-[var(--muted-foreground)] leading-relaxed line-clamp-2">
                    {area.description}
                  </p>
                ) : (
                  <p className="text-xs text-[var(--muted-foreground)]/50 italic">Sem descrição informada</p>
                )}

                {/* Stats & Details Badges */}
                <div className="flex flex-wrap gap-2 pt-1 text-xs">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--background)] border border-[var(--border)] text-[var(--foreground)] font-semibold text-[11px]">
                    <Users className="w-3.5 h-3.5 text-[var(--primary)]" />
                    {area.patientCount !== undefined ? `${area.patientCount} paciente(s)` : 'N/A'}
                  </span>

                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--background)] border border-[var(--border)] text-[var(--muted-foreground)] text-[11px]">
                    <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                    {area.sessionCount !== undefined ? `${area.sessionCount} consulta(s)` : '0 consultas'}
                  </span>

                  {area.duration && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--background)] border border-[var(--border)] text-[var(--muted-foreground)] text-[11px]">
                      <Clock className="w-3.5 h-3.5 text-emerald-600" />
                      {area.duration}
                    </span>
                  )}

                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--background)] border border-[var(--border)] text-[var(--foreground)] font-mono font-bold text-[11px]">
                    {formatPrice(area.priceKz)}
                  </span>
                </div>
              </div>

              {/* Card Actions Footer */}
              <div className="pt-4 border-t border-[var(--border)] flex items-center justify-between">
                <button
                  onClick={() => toggleActiveStatus(area)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-all border cursor-pointer ${
                    area.isActive
                      ? 'bg-emerald-500/5 text-emerald-700 border-emerald-500/20 hover:bg-emerald-500/10'
                      : 'bg-zinc-500/5 text-zinc-600 border-zinc-500/20 hover:bg-zinc-500/10'
                  }`}
                >
                  {area.isActive ? (
                    <><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Ativa no Site</>
                  ) : (
                    <><XCircle className="w-3.5 h-3.5 text-zinc-400" /> Inativa</>
                  )}
                </button>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => openEditModal(area)}
                    className="p-2 rounded-lg bg-[var(--background)] border border-[var(--border)] hover:bg-[var(--secondary)] text-[var(--foreground)] transition-colors cursor-pointer"
                    title="Editar Área"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>

                  {deleteConfirmId === area.id ? (
                    <div className="flex items-center gap-1.5 animate-fadeIn">
                      <button
                        onClick={() => handleDelete(area.id)}
                        className="px-2.5 py-1.5 rounded-lg bg-red-600 text-white text-[11px] font-bold hover:bg-red-700 transition-colors cursor-pointer"
                      >
                        Confirmar
                      </button>
                      <button
                        onClick={() => setDeleteConfirmId(null)}
                        className="p-1.5 rounded-lg border border-[var(--border)] hover:bg-[var(--secondary)] text-xs text-[var(--muted-foreground)] cursor-pointer"
                      >
                        Cancelar
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setDeleteConfirmId(area.id)}
                      className="p-2 rounded-lg bg-red-500/5 border border-red-500/20 hover:bg-red-500/10 text-red-600 transition-colors cursor-pointer"
                      title="Eliminar Área"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Area Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)] shrink-0">
              <div className="flex items-center gap-2.5">
                <Sparkles className="w-4 h-4 text-[var(--primary)]" />
                <h2 className="text-base font-serif font-bold text-[var(--foreground)]">
                  {modalMode === 'create' ? 'Adicionar Nova Área de Atendimento' : 'Editar Área de Atendimento'}
                </h2>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-[var(--secondary)] transition-colors text-[var(--muted-foreground)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Form Content */}
            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
              {validationError && (
                <div className="flex items-center gap-2 p-3 bg-red-500/10 border border-red-500/20 text-red-700 text-xs font-semibold rounded-xl">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{validationError}</span>
                </div>
              )}

              <div>
                <label className={labelClass}>Nome da Área / Especialidade <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="ex: Perturbações de Ansiedade & Stress"
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label className={labelClass}>Descrição Clínica</label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Descreva o tipo de intervenção ou foca clínico..."
                  className="w-full px-3 py-2 bg-[var(--background)] border border-[var(--border)] rounded-xl text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)]/50 focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/40 focus:border-[var(--primary)] transition-all"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Duração Recomendada</label>
                  <div className="relative">
                    <Clock className="w-4 h-4 absolute left-3 top-3.5 text-[var(--muted-foreground)]" />
                    <input
                      type="text"
                      value={form.duration}
                      onChange={(e) => setForm({ ...form, duration: e.target.value })}
                      placeholder="50 min"
                      className={`${inputClass} pl-9`}
                    />
                  </div>
                </div>

                <div>
                  <label className={labelClass}>Preço Base em Kwanzas (Kz)</label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-xs text-[var(--muted-foreground)] font-mono font-bold">Kz</span>
                    <input
                      type="number"
                      value={form.priceKz}
                      onChange={(e) => setForm({ ...form, priceKz: e.target.value })}
                      placeholder="ex: 23000"
                      className={`${inputClass} pl-8`}
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Tag / Destaque Opcional</label>
                  <div className="relative">
                    <Tag className="w-4 h-4 absolute left-3 top-3.5 text-[var(--muted-foreground)]" />
                    <input
                      type="text"
                      value={form.tag}
                      onChange={(e) => setForm({ ...form, tag: e.target.value })}
                      placeholder="ex: ★ Especialidade"
                      className={`${inputClass} pl-9`}
                    />
                  </div>
                </div>

                <div>
                  <label className={labelClass}>Ordem de Exibição (0, 1, 2, ...)</label>
                  <div className="relative">
                    <SortAsc className="w-4 h-4 absolute left-3 top-3.5 text-[var(--muted-foreground)]" />
                    <input
                      type="number"
                      value={form.displayOrder}
                      onChange={(e) => setForm({ ...form, displayOrder: e.target.value })}
                      placeholder="0"
                      className={`${inputClass} pl-9`}
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="isActiveArea"
                  checked={form.isActive}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  className="rounded border-[var(--border)] text-[var(--primary)] focus:ring-[var(--primary)] cursor-pointer"
                />
                <label htmlFor="isActiveArea" className="text-xs font-semibold text-[var(--foreground)] select-none cursor-pointer">
                  Área ativa no consultório e visível para agendamento
                </label>
              </div>

              {/* Modal Actions Footer */}
              <div className="pt-4 border-t border-[var(--border)] flex items-center justify-end gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-medium text-[var(--muted-foreground)] hover:bg-[var(--secondary)] transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={mutationLoading}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--primary)] text-white text-xs font-semibold hover:opacity-90 shadow-md transition-all disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                >
                  {mutationLoading ? (
                    <><Loader2 className="w-3.5 h-3.5 animate-spin" /><span>A guardar...</span></>
                  ) : (
                    <span>Guardar Área</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
