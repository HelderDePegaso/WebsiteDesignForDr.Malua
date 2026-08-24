'use client';

import React, { useState } from 'react';
import {
  Briefcase, Plus, Edit3, Trash2, CheckCircle2, XCircle,
  Loader2, AlertCircle, Clock, Tag, SortAsc, HelpCircle, X
} from 'lucide-react';
import { useFetch, useMutation } from '@/hooks/useFetch';

interface ServiceArea {
  id: string;
  name: string;
  description: string | null;
  duration: string | null;
  priceKz: number | null;
  tag: string | null;
  displayOrder: number;
  isActive: boolean;
  createdAt: string;
}

interface ServiceFormState {
  name: string;
  description: string;
  duration: string;
  priceKz: string;
  tag: string;
  displayOrder: string;
  isActive: boolean;
}

const initialFormState: ServiceFormState = {
  name: '',
  description: '',
  duration: '50 min',
  priceKz: '',
  tag: '',
  displayOrder: '0',
  isActive: true,
};

export default function ServicosPage() {
  const { data: services, loading, error, refetch } = useFetch<ServiceArea[]>('/api/admin/servicos');
  const { mutate: sendMutation, loading: mutationLoading } = useMutation<unknown, { success: boolean; message?: string }>();

  // Modals state
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(null);
  const [form, setForm] = useState<ServiceFormState>(initialFormState);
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

  const openEditModal = (svc: ServiceArea) => {
    setForm({
      name: svc.name,
      description: svc.description || '',
      duration: svc.duration || '',
      priceKz: svc.priceKz !== null ? String(svc.priceKz) : '',
      tag: svc.tag || '',
      displayOrder: String(svc.displayOrder),
      isActive: svc.isActive,
    });
    setSelectedServiceId(svc.id);
    setModalMode('edit');
    setValidationError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (!form.name.trim()) {
      setValidationError('O nome do serviço é obrigatório.');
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
      result = await sendMutation('/api/admin/servicos', 'POST', payload);
    } else {
      result = await sendMutation(`/api/admin/servicos/${selectedServiceId}`, 'PATCH', payload);
    }

    if (result) {
      setSuccessMsg(modalMode === 'create' ? 'Serviço criado com sucesso!' : 'Serviço atualizado com sucesso!');
      setModalOpen(false);
      refetch();
      setTimeout(() => setSuccessMsg(null), 3000);
    } else {
      setValidationError('Erro ao guardar o serviço. Tente novamente.');
    }
  };

  const toggleActiveStatus = async (svc: ServiceArea) => {
    const result = await sendMutation(`/api/admin/servicos/${svc.id}`, 'PATCH', {
      isActive: !svc.isActive,
    });
    if (result) {
      refetch();
    }
  };

  const handleDelete = async (id: string) => {
    const result = await sendMutation(`/api/admin/servicos/${id}`, 'DELETE');
    setDeleteConfirmId(null);
    if (result) {
      setSuccessMsg('Serviço eliminado ou desativado com sucesso.');
      refetch();
      setTimeout(() => setSuccessMsg(null), 3000);
    }
  };

  const formatPrice = (price: number | null): string => {
    if (price === null) return 'Sob consulta';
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
            <Briefcase className="w-5 h-5 text-[var(--primary)]" />
            <span>Gestão de Serviços e Preços</span>
          </h1>
          <p className="text-xs text-[var(--muted-foreground)] mt-1">
            Configure as consultas, preços em Kwanzas (Kz), durações e destaques exibidos na homepage.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[var(--primary)] text-white text-xs font-semibold rounded-xl hover:opacity-90 shadow-md transition-all cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Novo Serviço</span>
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
        <div className="flex items-center gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-700 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <div>
            <p className="font-semibold">Erro ao carregar a tabela de serviços</p>
            <p className="text-xs opacity-80">{error}</p>
          </div>
          <button onClick={refetch} className="ml-auto text-xs font-semibold underline">Tentar novamente</button>
        </div>
      )}

      {/* Loading Skeletons */}
      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 h-52 animate-pulse" />
          ))}
        </div>
      )}

      {/* Services Grid */}
      {!loading && !error && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-fadeIn">
          {services?.map((svc) => (
            <div
              key={svc.id}
              className={`bg-[var(--card)] border ${svc.isActive ? 'border-[var(--border)]' : 'border-zinc-300 dark:border-zinc-800 opacity-60'} rounded-2xl p-6 shadow-xs hover:border-[var(--primary)]/50 transition-all flex flex-col justify-between space-y-4 group`}
            >
              <div className="space-y-3.5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="font-serif font-bold text-[var(--foreground)] group-hover:text-[var(--primary)] transition-colors leading-snug">
                      {svc.name}
                    </h3>
                    <span className="text-[9px] font-mono text-[var(--muted-foreground)] tracking-wider">ORDEM DE EXIBIÇÃO: {svc.displayOrder}</span>
                  </div>
                  
                  {svc.tag && (
                    <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-500/10 text-amber-700 shrink-0">
                      {svc.tag}
                    </span>
                  )}
                </div>

                {svc.description && (
                  <p className="text-xs text-[var(--muted-foreground)] leading-relaxed line-clamp-3">
                    {svc.description}
                  </p>
                )}

                <div className="flex flex-wrap gap-3 text-xs pt-1">
                  {svc.duration && (
                    <span className="flex items-center gap-1 bg-[var(--background)] border border-[var(--border)] px-2.5 py-1 rounded-lg text-[var(--muted-foreground)]">
                      <Clock className="w-3.5 h-3.5 text-[var(--primary)]" /> {svc.duration}
                    </span>
                  )}
                  <span className="flex items-center gap-1 bg-[var(--background)] border border-[var(--border)] px-2.5 py-1 rounded-lg text-[var(--muted-foreground)] font-mono font-bold">
                    {formatPrice(svc.priceKz)}
                  </span>
                </div>
              </div>

              {/* Actions Footer */}
              <div className="pt-4 border-t border-[var(--border)] flex items-center justify-between">
                <button
                  onClick={() => toggleActiveStatus(svc)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-all border cursor-pointer ${
                    svc.isActive
                      ? 'bg-emerald-500/5 text-emerald-700 border-emerald-500/20 hover:bg-emerald-500/10'
                      : 'bg-zinc-500/5 text-zinc-600 border-zinc-500/20 hover:bg-zinc-500/10'
                  }`}
                >
                  {svc.isActive ? (
                    <><CheckCircle2 className="w-3.5 h-3.5" /> Ativo no Site</>
                  ) : (
                    <><XCircle className="w-3.5 h-3.5" /> Inativo</>
                  )}
                </button>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => openEditModal(svc)}
                    className="p-2 rounded-lg bg-[var(--background)] border border-[var(--border)] hover:bg-[var(--secondary)] text-[var(--foreground)] transition-colors cursor-pointer"
                    title="Editar"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>

                  {deleteConfirmId === svc.id ? (
                    <div className="flex items-center gap-1.5 animate-fadeIn">
                      <button
                        onClick={() => handleDelete(svc.id)}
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
                      onClick={() => setDeleteConfirmId(svc.id)}
                      className="p-2 rounded-lg bg-red-500/5 border border-red-500/20 hover:bg-red-500/10 text-red-600 transition-colors cursor-pointer"
                      title="Eliminar"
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

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)] shrink-0">
              <div className="flex items-center gap-2.5">
                <Briefcase className="w-4 h-4 text-[var(--primary)]" />
                <h2 className="text-base font-serif font-bold text-[var(--foreground)]">
                  {modalMode === 'create' ? 'Adicionar Novo Serviço' : 'Editar Serviço / Preço'}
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
                <label className={labelClass}>Nome do Serviço <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="ex: Consulta Individual — Adultos"
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label className={labelClass}>Descrição do Serviço</label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Descreva brevemente o foco clínico deste serviço ou modalidade..."
                  className="w-full px-3 py-2 bg-[var(--background)] border border-[var(--border)] rounded-xl text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)]/50 focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/40 focus:border-[var(--primary)] transition-all"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Duração (ex. '50 min')</label>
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
                  <label className={labelClass}>Preço em Kwanzas (Kz)</label>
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
                  <label className={labelClass}>Tag / Destaque (ex. '★ Mais Vendido')</label>
                  <div className="relative">
                    <Tag className="w-4 h-4 absolute left-3 top-3.5 text-[var(--muted-foreground)]" />
                    <input
                      type="text"
                      value={form.tag}
                      onChange={(e) => setForm({ ...form, tag: e.target.value })}
                      placeholder="Destaque opcional"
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
                  id="isActive"
                  checked={form.isActive}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  className="rounded border-[var(--border)] text-[var(--primary)] focus:ring-[var(--primary)]"
                />
                <label htmlFor="isActive" className="text-xs font-semibold text-[var(--foreground)] select-none">
                  Ativar serviço e exibir imediatamente na tabela de preços pública
                </label>
              </div>

              {/* Modal Actions Footer */}
              <div className="pt-4 border-t border-[var(--border)] flex items-center justify-end gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-medium text-[var(--muted-foreground)] hover:bg-[var(--secondary)] transition-colors"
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
                    <span>Guardar Serviço</span>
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
