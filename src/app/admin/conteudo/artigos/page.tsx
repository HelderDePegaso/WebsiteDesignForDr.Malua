'use client';

import React, { useState } from 'react';
import {
  BookOpen, Plus, Edit3, Trash2, Eye, CheckCircle2, XCircle,
  Loader2, AlertCircle, Clock, Star, RefreshCw, X, FileText, Image as ImageIcon
} from 'lucide-react';
import { useFetch, useMutation } from '@/hooks/useFetch';

// ── Types ────────────────────────────────────────────────────────────────────

interface Article {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  category: string;
  readTimeMin: number;
  imageUrl: string | null;
  summary: string;
  content: string;
  isFeatured: boolean;
  isPublished: boolean;
  viewsCount: number;
  createdAt: string;
  updatedAt: string;
}

interface ArticleFormState {
  title: string;
  subtitle: string;
  category: string;
  slug: string;
  readTimeMin: string;
  imageUrl: string;
  summary: string;
  content: string;
  isFeatured: boolean;
  isPublished: boolean;
}

const initialFormState: ArticleFormState = {
  title: '',
  subtitle: '',
  category: 'Ansiedade & Stress',
  slug: '',
  readTimeMin: '5',
  imageUrl: '',
  summary: '',
  content: '',
  isFeatured: false,
  isPublished: true,
};

const CATEGORIES_OPTIONS = [
  'Ansiedade & Stress',
  'Depressão',
  'Abordagem Clínica',
  'Relacionamentos',
  'Psicoterapia Adultos',
  'Autoconhecimento',
  'Parentalidade',
  'Trauma',
];

// ── Skeletons ────────────────────────────────────────────────────────────────

function ArticleSkeletonGrid() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-5 shadow-xs h-64 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="h-4 w-24 bg-[var(--border)] rounded-full" />
              <div className="h-3 w-16 bg-[var(--border)] rounded opacity-50" />
            </div>
            <div className="h-5 w-5/6 bg-[var(--border)] rounded" />
            <div className="h-3 w-full bg-[var(--border)] rounded opacity-60" />
            <div className="h-3 w-3/4 bg-[var(--border)] rounded opacity-40" />
          </div>
          <div className="pt-3 border-t border-[var(--border)] flex justify-between items-center">
            <div className="h-4 w-20 bg-[var(--border)] rounded opacity-50" />
            <div className="h-8 w-16 bg-[var(--border)] rounded-lg" />
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Main Page Component ──────────────────────────────────────────────────────

export default function ArtigosPage() {
  const { data: articles, loading, error, refetch } = useFetch<Article[]>('/api/admin/artigos');
  const { mutate: sendMutation, loading: mutationLoading } = useMutation<unknown, { success: boolean; message?: string }>();

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [selectedArticleId, setSelectedArticleId] = useState<string | null>(null);
  const [form, setForm] = useState<ArticleFormState>(initialFormState);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Delete Confirm State
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const openCreateModal = () => {
    setForm(initialFormState);
    setModalMode('create');
    setValidationError(null);
    setModalOpen(true);
  };

  const openEditModal = (art: Article) => {
    let formattedContent = art.content;
    try {
      const parsed = JSON.parse(art.content);
      if (Array.isArray(parsed)) {
        formattedContent = parsed.join('\n\n');
      }
    } catch {
      formattedContent = art.content;
    }

    setForm({
      title: art.title,
      subtitle: art.subtitle || '',
      category: art.category || 'Ansiedade & Stress',
      slug: art.slug,
      readTimeMin: String(art.readTimeMin ?? 5),
      imageUrl: art.imageUrl || '',
      summary: art.summary || '',
      content: formattedContent,
      isFeatured: art.isFeatured,
      isPublished: art.isPublished,
    });
    setSelectedArticleId(art.id);
    setModalMode('edit');
    setValidationError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (!form.title.trim()) {
      setValidationError('O título do artigo é obrigatório.');
      return;
    }

    if (!form.summary.trim()) {
      setValidationError('O resumo do artigo é obrigatório.');
      return;
    }

    const readTime = parseInt(form.readTimeMin, 10);
    if (isNaN(readTime) || readTime < 1) {
      setValidationError('Por favor insira um tempo de leitura válido (em minutos).');
      return;
    }

    // Split content lines into array if multiline
    const paragraphs = form.content
      .split('\n\n')
      .map((p) => p.trim())
      .filter((p) => p.length > 0);

    const payload = {
      title: form.title,
      subtitle: form.subtitle || undefined,
      category: form.category,
      slug: form.slug || undefined,
      readTimeMin: readTime,
      imageUrl: form.imageUrl || undefined,
      summary: form.summary,
      content: paragraphs.length > 0 ? JSON.stringify(paragraphs) : form.content,
      isFeatured: form.isFeatured,
      isPublished: form.isPublished,
    };

    let result;
    if (modalMode === 'create') {
      result = await sendMutation('/api/admin/artigos', 'POST', payload);
    } else {
      result = await sendMutation(`/api/admin/artigos/${selectedArticleId}`, 'PATCH', payload);
    }

    if (result) {
      setSuccessMsg(modalMode === 'create' ? 'Artigo criado com sucesso!' : 'Artigo atualizado com sucesso!');
      setModalOpen(false);
      refetch();
      setTimeout(() => setSuccessMsg(null), 3000);
    } else {
      setValidationError('Erro ao guardar o artigo. Tente novamente.');
    }
  };

  const togglePublishStatus = async (art: Article) => {
    const result = await sendMutation(`/api/admin/artigos/${art.id}`, 'PATCH', {
      isPublished: !art.isPublished,
    });
    if (result) {
      refetch();
    }
  };

  const handleDelete = async (id: string) => {
    const result = await sendMutation(`/api/admin/artigos/${id}`, 'DELETE');
    setDeleteConfirmId(null);
    if (result) {
      setSuccessMsg('Artigo eliminado com sucesso.');
      refetch();
      setTimeout(() => setSuccessMsg(null), 3000);
    }
  };

  const formatDate = (isoString: string | null | undefined): string => {
    if (!isoString) return 'N/A';
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString('pt-PT', { day: '2-digit', month: 'short', year: 'numeric' });
    } catch {
      return 'N/A';
    }
  };

  const inputClass = "w-full px-3 py-2.5 bg-[var(--background)] border border-[var(--border)] rounded-xl text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)]/50 focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/40 focus:border-[var(--primary)] transition-all";
  const labelClass = "block text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)] mb-1.5";

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 shadow-xs">
        <div>
          <h1 className="text-xl font-serif font-bold text-[var(--foreground)] flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-[var(--primary)]" />
            <span>Gestão de Artigos & Publicações</span>
          </h1>
          <p className="text-xs text-[var(--muted-foreground)] mt-1">
            Gestão dos artigos de psicologia divulgados no site público do Dr. José Malua.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[var(--primary)] text-white text-xs font-semibold rounded-xl hover:opacity-90 shadow-md transition-all cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Escrever Novo Artigo</span>
        </button>
      </div>

      {/* Success Banner */}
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
              <p className="font-semibold">Erro ao carregar artigos</p>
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
      {loading && <ArticleSkeletonGrid />}

      {/* Empty State */}
      {!loading && !error && articles && articles.length === 0 && (
        <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-12 text-center flex flex-col items-center justify-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-[var(--primary)]/10 text-[var(--primary)] flex items-center justify-center">
            <BookOpen className="w-7 h-7" />
          </div>
          <div className="max-w-md space-y-1">
            <h3 className="text-base font-serif font-bold text-[var(--foreground)]">Nenhum Artigo Registado</h3>
            <p className="text-xs text-[var(--muted-foreground)] leading-relaxed">
              Não existe nenhum artigo publicado na base de dados. Clique no botão abaixo para redigir a primeira publicação.
            </p>
          </div>
          <button
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[var(--primary)] text-white text-xs font-semibold rounded-xl hover:opacity-90 transition-opacity cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Escrever Primeiro Artigo</span>
          </button>
        </div>
      )}

      {/* Articles Grid */}
      {!loading && !error && articles && articles.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 animate-fadeIn">
          {articles.map((art) => (
            <div
              key={art.id}
              className={`bg-[var(--card)] border ${
                art.isPublished ? 'border-[var(--border)]' : 'border-zinc-300 dark:border-zinc-800 opacity-70'
              } rounded-2xl p-5 shadow-xs flex flex-col justify-between space-y-4 hover:border-[var(--primary)]/50 transition-all group`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 text-[10px]">
                  <span className="px-2.5 py-0.5 rounded-full bg-[var(--primary)]/10 text-[var(--primary)] font-semibold uppercase tracking-wider">
                    {art.category || 'Geral'}
                  </span>
                  
                  <div className="flex items-center gap-2">
                    {art.isFeatured && (
                      <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-700 font-bold">
                        <Star className="w-3 h-3 fill-amber-500" /> Destaque
                      </span>
                    )}
                    <span className="text-[var(--muted-foreground)] font-mono">{formatDate(art.createdAt)}</span>
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-serif font-bold text-[var(--foreground)] group-hover:text-[var(--primary)] transition-colors leading-snug line-clamp-2">
                    {art.title}
                  </h3>
                  {art.subtitle && (
                    <p className="text-[11px] text-[var(--muted-foreground)] mt-0.5 line-clamp-1">{art.subtitle}</p>
                  )}
                </div>

                {art.summary && (
                  <p className="text-xs text-[var(--muted-foreground)] leading-relaxed line-clamp-3">
                    {art.summary}
                  </p>
                )}
              </div>

              {/* Bottom Actions Footer */}
              <div className="pt-3 border-t border-[var(--border)] flex items-center justify-between text-xs text-[var(--muted-foreground)]">
                <div className="flex items-center gap-3">
                  <span className="flex items-center gap-1 text-[11px]">
                    <Eye className="w-3.5 h-3.5 text-[var(--primary)]" />
                    {art.viewsCount !== undefined ? `${art.viewsCount} leituras` : '0 leituras'}
                  </span>
                  {art.readTimeMin && (
                    <span className="flex items-center gap-1 text-[10px] font-mono">
                      <Clock className="w-3 h-3" /> {art.readTimeMin} min
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => togglePublishStatus(art)}
                    className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                      art.isPublished
                        ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-700 hover:bg-emerald-500/20'
                        : 'bg-zinc-500/10 border-zinc-500/20 text-zinc-600 hover:bg-zinc-500/20'
                    }`}
                    title={art.isPublished ? 'Publicado (Clique para alterar para Rascunho)' : 'Rascunho (Clique para Publicar)'}
                  >
                    {art.isPublished ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <XCircle className="w-4 h-4 text-zinc-400" />}
                  </button>

                  <button
                    onClick={() => openEditModal(art)}
                    className="p-1.5 rounded-lg bg-[var(--background)] border border-[var(--border)] hover:bg-[var(--secondary)] text-[var(--foreground)] transition-colors cursor-pointer"
                    title="Editar Artigo"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>

                  {deleteConfirmId === art.id ? (
                    <div className="flex items-center gap-1 animate-fadeIn">
                      <button
                        onClick={() => handleDelete(art.id)}
                        className="px-2 py-1 rounded-lg bg-red-600 text-white text-[10px] font-bold hover:bg-red-700 cursor-pointer"
                      >
                        Sim
                      </button>
                      <button
                        onClick={() => setDeleteConfirmId(null)}
                        className="p-1 rounded-lg border text-[10px] hover:bg-[var(--secondary)] cursor-pointer"
                      >
                        Não
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setDeleteConfirmId(art.id)}
                      className="p-1.5 rounded-lg bg-red-500/5 border border-red-500/20 hover:bg-red-500/10 text-red-600 transition-colors cursor-pointer"
                      title="Eliminar Artigo"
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

      {/* Add / Edit Article Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)] shrink-0">
              <div className="flex items-center gap-2.5">
                <FileText className="w-4 h-4 text-[var(--primary)]" />
                <h2 className="text-base font-serif font-bold text-[var(--foreground)]">
                  {modalMode === 'create' ? 'Escrever Novo Artigo' : 'Editar Artigo / Publicação'}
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
                <label className={labelClass}>Título do Artigo <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="ex: Ansiedade: o que é, por que acontece e como tratar"
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label className={labelClass}>Subtítulo / Apelo Principal</label>
                <input
                  type="text"
                  value={form.subtitle}
                  onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                  placeholder="ex: Uma visão clínica sobre o transtorno mais prevalente do nosso tempo"
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Categoria do Artigo <span className="text-red-500">*</span></label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className={inputClass}
                  >
                    {CATEGORIES_OPTIONS.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelClass}>Tempo Estimado de Leitura (minutos)</label>
                  <div className="relative">
                    <Clock className="w-4 h-4 absolute left-3 top-3.5 text-[var(--muted-foreground)]" />
                    <input
                      type="number"
                      value={form.readTimeMin}
                      onChange={(e) => setForm({ ...form, readTimeMin: e.target.value })}
                      placeholder="5"
                      className={`${inputClass} pl-9`}
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className={labelClass}>URL da Imagem de Capa</label>
                <div className="relative">
                  <ImageIcon className="w-4 h-4 absolute left-3 top-3.5 text-[var(--muted-foreground)]" />
                  <input
                    type="url"
                    value={form.imageUrl}
                    onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                    placeholder="https://images.unsplash.com/..."
                    className={`${inputClass} pl-9`}
                  />
                </div>
              </div>

              <div>
                <label className={labelClass}>Resumo Curto (Exibido nas listas) <span className="text-red-500">*</span></label>
                <textarea
                  rows={2}
                  value={form.summary}
                  onChange={(e) => setForm({ ...form, summary: e.target.value })}
                  placeholder="Resumo sumário do artigo..."
                  className="w-full px-3 py-2 bg-[var(--background)] border border-[var(--border)] rounded-xl text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)]/50 focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/40 focus:border-[var(--primary)] transition-all"
                  required
                />
              </div>

              <div>
                <label className={labelClass}>Conteúdo do Artigo (Separe parágrafos com linha em branco)</label>
                <textarea
                  rows={6}
                  value={form.content}
                  onChange={(e) => setForm({ ...form, content: e.target.value })}
                  placeholder="Escreva aqui o texto completo do artigo..."
                  className="w-full p-3 bg-[var(--background)] border border-[var(--border)] rounded-xl text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)]/50 focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/40 focus:border-[var(--primary)] transition-all font-sans leading-relaxed"
                />
              </div>

              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 pt-2 border-t border-[var(--border)]">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="isPublished"
                    checked={form.isPublished}
                    onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
                    className="rounded border-[var(--border)] text-[var(--primary)] focus:ring-[var(--primary)] cursor-pointer"
                  />
                  <label htmlFor="isPublished" className="text-xs font-semibold text-[var(--foreground)] select-none cursor-pointer">
                    Publicar imediatamente no site
                  </label>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="isFeatured"
                    checked={form.isFeatured}
                    onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                    className="rounded border-[var(--border)] text-[var(--primary)] focus:ring-[var(--primary)] cursor-pointer"
                  />
                  <label htmlFor="isFeatured" className="text-xs font-semibold text-[var(--foreground)] select-none cursor-pointer flex items-center gap-1">
                    <Star className="w-3 h-3 text-amber-500 fill-amber-500" /> Artigo em Destaque
                  </label>
                </div>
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
                    <span>Guardar Artigo</span>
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
